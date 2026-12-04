from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional, Dict, Any
from datetime import datetime
import uuid

from core.database import get_db
from core.tenant import TenantContext, get_tenant_context
from models.fiscal_year import FiscalYear
from models.setting import SystemSetting
from models.user import User, UserRole
from api.routers.auth import require_roles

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
    tids = ctx.allowed_tenant_ids or [ctx.write_tenant_id]
    setting = db.query(SystemSetting).filter(
        SystemSetting.key == "active_fiscal_year",
        SystemSetting.tenant_id.in_(tids),
    ).first()
    if setting and setting.value:
        return str(setting.value).strip()
    curr = next((f for f in fys if f.is_current), fys[0] if fys else None)
    return curr.year_np if curr else None


def _set_tenant_active_fy_year(db: Session, ctx: TenantContext, year_np: str) -> None:
    eff_tid = ctx.write_tenant_id
    tids = list({k for k in ([eff_tid] + (ctx.allowed_tenant_ids or [])) if k})
    setting = db.query(SystemSetting).filter(
        SystemSetting.key == "active_fiscal_year",
        SystemSetting.tenant_id.in_(tids),
    ).first()
    if setting:
        setting.value = year_np
    else:
        db.add(SystemSetting(
            id=str(uuid.uuid4()),
            tenant_id=eff_tid,
            key="active_fiscal_year",
            value=year_np,
            description=f"Active fiscal year for {eff_tid}",
        ))
    db.commit()


def _serialize_fy_for_tenant(fy: FiscalYear, active_year_np: Optional[str]) -> Dict[str, Any]:
    d = fy.to_dict()
    if active_year_np:
        d["isCurrent"] = (fy.year_np == active_year_np)
    return d


@router.get("")
@router.get("/")
def get_fiscal_years(db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    fys = _visible_fiscal_years(db, ctx)
    active_np = _get_tenant_active_fy_year(db, ctx, fys)
    return [_serialize_fy_for_tenant(fy, active_np) for fy in fys]


@router.get("/current")
def get_current_fiscal_year(db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    fys = _visible_fiscal_years(db, ctx)
    active_np = _get_tenant_active_fy_year(db, ctx, fys)
    fy = next((f for f in fys if active_np and f.year_np == active_np), None)
    if not fy:
        fy = next((f for f in fys if f.is_current), fys[0] if fys else None)
    if not fy:
        raise HTTPException(status_code=404, detail="Current fiscal year not found")
    return _serialize_fy_for_tenant(fy, active_np or fy.year_np)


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
    current_user: User = Depends(require_roles(*FY_WRITE_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    year_target = str(payload.get("year") or payload.get("yearNp") or payload.get("yearEn") or payload.get("name") or "").strip()
    if not year_target:
        raise HTTPException(status_code=400, detail="Year is required in payload")

    fy = find_fiscal_year(year_target, db, ctx)
    if not fy:
        # Check global catalog before inserting to avoid unique yearNp conflict
        fy = db.query(FiscalYear).filter((FiscalYear.year_np == year_target) | (FiscalYear.year_en == year_target)).first()
    if not fy:
        fy = FiscalYear(
            id=uuid.uuid4(),
            tenant_id=ctx.write_tenant_id,
            year_np=year_target,
            year_en=payload.get("yearEn") or year_target,
            is_current=False,
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow(),
        )
        db.add(fy)
        db.commit()
        db.refresh(fy)

    _set_tenant_active_fy_year(db, ctx, fy.year_np)
    return {"success": True, "active": _serialize_fy_for_tenant(fy, fy.year_np)}


@router.post("/sync")
def sync_fiscal_years(
    payload: Dict[str, Any],
    current_user: User = Depends(require_roles(*FY_WRITE_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    items = payload.get("items") or payload.get("fiscalYears") or []
    active_year = str(payload.get("activeYear") or payload.get("activeFiscalYear") or "").strip()

    for item in items:
        name = str(item.get("name") or item.get("yearNp") or "").strip()
        if not name:
            continue
        is_curr = bool(item.get("isActive") or item.get("isCurrent") or (active_year and name == active_year))
        if is_curr and not active_year:
            active_year = name
        fy = db.query(FiscalYear).filter(FiscalYear.year_np == name).first()
        if not fy:
            new_fy = FiscalYear(
                id=uuid.uuid4(),
                tenant_id=ctx.write_tenant_id,
                year_np=name,
                year_en=item.get("yearEn") or item.get("code") or name,
                is_current=False,
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow()
            )
            db.add(new_fy)

    db.commit()
    if active_year:
        _set_tenant_active_fy_year(db, ctx, active_year)

    fys = _visible_fiscal_years(db, ctx)
    eff_active = _get_tenant_active_fy_year(db, ctx, fys)
    return {"success": True, "data": [_serialize_fy_for_tenant(f, eff_active) for f in fys]}


@router.post("")
@router.post("/")
def create_fiscal_year(
    payload: Dict[str, Any],
    current_user: User = Depends(require_roles(*FY_WRITE_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    year_np = str(payload.get("yearNp") or "").strip()
    year_en = str(payload.get("yearEn") or year_np).strip()
    existing = db.query(FiscalYear).filter((FiscalYear.year_np == year_np) | (FiscalYear.year_en == year_en)).first()
    if existing:
        if bool(payload.get("isCurrent", False)):
            _set_tenant_active_fy_year(db, ctx, existing.year_np)
        return _serialize_fy_for_tenant(existing, _get_tenant_active_fy_year(db, ctx, [existing]))

    fid = uuid.uuid4()
    is_curr = bool(payload.get("isCurrent", False))
    new_fy = FiscalYear(
        id=fid,
        tenant_id=ctx.write_tenant_id,
        year_np=year_np,
        year_en=year_en,
        is_current=False,
        approved_budget_npr=int(payload.get("approvedBudgetNpr", 0)),
        expenditure_so_far_npr=int(payload.get("expenditureSoFarNpr", 0)),
        remarks=payload.get("remarks"),
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow()
    )
    db.add(new_fy)
    db.commit()
    db.refresh(new_fy)
    if is_curr:
        _set_tenant_active_fy_year(db, ctx, new_fy.year_np)
    return _serialize_fy_for_tenant(new_fy, _get_tenant_active_fy_year(db, ctx, [new_fy]))


def find_fiscal_year(id_or_year: str, db: Session, ctx: Optional[TenantContext] = None) -> Optional[FiscalYear]:
    base_q = db.query(FiscalYear)
    if ctx and not ctx.is_all:
        tids = ctx.allowed_tenant_ids or [ctx.effective_tenant_id]
        base_q = base_q.filter((FiscalYear.tenant_id.in_(tids)) | (FiscalYear.tenant_id.is_(None)))
    try:
        tid = uuid.UUID(id_or_year)
        fy = base_q.filter(FiscalYear.id == tid).first()
        if fy: return fy
    except ValueError:
        pass

    return base_q.filter(
        (FiscalYear.year_np == id_or_year) |
        (FiscalYear.year_en == id_or_year)
    ).first()
