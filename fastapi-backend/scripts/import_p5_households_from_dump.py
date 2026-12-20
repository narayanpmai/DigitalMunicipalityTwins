"""Non-destructive extractor and importer for Panchpokhari households from a PostgreSQL custom (.dump) backup.

Reads `household_registries` rows belonging exclusively to `panchpokhari`
(`f07c2bcc-81ad-4e27-aeff-1a65f04e9f06` / `panchpokhari`) from a `pg_dump -Fc`
archive without touching any other municipality (e.g. Ramechhap) in the target DB.

Examples:
  # Preview counts from workspace dump without touching DB
  .\\venv\\Scripts\\python.exe scripts\\import_p5_households_from_dump.py --dry-run

  # Export standalone non-destructive PostgreSQL .sql file
  .\\venv\\Scripts\\python.exe scripts\\import_p5_households_from_dump.py --export-sql ..\\backups\\p5_households_only.sql

  # Import directly into configured DB (skips existing IDs, matrixHouseNo, qrToken)
  .\\venv\\Scripts\\python.exe scripts\\import_p5_households_from_dump.py --apply
"""

from __future__ import annotations

import argparse
import json
import os
import re
import socket
import struct
import sys
import zlib
from dataclasses import dataclass
from datetime import datetime
from decimal import Decimal
from typing import Any, Dict, List, Optional, Tuple

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO_ROOT = os.path.dirname(BASE_DIR)
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

PANCHPOKHARI_TENANT_ID = "f07c2bcc-81ad-4e27-aeff-1a65f04e9f06"
PANCHPOKHARI_TENANT_ALIASES = {PANCHPOKHARI_TENANT_ID, "panchpokhari"}
DEFAULT_DUMP_PATH = os.path.join(REPO_ROOT, "p5_municipal_db_20261218_133003.dump")

# Column types inside `household_registries` for SQL literal & ORM formatting
INT_COLS = {
    "storeys",
    "safeShelterDistanceMins",
    "disabilityCount",
    "socialSecurityCount",
    "foreignMigrantsCount",
    "wardNumber",
    "sequence",
    "riskScore",
}
BOOL_COLS = {"isAtRisk", "isRiverbankHouse", "submittedByPublic"}
DECIMAL_COLS = {"gpsLat", "gpsLon"}
JSON_COLS = {"familyMembers", "meta"}
DATETIME_COLS = {"verifiedAt", "createdAt", "updatedAt", "deletedAt"}


@dataclass
class DumpExtractResult:
    columns: List[str]
    rows: List[Dict[str, Optional[str]]]
    tenant_row: Optional[Dict[str, Optional[str]]]
    tenant_columns: List[str]


def _unescape_copy_field(raw_val: str) -> Optional[str]:
    """Decode one PostgreSQL COPY text field (`\\N` -> None, `\\t`/`\\n`/`\\\\` unescaped)."""
    if raw_val == r"\N":
        return None
    out: List[str] = []
    i = 0
    n = len(raw_val)
    escape_map = {
        "b": "\b",
        "f": "\f",
        "n": "\n",
        "r": "\r",
        "t": "\t",
        "v": "\v",
        "\\": "\\",
    }
    while i < n:
        ch = raw_val[i]
        if ch == "\\" and i + 1 < n:
            nxt = raw_val[i + 1]
            if nxt in escape_map:
                out.append(escape_map[nxt])
                i += 2
                continue
        out.append(ch)
        i += 1
    return "".join(out)


def _parse_copy_columns(copy_stmt: Optional[str]) -> List[str]:
    if not copy_stmt:
        return []
    m = re.search(r"\(([^)]+)\)\s+FROM\s+stdin", copy_stmt)
    if not m:
        return []
    return [col.strip().strip('"') for col in m.group(1).split(",")]


