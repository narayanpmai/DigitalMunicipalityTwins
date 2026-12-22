from fastapi import APIRouter, Depends, HTTPException, Query, Header, Request
from sqlalchemy.orm import Session
from typing import List, Optional, Any, Dict
from core.database import get_db
from models.tenant import Tenant
from models.municipality import MunicipalityProfile
from models.setting import SystemSetting
from models.ward import Ward
from models.user import User, UserRole
from core.security import hash_password
from core.permissions import require_central_super_admin
from schemas.tenant import TenantSchema, TenantCreate, TenantUpdate, TenantResponse
from datetime import datetime
import logging
import uuid
import re
import secrets

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/v1/tenants",
    tags=["Tenants (Multi-tenancy)"]
)

DEFAULT_TENANTS = [
    {
        "id": "f07c2bcc-81ad-4e27-aeff-1a65f04e9f06",
        "subdomain": "panchpokhari",
        "name_np": "पाँचपोखरी थाङपाल गाउँपालिका",
        "name_en": "Panchpokhari Thangpal Rural Municipality",
        "logo_url": "/panchpokhari-logo.png",
        "status": "active"
    },
    {
        "id": "a18b3cde-92be-5f38-bf00-2b76f15fa017",
        "subdomain": "helambu",
        "name_np": "हेलम्बु गाउँपालिका",
        "name_en": "Helambu Rural Municipality",
        "logo_url": "/images/helambu-logo.png",
        "status": "active"
    }
]

def seed_tenants_if_empty(db: Session):
    count = db.query(Tenant).count()
    if count == 0:
        for t in DEFAULT_TENANTS:
            db_t = Tenant(**t)
            db.add(db_t)
        db.commit()

def enrich_tenant_dict(t: Tenant, db: Session) -> Dict[str, Any]:
    """Helper to ensure all tenant objects have province, district, adminEmail, nameNp, and nameEn populated."""
    from core.nepal_master import lookup_nepal_master, official_domain_for

    prof = db.query(MunicipalityProfile).filter(
        (MunicipalityProfile.tenant_id == t.subdomain) |
        (MunicipalityProfile.tenant_id == str(t.id))
    ).first()
    if not prof and t.name_np:
        matches = db.query(MunicipalityProfile).filter(MunicipalityProfile.name_np == t.name_np).all()
        if len(matches) == 1:
            prof = matches[0]

    master = lookup_nepal_master(
        t.name_np or t.subdomain or t.name_en or "",
        prof.district if prof and prof.district else "",
    )

    province = (prof.province if prof and prof.province else None) or (master.get("province") if master else None) or "बागमती प्रदेश"
    district = (prof.district if prof and prof.district else None) or (master.get("district") if master else None) or ""

    admin_setting = db.query(SystemSetting).filter(
        SystemSetting.tenant_id.in_([t.subdomain, str(t.id)]),
        SystemSetting.key == "admin_email",
    ).first()
    domain = (master.get("officialDomain") if master else None) or official_domain_for(t.subdomain or "")
    admin_email = (admin_setting.value if admin_setting and admin_setting.value else None) or f"admin@{domain}"

    return {
        "id": str(t.id),
        "subdomain": t.subdomain,
        "nameNp": t.name_np,
        "name_np": t.name_np,
        "nameEn": t.name_en or (master.get("nameEn") if master else None) or t.subdomain,
        "name_en": t.name_en or (master.get("nameEn") if master else None) or t.subdomain,
        "province": province,
        "district": district,
        "adminEmail": admin_email,
        "admin_email": admin_email,
        "logoUrl": t.logo_url or "",
        "logo_url": t.logo_url or "",
        "status": t.status or "active",
        "createdAt": t.created_at,
        "updatedAt": t.updated_at,
    }


@router.get("/master")
def get_nepal_753_master():
    """Return Nepal's complete 753 Local Levels master catalog for auto-provisioning & lookup."""
    from core.nepal_master import load_nepal_master
    return load_nepal_master()


