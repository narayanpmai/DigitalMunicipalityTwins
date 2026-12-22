from typing import Any, Dict, List, Optional
import uuid

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request
from sqlalchemy.orm import Session

from core.database import get_db
from core.fiscal_year import normalize_nepali_fy, set_tenant_active_fiscal_year
from core.permissions import is_central_admin, require_tenant_roles
from core.tenant import (
    DEFAULT_PUBLIC_TENANT,
    TenantContext,
    get_tenant_context,
    invalidate_tenant_alias_cache,
    load_tenant_aliases_from_db,
    resolve_canonical_subdomain,
    resolve_tenant_record,
)
from models.municipality import MunicipalityProfile
from models.setting import SystemSetting
from models.user import User, UserRole
from schemas.setting import SettingCreate, SettingSchema

SETTINGS_ADMIN_ROLES = (UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.IT_ADMIN)

IDENTITY_SETTING_KEYS = {
    "palika_name",
    "palika_name_en",
    "office_title",
    "location",
    "address",
    "province",
    "province_country",
    "district",
    "headquarters",
    "email",
    "phone",
    "fax",
    "website",
    "slogan",
    "total_wards",
    "logo_url",
}

INTERNAL_SETTING_KEYS = {"tenant_aliases"}

router = APIRouter(
    prefix="/api/v1/settings",
    tags=["Settings (System Configuration)"],
)


def _derive_db_identity_fallbacks(tenant_key: Optional[str], subdomain: str, db: Session) -> Dict[str, str]:
    """Derives neutral baseline identity keys solely from existing Tenant & MunicipalityProfile DB rows."""
    t = resolve_tenant_record(db, tenant_key or subdomain)
    search_keys = list(dict.fromkeys([subdomain, str(t.id) if t else "", str(tenant_key or "")]))
    search_keys = [k for k in search_keys if k]

    prof = (
        db.query(MunicipalityProfile)
        .filter(MunicipalityProfile.tenant_id.in_(search_keys))
        .first()
        if search_keys
        else None
    )

    palika_np = (prof.name_np if prof and prof.name_np else (t.name_np if t else "स्थानीय तह"))
    palika_en = (prof.name_en if prof and prof.name_en else (t.name_en if t else "Local Government"))
    dist = (prof.district if prof and prof.district else "")
    prov = (prof.province if prof and prof.province else "")
    hq = (prof.headquarters if prof and prof.headquarters else palika_np)
    is_mun = "नगरपालिका" in palika_np and "गाउँपालिका" not in palika_np
    ward_cnt = str(prof.ward_count if (prof and prof.ward_count) else 0)

    out = {
        "palika_name": palika_np,
        "palika_name_en": palika_en,
        "office_title": "नगर कार्यपालिकाको कार्यालय" if is_mun else "गाउँकार्यपालिकाको कार्यालय",
        "slogan": "आधुनिक, सुशासनयुक्त र समृद्ध पालिका",
        "province": prov,
        "district": dist,
        "headquarters": hq,
        "address": f"{'नगर कार्यपालिकाको कार्यालय' if is_mun else 'गाउँ कार्यपालिकाको कार्यालय'}, {palika_np}"
        + (f", {dist}" if dist else ""),
        "total_wards": ward_cnt,
        "logo_url": (t.logo_url if t else "") or "/emblem-of-nepal.png",
    }
    return {k: v for k, v in out.items() if v is not None}


def get_tenant_merged_settings(tenant_id: Optional[str], db: Session) -> Dict[str, str]:
    subdomain = resolve_canonical_subdomain(db, tenant_id)
    by_sub, _ = load_tenant_aliases_from_db(db)
    t = resolve_tenant_record(db, tenant_id or subdomain)

    tenant_keys: List[str] = [subdomain]
    if t:
        tenant_keys.extend([str(t.id), str(t.subdomain).lower()])
    for alias in by_sub.get(subdomain, []):
        if alias not in tenant_keys:
            tenant_keys.append(alias)
    if tenant_id and tenant_id not in ("digitaltwin", "default", "all", "*"):
        if tenant_id not in tenant_keys:
            tenant_keys.append(tenant_id)

    # Seed baseline only from DB Tenant / MunicipalityProfile before overlaying stored settings
    result = _derive_db_identity_fallbacks(tenant_id, subdomain, db)

    # Load global defaults (tenant_id IS NULL) without overwriting another tenant's DB identity
    global_items = (
        db.query(SystemSetting)
        .filter(SystemSetting.tenant_id.is_(None))
        .all()
    )
    for item in global_items:
        if item.key in INTERNAL_SETTING_KEYS or item.value is None:
            continue
        if subdomain != DEFAULT_PUBLIC_TENANT and item.key in IDENTITY_SETTING_KEYS and result.get(item.key):
            continue
        result[item.key] = item.value

    # Load tenant-specific persisted settings (explicit subdomain takes precedence over alias/UUID rows)
    ordered_keys = sorted(
        set(tenant_keys),
        key=lambda k: (0 if k != subdomain else 1, k),
    )
    rows = (
        db.query(SystemSetting)
        .filter(SystemSetting.tenant_id.in_(ordered_keys))
        .all()
    )
    by_key_tenant: Dict[str, List[SystemSetting]] = {}
    for row in rows:
        if row.key in INTERNAL_SETTING_KEYS or row.value in (None, ""):
            continue
        by_key_tenant.setdefault(row.tenant_id or "", []).append(row)

    for tk in ordered_keys:
        for item in by_key_tenant.get(tk, []):
            result[item.key] = item.value

    return result