def extract_panchpokhari_from_pgdmp(dump_path: str) -> DumpExtractResult:
    """Parse `pg_dump -Fc` custom archive and extract Panchpokhari households & tenant record."""
    with open(dump_path, "rb") as f:
        if f.read(5) != b"PGDMP":
            raise ValueError(f"Unsupported dump format (expected PGDMP custom format): {dump_path}")

        vmaj, vmin, _vrev, int_size, off_size, _fmt = struct.unpack("6B", f.read(6))

        def read_int() -> int:
            b = f.read(1)
            if not b:
                raise EOFError("Unexpected EOF while reading integer from PGDMP")
            sign = b[0]
            val = int.from_bytes(f.read(int_size), "little")
            return -val if sign else val

        def read_str() -> Optional[str]:
            length = read_int()
            if length < 0:
                return None
            return f.read(length).decode("utf-8", errors="replace")

        def read_offset() -> Tuple[int, int]:
            flag = f.read(1)[0]
            val = int.from_bytes(f.read(off_size), "little")
            return flag, val

        if vmaj > 1 or vmin >= 15:
            raise ValueError(
                f"PGDMP v{vmaj}.{vmin} TOC layout is newer than v1.14; use pg_restore for this archive."
            )

        _comp_spec = read_int()
        for _ in range(7):
            read_int()  # timestamp fields
        _dbname = read_str()
        _srvver = read_str()
        _dumpver = read_str()
        toc_count = read_int()

        targets: Dict[str, Tuple[int, int, str]] = {}
        for _ in range(toc_count):
            dump_id = read_int()
            _had_dumper = read_int()
            _table_oid = read_str()
            _oid = read_str()
            tag = read_str()
            desc = read_str()
            _section = read_int()
            _defn = read_str()
            _drop_stmt = read_str()
            copy_stmt = read_str()
            _namespace = read_str()
            _tablespace = read_str()
            _tableam = read_str()
            _owner = read_str()
            _with_oids = read_str()
            while read_str() is not None:
                pass
            _data_state, offset = read_offset()
            if desc == "TABLE DATA" and tag in ("household_registries", "tenants"):
                targets[tag] = (dump_id, offset, copy_stmt or "")

        if "household_registries" not in targets:
            raise RuntimeError("`household_registries` TABLE DATA entry not found in archive")

        def read_table_lines(offset: int) -> List[str]:
            f.seek(offset)
            blk_type = f.read(1)[0]
            if blk_type != 1:
                raise RuntimeError(f"Expected BLK_DATA (1), got {blk_type}")
            _blk_dump_id = read_int()
            dec = zlib.decompressobj()
            buf = bytearray()
            while True:
                chunk_len = read_int()
                if chunk_len <= 0:
                    break
                buf.extend(dec.decompress(f.read(chunk_len)))
            buf.extend(dec.flush())
            text = buf.decode("utf-8", errors="replace")
            return [ln for ln in text.splitlines() if ln and ln != r"\."]

        hh_cols = _parse_copy_columns(targets["household_registries"][2])
        hh_lines = read_table_lines(targets["household_registries"][1])

        hh_rows: List[Dict[str, Optional[str]]] = []
        for idx, line in enumerate(hh_lines, start=1):
            parts = line.split("\t")
            if len(parts) != len(hh_cols):
                raise ValueError(
                    f"Malformed COPY line #{idx} in household_registries: expected {len(hh_cols)} cols, got {len(parts)}"
                )
            row = {col: _unescape_copy_field(val) for col, val in zip(hh_cols, parts)}
            tid = (row.get("tenant_id") or "").strip().lower()
            if tid in PANCHPOKHARI_TENANT_ALIASES and row.get("deletedAt") is None:
                hh_rows.append(row)

        tenant_cols: List[str] = []
        tenant_row: Optional[Dict[str, Optional[str]]] = None
        if "tenants" in targets:
            tenant_cols = _parse_copy_columns(targets["tenants"][2])
            for line in read_table_lines(targets["tenants"][1]):
                parts = line.split("\t")
                if len(parts) == len(tenant_cols):
                    trow = {col: _unescape_copy_field(val) for col, val in zip(tenant_cols, parts)}
                    if (trow.get("id") or "").strip().lower() == PANCHPOKHARI_TENANT_ID or (
                        trow.get("subdomain") or ""
                    ).strip().lower() == "panchpokhari":
                        tenant_row = trow
                        break

    return DumpExtractResult(
        columns=hh_cols,
        rows=hh_rows,
        tenant_row=tenant_row,
        tenant_columns=tenant_cols,
    )


def _sql_literal(col: str, val: Optional[str]) -> str:
    """Render a PostgreSQL-safe SQL literal for `household_registries` columns."""
    if val is None:
        return "NULL"
    if col in BOOL_COLS:
        return "TRUE" if val.lower() in ("t", "true", "1") else "FALSE"
    if col in INT_COLS:
        return str(int(val))
    if col in DECIMAL_COLS:
        return str(Decimal(val))
    escaped = val.replace("'", "''")
    if col in JSON_COLS:
        return f"'{escaped}'::json"
    if col in DATETIME_COLS:
        return f"'{escaped}'::timestamp"
    return f"'{escaped}'"


