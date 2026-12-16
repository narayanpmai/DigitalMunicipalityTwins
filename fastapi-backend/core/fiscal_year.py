"""
Canonical Fiscal Year Single Source of Truth (SSOT) for Multi-Tenant Municipalities.

Resolution Precedence for Active Fiscal Year (`get_tenant_active_fiscal_year`):
  1. Tenant-specific `SystemSetting(key="active_fiscal_year")` (explicit subdomain first, then aliases)
  2. Tenant/Global `FiscalYear` row marked `is_current=True`
  3. Global `SystemSetting(key="active_fiscal_year", tenant_id=None)`
  4. Latest `FiscalYear` row in DB ordered descending
"""
from __future__ import annotations

from datetime import datetime
import json
import logging
import re
from typing import Any, Dict, List, Optional
import uuid

logger = logging.getLogger(__name__)

from sqlalchemy import desc
from sqlalchemy.orm import Session

from core.tenant import DEFAULT_PUBLIC_TENANT, TenantContext
from models.fiscal_year import FiscalYear
from models.setting import SystemSetting

_NEP_TO_ENG = str.maketrans("०१२३४५६७८९", "0123456789")
_ENG_TO_NEP = str.maketrans("0123456789", "०१२३४५६७८९")
_FY_RE = re.compile(r"([०-९0-9]{4})\s*[-/]\s*([०-९0-9]{2,3})")


def normalize_nepali_fy(raw_fy: Optional[str]) -> str:
    """Normalizes '२०८३/८४', '2083/084', or '2083/84' into canonical '२०८३/०८४'."""
    if not raw_fy:
        return ""
    text = str(raw_fy).strip()
    m = _FY_RE.search(text)
    if not m:
        return text
    y1 = m.group(1).translate(_NEP_TO_ENG)
    y2 = m.group(2).translate(_NEP_TO_ENG)
    if len(y2) == 2:
        y2 = f"0{y2}"
    return f"{y1}/{y2}".translate(_ENG_TO_NEP)


def fy_to_english_code(raw_fy: Optional[str]) -> str:
    """Converts '२०८३/०८४' to ASCII '2083/084'."""
    return normalize_nepali_fy(raw_fy).translate(_NEP_TO_ENG)


def get_tenant_active_fy_start_year(db: Session, ctx: Optional[TenantContext] = None) -> str:
    """Returns 4-digit ASCII starting BS year (e.g. '2083') for reference/receipt codes."""
    en = fy_to_english_code(get_tenant_active_fiscal_year(db, ctx))
    m = re.search(r"(\d{4})", en)
    return m.group(1) if m else "2083"


def _visible_fiscal_years_query(db: Session, ctx: Optional[TenantContext]):
    q = db.query(FiscalYear)
    if ctx and not ctx.is_all:
        tids = ctx.allowed_tenant_ids or [ctx.effective_tenant_id]
        q = q.filter((FiscalYear.tenant_id.in_(tids)) | (FiscalYear.tenant_id.is_(None)))
    return q


def _tenant_candidate_ids(ctx: Optional[TenantContext]) -> List[str]:
    if not ctx:
        return [DEFAULT_PUBLIC_TENANT]
    eff = ctx.effective_tenant_id
    allowed = list(ctx.allowed_tenant_ids or [])
    ordered: List[str] = []
    if eff and eff not in ("all", "*"):
        ordered.append(eff)
    for tid in allowed:
        if tid and tid not in ordered and tid not in ("all", "*"):
            ordered.append(tid)
    return ordered or [DEFAULT_PUBLIC_TENANT]


def get_tenant_active_fiscal_year(
    db: Session,
    ctx: Optional[TenantContext] = None,
    fys: Optional[List[FiscalYear]] = None,
) -> str:
    """Returns canonical active Nepali fiscal year for the given tenant context."""
    tids = _tenant_candidate_ids(ctx)
    rows = (
        db.query(SystemSetting)
        .filter(
            SystemSetting.key == "active_fiscal_year",
            SystemSetting.tenant_id.in_(tids),
        )
        .all()
    )
    if rows:
        rank = {tid: idx for idx, tid in enumerate(tids)}
        rows.sort(key=lambda r: rank.get(r.tenant_id or "", 999))
        for row in rows:
            if row.value and str(row.value).strip():
                return normalize_nepali_fy(str(row.value))

    fy_list = fys if fys is not None else _visible_fiscal_years_query(db, ctx).order_by(desc(FiscalYear.year_np)).all()

    # Check tenant-specific FiscalYear.is_current first, then global is_current
    tenant_curr = next((f for f in fy_list if f.is_current and f.tenant_id in tids), None)
    if tenant_curr and tenant_curr.year_np:
        return normalize_nepali_fy(tenant_curr.year_np)

    global_setting = (
        db.query(SystemSetting)
        .filter(SystemSetting.key == "active_fiscal_year", SystemSetting.tenant_id.is_(None))
        .first()
    )
    if global_setting and global_setting.value and str(global_setting.value).strip():
        return normalize_nepali_fy(str(global_setting.value))

    global_curr = next((f for f in fy_list if f.is_current), None)
    if global_curr and global_curr.year_np:
        return normalize_nepali_fy(global_curr.year_np)

    if fy_list and fy_list[0].year_np:
        return normalize_nepali_fy(fy_list[0].year_np)

    return "२०८३/०८४"