def _resolve_request_tenant(
    request: Request,
    tenant_id: Optional[str],
    x_tenant_id: Optional[str],
    db: Session,
) -> Optional[str]:
    effective_tenant = tenant_id or x_tenant_id
    if not effective_tenant:
        from api.routers.auth import _get_token_payload

        payload = _get_token_payload(request)
        if payload and payload.get("sub"):
            u = db.query(User).filter(User.id == payload.get("sub"), User.deleted_at.is_(None)).first()
            if u and u.tenant_id and u.tenant_id not in ("all", "*"):
                effective_tenant = u.tenant_id
    return effective_tenant


def _resolve_write_tenant(
    target_tenant: Optional[str],
    current_user: User,
    ctx: TenantContext,
    db: Session,
) -> str:
    if is_central_admin(current_user):
        raw = (target_tenant or ctx.write_tenant_id or DEFAULT_PUBLIC_TENANT).strip()
        return resolve_canonical_subdomain(db, raw)

    # Municipal admins cannot mutate another tenant's settings
    own_raw = (getattr(current_user, "tenant_id", None) or ctx.write_tenant_id or "").strip()
    own_sub = resolve_canonical_subdomain(db, own_raw)
    if target_tenant:
        req_sub = resolve_canonical_subdomain(db, target_tenant)
        if req_sub != own_sub:
            raise HTTPException(status_code=403, detail="तपाईंलाई अन्य पालिकाको सेटिङ परिवर्तन गर्ने अनुमति छैन।")
    return own_sub


@router.get("", response_model=Dict[str, str])
def get_all_settings(
    request: Request,
    tenant_id: Optional[str] = Query(None, description="Optional tenant UUID or subdomain"),
    x_tenant_id: Optional[str] = Header(None, alias="X-Tenant-Id"),
    db: Session = Depends(get_db),
):
    return get_tenant_merged_settings(_resolve_request_tenant(request, tenant_id, x_tenant_id, db), db)


@router.get("/public", response_model=Dict[str, str])
def get_public_settings(
    request: Request,
    tenant_id: Optional[str] = Query(None, description="Optional tenant UUID or subdomain"),
    x_tenant_id: Optional[str] = Header(None, alias="X-Tenant-Id"),
    db: Session = Depends(get_db),
):
    return get_tenant_merged_settings(_resolve_request_tenant(request, tenant_id, x_tenant_id, db), db)


@router.get("/records", response_model=List[SettingSchema], dependencies=[Depends(require_tenant_roles(*SETTINGS_ADMIN_ROLES))])
def get_all_records(
    tenant_id: Optional[str] = Query(None),
    x_tenant_id: Optional[str] = Header(None, alias="X-Tenant-Id"),
    db: Session = Depends(get_db),
):
    effective_tenant = tenant_id or x_tenant_id
    query = db.query(SystemSetting).filter(~SystemSetting.key.in_(INTERNAL_SETTING_KEYS))
    if effective_tenant:
        sub = resolve_canonical_subdomain(db, effective_tenant)
        by_sub, _ = load_tenant_aliases_from_db(db)
        keys = list(dict.fromkeys([effective_tenant, sub, *by_sub.get(sub, [])]))
        query = query.filter((SystemSetting.tenant_id.in_(keys)) | (SystemSetting.tenant_id.is_(None)))
    return query.all()


@router.get("/{key}")
def get_setting_by_key(
    key: str,
    tenant_id: Optional[str] = Query(None),
    x_tenant_id: Optional[str] = Header(None, alias="X-Tenant-Id"),
    db: Session = Depends(get_db),
):
    if key in INTERNAL_SETTING_KEYS:
        raise HTTPException(status_code=404, detail=f"Setting key '{key}' not found")
    effective_tenant = tenant_id or x_tenant_id
    all_settings = get_tenant_merged_settings(effective_tenant, db)
    if key in all_settings:
        return {"key": key, "value": all_settings[key]}
    raise HTTPException(status_code=404, detail=f"Setting key '{key}' not found")