def _quote_ident(col: str) -> str:
    return f'"{col}"' if any(c.isupper() for c in col) else col


def export_non_destructive_sql(extracted: DumpExtractResult, output_path: str) -> None:
    """Write a standalone transactional PostgreSQL seed file that skips conflicting/existing rows."""
    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    col_sql = ", ".join(_quote_ident(c) for c in extracted.columns)

    with open(output_path, "w", encoding="utf-8", newline="\n") as out:
        out.write("-- Panchpokhari household_registries non-destructive import\n")
        out.write(f"-- Generated from PGDMP archive | Rows: {len(extracted.rows)}\n")
        out.write("-- Preserves all existing households and other municipalities (e.g. ramechhap)\n\n")
        out.write("BEGIN;\n\n")

        if extracted.tenant_row and extracted.tenant_columns:
            t_cols = ", ".join(_quote_ident(c) for c in extracted.tenant_columns)
            t_vals = ", ".join(
                _sql_literal(c, extracted.tenant_row.get(c))
                if c not in ("createdAt", "updatedAt")
                else (f"'{extracted.tenant_row[c]}'::timestamp" if extracted.tenant_row.get(c) else "NULL")
                for c in extracted.tenant_columns
            )
            out.write(
                f"INSERT INTO public.tenants ({t_cols})\n"
                f"VALUES ({t_vals})\n"
                f"ON CONFLICT (id) DO NOTHING;\n\n"
            )

        for row in extracted.rows:
            vals = ", ".join(_sql_literal(col, row.get(col)) for col in extracted.columns)
            id_lit = _sql_literal("id", row.get("id"))
            mtx_lit = _sql_literal("matrixHouseNo", row.get("matrixHouseNo"))
            qr_lit = _sql_literal("qrToken", row.get("qrToken"))
            qr_guard = (
                f" OR (e.\"qrToken\" IS NOT NULL AND e.\"qrToken\" = {qr_lit})"
                if row.get("qrToken") is not None
                else ""
            )
            out.write(
                f"INSERT INTO public.household_registries ({col_sql})\n"
                f"SELECT {vals}\n"
                f"WHERE NOT EXISTS (\n"
                f"  SELECT 1 FROM public.household_registries e\n"
                f"  WHERE e.id = {id_lit} OR e.\"matrixHouseNo\" = {mtx_lit}{qr_guard}\n"
                f");\n"
            )

        out.write("\nCOMMIT;\n")


def _parse_dt(val: Optional[str]) -> Optional[datetime]:
    if not val:
        return None
    for fmt in ("%Y-%m-%d %H:%M:%S.%f", "%Y-%m-%d %H:%M:%S", "%Y-%m-%dT%H:%M:%S.%f", "%Y-%m-%dT%H:%M:%S"):
        try:
            return datetime.strptime(val, fmt)
        except ValueError:
            continue
    return datetime.fromisoformat(val)


def _is_tcp_open(host: str, port: int, timeout: float = 0.2) -> bool:
    try:
        with socket.create_connection((host, port), timeout=timeout):
            return True
    except OSError:
        return False


def _configure_target_db_env(database_url: str = "", host: str = "", port: str = "") -> str:
    """Load `.env`, apply overrides, and auto-fallback from Docker hostname `db` on Windows."""
    from dotenv import load_dotenv

    env_file = os.path.join(BASE_DIR, ".env")
    if os.path.exists(env_file):
        load_dotenv(env_file)

    if database_url:
        os.environ["DATABASE_URL"] = database_url
    if host:
        os.environ["DB_HOST"] = host
    if port:
        os.environ["DB_PORT"] = str(port)

    db_url = os.environ.get("DATABASE_URL", "")
    if not db_url and os.environ.get("DB_HOST", "db") == "db" and not os.path.exists("/.dockerenv"):
        # Native host (outside Docker): check Docker-exposed 5433 first, then native 5432
        os.environ["DB_HOST"] = "127.0.0.1"
        if "DB_PORT" not in os.environ:
            if _is_tcp_open("127.0.0.1", 5433):
                os.environ["DB_PORT"] = "5433"
            elif _is_tcp_open("127.0.0.1", 5432):
                os.environ["DB_PORT"] = "5432"
            else:
                os.environ["DB_PORT"] = "5433"

    from core.config import get_settings

    get_settings.cache_clear()
    settings = get_settings()
    return settings.get_database_url


