import asyncio
import hashlib
import json
import logging
import os
import re
import shutil
import subprocess
import time
import zipfile
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from api.routers.auth import require_roles
from core.database import SessionLocal, get_db
from models.security_rbac import SystemAuditLog
from models.setting import SystemSetting

logger = logging.getLogger(__name__)
from models.user import UserRole

BACKUP_ROLES = (UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.IT_ADMIN)

router = APIRouter(
    prefix="/api/v1/system/backup",
    tags=["System Backup & Disaster Recovery"],
    dependencies=[Depends(require_roles(*BACKUP_ROLES))],
)

settings_backup_router = APIRouter(
    prefix="/api/v1/settings/backup",
    tags=["Settings Backup"],
    dependencies=[Depends(require_roles(*BACKUP_ROLES))],
)

APP_DIR = Path(__file__).resolve().parent.parent.parent  # /app inside Docker, fastapi-backend/ locally
REPO_DIR = APP_DIR.parent


def _resolve_backup_dir() -> Path:
    env_dir = os.getenv("BACKUP_DIR", "").strip()
    if env_dir:
        return Path(env_dir)
    if APP_DIR == Path("/app") or (APP_DIR / "backups").exists():
        return APP_DIR / "backups"
    return REPO_DIR / "backups"


BACKUP_DIR = _resolve_backup_dir()
UPLOADS_DIR = APP_DIR / "uploads"
BACKUP_SCRIPT = REPO_DIR / "scripts" / "backup_db.ps1"
NPT_TZ = timezone(timedelta(hours=5, minutes=45))

_scheduler_task: Optional[asyncio.Task] = None


def _is_auto_backup_enabled() -> bool:
    return os.getenv("AUTO_BACKUP_ENABLED", "true").lower() in ("true", "1", "yes", "on")


def _get_schedule_hours() -> List[int]:
    hours: List[int] = []
    for env_key, default_val in (("AUTO_BACKUP_HOUR", "1"), ("AUTO_BACKUP_SECOND_HOUR", "13")):
        raw = os.getenv(env_key, default_val).strip()
        if not raw:
            continue
        try:
            h = int(raw)
            if 0 <= h <= 23 and h not in hours:
                hours.append(h)
        except ValueError:
            continue
    return sorted(hours) or [1]


def _get_retention_days() -> int:
    try:
        return max(1, int(os.getenv("BACKUP_RETENTION_DAYS", "14")))
    except ValueError:
        return 14


def _compute_sha256(file_path: Path) -> str:
    sha256_hash = hashlib.sha256()
    with open(file_path, "rb") as bf:
        for chunk in iter(lambda: bf.read(65536), b""):
            sha256_hash.update(chunk)
    return sha256_hash.hexdigest().upper()


def _resolve_municipality_label(db: Optional[Session]) -> str:
    if db is None:
        return "Municipal Digital Twin"
    try:
        row = (
            db.query(SystemSetting)
            .filter(SystemSetting.key == "palika_name")
            .first()
        )
        if row and row.value:
            return str(row.value)
    except Exception:
        pass
    return "Municipal Digital Twin"


def _prune_old_backups(retention_days: int) -> None:
    if not BACKUP_DIR.exists():
        return
    cutoff_ts = time.time() - (retention_days * 86400)
    dump_files = sorted(
        BACKUP_DIR.glob("*.dump"),
        key=lambda f: f.stat().st_mtime,
        reverse=True,
    )
    # Always preserve at least the 3 newest snapshots regardless of age
    for idx, f in enumerate(dump_files):
        if idx >= 3 and f.stat().st_mtime < cutoff_ts:
            prefix = f.stem
            for ext in (".dump", ".meta.json", ".sql"):
                target = BACKUP_DIR / f"{prefix}{ext}"
                if target.exists():
                    target.unlink(missing_ok=True)

    upload_zips = sorted(
        BACKUP_DIR.glob("municipal_uploads_*.zip"),
        key=lambda f: f.stat().st_mtime,
        reverse=True,
    )
    for old_zip in upload_zips[5:]:
        old_zip.unlink(missing_ok=True)


