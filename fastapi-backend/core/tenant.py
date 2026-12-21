import json
import logging
import os
import time
from typing import Any, Dict, List, Optional, Tuple

logger = logging.getLogger(__name__)

from fastapi import Depends, Header, HTTPException, Query, Request, status
from sqlalchemy.orm import Session

from core.database import get_db
from models.tenant import Tenant
from models.user import User

DEFAULT_PUBLIC_TENANT = os.getenv("DEFAULT_PUBLIC_TENANT", "panchpokhari").strip().lower()

_ALIAS_CACHE_TTL = 30.0
_alias_cache_at: float = 0.0
_alias_cache_by_sub: Dict[str, List[str]] = {}
_alias_reverse_map: Dict[str, str] = {}


def invalidate_tenant_alias_cache() -> None:
    """Clear the cached tenant alias lookup table after Tenant or SystemSetting updates."""
    global _alias_cache_at, _alias_cache_by_sub, _alias_reverse_map
    _alias_cache_at = 0.0
    _alias_cache_by_sub = {}
    _alias_reverse_map = {}


def load_tenant_aliases_from_db(db: Session) -> Tuple[Dict[str, List[str]], Dict[str, str]]:
    """
    Loads tenant ID/subdomain/legacy aliases dynamically from PostgreSQL
    (`tenants` + `system_settings.key == 'tenant_aliases'`).
    Returns `(by_subdomain, reverse_lookup)`.
    """
    global _alias_cache_at, _alias_cache_by_sub, _alias_reverse_map
    now = time.monotonic()
    if _alias_cache_by_sub and (now - _alias_cache_at) < _ALIAS_CACHE_TTL:
        return _alias_cache_by_sub, _alias_reverse_map

    by_sub: Dict[str, List[str]] = {}
    rev: Dict[str, str] = {}

    try:
        from models.setting import SystemSetting

        tenants = db.query(Tenant).all()
        setting_rows = (
            db.query(SystemSetting)
            .filter(SystemSetting.key == "tenant_aliases")
            .all()
        )
        setting_aliases_map: Dict[str, List[str]] = {}
        for row in setting_rows:
            if not row.tenant_id or not row.value:
                continue
            try:
                parsed = json.loads(row.value)
                if isinstance(parsed, list):
                    setting_aliases_map[str(row.tenant_id).strip().lower()] = [
                        str(x).strip() for x in parsed if x
                    ]
            except Exception as exc:
                logger.warning("Ignoring invalid tenant_aliases JSON for tenant %s: %s", row.tenant_id, exc)

        for t in tenants:
            sub = str(t.subdomain).strip().lower()
            tid = str(t.id).strip()
            combined = list(dict.fromkeys([tid, sub, *setting_aliases_map.get(sub, [])]))
            by_sub[sub] = combined
            for alias in combined:
                rev[alias.lower()] = sub
    except Exception as exc:
        logger.warning("Failed to load tenant aliases from DB: %s", exc)

    _alias_cache_by_sub = by_sub
    _alias_reverse_map = rev
    _alias_cache_at = now
    return by_sub, rev


def resolve_tenant_record(db: Session, raw_key: Optional[str]) -> Optional[Tenant]:
    """Resolves a Tenant ORM row from subdomain, UUID, or DB-backed alias."""
    key = (raw_key or "").strip()
    if not key:
        return None
    low = key.lower()

    direct = db.query(Tenant).filter((Tenant.subdomain == low) | (Tenant.id == key)).first()
    if direct:
        return direct

    _, rev = load_tenant_aliases_from_db(db)
    mapped_sub = rev.get(low)
    if mapped_sub:
        return db.query(Tenant).filter(Tenant.subdomain == mapped_sub).first()
    return None