def ensure_fiscal_year_record(
    db: Session,
    ctx: TenantContext,
    year_raw: str,
    year_en: Optional[str] = None,
) -> FiscalYear:
    """Finds or creates a canonical FiscalYear record without creating English/Nepali duplicates."""
    year_np = normalize_nepali_fy(year_raw)
    en_code = (year_en or fy_to_english_code(year_np)).strip()

    fy = (
        _visible_fiscal_years_query(db, ctx)
        .filter((FiscalYear.year_np == year_np) | (FiscalYear.year_np == year_raw.strip()) | (FiscalYear.year_en == en_code))
        .first()
    )
    if not fy:
        fy = (
            db.query(FiscalYear)
            .filter((FiscalYear.year_np == year_np) | (FiscalYear.year_en == en_code))
            .first()
        )
    if fy:
        return fy

    fy = FiscalYear(
        id=uuid.uuid4(),
        tenant_id=ctx.write_tenant_id,
        year_np=year_np,
        year_en=en_code,
        is_current=False,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    db.add(fy)
    db.flush()
    return fy


def set_tenant_active_fiscal_year(
    db: Session,
    ctx: TenantContext,
    year_raw: str,
    commit: bool = True,
) -> str:
    """Sets active_fiscal_year consistently in SystemSetting and syncs fiscal_years_list + FiscalYear."""
    year_np = normalize_nepali_fy(year_raw)
    if not year_np:
        return get_tenant_active_fiscal_year(db, ctx)

    ensure_fiscal_year_record(db, ctx, year_np)

    eff_tid = ctx.write_tenant_id
    tids = list({k for k in ([eff_tid] + (ctx.allowed_tenant_ids or [])) if k and k not in ("all", "*")})

    setting = (
        db.query(SystemSetting)
        .filter(SystemSetting.key == "active_fiscal_year", SystemSetting.tenant_id == eff_tid)
        .first()
    )
    if not setting and tids:
        setting = (
            db.query(SystemSetting)
            .filter(SystemSetting.key == "active_fiscal_year", SystemSetting.tenant_id.in_(tids))
            .first()
        )

    if setting:
        setting.value = year_np
        setting.tenant_id = eff_tid
    else:
        db.add(
            SystemSetting(
                id=str(uuid.uuid4()),
                tenant_id=eff_tid,
                key="active_fiscal_year",
                value=year_np,
                description=f"Active fiscal year for {eff_tid}",
            )
        )

    # Keep `fiscal_years_list` setting in sync if this tenant stores one
    list_setting = (
        db.query(SystemSetting)
        .filter(SystemSetting.key == "fiscal_years_list", SystemSetting.tenant_id == eff_tid)
        .first()
    )
    if list_setting and list_setting.value:
        try:
            parsed = json.loads(list_setting.value)
            if isinstance(parsed, list):
                found = False
                updated: List[Dict[str, Any]] = []
                for item in parsed:
                    if not isinstance(item, dict):
                        continue
                    item_name = normalize_nepali_fy(item.get("name") or item.get("yearNp"))
                    is_match = item_name == year_np
                    if is_match:
                        found = True
                    updated.append({**item, "name": item_name or item.get("name"), "isActive": is_match})
                if not found:
                    updated.insert(0, {"name": year_np, "isActive": True})
                list_setting.value = json.dumps(updated, ensure_ascii=False)
        except Exception as exc:
            logger.warning("Failed to update fiscal_years_meta JSON for active FY %s: %s", year_np, exc)

    # For default public tenant / central admin context, also align global/shared is_current flags
    if eff_tid == DEFAULT_PUBLIC_TENANT or ctx.is_all:
        global_rows = db.query(FiscalYear).filter(FiscalYear.tenant_id.is_(None)).all()
        for row in global_rows:
            row.is_current = normalize_nepali_fy(row.year_np) == year_np
        global_setting = (
            db.query(SystemSetting)
            .filter(SystemSetting.key == "active_fiscal_year", SystemSetting.tenant_id.is_(None))
            .first()
        )
        if global_setting:
            global_setting.value = year_np

    if commit:
        db.commit()
    return year_np