@router.get("/lookup")
def lookup_palika_master(name: str = Query(...), district: str = Query("")):
    """Resolve a palika name + district against Nepal's 753 master dataset."""
    from core.nepal_master import lookup_nepal_master
    hit = lookup_nepal_master(name, district)
    return {"found": bool(hit), "palika": hit}

@router.get("", response_model=List[TenantSchema])
def get_tenants(db: Session = Depends(get_db)):
    seed_tenants_if_empty(db)
    all_tenants = db.query(Tenant).order_by(Tenant.created_at.desc()).all()
    result = []
    seen_subs = set()
    for t in all_tenants:
        sub_key = (t.subdomain or str(t.id)).strip().lower()
        if sub_key in seen_subs:
            continue
        seen_subs.add(sub_key)
        result.append(enrich_tenant_dict(t, db))
    return result

@router.get("/current", response_model=TenantSchema)
def get_current_tenant(
    request: Request,
    subdomain: Optional[str] = Query(None, description="Tenant subdomain identifier"),
    x_tenant_id: Optional[str] = Header(None, alias="X-Tenant-Id"),
    db: Session = Depends(get_db)
):
    seed_tenants_if_empty(db)
    eff_subdomain = (subdomain or x_tenant_id or "").strip().lower()

    if not eff_subdomain:
        from api.routers.auth import _get_token_payload
        payload = _get_token_payload(request)
        if payload and payload.get("sub"):
            u = db.query(User).filter(User.id == payload.get("sub"), User.deleted_at == None).first()
            if u and u.tenant_id and u.tenant_id not in ("all", "*"):
                eff_subdomain = u.tenant_id

    if not eff_subdomain or eff_subdomain in ("default", "all", "*"):
        eff_subdomain = "panchpokhari"

    tenant = db.query(Tenant).filter(
        (Tenant.subdomain == eff_subdomain) | (Tenant.id == eff_subdomain)
    ).first()
    if not tenant:
        if eff_subdomain == "panchpokhari":
            tenant = db.query(Tenant).filter(Tenant.subdomain == "panchpokhari").first()
        else:
            raise HTTPException(status_code=404, detail=f"Tenant '{eff_subdomain}' not found")
    if not tenant:
        raise HTTPException(status_code=404, detail="Current tenant not found")
    return enrich_tenant_dict(tenant, db)

@router.get("/{id}", response_model=TenantSchema)
def get_tenant(id: str, db: Session = Depends(get_db)):
    seed_tenants_if_empty(db)
    tenant = db.query(Tenant).filter(
        (Tenant.id == id) | (Tenant.subdomain == id)
    ).first()
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return enrich_tenant_dict(tenant, db)

