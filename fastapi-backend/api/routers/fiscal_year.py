from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional, Dict, Any
from datetime import datetime
import json
import logging
import uuid

logger = logging.getLogger(__name__)

from core.database import get_db
from core.fiscal_year import (
    ensure_fiscal_year_record,
    get_tenant_active_fiscal_year,
    normalize_nepali_fy,
    set_tenant_active_fiscal_year,
)
from core.tenant import TenantContext, get_tenant_context
from models.fiscal_year import FiscalYear
from models.setting import SystemSetting
from models.user import User, UserRole
from core.permissions import require_tenant_roles

FY_WRITE_ROLES = (UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.CAO, UserRole.IT_ADMIN, UserRole.ACCOUNTANT)

router = APIRouter(
    prefix="/api/v1/fiscal-years",
    tags=["Fiscal Years (आर्थिक वर्षहरू)"]
)


def _visible_fiscal_years(db: Session, ctx: TenantContext) -> List[FiscalYear]:
    """Shared Nepal FY catalog (tenant_id IS NULL) plus tenant-specific custom FYs."""
    q = db.query(FiscalYear)
    if not ctx.is_all:
        tids = ctx.allowed_tenant_ids or [ctx.effective_tenant_id]
        q = q.filter((FiscalYear.tenant_id.in_(tids)) | (FiscalYear.tenant_id.is_(None)))
    return q.order_by(desc(FiscalYear.year_np)).all()


def _get_tenant_active_fy_year(db: Session, ctx: TenantContext, fys: List[FiscalYear]) -> Optional[str]:
    return get_tenant_active_fiscal_year(db, ctx, fys)


def _set_tenant_active_fy_year(db: Session, ctx: TenantContext, year_np: str) -> None:
    set_tenant_active_fiscal_year(db, ctx, year_np, commit=True)


