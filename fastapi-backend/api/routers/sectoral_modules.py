"""Tenant-isolated, RBAC-protected PostgreSQL CRUD API for sectoral modules (Roads, WASH, Environment, Social Audit, CFLG/Sports, Market Inspection, Legal Repository, Meetings)."""
from datetime import datetime
from typing import Any, Dict, Optional
import uuid

from fastapi import APIRouter, Body, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from core.database import get_db
from core.permissions import require_staff_access
from core.tenant import TenantContext, get_tenant_context
from models.sectoral_module import SectoralModuleRecord
from models.user import User

router = APIRouter(
    prefix="/api/v1/sectoral-modules",
    tags=["Sectoral Modules (Live PostgreSQL Registries)"],
)

ALLOWED_MODULES = {
    "roads": {"road", "bridge"},
    "wash": {"scheme", "quality_test"},
    "environment": {"mining_site", "forest"},
    "social_audit": {"audit", "hearing"},
    "cflg_sports": {"facility", "indicator"},
    "market_inspection": {"inspection"},
    "legal_repository": {"document"},
    "meetings": {"meeting"},
}


def _validate_keys(module_key: str, record_type: str) -> None:
    if module_key not in ALLOWED_MODULES:
        raise HTTPException(status_code=400, detail=f"अमान्य मोड्युल: {module_key}")
    if record_type not in ALLOWED_MODULES[module_key]:
        raise HTTPException(status_code=400, detail=f"अमान्य अभिलेख प्रकार: {record_type}")


def _extract_meta(data: Dict[str, Any]):
    ward_raw = data.get("ward") or data.get("wardNumber") or data.get("wardNo")
    ward_num: Optional[int] = None
    if ward_raw is not None:
        try:
            ward_num = int(str(ward_raw).strip())
        except ValueError:
            ward_num = None
    title = (
        data.get("title")
        or data.get("name")
        or data.get("roadName")
        or data.get("siteName")
        or data.get("projectName")
        or data.get("shopName")
        or data.get("schemeName")
        or data.get("topic")
        or ""
    )
    fy = data.get("fiscalYear") or data.get("fiscal_year")
    st = data.get("status") or data.get("condition") or data.get("actionTaken") or data.get("resultStatus")
    return ward_num, (str(fy) if fy else None), str(title)[:500], (str(st)[:60] if st else None)


@router.get("/{module_key}/{record_type}")
def list_sectoral_records(
    module_key: str,
    record_type: str,
    ward: Optional[int] = Query(None),
    fiscalYear: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Public/staff tenant-scoped list of sectoral module records."""
    _validate_keys(module_key, record_type)
    q = (
        ctx.filter_query(db.query(SectoralModuleRecord), SectoralModuleRecord)
        .filter(
            SectoralModuleRecord.module_key == module_key,
            SectoralModuleRecord.record_type == record_type,
            SectoralModuleRecord.deleted_at.is_(None),
        )
    )
    if ward is not None and ward > 0:
        q = q.filter(SectoralModuleRecord.ward_number == ward)
    if fiscalYear and fiscalYear != "all":
        q = q.filter(SectoralModuleRecord.fiscal_year == fiscalYear)
    rows = q.order_by(SectoralModuleRecord.created_at.desc()).all()
    items = [r.to_item_dict() for r in rows]
    if search and search.strip():
        s = search.strip().lower()
        items = [i for i in items if s in str(i).lower()]
    return items


@router.post(
    "/{module_key}/{record_type}",
    status_code=status.HTTP_201_CREATED,
)
def create_sectoral_record(
    module_key: str,
    record_type: str,
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    """Create a new sectoral record persisted to PostgreSQL for the active tenant."""
    _validate_keys(module_key, record_type)
    clean_payload = {k: v for k, v in payload.items() if k != "id"}
    ward_num, fy, title, st = _extract_meta(clean_payload)
    row = SectoralModuleRecord(
        id=str(uuid.uuid4()),
        tenant_id=ctx.write_tenant_id,
        module_key=module_key,
        record_type=record_type,
        ward_number=ward_num,
        fiscal_year=fy,
        title=title,
        status=st,
        payload=clean_payload,
        created_by=getattr(current_user, "full_name", None) or getattr(current_user, "email", None) or str(current_user.id),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row.to_item_dict()


@router.put("/{module_key}/{record_type}/{record_id}")
def update_sectoral_record(
    module_key: str,
    record_type: str,
    record_id: str,
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    """Update an existing sectoral record within the active tenant."""
    _validate_keys(module_key, record_type)
    row = (
        ctx.filter_query(db.query(SectoralModuleRecord), SectoralModuleRecord)
        .filter(
            SectoralModuleRecord.id == record_id,
            SectoralModuleRecord.module_key == module_key,
            SectoralModuleRecord.record_type == record_type,
            SectoralModuleRecord.deleted_at.is_(None),
        )
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="अभिलेख फेला परेन।")
    merged = dict(row.payload or {})
    for k, v in payload.items():
        if k not in ("id", "moduleKey", "recordType", "createdAt", "updatedAt"):
            merged[k] = v
    ward_num, fy, title, st = _extract_meta(merged)
    row.payload = merged
    row.ward_number = ward_num
    row.fiscal_year = fy
    row.title = title
    row.status = st
    row.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(row)
    return row.to_item_dict()


@router.delete("/{module_key}/{record_type}/{record_id}")
def delete_sectoral_record(
    module_key: str,
    record_type: str,
    record_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    """Soft-delete a sectoral record within the active tenant."""
    _validate_keys(module_key, record_type)
    row = (
        ctx.filter_query(db.query(SectoralModuleRecord), SectoralModuleRecord)
        .filter(
            SectoralModuleRecord.id == record_id,
            SectoralModuleRecord.module_key == module_key,
            SectoralModuleRecord.record_type == record_type,
            SectoralModuleRecord.deleted_at.is_(None),
        )
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="अभिलेख फेला परेन।")
    row.deleted_at = datetime.utcnow()
    db.commit()
    return {"success": True, "id": record_id}