@router.post("/register")
def register_tenant(
    data: TenantCreate,
    current_user: User = Depends(require_central_super_admin),
    db: Session = Depends(get_db),
):
    """नयाँ पालिका दर्ता गर्नुहोस् र स्वचालित रूपमा सम्पूर्ण डिजिटल प्रोफाइल, सेटिङ तथा वडाहरू सिर्जना गर्नुहोस्"""
    from core.nepal_master import (
        clean_palika_slug,
        get_executive_role_labels,
        is_urban_municipality,
        load_census_summary_for_slug,
        lookup_nepal_master,
        official_domain_for,
        resolve_unique_subdomain,
    )

    name_np = (data.name_np or data.nameNp or "").strip()
    name_en = (data.name_en or data.nameEn or "").strip()
    raw_subdomain = (data.subdomain or "").strip().lower()
    province = (data.province or "बागमती प्रदेश").strip()
    district = (data.district or "").strip()
    admin_email = (data.admin_email or data.adminEmail or "").strip()

    if not name_np:
        raise HTTPException(status_code=400, detail="पालिकाको नाम अनिवार्य छ।")

    master_entry = lookup_nepal_master(name_en or name_np or raw_subdomain, district)
    existing_subdomains = {str(r[0]).lower() for r in db.query(Tenant.subdomain).all() if r[0]}

    # Check if this exact palika (same Nepali name + same district) is already registered
    target_district = (master_entry.get("district") if master_entry else district) or district
    target_name_np = (master_entry.get("nameNp") if master_entry else name_np) or name_np
    if target_district:
        dup_prof = db.query(MunicipalityProfile).filter(
            MunicipalityProfile.name_np == target_name_np,
            MunicipalityProfile.district == target_district,
        ).first()
        if dup_prof:
            raise HTTPException(
                status_code=400,
                detail=f"पालिका '{target_name_np}' ({target_district}) पहिले नै दर्ता भइसकेको छ।"
            )

    subdomain = resolve_unique_subdomain(master_entry, raw_subdomain, name_en, existing_subdomains)
    if not subdomain:
        subdomain = f"palika-{int(datetime.utcnow().timestamp())}"

    exists = db.query(Tenant).filter(Tenant.subdomain == subdomain).first()
    if exists:
        raise HTTPException(status_code=400, detail=f"पालिका सबडोमेन '{subdomain}' पहिले नै दर्ता भइसकेको छ।")

    if master_entry:
        clean_name_np = master_entry["nameNp"] or name_np
        clean_name_en = name_en or master_entry["nameEn"]
        palika_type = master_entry["type"]
        province = master_entry["province"] or province
        district = master_entry["district"] or district
        default_wards = int(master_entry.get("wardCount") or 9)
        area_sq_km_val = float(master_entry.get("areaSqKm") or 0.0)
        official_domain = master_entry.get("officialDomain") or official_domain_for(subdomain)
        official_website = master_entry.get("website") or f"https://www.{official_domain}/"
    else:
        # Clean official name formatting
        palika_type = "गाउँपालिका"
        if any(k in name_np for k in ["महानगरपालिका", "उपमहानगरपालिका", "नगरपालिका"]):
            if "महानगरपालिका" in name_np:
                palika_type = "महानगरपालिका"
            elif "उपमहानगरपालिका" in name_np:
                palika_type = "उपमहानगरपालिका"
            elif "नगरपालिका" in name_np:
                palika_type = "नगरपालिका"
            clean_name_np = name_np
        else:
            clean_name_np = f"{name_np} गाउँपालिका"

        if not name_en:
            name_en = subdomain.replace('-', ' ').title()

        clean_name_en = name_en
        if "Municipality" not in clean_name_en and "Rural" not in clean_name_en:
            clean_name_en = f"{clean_name_en} Rural Municipality" if palika_type == "गाउँपालिका" else f"{clean_name_en} Municipality"
        default_wards = 9 if palika_type != "गाउँपालिका" else 7
        area_sq_km_val = 0.0
        official_domain = official_domain_for(subdomain)
        official_website = f"https://www.{official_domain}/"

    is_urban = is_urban_municipality(palika_type, clean_name_np, clean_name_en)
    role_labels = get_executive_role_labels(is_urban)
    office_title_default = role_labels["officeTitle"]

    tenant_id = str(uuid.uuid4())
    db_tenant = Tenant(
        id=tenant_id,
        subdomain=subdomain,
        name_np=clean_name_np,
        name_en=clean_name_en,
        logo_url=data.logo_url or data.logoUrl or "/emblem-of-nepal.png",
        status=data.status or "active"
    )
    db.add(db_tenant)

    # ──────────────────────────────────────────────────────────────────────────
    # 1. AUTOMATIC PROFILE GENERATION (७५३ मास्टर + उपलब्ध जनगणना २०७८, शून्य डमी)
    # ──────────────────────────────────────────────────────────────────────────
    census_data = load_census_summary_for_slug(
        (master_entry.get("slug") if master_entry else subdomain) or subdomain,
        district,
    )
    c_over = (census_data.get("overview") or {}) if isinstance(census_data, dict) else {}
    c_wards = {
        int(w.get("ward_no") or 0): w
        for w in (census_data.get("wards") or [])
        if isinstance(w, dict) and w.get("ward_no")
    } if isinstance(census_data, dict) else {}

    tot_pop_val = int(c_over.get("total_population") or (master_entry.get("totalPopulation") if master_entry else 0) or 0)
    tot_hh_val = int(c_over.get("total_households") or (master_entry.get("totalHouseholds") if master_entry else 0) or 0)
    demo_payload: Dict[str, Any] = {}
    if tot_pop_val or tot_hh_val:
        demo_payload = {
            "totalPopulation": tot_pop_val,
            "male": int(c_over.get("male_population") or 0),
            "female": int(c_over.get("female_population") or 0),
            "households": tot_hh_val,
            "literacyRate": float(c_over.get("literacy_rate") or 0),
            "sexRatio": float(c_over.get("sex_ratio") or 0),
            "averageFamilySize": float(c_over.get("average_household_size") or 0),
        }

    existing_prof = db.query(MunicipalityProfile).filter(
        (MunicipalityProfile.tenant_id == subdomain) |
        ((MunicipalityProfile.name_np == clean_name_np) & (MunicipalityProfile.district == district))
    ).first()

    if not existing_prof:
        auto_profile = MunicipalityProfile(
            id=str(uuid.uuid4()),
            tenant_id=subdomain,
            name_np=clean_name_np,
            name_en=clean_name_en,
            district=district,
            province=province,
            type=palika_type,
            headquarters=f"{clean_name_np}, {district}" if district else clean_name_np,
            ward_count=default_wards,
            area_sq_km=area_sq_km_val,
            elevation_meters="",
            introduction=(
                f"{clean_name_np} नेपालको {province} अन्तर्गत {district} जिल्लामा अवस्थित "
                f"{default_wards} वडा सहितको स्थानीय तह हो। नागरिक सेवा प्रवाहलाई द्रुत, पारदर्शी तथा प्रविधिमैत्री "
                f"बनाउन म्युनिसिपल डिजिटल ट्विन प्रणाली स्थापना गरिएको छ।"
            ),
            total_population=tot_pop_val,
            total_households=tot_hh_val,
            total_schools=0,
            total_health_posts=0,
            geography="",
            major_rivers="",
            major_religious_sites="",
            major_tourist_sites="",
            annual_budget="",
            internal_revenue="",
            boundaries={},
            cultural_identity=[],
            good_practices=[],
            demographics=demo_payload,
            leadership={
                "website": official_website,
                "mayor": {"name": "", "designation": role_labels["mayorRole"], "phone": "", "email": f"{role_labels['mayorEmailPrefix']}@{official_domain}"},
                "deputyMayor": {"name": "", "designation": role_labels["deputyRole"], "phone": "", "email": f"{role_labels['deputyEmailPrefix']}@{official_domain}"},
                "chiefOfficer": {"name": "", "designation": "प्रमुख प्रशासकीय अधिकृत", "phone": "", "email": f"cao@{official_domain}"},
                "spokesperson": {"name": "", "designation": role_labels["spokespersonRole"], "phone": "", "email": f"spokesperson@{official_domain}"},
            },
            ai_summary=(
                f"{clean_name_np} ({province}, {district}) डिजिटल ट्विन प्रणालीमा आबद्ध स्थानीय तह हो।"
            )
        )
        db.add(auto_profile)

    # ──────────────────────────────────────────────────────────────────────────
    # 2. AUTOMATIC SYSTEM SETTINGS (प्रणाली सेटिङ्स स्थापना)
    # ──────────────────────────────────────────────────────────────────────────
    from core.fiscal_year import get_tenant_active_fiscal_year
    settings_to_seed = [
        ("palika_name", clean_name_np),
        ("palika_name_en", clean_name_en),
        ("province", province),
        ("district", district),
        ("headquarters", f"{clean_name_np}, {district}" if district else clean_name_np),
        ("admin_email", admin_email or f"admin@{official_domain}"),
        ("email", admin_email or f"info@{official_domain}"),
        ("phone", ""),
        ("website", official_website),
        ("address", f"{office_title_default}, {clean_name_np}, {district}"),
        ("office_title", office_title_default),
        ("slogan", "आधुनिक, सुशासनयुक्त र समृद्ध स्थानीय तह"),
        ("total_wards", str(default_wards)),
        ("area_sq_km", str(area_sq_km_val)),
        ("active_fiscal_year", get_tenant_active_fiscal_year(db, None)),
    ]
    for key, val in settings_to_seed:
        db.add(SystemSetting(
            id=str(uuid.uuid4()),
            tenant_id=subdomain,
            key=key,
            value=val,
            description=f"Auto-generated configuration for {subdomain}"
        ))

    # ──────────────────────────────────────────────────────────────────────────
    # 3. AUTOMATIC REAL WARDS SEEDING (Survey Dept मास्टर वडा संख्या र क्षेत्रफल सहित)
    # ──────────────────────────────────────────────────────────────────────────
    import json as _json, os as _os
    from core.nepal_master import canonical_district_key
    dist_key = canonical_district_key((master_entry.get("districtEn") if master_entry else "") or district)
    ward_slug = (master_entry.get("slug") if master_entry else subdomain) or subdomain
    ward_areas: Dict[int, float] = {}
    ward_geo_path = _os.path.join(_os.path.dirname(__file__), "..", "..", "data", "nepal_wards", f"{ward_slug}_wards.json")
    if _os.path.exists(ward_geo_path):
        try:
            with open(ward_geo_path, "r", encoding="utf-8") as wf:
                wdata = _json.load(wf)
            for feat in wdata.get("features", []):
                wp = feat.get("properties") or {}
                if dist_key and canonical_district_key(str(wp.get("district") or "")) != dist_key:
                    continue
                wno = int(wp.get("ward_number") or wp.get("WARD") or 0)
                if wno > 0 and wp.get("area_km2") is not None:
                    ward_areas[wno] = round(float(wp["area_km2"]), 2)
        except Exception as exc:
            logger.warning("Failed to parse ward boundary GeoJSON %s: %s", ward_path, exc)

    for w_num in range(1, default_wards + 1):
        cw = c_wards.get(w_num) or {}
        w_tot = int(cw.get("total") or 0)
        w_male = int(cw.get("male") or 0)
        w_female = int(cw.get("female") or 0)
        w_hh = int(cw.get("households") or 0)
        w_name = f"वडा नं. {w_num} ({cw['name_np']})" if cw.get("name_np") else f"वडा नं. {w_num}"
        new_ward = Ward(
            id=uuid.uuid4(),
            tenant_id=subdomain,
            ward_number=w_num,
            name=w_name,
            area_sq_km=ward_areas.get(w_num),
            ward_chair_name=None,
            chairperson=None,
            secretary=None,
            population=w_tot,
            total_population=w_tot,
            male_population=w_male,
            female_population=w_female,
            households=w_hh,
            schools=0,
            health_posts=0,
            is_active=True
        )
        db.add(new_ward)

    # ──────────────────────────────────────────────────────────────────────────
    # 4. AUTOMATIC ADMIN USER SEEDING (पालिका प्रशासक खाता सिर्जना)
    # ──────────────────────────────────────────────────────────────────────────
    admin_email_clean = admin_email.strip().lower()
    generated_initial_password: Optional[str] = None
    if admin_email_clean:
        from sqlalchemy import func as _sa_func
        existing_u = db.query(User).filter(
            _sa_func.lower(User.email) == admin_email_clean,
            User.tenant_id == subdomain,
        ).first()
        if not existing_u:
            supplied_pwd = (data.admin_password or "").strip()
            if supplied_pwd and len(supplied_pwd) < 8:
                raise HTTPException(status_code=400, detail="प्रशासक पासवर्ड कम्तीमा ८ अक्षरको हुनुपर्छ।")
            raw_pwd = supplied_pwd if supplied_pwd else f"Muni@{secrets.token_hex(4)}!"
            generated_initial_password = None if supplied_pwd else raw_pwd
            hashed_pwd = hash_password(raw_pwd)
            admin_user = User(
                id=str(uuid.uuid4()),
                tenant_id=subdomain,
                email=admin_email_clean,
                password=hashed_pwd,
                full_name=f"{clean_name_np} प्रशासक",
                role=UserRole.ADMIN,
                is_active=True,
                email_verified=True,
                preferences={"mustChangePassword": True} if generated_initial_password else None,
            )
            db.add(admin_user)

    # Seed initial tenant_aliases mapping in DB system_settings
    import json as _aliases_json
    db.add(SystemSetting(
        id=str(uuid.uuid4()),
        tenant_id=subdomain,
        key="tenant_aliases",
        value=_aliases_json.dumps([subdomain, tenant_id], ensure_ascii=False),
    ))

    db.commit()
    db.refresh(db_tenant)
    try:
        from core.tenant import invalidate_tenant_alias_cache
        invalidate_tenant_alias_cache()
    except Exception as exc:
        logger.warning("Failed to invalidate tenant alias cache: %s", exc)

    # Seed neutral municipal branches & ward offices immediately for the new tenant
    try:
        from api.routers.branch import ensure_initial_branches_seeded
        ensure_initial_branches_seeded(db, subdomain)
    except Exception as exc:
        logger.warning("Failed to seed initial branches for tenant %s: %s", subdomain, exc)

    enriched = enrich_tenant_dict(db_tenant, db)
    msg = f"पालिका '{clean_name_np}' र यसको डिजिटल प्रोफाइल सफलतापूर्वक सिर्जना भयो!"
    if generated_initial_password:
        msg += f" (प्रारम्भिक पासवर्ड: {generated_initial_password} — कृपया पहिलो लगइनपछि परिवर्तन गर्नुहोस्)"
    return {
        "success": True,
        "message": msg,
        "initialAdminPassword": generated_initial_password,
        "data": enriched,
        **enriched
    }