def _serialize_fy_for_tenant(fy: FiscalYear, active_year_np: Optional[str], date_meta: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    d = fy.to_dict()
    if active_year_np:
        d["isCurrent"] = (normalize_nepali_fy(fy.year_np) == normalize_nepali_fy(active_year_np))
    if date_meta:
        d["startDateBs"] = d.get("startDateBs") or date_meta.get("startBs")
        d["endDateBs"] = d.get("endDateBs") or date_meta.get("endBs")
        d["startDateAd"] = d.get("startDateAd") or date_meta.get("startAd")
        d["endDateAd"] = d.get("endDateAd") or date_meta.get("endAd")
    return d


def _load_tenant_fy_date_meta(db: Session, ctx: TenantContext) -> Dict[str, Dict[str, Any]]:
    tids = [k for k in ([ctx.effective_tenant_id] + (ctx.allowed_tenant_ids or [])) if k and k not in ("all", "*")]
    row = None
    if tids:
        row = (
            db.query(SystemSetting)
            .filter(SystemSetting.key == "fiscal_years_list", SystemSetting.tenant_id.in_(tids))
            .first()
        )
    if not row:
        row = (
            db.query(SystemSetting)
            .filter(SystemSetting.key == "fiscal_years_list", SystemSetting.tenant_id.is_(None))
            .first()
        )
    meta: Dict[str, Dict[str, Any]] = {}
    if row and row.value:
        try:
            parsed = json.loads(row.value)
            if isinstance(parsed, list):
                for item in parsed:
                    if isinstance(item, dict):
                        k = normalize_nepali_fy(item.get("name") or item.get("yearNp"))
                        if k:
                            meta[k] = item
        except Exception as exc:
            logger.warning("Failed to parse fiscal_years_meta JSON setting: %s", exc)
    return meta


@router.get("")
@router.get("/")
def get_fiscal_years(db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    fys = _visible_fiscal_years(db, ctx)
    active_np = _get_tenant_active_fy_year(db, ctx, fys)
    meta = _load_tenant_fy_date_meta(db, ctx)
    seen: set[str] = set()
    out: List[Dict[str, Any]] = []
    for fy in fys:
        canon = normalize_nepali_fy(fy.year_np)
        if not canon or canon in seen:
            continue
        seen.add(canon)
        out.append(_serialize_fy_for_tenant(fy, active_np, meta.get(canon)))
    return out


@router.get("/current")
def get_current_fiscal_year(db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    fys = _visible_fiscal_years(db, ctx)
    active_np = _get_tenant_active_fy_year(db, ctx, fys)
    fy = next((f for f in fys if active_np and normalize_nepali_fy(f.year_np) == active_np), None)
    if not fy:
        fy = next((f for f in fys if f.is_current), fys[0] if fys else None)
    if not fy:
        raise HTTPException(status_code=404, detail="Current fiscal year not found")
    meta = _load_tenant_fy_date_meta(db, ctx)
    return _serialize_fy_for_tenant(fy, active_np or fy.year_np, meta.get(normalize_nepali_fy(fy.year_np)))


@router.get("/{id_or_year}")
def get_fiscal_year(id_or_year: str, db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    fy = find_fiscal_year(id_or_year, db, ctx)
    if not fy:
        raise HTTPException(status_code=404, detail="Fiscal year not found")
    fys = _visible_fiscal_years(db, ctx)
    active_np = _get_tenant_active_fy_year(db, ctx, fys)
    return _serialize_fy_for_tenant(fy, active_np)


@router.post("/activate")
@router.put("/activate")
def activate_fiscal_year(
    payload: Dict[str, Any],
    current_user: User = Depends(require_tenant_roles(*FY_WRITE_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    year_target = normalize_nepali_fy(
        str(payload.get("year") or payload.get("yearNp") or payload.get("yearEn") or payload.get("name") or "").strip()
    )
    if not year_target:
        raise HTTPException(status_code=400, detail="Year is required in payload")

    eff_year = set_tenant_active_fiscal_year(db, ctx, year_target, commit=True)
    fy = find_fiscal_year(eff_year, db, ctx)
    if not fy:
        fy = ensure_fiscal_year_record(db, ctx, eff_year)
        db.commit()
    return {"success": True, "active": _serialize_fy_for_tenant(fy, eff_year)}


@router.post("/sync")
def sync_fiscal_years(
    payload: Dict[str, Any],
    current_user: User = Depends(require_tenant_roles(*FY_WRITE_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    items = payload.get("items") or payload.get("fiscalYears") or []
    active_year = normalize_nepali_fy(str(payload.get("activeYear") or payload.get("activeFiscalYear") or "").strip())

    for item in items:
        raw_name = str(item.get("name") or item.get("yearNp") or "").strip()
        name = normalize_nepali_fy(raw_name)
        if not name:
            continue
        is_curr = bool(item.get("isActive") or item.get("isCurrent") or (active_year and name == active_year))
        if is_curr and not active_year:
            active_year = name
        ensure_fiscal_year_record(db, ctx, name, year_en=item.get("yearEn") or item.get("code"))

    db.commit()
    if active_year:
        set_tenant_active_fiscal_year(db, ctx, active_year, commit=True)

    fys = _visible_fiscal_years(db, ctx)
    eff_active = _get_tenant_active_fy_year(db, ctx, fys)
    meta = _load_tenant_fy_date_meta(db, ctx)
    seen: set[str] = set()
    out: List[Dict[str, Any]] = []
    for f in fys:
        canon = normalize_nepali_fy(f.year_np)
        if not canon or canon in seen:
            continue
        seen.add(canon)
        out.append(_serialize_fy_for_tenant(f, eff_active, meta.get(canon)))
    return {"success": True, "data": out}


@router.post("")
@router.post("/")
def create_fiscal_year(
    payload: Dict[str, Any],
    current_user: User = Depends(require_tenant_roles(*FY_WRITE_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    year_np = normalize_nepali_fy(str(payload.get("yearNp") or payload.get("name") or "").strip())
    if not year_np:
        raise HTTPException(status_code=400, detail="yearNp is required")
    year_en = str(payload.get("yearEn") or "").strip() or None
    is_curr = bool(payload.get("isCurrent", False))
    fy = ensure_fiscal_year_record(db, ctx, year_np, year_en=year_en)
    if payload.get("approvedBudgetNpr") is not None:
        fy.approved_budget_npr = int(payload.get("approvedBudgetNpr") or 0)
    if payload.get("expenditureSoFarNpr") is not None:
        fy.expenditure_so_far_npr = int(payload.get("expenditureSoFarNpr") or 0)
    if payload.get("remarks") is not None:
        fy.remarks = payload.get("remarks")
    db.commit()
    db.refresh(fy)
    if is_curr:
        set_tenant_active_fiscal_year(db, ctx, fy.year_np, commit=True)
    return _serialize_fy_for_tenant(fy, _get_tenant_active_fy_year(db, ctx, [fy]))


def find_fiscal_year(id_or_year: str, db: Session, ctx: Optional[TenantContext] = None) -> Optional[FiscalYear]:
    base_q = db.query(FiscalYear)
    if ctx and not ctx.is_all:
        tids = ctx.allowed_tenant_ids or [ctx.effective_tenant_id]
        base_q = base_q.filter((FiscalYear.tenant_id.in_(tids)) | (FiscalYear.tenant_id.is_(None)))
    try:
        tid = uuid.UUID(id_or_year)
        fy = base_q.filter(FiscalYear.id == tid).first()
        if fy:
            return fy
    except ValueError:
        pass

    canon = normalize_nepali_fy(id_or_year)
    return base_q.filter(
        (FiscalYear.year_np == id_or_year)
        | (FiscalYear.year_np == canon)
        | (FiscalYear.year_en == id_or_year)
    ).first()