def apply_to_database(
    extracted: DumpExtractResult,
    batch_size: int = 500,
    database_url: str = "",
    host: str = "",
    port: str = "",
) -> Dict[str, int]:
    """Insert missing Panchpokhari households into the configured SQLAlchemy database."""
    target_url = _configure_target_db_env(database_url=database_url, host=host, port=port)

    import core.database as dbmod
    from sqlalchemy.exc import OperationalError
    from models.demographics import Household
    from models.tenant import Tenant

    # Refresh engine only when caller overrides URL/host/port or target differs from current engine
    import urllib.parse
    current_url = urllib.parse.unquote(dbmod.engine.url.render_as_string(hide_password=False))
    norm_target = urllib.parse.unquote(target_url)
    is_same_memory = current_url == "sqlite:///:memory:" and norm_target == "sqlite:///:memory:"
    if not is_same_memory and (database_url or host or port or current_url != norm_target):
        dbmod.engine.dispose()
        dbmod.engine = dbmod.create_configured_engine(target_url)
        dbmod.SessionLocal.configure(bind=dbmod.engine)

    db = dbmod.SessionLocal()
    inserted = 0
    skipped = 0
    try:
        if extracted.tenant_row:
            existing_tenant = (
                db.query(Tenant)
                .filter((Tenant.id == PANCHPOKHARI_TENANT_ID) | (Tenant.subdomain == "panchpokhari"))
                .first()
            )
            if not existing_tenant:
                db.add(
                    Tenant(
                        id=extracted.tenant_row.get("id") or PANCHPOKHARI_TENANT_ID,
                        subdomain=extracted.tenant_row.get("subdomain") or "panchpokhari",
                        name_np=extracted.tenant_row.get("nameNp") or "पाँचपोखरी थाङपाल गाउँपालिका",
                        name_en=extracted.tenant_row.get("nameEn") or "Panchpokhari Thangpal Rural Municipality",
                        logo_url=extracted.tenant_row.get("logoUrl"),
                        status=extracted.tenant_row.get("status") or "active",
                    )
                )
                db.commit()

        existing_ids = {r[0] for r in db.query(Household.id).all() if r[0]}
        existing_matrix = {r[0] for r in db.query(Household.matrix_house_no).all() if r[0]}
        existing_qr = {r[0] for r in db.query(Household.qr_token).all() if r[0]}

        pending_objs: List[Household] = []
        for row in extracted.rows:
            rid = row.get("id")
            mtx = row.get("matrixHouseNo")
            qr = row.get("qrToken")
            if (rid and rid in existing_ids) or (mtx and mtx in existing_matrix) or (qr and qr in existing_qr):
                skipped += 1
                continue

            hh = Household(
                id=rid,
                tenant_id=row.get("tenant_id") or PANCHPOKHARI_TENANT_ID,
                matrix_house_no=mtx,
                legacy_house_no=row.get("legacyHouseNo"),
                former_vdc=row.get("formerVdc"),
                citizenship_no=row.get("citizenshipNo"),
                ethnicity=row.get("ethnicity"),
                storeys=int(row["storeys"]) if row.get("storeys") is not None else None,
                toilet_type=row.get("toiletType"),
                cooking_fuel=row.get("cookingFuel"),
                cadastral_parcel_no=row.get("cadastralParcelNo"),
                land_ownership=row.get("landOwnership"),
                building_permit_status=row.get("buildingPermitStatus"),
                reconstruction_status=row.get("reconstructionStatus"),
                water_purification=row.get("waterPurification"),
                safe_shelter_distance_mins=(
                    int(row["safeShelterDistanceMins"]) if row.get("safeShelterDistanceMins") is not None else None
                ),
                disability_count=int(row["disabilityCount"]) if row.get("disabilityCount") is not None else 0,
                disability_card_type=row.get("disabilityCardType"),
                social_security_count=(
                    int(row["socialSecurityCount"]) if row.get("socialSecurityCount") is not None else 0
                ),
                foreign_migrants_count=(
                    int(row["foreignMigrantsCount"]) if row.get("foreignMigrantsCount") is not None else 0
                ),
                ward_number=int(row["wardNumber"]) if row.get("wardNumber") is not None else 1,
                sequence=int(row["sequence"]) if row.get("sequence") is not None else 1,
                household_name=row.get("householdName") or "",
                contact_phone=row.get("contactPhone"),
                head_gender=row.get("headGender") or "female",
                family_members=json.loads(row["familyMembers"]) if row.get("familyMembers") else [],
                gps_lat=Decimal(row["gpsLat"]) if row.get("gpsLat") is not None else None,
                gps_lon=Decimal(row["gpsLon"]) if row.get("gpsLon") is not None else None,
                tole=row.get("tole"),
                address=row.get("address") or "पाँचपोखरी थाङपाल गाउँपालिका",
                house_type=row.get("houseType") or "semi-permanent",
                drinking_water_source=row.get("drinkingWaterSource") or "धाराको पानी (Piped Water)",
                is_at_risk=(row.get("isAtRisk") or "f").lower() in ("t", "true", "1"),
                is_riverbank_house=(row.get("isRiverbankHouse") or "f").lower() in ("t", "true", "1"),
                risk_score=int(row["riskScore"]) if row.get("riskScore") is not None else 1,
                risk_level=row.get("riskLevel") or "low",
                risk_details=row.get("riskDetails"),
                qr_token=qr,
                verification_status=row.get("verificationStatus") or "approved",
                verification_remarks=row.get("verificationRemarks"),
                verified_at=_parse_dt(row.get("verifiedAt")),
                submitted_by_public=(row.get("submittedByPublic") or "f").lower() in ("t", "true", "1"),
                meta_data=json.loads(row["meta"]) if row.get("meta") else None,
                created_at=_parse_dt(row.get("createdAt")) or datetime.utcnow(),
                updated_at=_parse_dt(row.get("updatedAt")) or datetime.utcnow(),
                deleted_at=_parse_dt(row.get("deletedAt")),
            )
            pending_objs.append(hh)
            if rid:
                existing_ids.add(rid)
            if mtx:
                existing_matrix.add(mtx)
            if qr:
                existing_qr.add(qr)

            if len(pending_objs) >= batch_size:
                db.bulk_save_objects(pending_objs)
                db.commit()
                inserted += len(pending_objs)
                pending_objs.clear()

        if pending_objs:
            db.bulk_save_objects(pending_objs)
            db.commit()
            inserted += len(pending_objs)

        return {"inserted": inserted, "skipped": skipped, "total": len(extracted.rows)}
    except OperationalError as exc:
        redacted = target_url.split("@")[-1] if "@" in target_url else target_url
        raise ConnectionError(
            f"डेटाबेस ({redacted}) सँग जडान हुन सकेन: {exc.orig}\n"
            f"कृपया पहिले PostgreSQL / Docker (p5_postgres) चालू गर्नुहोस्, वा `--database-url` / `fastapi-backend/.env` जाँच गर्नुहोस्।"
        ) from exc
    finally:
        db.close()