@router.put("/{id}", response_model=TenantSchema)
def update_tenant(
    id: str,
    data: TenantUpdate,
    current_user: User = Depends(require_central_super_admin),
    db: Session = Depends(get_db),
):
    tenant = db.query(Tenant).filter(
        (Tenant.id == id) | (Tenant.subdomain == id)
    ).first()
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
        
    update_data = data.model_dump(exclude_unset=True)
    if "nameNp" in update_data and not update_data.get("name_np"):
        update_data["name_np"] = update_data["nameNp"]
    if "nameEn" in update_data and not update_data.get("name_en"):
        update_data["name_en"] = update_data["nameEn"]
    if "logoUrl" in update_data and not update_data.get("logo_url"):
        update_data["logo_url"] = update_data["logoUrl"]

    for key, value in update_data.items():
        if hasattr(tenant, key) and value is not None:
            setattr(tenant, key, value)
        
    db.commit()
    db.refresh(tenant)
    try:
        from core.tenant import invalidate_tenant_alias_cache
        invalidate_tenant_alias_cache()
    except Exception as exc:
        logger.warning("Failed to invalidate tenant alias cache: %s", exc)
    return enrich_tenant_dict(tenant, db)

@router.post("/{id}/toggle-status", response_model=TenantSchema)
def toggle_tenant_status(
    id: str,
    current_user: User = Depends(require_central_super_admin),
    db: Session = Depends(get_db),
):
    tenant = db.query(Tenant).filter(
        (Tenant.id == id) | (Tenant.subdomain == id)
    ).first()
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
        
    tenant.status = "inactive" if tenant.status == "active" else "active"
    db.commit()
    db.refresh(tenant)
    try:
        from core.tenant import invalidate_tenant_alias_cache
        invalidate_tenant_alias_cache()
    except Exception as exc:
        logger.warning("Failed to invalidate tenant alias cache: %s", exc)
    return enrich_tenant_dict(tenant, db)