def resolve_canonical_subdomain(db: Session, raw_key: Optional[str]) -> str:
    """Resolves any tenant identifier/alias to canonical lowercase subdomain using Postgres."""
    low = (raw_key or "").strip().lower()
    if not low or low in ("all", "*", "central", "default", "localhost", "103", "digitaltwin"):
        return DEFAULT_PUBLIC_TENANT
    t = resolve_tenant_record(db, raw_key)
    if t and t.subdomain:
        return str(t.subdomain).strip().lower()
    _, rev = load_tenant_aliases_from_db(db)
    return rev.get(low, low)


class TenantContext:
    def __init__(
        self,
        tenant: Optional[Tenant] = None,
        tenant_id: Optional[str] = None,
        tenant_subdomain: Optional[str] = None,
        is_all: bool = False,
        current_user: Optional[User] = None,
        aliases: Optional[List[str]] = None,
    ):
        self.tenant = tenant
        self.tenant_id = tenant_id or (str(tenant.id) if tenant else "all")
        self.tenant_subdomain = (tenant_subdomain or (tenant.subdomain if tenant else "all")).lower()
        self.is_all = is_all
        self.current_user = current_user
        self.effective_tenant_id = (
            str(tenant.id)
            if tenant
            else (self.tenant_id if self.tenant_id not in ("all", "*") else DEFAULT_PUBLIC_TENANT)
        )

        # Allowed identifiers for SQL queries (strictly from DB Tenant + DB aliases)
        raw_ids: List[str] = []
        if not self.is_all:
            if tenant:
                raw_ids.extend([str(tenant.id), str(tenant.subdomain).lower()])
            if tenant_id and tenant_id not in ("all", "*"):
                raw_ids.append(str(tenant_id))
            if tenant_subdomain and tenant_subdomain not in ("all", "*"):
                raw_ids.append(str(tenant_subdomain).lower())
            if aliases:
                raw_ids.extend([str(a) for a in aliases if a])

        seen = set()
        self.allowed_tenant_ids = [x for x in raw_ids if not (x in seen or seen.add(x))]

    @property
    def is_panchpokhari(self) -> bool:
        return self.tenant_subdomain == "panchpokhari" or "panchpokhari" in [
            str(x).lower() for x in self.allowed_tenant_ids
        ]

    @property
    def write_tenant_id(self) -> str:
        """Normalized canonical tenant identifier for INSERT operations."""
        if self.tenant and self.tenant.subdomain:
            return str(self.tenant.subdomain).lower()
        if self.tenant_subdomain and self.tenant_subdomain not in ("all", "*", "default", ""):
            return str(self.tenant_subdomain).lower()
        return self.effective_tenant_id

    def filter_query(self, query: Any, model_or_column: Any) -> Any:
        """Applies tenant filter to a SQLAlchemy query."""
        if self.is_all:
            return query
        col = getattr(model_or_column, "tenant_id", model_or_column)
        if self.is_panchpokhari:
            return query.filter((col.in_(self.allowed_tenant_ids)) | (col.is_(None)))
        return query.filter(col.in_(self.allowed_tenant_ids))

    @property
    def scoped_ward(self) -> Optional[int]:
        """Returns assigned ward_number when authenticated user is a ward-scoped role."""
        if self.current_user and getattr(self.current_user, "role", None) in ("ward_user", "ward_secretary"):
            wn = getattr(self.current_user, "ward_number", None)
            if wn is not None and int(wn) > 0:
                return int(wn)
        return None


def _build_context(
    db: Session,
    t: Optional[Tenant],
    tenant_id: Optional[str],
    tenant_subdomain: Optional[str],
    current_user: Optional[User] = None,
) -> TenantContext:
    by_sub, _ = load_tenant_aliases_from_db(db)
    sub = (t.subdomain.lower() if t and t.subdomain else (tenant_subdomain or "").lower())
    aliases = by_sub.get(sub, [])
    return TenantContext(
        tenant=t,
        tenant_id=str(t.id) if t else tenant_id,
        tenant_subdomain=t.subdomain if t else tenant_subdomain,
        current_user=current_user,
        aliases=aliases,
    )