def main() -> int:
    parser = argparse.ArgumentParser(description="Safely import Panchpokhari households from PGDMP dump.")
    parser.add_argument("--dump", default=DEFAULT_DUMP_PATH, help="Path to p5_municipal_db_*.dump file")
    parser.add_argument("--export-sql", default="", help="Write non-destructive PostgreSQL .sql file to this path")
    parser.add_argument("--apply", action="store_true", help="Apply insert into DB configured in fastapi-backend/.env")
    parser.add_argument("--database-url", default="", help="Explicit SQLAlchemy database URL override")
    parser.add_argument("--host", default="", help="Override DB host (e.g. 127.0.0.1)")
    parser.add_argument("--port", default="", help="Override DB port (e.g. 5433 or 5432)")
    parser.add_argument("--dry-run", action="store_true", help="Inspect dump counts only (default if neither --export-sql nor --apply is set)")
    args = parser.parse_args()

    if not os.path.exists(args.dump):
        print(f"[ERROR] Dump file not found: {args.dump}", file=sys.stderr)
        return 1

    extracted = extract_panchpokhari_from_pgdmp(args.dump)
    with_gps = sum(1 for r in extracted.rows if r.get("gpsLat") is not None and r.get("gpsLon") is not None)
    print(f"Extracted Panchpokhari households: {len(extracted.rows)} (with GPS: {with_gps}, without GPS: {len(extracted.rows) - with_gps})")

    if args.export_sql:
        export_non_destructive_sql(extracted, args.export_sql)
        print(f"Exported standalone SQL seed: {os.path.abspath(args.export_sql)}")

    if args.apply:
        try:
            res = apply_to_database(
                extracted,
                database_url=args.database_url,
                host=args.host,
                port=args.port,
            )
            print(f"Applied to database: inserted={res['inserted']}, skipped_existing={res['skipped']}, extracted={res['total']}")
        except ConnectionError as err:
            print(f"\n[ERROR] {err}", file=sys.stderr)
            return 2
    elif not args.export_sql:
        print("Dry-run complete. Use --export-sql <path> and/or --apply to import.")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