def _fy_context_for_tenant(
    db: Session,
    ctx: TenantContext,
    current_user: User,
    effective_tenant: str,
) -> TenantContext:
    if effective_tenant == ctx.write_tenant_id:
        return ctx
    target_tenant = resolve_tenant_record(db, effective_tenant)
    return TenantContext(
        tenant=target_tenant,
        tenant_id=str(target_tenant.id) if target_tenant else effective_tenant,
        tenant_subdomain=effective_tenant,
        is_all=False,
        current_user=current_user,
    )


@router.post("/bulk")
def update_bulk_settings(
    updates: Dict[str, Any],
    tenant_id: Optional[str] = Query(None),
    x_tenant_id: Optional[str] = Header(None, alias="X-Tenant-Id"),
    current_user: User = Depends(require_tenant_roles(*SETTINGS_ADMIN_ROLES)),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    effective_tenant = _resolve_write_tenant(tenant_id or x_tenant_id, current_user, ctx, db)
    updated_keys = []
    active_fy_update: Optional[str] = None

    for k, v in updates.items():
        val_str = str(v) if v is not None else None
        if k == "active_fiscal_year" and val_str and val_str.strip():
            # Managed once via set_tenant_active_fiscal_year below to avoid
            # duplicate INSERTs with autoflush=False and to align legacy aliases.
            active_fy_update = normalize_nepali_fy(val_str)
            updated_keys.append(k)
            continue
        record = (
            db.query(SystemSetting)
            .filter(SystemSetting.key == k, SystemSetting.tenant_id == effective_tenant)
            .first()
        )
        if not record:
            record = SystemSetting(
                id=str(uuid.uuid4()),
                tenant_id=effective_tenant,
                key=k,
                value=val_str,
            )
            db.add(record)
        else:
            record.value = val_str
        updated_keys.append(k)

    if active_fy_update:
        db.flush()
        fy_ctx = _fy_context_for_tenant(db, ctx, current_user, effective_tenant)
        set_tenant_active_fiscal_year(db, fy_ctx, active_fy_update, commit=False)

    db.commit()
    if "tenant_aliases" in updated_keys:
        invalidate_tenant_alias_cache()
    return {"success": True, "updatedKeys": updated_keys}


@router.post("", response_model=SettingSchema)
@router.post("/", response_model=SettingSchema)
def create_or_update_setting(
    data: SettingCreate,
    x_tenant_id: Optional[str] = Header(None, alias="X-Tenant-Id"),
    current_user: User = Depends(require_tenant_roles(*SETTINGS_ADMIN_ROLES)),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    effective_tenant = _resolve_write_tenant(data.tenant_id or x_tenant_id, current_user, ctx, db)

    if data.key == "active_fiscal_year" and data.value and str(data.value).strip():
        fy_ctx = _fy_context_for_tenant(db, ctx, current_user, effective_tenant)
        normalized_fy = set_tenant_active_fiscal_year(db, fy_ctx, str(data.value), commit=False)
        db.flush()
        record = (
            db.query(SystemSetting)
            .filter(SystemSetting.key == data.key, SystemSetting.tenant_id == fy_ctx.write_tenant_id)
            .first()
        )
        if record:
            record.value = normalized_fy
            if data.description is not None:
                record.description = data.description
        else:
            record = SystemSetting(
                id=str(uuid.uuid4()),
                tenant_id=effective_tenant,
                key=data.key,
                value=normalized_fy,
                description=data.description,
            )
            db.add(record)
        db.commit()
        db.refresh(record)
        return record

    record = (
        db.query(SystemSetting)
        .filter(SystemSetting.key == data.key, SystemSetting.tenant_id == effective_tenant)
        .first()
    )

    if not record:
        record = SystemSetting(
            id=str(uuid.uuid4()),
            tenant_id=effective_tenant,
            key=data.key,
            value=data.value,
            description=data.description,
        )
        db.add(record)
    else:
        record.value = data.value
        if data.description is not None:
            record.description = data.description

    db.commit()
    db.refresh(record)
    if data.key == "tenant_aliases":
        invalidate_tenant_alias_cache()
    return record


@router.delete("/{key}")
def delete_setting(
    key: str,
    tenant_id: Optional[str] = Query(None),
    x_tenant_id: Optional[str] = Header(None, alias="X-Tenant-Id"),
    current_user: User = Depends(require_tenant_roles(*SETTINGS_ADMIN_ROLES)),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    effective_tenant = _resolve_write_tenant(tenant_id or x_tenant_id, current_user, ctx, db)
    record = (
        db.query(SystemSetting)
        .filter(SystemSetting.key == key, SystemSetting.tenant_id == effective_tenant)
        .first()
    )

    if not record:
        raise HTTPException(status_code=404, detail="Setting not found in custom overrides")

    db.delete(record)
    db.commit()
    if key == "tenant_aliases":
        invalidate_tenant_alias_cache()
    return {"success": True, "message": f"Setting '{key}' deleted"}