def get_tenant_context(
    request: Request,
    tenant_id: Optional[str] = Query(None),
    x_tenant_id: Optional[str] = Header(None, alias="X-Tenant-Id"),
    db: Session = Depends(get_db),
) -> TenantContext:
    # 1. Check if user is authenticated via Bearer token
    from api.routers.auth import _get_token_payload

    payload = _get_token_payload(request)
    current_user: Optional[User] = None
    if payload and payload.get("sub"):
        current_user = db.query(User).filter(User.id == payload.get("sub"), User.deleted_at == None).first()

    state_tenant = getattr(request.state, "tenant", None) if hasattr(request, "state") else None
    raw_req = tenant_id or x_tenant_id or state_tenant or ""
    requested_tenant = str(raw_req).strip().lower()
    if requested_tenant in ("default", "localhost", "103", "digitaltwin"):
        requested_tenant = ""

    # 2. Authenticated user
    if current_user:
        from core.permissions import is_central_admin
        user_tenant = (current_user.tenant_id or "").strip()
        is_super_admin = is_central_admin(current_user)

        if is_super_admin:
            if not requested_tenant or requested_tenant in ("all", "*", "central", ""):
                return TenantContext(is_all=True, current_user=current_user)
            t = resolve_tenant_record(db, requested_tenant)
            return _build_context(db, t, requested_tenant, requested_tenant, current_user=current_user)

        # Municipal user: strictly locked to their assigned palika
        t = resolve_tenant_record(db, user_tenant)
        return _build_context(db, t, user_tenant, user_tenant, current_user=current_user)

    # 3. Unauthenticated request (public portal, GIS, badapatra)
    if not requested_tenant or requested_tenant in ("all", "*", "central", ""):
        t = resolve_tenant_record(db, DEFAULT_PUBLIC_TENANT)
        return _build_context(db, t, DEFAULT_PUBLIC_TENANT, DEFAULT_PUBLIC_TENANT)

    t = resolve_tenant_record(db, requested_tenant)
    return _build_context(db, t, requested_tenant, requested_tenant)


def get_current_tenant(
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
) -> Tenant:
    """Dependency that returns the current Tenant model instance from DB without leaking another tenant."""
    if ctx.tenant:
        return ctx.tenant
    req_sub = (ctx.tenant_subdomain or "").strip().lower()
    if req_sub and req_sub not in ("all", "*", "default", DEFAULT_PUBLIC_TENANT):
        t = resolve_tenant_record(db, req_sub)
        if t:
            return t
        from core.nepal_master import lookup_nepal_master

        master = lookup_nepal_master(req_sub)
        return Tenant(
            id=req_sub,
            subdomain=req_sub,
            name_np=master["nameNp"] if master else req_sub,
            name_en=master["nameEn"] if master else req_sub.title(),
            status="active",
        )

    eff = ctx.effective_tenant_id or DEFAULT_PUBLIC_TENANT
    t = resolve_tenant_record(db, eff) or resolve_tenant_record(db, DEFAULT_PUBLIC_TENANT)
    if not t:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Default tenant record is missing in the database",
        )
    return t


def get_tenant_ward_numbers(db: Session, ctx: Optional[TenantContext]) -> List[int]:
    """Returns sorted list of ward numbers for the tenant from DB (Ward / MunicipalityProfile / SystemSetting)."""
    try:
        from models.ward import Ward

        q = db.query(Ward.ward_number)
        if ctx and not ctx.is_all:
            q = ctx.filter_query(q, Ward)
        rows = [int(r[0]) for r in q.distinct().all() if r[0] is not None and int(r[0]) > 0]
        if rows:
            return sorted(set(rows))
    except Exception as exc:
        logger.warning("Failed to query Ward numbers for tenant: %s", exc)

    try:
        from models.municipality import MunicipalityProfile

        pq = db.query(MunicipalityProfile)
        if ctx and not ctx.is_all:
            pq = ctx.filter_query(pq, MunicipalityProfile)
        prof = pq.first()
        if prof and getattr(prof, "ward_count", None):
            wc = int(prof.ward_count)
            if wc > 0:
                return list(range(1, wc + 1))
    except Exception as exc:
        logger.warning("Failed to resolve ward_count from MunicipalityProfile: %s", exc)

    try:
        from models.setting import SystemSetting

        if ctx and ctx.allowed_tenant_ids:
            row = (
                db.query(SystemSetting)
                .filter(
                    SystemSetting.key == "total_wards",
                    SystemSetting.tenant_id.in_(ctx.allowed_tenant_ids),
                )
                .first()
            )
            if row and row.value and str(row.value).strip().isdigit():
                wc = int(str(row.value).strip())
                if wc > 0:
                    return list(range(1, wc + 1))
    except Exception as exc:
        logger.warning("Failed to resolve total_wards from SystemSetting: %s", exc)

    return list(range(1, 9))