def run_native_backup(
    include_sql: bool = False,
    trigger: str = "manual",
    db: Optional[Session] = None,
) -> Dict[str, Any]:
    """
    Create a compressed PostGIS .dump backup (+ optional .sql and uploads .zip)
    natively using pg_dump inside Docker/Linux or Windows, falling back to PowerShell
    on Windows hosts without pg_dump in PATH.
    """
    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    pg_dump_bin = shutil.which("pg_dump")
    pg_restore_bin = shutil.which("pg_restore")

    if not pg_dump_bin and os.name == "nt" and BACKUP_SCRIPT.exists():
        cmd = [
            "powershell.exe",
            "-NoProfile",
            "-ExecutionPolicy",
            "Bypass",
            "-File",
            str(BACKUP_SCRIPT),
        ]
        if include_sql:
            cmd.append("-IncludeSqlText")
        res = subprocess.run(cmd, capture_output=True, text=True, timeout=180, cwd=str(REPO_DIR))
        if res.returncode != 0:
            raise RuntimeError(res.stderr or res.stdout or "PowerShell backup failed")
        files = get_backup_files()
        return {"backup": files[0] if files else None, "logs": res.stdout[-500:] if res.stdout else ""}

    if not pg_dump_bin:
        raise RuntimeError("pg_dump executable not found in container/system PATH")

    db_host = os.getenv("DB_HOST", "db")
    db_port = str(os.getenv("DB_PORT", "5432"))
    db_name = os.getenv("DB_NAME", "p5digital")
    db_user = os.getenv("DB_USER", "p5admin")
    db_pass = os.getenv("DB_PASSWORD", "")

    ts = datetime.now(NPT_TZ).strftime("%Y%m%d_%H%M%S")
    dump_name = f"municipal_db_{ts}.dump"
    dump_path = BACKUP_DIR / dump_name
    meta_path = BACKUP_DIR / f"municipal_db_{ts}.meta.json"

    env = os.environ.copy()
    if db_pass:
        env["PGPASSWORD"] = db_pass

    dump_cmd = [
        pg_dump_bin,
        "-h",
        db_host,
        "-p",
        db_port,
        "-U",
        db_user,
        "-d",
        db_name,
        "-F",
        "c",
        "-b",
        "--no-owner",
        "--no-privileges",
        "-f",
        str(dump_path),
    ]
    res = subprocess.run(dump_cmd, env=env, capture_output=True, text=True, timeout=180)
    if res.returncode != 0 or not dump_path.exists():
        dump_path.unlink(missing_ok=True)
        raise RuntimeError((res.stderr or res.stdout or "pg_dump failed").strip()[:400])

    dump_size = dump_path.stat().st_size
    if dump_size < 1024:
        raise RuntimeError(f"Generated backup file is too small ({dump_size} bytes)")

    toc_count = 0
    if pg_restore_bin:
        toc_res = subprocess.run(
            [pg_restore_bin, "-l", str(dump_path)],
            capture_output=True,
            text=True,
            timeout=60,
        )
        if toc_res.returncode == 0:
            toc_count = len([ln for ln in toc_res.stdout.splitlines() if ln.strip() and not ln.startswith(";")])

    sql_name: Optional[str] = None
    if include_sql:
        sql_name = f"municipal_db_{ts}.sql"
        sql_path = BACKUP_DIR / sql_name
        sql_cmd = [
            pg_dump_bin,
            "-h",
            db_host,
            "-p",
            db_port,
            "-U",
            db_user,
            "-d",
            db_name,
            "--no-owner",
            "--no-privileges",
            "-f",
            str(sql_path),
        ]
        sql_res = subprocess.run(sql_cmd, env=env, capture_output=True, text=True, timeout=180)
        if sql_res.returncode != 0:
            sql_path.unlink(missing_ok=True)
            sql_name = None

    uploads_zip_name: Optional[str] = None
    if UPLOADS_DIR.exists():
        uploaded_files = [p for p in UPLOADS_DIR.rglob("*") if p.is_file()]
        if uploaded_files:
            uploads_zip_name = f"municipal_uploads_{ts}.zip"
            uploads_zip_path = BACKUP_DIR / uploads_zip_name
            with zipfile.ZipFile(uploads_zip_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
                for fp in uploaded_files:
                    zf.write(fp, arcname=fp.relative_to(UPLOADS_DIR))

    sha256_val = _compute_sha256(dump_path)
    municipality_label = _resolve_municipality_label(db)
    meta_payload = {
        "municipality": municipality_label,
        "system": "Municipal Digital Twins",
        "database": db_name,
        "trigger": trigger,
        "timestamp": datetime.now(NPT_TZ).strftime("%Y-%m-%d %H:%M:%S"),
        "dumpFile": dump_name,
        "dumpSizeBytes": dump_size,
        "dumpSizeMB": round(dump_size / (1024 * 1024), 2),
        "sha256": sha256_val,
        "tableOfContentsEntries": toc_count,
        "sqlFile": sql_name,
        "uploadsZip": uploads_zip_name,
        "status": "SUCCESS",
    }
    meta_path.write_text(json.dumps(meta_payload, ensure_ascii=False, indent=2), encoding="utf-8")

    _prune_old_backups(_get_retention_days())
    files = get_backup_files()
    latest = next((b for b in files if b["filename"] == dump_name), files[0] if files else None)
    return {
        "backup": latest,
        "logs": f"pg_dump verified ({toc_count} TOC entries, {meta_payload['dumpSizeMB']} MB)",
    }


def _record_backup_audit(db: Session, latest: Optional[Dict[str, Any]], actor_label: str) -> None:
    try:
        audit = SystemAuditLog(
            user_name=actor_label,
            action="backup",
            entity_type="SystemBackup",
            description=(
                f"PostGIS डाटाबेस ब्याकअप सम्पन्न ({latest['filename'] if latest else 'Snapshot'}, "
                f"{latest['sizeMB'] if latest else 0} MB)"
            ),
            status="SUCCESS",
            details={
                "file": latest["filename"] if latest else None,
                "size_mb": latest["sizeMB"] if latest else None,
                "sha256": latest["sha256"] if latest else None,
                "objects_archived": latest["tableOfContentsEntries"] if latest else None,
            },
        )
        db.add(audit)
        db.commit()
    except Exception:
        db.rollback()


def _claim_auto_slot(slot_key: str) -> bool:
    """Ensure only one uvicorn worker executes backup for a given YYYYMMDD_HH slot."""
    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    marker = BACKUP_DIR / ".last_auto_slot"
    lock_path = BACKUP_DIR / ".auto_backup_scheduler.lock"

    try:
        fd = os.open(str(lock_path), os.O_CREAT | os.O_RDWR)
    except OSError:
        return False

    try:
        try:
            import fcntl
            fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except ImportError:
            pass
        except BlockingIOError:
            return False

        if marker.exists() and marker.read_text(encoding="utf-8").strip() == slot_key:
            return False
        marker.write_text(slot_key, encoding="utf-8")
        return True
    finally:
        try:
            import fcntl
            fcntl.flock(fd, fcntl.LOCK_UN)
        except Exception:
            pass
        os.close(fd)


async def _daily_backup_loop() -> None:
    while True:
        try:
            if _is_auto_backup_enabled():
                now_npt = datetime.now(NPT_TZ)
                schedule_hours = _get_schedule_hours()
                if now_npt.hour in schedule_hours and now_npt.minute < 15:
                    slot_key = now_npt.strftime("%Y%m%d_%H")
                    if _claim_auto_slot(slot_key):
                        logger.info("Running scheduled daily backup for slot %s (NPT)", slot_key)
                        db = SessionLocal()
                        try:
                            res = await asyncio.to_thread(
                                run_native_backup, False, "auto_daily", db
                            )
                            _record_backup_audit(
                                db,
                                res.get("backup"),
                                f"Automated Daily Backup ({now_npt.strftime('%H:%M NPT')})",
                            )
                        except Exception as exc:
                            logger.error("Scheduled daily backup failed: %s", exc)
                        finally:
                            db.close()
        except asyncio.CancelledError:
            break
        except Exception as exc:
            logger.error("Backup scheduler loop error: %s", exc)

        await asyncio.sleep(60)


def start_daily_backup_scheduler() -> None:
    global _scheduler_task
    if not _is_auto_backup_enabled():
        return
    if _scheduler_task is None or _scheduler_task.done():
        _scheduler_task = asyncio.create_task(_daily_backup_loop())


async def stop_daily_backup_scheduler() -> None:
    global _scheduler_task
    if _scheduler_task and not _scheduler_task.done():
        _scheduler_task.cancel()
        try:
            await _scheduler_task
        except asyncio.CancelledError:
            pass
        _scheduler_task = None


def get_backup_files() -> List[Dict[str, Any]]:
    """Scan the backups folder and return a structured list of backups."""
    if not BACKUP_DIR.exists():
        BACKUP_DIR.mkdir(parents=True, exist_ok=True)
        return []

    backups = []
    dump_files = sorted(BACKUP_DIR.glob("*.dump"), key=lambda f: f.stat().st_mtime, reverse=True)
    sql_files = sorted(BACKUP_DIR.glob("*.sql"), key=lambda f: f.stat().st_mtime, reverse=True)
    all_files = dump_files + [f for f in sql_files if not (BACKUP_DIR / (f.stem + ".dump")).exists()]

    for f in all_files:
        stat = f.stat()
        meta_file = BACKUP_DIR / (f.stem + ".meta.json")
        meta_data: Dict[str, Any] = {}
        if meta_file.exists():
            try:
                with open(meta_file, "r", encoding="utf-8-sig") as mf:
                    meta_data = json.load(mf)
            except Exception:
                meta_data = {}

        sha_val = meta_data.get("sha256")
        if not sha_val or sha_val == "N/A":
            try:
                sha_val = _compute_sha256(f)
            except Exception:
                sha_val = "N/A"

        created_dt = datetime.fromtimestamp(stat.st_mtime)
        backups.append(
            {
                "filename": f.name,
                "format": "PostGIS Custom Dump (.dump)" if f.suffix == ".dump" else "Plain SQL (.sql)",
                "sizeBytes": stat.st_size,
                "sizeMB": round(stat.st_size / (1024 * 1024), 2),
                "createdAt": created_dt.strftime("%Y-%m-%d %H:%M:%S"),
                "sha256": sha_val,
                "tableOfContentsEntries": meta_data.get("tableOfContentsEntries", 0),
                "status": meta_data.get("status", "SUCCESS"),
                "trigger": meta_data.get("trigger", "manual"),
                "municipality": meta_data.get("municipality", "Municipal Digital Twin"),
                "hasUploads": bool(meta_data.get("uploadsZip")),
            }
        )

    return backups


@router.get("/status")
@settings_backup_router.get("/status")
def get_backup_status():
    """Inspect daily backup scheduler state, retention policy, and pg_dump availability."""
    marker = BACKUP_DIR / ".last_auto_slot"
    last_slot = marker.read_text(encoding="utf-8").strip() if marker.exists() else None
    return {
        "autoBackupEnabled": _is_auto_backup_enabled(),
        "scheduleHoursNpt": _get_schedule_hours(),
        "retentionDays": _get_retention_days(),
        "backupDir": str(BACKUP_DIR),
        "pgDumpAvailable": bool(shutil.which("pg_dump")),
        "lastAutoBackupSlot": last_slot,
        "schedulerActive": bool(_scheduler_task and not _scheduler_task.done()),
    }


@router.get("/list")
@settings_backup_router.get("/list")
def list_backups():
    """Retrieve all available system snapshots and metadata."""
    files = get_backup_files()
    total_size_mb = sum(f["sizeMB"] for f in files)
    return {
        "success": True,
        "count": len(files),
        "totalStorageMB": round(total_size_mb, 2),
        "backups": files,
        "autoBackupEnabled": _is_auto_backup_enabled(),
        "scheduleHoursNpt": _get_schedule_hours(),
        "retentionDays": _get_retention_days(),
    }


@router.post("/create")
@settings_backup_router.post("/create")
def create_manual_backup(
    include_sql: bool = Query(False, description="Whether to also generate an uncompressed .sql archive"),
    db: Session = Depends(get_db),
):
    """Trigger an instant on-demand PostGIS database and uploads backup."""
    try:
        res = run_native_backup(include_sql=include_sql, trigger="manual", db=db)
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=504, detail="ब्याकअप प्रक्रिया समय सीमा समाप्त भयो (Backup timed out)")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"ब्याकअप असफल भयो: {str(e)[:400]}")

    latest = res.get("backup")
    _record_backup_audit(db, latest, "System Admin (Settings Manual Backup)")

    return {
        "success": True,
        "message": "डाटाबेस ब्याकअप सफलतापूर्वक सम्पन्न भयो!",
        "backup": latest,
        "logs": res.get("logs", ""),
    }


@router.get("/download/{filename}")
@settings_backup_router.get("/download/{filename}")
def download_backup_file(filename: str):
    """Securely download a backup file to the administrator's local machine."""
    if not re.match(r"^[a-zA-Z0-9_\-\.]+$", filename):
        raise HTTPException(status_code=400, detail="Invalid filename format")

    if not (filename.endswith(".dump") or filename.endswith(".sql") or filename.endswith(".zip") or filename.endswith(".json")):
        raise HTTPException(status_code=400, detail="Disallowed file extension")

    target_file = (BACKUP_DIR / filename).resolve()
    if not target_file.is_relative_to(BACKUP_DIR.resolve()):
        raise HTTPException(status_code=403, detail="Access denied")

    if not target_file.exists():
        raise HTTPException(status_code=404, detail="फाइल फेला परेन (Backup file not found)")

    return FileResponse(
        path=str(target_file),
        filename=filename,
        media_type="application/octet-stream",
    )