def get_tenant_identity(db: Session, ctx: Optional[TenantContext]) -> Dict[str, Any]:
    """Returns canonical tenant identity & contact fields dynamically from DB (Tenant + MunicipalityProfile + SystemSetting)."""
    settings_map: Dict[str, str] = {}
    try:
        from models.setting import SystemSetting

        tids = list(ctx.allowed_tenant_ids) if (ctx and ctx.allowed_tenant_ids) else []
        if tids:
            rows = (
                db.query(SystemSetting)
                .filter(SystemSetting.tenant_id.in_(tids))
                .all()
            )
            for r in rows:
                if r.key and r.value is not None and str(r.value).strip():
                    settings_map[r.key] = str(r.value).strip()
    except Exception as exc:
        logger.warning("Failed to load SystemSettings for tenant identity: %s", exc)

    prof = None
    try:
        from models.municipality import MunicipalityProfile

        pq = db.query(MunicipalityProfile)
        if ctx and not ctx.is_all:
            pq = ctx.filter_query(pq, MunicipalityProfile)
        prof = pq.first()
    except Exception as exc:
        logger.warning("Failed to load MunicipalityProfile for tenant identity: %s", exc)

    tenant = ctx.tenant if ctx else None
    subdomain = (
        (tenant.subdomain if tenant and tenant.subdomain else None)
        or (ctx.tenant_subdomain if ctx and ctx.tenant_subdomain not in ("all", "*", "default", "") else None)
        or DEFAULT_PUBLIC_TENANT
    ).lower()

    name_np = (
        settings_map.get("palika_name")
        or (getattr(prof, "name_np", None) if prof else None)
        or (tenant.name_np if tenant and tenant.name_np else None)
        or "स्थानीय तह"
    )
    name_en = (
        settings_map.get("palika_name_en")
        or (getattr(prof, "name_en", None) if prof else None)
        or (tenant.name_en if tenant and tenant.name_en else None)
        or subdomain.title()
    )
    district = (
        settings_map.get("district")
        or (getattr(prof, "district", None) if prof else None)
        or ""
    )
    province = (
        settings_map.get("province")
        or (getattr(prof, "province", None) if prof else None)
        or ""
    )
    phone = (
        settings_map.get("phone")
        or (getattr(prof, "phone", None) if prof else None)
        or ""
    )
    email = (
        settings_map.get("email")
        or settings_map.get("admin_email")
        or (getattr(prof, "email", None) if prof else None)
        or ""
    )
    website = (
        settings_map.get("website")
        or (getattr(prof, "website", None) if prof else None)
        or os.getenv("PUBLIC_BASE_URL", "").strip()
    )
    wards = get_tenant_ward_numbers(db, ctx)
    short_code = "".join(ch for ch in subdomain.upper() if ch.isalnum())[:6] or "PALIKA"

    return {
        "subdomain": subdomain,
        "short_code": short_code,
        "name_np": name_np,
        "name_en": name_en,
        "district": district,
        "province": province,
        "phone": phone,
        "email": email,
        "website": website.rstrip("/") if website else "",
        "total_wards": len(wards),
        "wards": wards,
        "settings": settings_map,
    }
