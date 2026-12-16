from typing import Any, List, Optional
import logging
import uuid

logger = logging.getLogger(__name__)

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request
from sqlalchemy.orm import Session

from core.database import get_db
from core.permissions import is_central_admin, require_tenant_roles
from core.tenant import (
    DEFAULT_PUBLIC_TENANT,
    TenantContext,
    get_tenant_context,
    load_tenant_aliases_from_db,
    resolve_canonical_subdomain,
    resolve_tenant_record,
)
from models.municipality import MunicipalityProfile, SectorProfile
from models.representative import Representative
from models.user import User, UserRole
from schemas.municipality import (
    MunicipalityProfileSchema,
    MunicipalityProfileUpdate,
    SectorProfileCreate,
    SectorProfileSchema,
    SectorProfileUpdate,
)

router = APIRouter(
    prefix="/api/v1/municipality",
    tags=["Municipality (पालिका प्रोफाइल तथा क्षेत्र)"],
)


def seed_profile_if_empty(db: Session, tenant_id: Optional[str] = None) -> Optional[MunicipalityProfile]:
    """Looks up the tenant's MunicipalityProfile in Postgres; if missing for an existing Tenant, initializes it from Tenant + Nepal Master."""
    canonical_sub = resolve_canonical_subdomain(db, tenant_id)
    t = resolve_tenant_record(db, tenant_id or canonical_sub)
    by_sub, _ = load_tenant_aliases_from_db(db)

    tenant_keys = list(
        dict.fromkeys(
            [
                k
                for k in [
                    canonical_sub,
                    (tenant_id or "").strip(),
                    str(t.id) if t else "",
                    t.subdomain.lower() if t and t.subdomain else "",
                    *by_sub.get(canonical_sub, []),
                ]
                if k
            ]
        )
    )

    if canonical_sub == DEFAULT_PUBLIC_TENANT:
        profile = (
            db.query(MunicipalityProfile)
            .filter(
                (MunicipalityProfile.tenant_id.in_(tenant_keys))
                | (MunicipalityProfile.tenant_id.is_(None))
            )
            .first()
        )
        if profile:
            return profile
    else:
        profile = (
            db.query(MunicipalityProfile)
            .filter(
                (MunicipalityProfile.tenant_id.in_(tenant_keys))
                | (MunicipalityProfile.id == (tenant_id or "").strip())
            )
            .first()
        )
        if profile:
            return profile

    if not t:
        return None

    from core.nepal_master import load_census_summary_for_slug, lookup_nepal_master

    clean_np = t.name_np or canonical_sub
    clean_en = t.name_en or canonical_sub.title()
    palika_type = "गाउँपालिका" if "गाउँपालिका" in clean_np else "नगरपालिका"
    master = lookup_nepal_master(clean_np or canonical_sub, "")
    dist_val = (master.get("district") if master else "") or ""
    prov_val = (master.get("province") if master else "") or ""
    wards_val = int(master.get("wardCount") or 0) if master else 0
    area_val = float(master.get("areaSqKm") or 0.0) if master else 0.0
    demo_init: dict = {}
    if master:
        if master.get("centerLat"):
            demo_init["centerLat"] = master["centerLat"]
        if master.get("centerLon"):
            demo_init["centerLon"] = master["centerLon"]

    census = load_census_summary_for_slug(canonical_sub, dist_val)
    c_ov = (census.get("overview") or {}) if isinstance(census, dict) else {}
    c_pop = int(c_ov.get("total_population") or 0)
    c_hh = int(c_ov.get("total_households") or 0)
    if c_ov:
        if c_pop:
            demo_init["totalPopulation"] = c_pop
        if c_ov.get("male_population"):
            demo_init["male"] = int(c_ov["male_population"])
        if c_ov.get("female_population"):
            demo_init["female"] = int(c_ov["female_population"])
        if c_hh:
            demo_init["households"] = c_hh
        if c_ov.get("average_household_size"):
            demo_init["averageFamilySize"] = c_ov["average_household_size"]
        if c_ov.get("sex_ratio"):
            demo_init["sexRatio"] = c_ov["sex_ratio"]
        if c_ov.get("population_density"):
            demo_init["density"] = c_ov["population_density"]
        if c_ov.get("literacy_rate"):
            demo_init["literacyRate"] = c_ov["literacy_rate"]
        if c_ov.get("male_literacy_rate"):
            demo_init["maleLiteracyRate"] = c_ov["male_literacy_rate"]
        if c_ov.get("female_literacy_rate"):
            demo_init["femaleLiteracyRate"] = c_ov["female_literacy_rate"]
        if c_ov.get("area_sq_km") and not area_val:
            area_val = float(c_ov["area_sq_km"])

    profile = MunicipalityProfile(
        id=str(uuid.uuid4()),
        tenant_id=t.subdomain.lower(),
        name_np=clean_np,
        name_en=clean_en,
        district=dist_val,
        province=prov_val,
        type=palika_type,
        headquarters=f"{clean_np}, {dist_val}" if dist_val else clean_np,
        ward_count=wards_val,
        area_sq_km=area_val,
        elevation_meters=str(c_ov.get("elevation_meters") or ""),
        introduction=(
            f"{clean_np} नेपालको {prov_val} अन्तर्गत {dist_val} जिल्लामा अवस्थित "
            f"स्थानीय तह हो। नागरिक सेवा प्रवाहलाई द्रुत, पारदर्शी तथा प्रविधिमैत्री बनाउन "
            f"म्युनिसिपल डिजिटल ट्विन प्रणाली स्थापना गरिएको छ।"
        ),
        total_population=c_pop,
        total_households=c_hh,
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
        demographics=demo_init,
        ai_summary=f"{clean_np}को डिजिटल ट्विन प्रोफाइल सिर्जना गरिएको छ।",
    )
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return profile


def build_profile_response(profile: MunicipalityProfile, db: Session) -> dict:
    """Build the enriched profile response directly from Postgres DB tables with strict tenant isolation."""
    from core.nepal_master import (
        get_executive_role_labels,
        is_urban_municipality,
        lookup_nepal_master,
        official_domain_for,
    )

    eff_sub = resolve_canonical_subdomain(db, profile.tenant_id)
    is_panchpokhari = eff_sub == DEFAULT_PUBLIC_TENANT
    by_sub, _ = load_tenant_aliases_from_db(db)
    t_row = resolve_tenant_record(db, profile.tenant_id)

    master_entry = lookup_nepal_master(profile.name_en or profile.name_np or eff_sub, profile.district or "")
    is_urban = is_urban_municipality(profile.type or "", profile.name_np or "", profile.name_en or "")
    labels = get_executive_role_labels(is_urban)
    domain = official_domain_for(master_entry["slug"] if master_entry else (profile.name_en or eff_sub or ""))

    rep_tenant_keys = list(
        dict.fromkeys(
            [
                k
                for k in [
                    profile.tenant_id,
                    eff_sub,
                    str(t_row.id) if t_row else "",
                    t_row.subdomain.lower() if t_row and t_row.subdomain else "",
                    *by_sub.get(eff_sub, []),
                ]
                if k
            ]
        )
    )

    reps_query = db.query(Representative)
    if is_panchpokhari:
        reps_query = reps_query.filter(
            (Representative.tenant_id.in_(rep_tenant_keys)) | (Representative.tenant_id.is_(None))
        )
    elif rep_tenant_keys:
        reps_query = reps_query.filter(Representative.tenant_id.in_(rep_tenant_keys))
    reps = reps_query.order_by(Representative.ward_no).all()

    def find_rep(condition):
        return next((r for r in reps if condition(r)), None)

    mayor_rep = find_rep(
        lambda r: not r.ward_no
        and (
            (r.designation and "अध्यक्ष" in r.designation and "उपाध्यक्ष" not in r.designation)
            or (r.designation and "Mayor" in r.designation and "Deputy" not in r.designation)
            or (r.designation and "प्रमुख" in r.designation and "उपप्रमुख" not in r.designation and "प्रशासकीय" not in r.designation)
        )
    )
    deputy_rep = find_rep(
        lambda r: not r.ward_no
        and r.designation
        and ("उपाध्यक्ष" in r.designation or "उपप्रमुख" in r.designation or "Deputy" in r.designation)
    )
    cao_rep = find_rep(
        lambda r: not r.ward_no
        and r.designation
        and (
            "अधिकृत" in r.designation
            or "CAO" in r.designation
            or "Officer" in r.designation
            or "प्रशासकीय" in r.designation
        )
    )
    spokesperson_rep = find_rep(lambda r: bool(r.designation and "प्रवक्ता" in r.designation))

    # Tenant-scoped HRMS lookup (for CAO / photo resolution without requiring /employees auth)
    tenant_emps = []
    try:
        from sqlalchemy import or_ as _sa_or
        from models.employee import Employee

        emp_q = db.query(Employee)
        if is_panchpokhari:
            emp_q = emp_q.filter((Employee.tenant_id.in_(rep_tenant_keys)) | (Employee.tenant_id.is_(None)))
        elif rep_tenant_keys:
            emp_q = emp_q.filter(Employee.tenant_id.in_(rep_tenant_keys))
        tenant_emps = emp_q.filter(
            _sa_or(Employee.photo_url.isnot(None), Employee.designation.ilike("%प्रमुख प्रशासकीय%"))
        ).all()
    except Exception:
        tenant_emps = []

    cao_emp = next((e for e in tenant_emps if e.designation and "प्रमुख प्रशासकीय" in e.designation), None)

    saved_ld = profile.leadership if isinstance(profile.leadership, dict) else {}
    saved_mayor = saved_ld.get("mayor") or {}
    saved_deputy = saved_ld.get("deputyMayor") or {}
    saved_cao = saved_ld.get("chiefOfficer") or {}
    saved_spokesperson = saved_ld.get("spokesperson") or {}

    def get_initials(name: str) -> str:
        if not name:
            return "PL"
        parts = name.strip().split()
        if len(parts) >= 2:
            return f"{parts[0][0]}{parts[1][0]}"
        return name[:2]

    def_mayor_name = "प्रविष्ट गर्न बाँकी"
    def_mayor_role = labels["mayorRole"]
    def_mayor_phone = ""
    def_mayor_email = f"{labels['mayorEmailPrefix']}@{domain}"

    def_deputy_name = "प्रविष्ट गर्न बाँकी"
    def_deputy_role = labels["deputyRole"]
    def_deputy_phone = ""
    def_deputy_email = f"{labels['deputyEmailPrefix']}@{domain}"

    def_cao_name = cao_emp.full_name if cao_emp else "प्रमुख प्रशासकीय अधिकृत"
    def_cao_role = cao_emp.designation if cao_emp and cao_emp.designation else "प्रमुख प्रशासकीय अधिकृत"
    def_cao_phone = cao_emp.contact_phone if cao_emp and cao_emp.contact_phone else ""
    def_cao_email = cao_emp.email if cao_emp and cao_emp.email else f"cao@{domain}"

    def_spokesperson_name = "प्रविष्ट गर्न बाँकी"
    def_spokesperson_role = labels["spokespersonRole"]
    def_spokesperson_phone = ""
    def_spokesperson_email = f"spokesperson@{domain}"

    mayor_name = saved_mayor.get("name") or (mayor_rep.name if mayor_rep else def_mayor_name)
    mayor_role = saved_mayor.get("designation") or (mayor_rep.designation if mayor_rep else def_mayor_role)
    mayor_phone = saved_mayor.get("phone") or (mayor_rep.phone if mayor_rep else None) or def_mayor_phone
    mayor_email = saved_mayor.get("email") or (mayor_rep.email if mayor_rep else None) or def_mayor_email

    deputy_name = saved_deputy.get("name") or (deputy_rep.name if deputy_rep else def_deputy_name)
    deputy_role = saved_deputy.get("designation") or (deputy_rep.designation if deputy_rep else def_deputy_role)
    deputy_phone = saved_deputy.get("phone") or (deputy_rep.phone if deputy_rep else None) or def_deputy_phone
    deputy_email = saved_deputy.get("email") or (deputy_rep.email if deputy_rep else None) or def_deputy_email

    cao_name = saved_cao.get("name") or (cao_rep.name if cao_rep else def_cao_name)
    cao_role = saved_cao.get("designation") or (cao_rep.designation if cao_rep else def_cao_role)
    cao_phone = saved_cao.get("phone") or (cao_rep.phone if cao_rep else None) or def_cao_phone
    cao_email = saved_cao.get("email") or (cao_rep.email if cao_rep else None) or def_cao_email

    spokesperson_name = saved_spokesperson.get("name") or (spokesperson_rep.name if spokesperson_rep else def_spokesperson_name)
    spokesperson_role = saved_spokesperson.get("designation") or (spokesperson_rep.designation if spokesperson_rep else def_spokesperson_role)
    spokesperson_phone = saved_spokesperson.get("phone") or (spokesperson_rep.phone if spokesperson_rep else None) or def_spokesperson_phone
    spokesperson_email = saved_spokesperson.get("email") or (spokesperson_rep.email if spokesperson_rep else None) or def_spokesperson_email

    def _norm_name(val: Optional[str]) -> str:
        return (val or "").strip().rstrip("ा")

    def resolve_leader_photo(
        person_name: Optional[str],
        primary_rep: Any = None,
        saved_obj: Optional[dict] = None,
        emp_fallback: Any = None,
    ) -> Optional[str]:
        target = _norm_name(person_name)
        if target:
            for r in reps:
                if r.photo_url and _norm_name(r.name) == target:
                    return r.photo_url
            for e in tenant_emps:
                if e.photo_url and _norm_name(e.full_name) == target:
                    return e.photo_url
        if saved_obj and saved_obj.get("photoUrl"):
            return saved_obj.get("photoUrl")
        if primary_rep and getattr(primary_rep, "photo_url", None):
            return primary_rep.photo_url
        if emp_fallback and getattr(emp_fallback, "photo_url", None):
            return emp_fallback.photo_url
        return None

    mayor_photo = resolve_leader_photo(mayor_name, mayor_rep, saved_mayor)
    deputy_photo = resolve_leader_photo(deputy_name, deputy_rep, saved_deputy)
    cao_photo = resolve_leader_photo(cao_name, cao_rep, saved_cao, cao_emp)
    spokesperson_photo = resolve_leader_photo(spokesperson_name, spokesperson_rep, saved_spokesperson)

    leaders = [
        {
            "name": mayor_name,
            "role": mayor_role,
            "phone": mayor_phone,
            "email": mayor_email,
            "badge": "कार्यकारी प्रमुख",
            "color": "#0f4c81",
            "initials": get_initials(mayor_name),
            "photoUrl": mayor_photo,
        },
        {
            "name": deputy_name,
            "role": deputy_role,
            "phone": deputy_phone,
            "email": deputy_email,
            "badge": "न्यायिक समिति संयोजक",
            "color": "#047857",
            "initials": get_initials(deputy_name),
            "photoUrl": deputy_photo,
        },
        {
            "name": cao_name,
            "role": cao_role,
            "phone": cao_phone,
            "email": cao_email,
            "badge": "प्रशासनिक प्रमुख",
            "color": "#b45309",
            "initials": get_initials(cao_name),
            "photoUrl": cao_photo,
        },
        {
            "name": spokesperson_name,
            "role": spokesperson_role,
            "phone": spokesperson_phone,
            "email": spokesperson_email,
            "badge": "सञ्चार तथा समन्वय",
            "color": "#6d28d9",
            "initials": get_initials(spokesperson_name),
            "photoUrl": spokesperson_photo,
        },
    ]

    cur_demo = dict(profile.demographics) if isinstance(profile.demographics, dict) else {}
    total_pop = profile.total_population if profile.total_population is not None else (cur_demo.get("totalPopulation") or 0)
    total_hh = profile.total_households if profile.total_households is not None else (cur_demo.get("households") or 0)
    if total_pop:
        cur_demo["totalPopulation"] = total_pop
    if total_hh:
        cur_demo["households"] = total_hh

    male_val = cur_demo.get("male") or 0
    female_val = cur_demo.get("female") or 0
    if male_val and female_val:
        cur_demo["sexRatio"] = round((male_val / female_val) * 100, 2)
    if total_pop and total_hh:
        cur_demo["averageFamilySize"] = round(total_pop / total_hh, 2)
    area = (
        profile.area_sq_km
        if profile.area_sq_km is not None
        else (master_entry.get("areaSqKm") if master_entry else 0.0)
    )
    if total_pop and area:
        cur_demo["density"] = round(total_pop / area, 1)

    lat_val = (
        cur_demo.get("centerLat")
        or (master_entry.get("centerLat") if master_entry else None)
        or 27.7172
    )
    lon_val = (
        cur_demo.get("centerLon")
        or (master_entry.get("centerLon") if master_entry else None)
        or 85.3240
    )

    return {
        "id": profile.id,
        "name": profile.name_np,
        "nameNp": profile.name_np,
        "nameEn": profile.name_en,
        "district": profile.district,
        "province": profile.province,
        "type": profile.type,
        "isUrban": is_urban,
        "officialDomain": domain,
        "website": (saved_ld.get("website") if isinstance(saved_ld, dict) else None)
        or (master_entry.get("website") if master_entry else f"https://www.{domain}/"),
        "executiveBoardTitle": labels["boardTitle"],
        "officeTitle": labels["officeTitle"],
        "headquarters": profile.headquarters or (master_entry.get("nameNp") if master_entry else profile.name_np),
        "totalWards": profile.ward_count or (master_entry.get("wardCount") if master_entry else 0),
        "totalAreaSqKm": area,
        "elevationMeters": profile.elevation_meters or "",
        "introduction": profile.introduction or "",
        "coordinates": {"lat": lat_val, "lng": lon_val},
        "boundaries": profile.boundaries if isinstance(profile.boundaries, dict) else {},
        "culturalIdentity": profile.cultural_identity if isinstance(profile.cultural_identity, list) else [],
        "goodPractices": profile.good_practices if isinstance(profile.good_practices, list) else [],
        "annualBudget": profile.annual_budget or "",
        "internalRevenue": profile.internal_revenue or "",
        "aiSummary": profile.ai_summary or "",
        "panoramaUrl": profile.panorama_url or "",
        "totalPopulation": total_pop,
        "totalHouseholds": total_hh,
        "totalSchools": profile.total_schools,
        "totalHealthPosts": profile.total_health_posts,
        "demographics": cur_demo,
        "financials": {
            "annualBudget": profile.annual_budget or "",
            "internalRevenue": profile.internal_revenue or "",
            "fiscalYear": "२०८१/८२",
        },
        "leadership": {
            "mayor": {"name": mayor_name, "designation": mayor_role, "phone": mayor_phone, "email": mayor_email, "photoUrl": mayor_photo},
            "deputyMayor": {"name": deputy_name, "designation": deputy_role, "phone": deputy_phone, "email": deputy_email, "photoUrl": deputy_photo},
            "chiefOfficer": {"name": cao_name, "designation": cao_role, "phone": cao_phone, "email": cao_email, "photoUrl": cao_photo},
            "spokesperson": {"name": spokesperson_name, "designation": spokesperson_role, "phone": spokesperson_phone, "email": spokesperson_email, "photoUrl": spokesperson_photo},
        },
        "leaders": leaders,
    }


# ─── Endpoints ───────────────────────────────────────────────────────────────

@router.get("/profile")
def get_profile(
    request: Request,
    fiscal_year: Optional[str] = Query(None, alias="fiscalYear"),
    tenant_id: Optional[str] = Query(None, description="Tenant subdomain or UUID"),
    x_tenant_id: Optional[str] = Header(None, alias="X-Tenant-Id"),
    db: Session = Depends(get_db)
):
    """पालिका प्रोफाइल प्राप्त गर्नुहोस् (मल्टि-टेनेन्ट र जनप्रतिनिधि तालिकाबाट लाइभ नेतृत्व सहित)"""
    eff_tenant = (tenant_id or x_tenant_id or "").strip()
    if not eff_tenant:
        from api.routers.auth import _get_token_payload
        from models.user import User
        payload = _get_token_payload(request)
        if payload and payload.get("sub"):
            u = db.query(User).filter(User.id == payload.get("sub"), User.deleted_at == None).first()
            if u and u.tenant_id and u.tenant_id not in ("all", "*"):
                eff_tenant = u.tenant_id

    profile = seed_profile_if_empty(db, eff_tenant)
    if not profile:
        raise HTTPException(status_code=404, detail="Municipality profile not found")
    return build_profile_response(profile, db)


@router.put("/profile")
def update_profile(
    request: Request,
    data: MunicipalityProfileUpdate,
    tenant_id: Optional[str] = Query(None, description="Tenant subdomain or UUID"),
    x_tenant_id: Optional[str] = Header(None, alias="X-Tenant-Id"),
    current_user: User = Depends(require_tenant_roles(
        UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.IT_ADMIN, UserRole.CAO, UserRole.PLANNING_OFFICER
    )),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db)
):
    """पालिका प्रोफाइल अद्यावधिक गर्नुहोस् र जनप्रतिनिधि तालिकामा नेतृत्व सिंक्रोनाइज गर्नुहोस्"""
    if is_central_admin(current_user):
        eff_tenant = (tenant_id or x_tenant_id or ctx.write_tenant_id or "").strip()
    else:
        eff_tenant = ctx.write_tenant_id

    profile = seed_profile_if_empty(db, eff_tenant)
    if not profile:
        raise HTTPException(status_code=404, detail="Municipality profile not found")

    raw_data = data.model_dump(exclude_unset=True)
    leadership_val = raw_data.pop("leadership", None)
    leaders_val = raw_data.pop("leaders", None)
    demographics_val = raw_data.pop("demographics", None)
    male_pop = raw_data.pop("male_population", None)
    female_pop = raw_data.pop("female_population", None)


    for field, value in raw_data.items():
        if value is not None and hasattr(profile, field):
            setattr(profile, field, value)

    # Persist demographics to MunicipalityProfile JSONB column
    cur_demo = dict(profile.demographics or {})
    if demographics_val and isinstance(demographics_val, dict):
        cur_demo.update(demographics_val)
        if "totalPopulation" in demographics_val and demographics_val["totalPopulation"] is not None:
            profile.total_population = int(demographics_val["totalPopulation"])
        if "households" in demographics_val and demographics_val["households"] is not None:
            profile.total_households = int(demographics_val["households"])
        if "male" in demographics_val and demographics_val["male"] is not None:
            cur_demo["male"] = int(demographics_val["male"])
        if "female" in demographics_val and demographics_val["female"] is not None:
            cur_demo["female"] = int(demographics_val["female"])

    if male_pop is not None:
        cur_demo["male"] = int(male_pop)
    if female_pop is not None:
        cur_demo["female"] = int(female_pop)

    if profile.total_population:
        cur_demo["totalPopulation"] = profile.total_population
    if profile.total_households:
        cur_demo["households"] = profile.total_households

    if cur_demo.get("male") and cur_demo.get("female"):
        cur_demo["sexRatio"] = round((cur_demo["male"] / cur_demo["female"]) * 100, 2)
    if profile.total_population and profile.total_households:
        cur_demo["averageFamilySize"] = round(profile.total_population / profile.total_households, 2)
    if profile.total_population and profile.area_sq_km:
        cur_demo["density"] = round(profile.total_population / profile.area_sq_km, 1)

    profile.demographics = cur_demo

    # Persist leadership to MunicipalityProfile JSONB column
    if leadership_val is not None:
        profile.leadership = leadership_val
    elif leaders_val is not None and isinstance(leaders_val, list):
        profile.leadership = {
            "mayor": leaders_val[0] if len(leaders_val) > 0 else {},
            "deputyMayor": leaders_val[1] if len(leaders_val) > 1 else {},
            "chiefOfficer": leaders_val[2] if len(leaders_val) > 2 else {},
            "spokesperson": leaders_val[3] if len(leaders_val) > 3 else {},
        }

    # Leadership sync: Single Source of Truth – update representatives & HRMS employees tables (tenant-scoped)
    def sync_leadership(role_type: str, info: dict):
        if not info or not info.get("name"):
            return
        rep_q = db.query(Representative)
        emp_q_tenant = profile.tenant_id
        if emp_q_tenant and emp_q_tenant not in ["panchpokhari", "default", "all", "digitaltwin", "f07c2bcc-81ad-4e27-aeff-1a65f04e9f06"]:
            rep_q = rep_q.filter(Representative.tenant_id == emp_q_tenant)
        else:
            rep_q = rep_q.filter((Representative.tenant_id == "panchpokhari") | (Representative.tenant_id == None))
        reps = rep_q.all()
        target = None

        if role_type == "mayor":
            target = next(
                (r for r in reps if not r.ward_no and r.designation and
                 (("अध्यक्ष" in r.designation and "उपाध्यक्ष" not in r.designation) or
                  ("प्रमुख" in r.designation and "उपप्रमुख" not in r.designation and "प्रशासकीय" not in r.designation))), None
            )
        elif role_type == "deputyMayor":
            target = next(
                (r for r in reps if not r.ward_no and r.designation and ("उपाध्यक्ष" in r.designation or "उपप्रमुख" in r.designation)), None
            )
        elif role_type == "chiefOfficer":
            target = next(
                (r for r in reps if not r.ward_no and r.designation and (
                    "अधिकृत" in r.designation or "CAO" in r.designation or "प्रशासकीय" in r.designation
                )), None
            )
            # Only sync into HRMS Employee if the name isn't already an elected Representative
            is_rep_match = any((r.name or "").strip() == info["name"].strip() for r in reps)
            if not is_rep_match:
                try:
                    from models.employee import Employee
                    emp_q = db.query(Employee).filter(Employee.designation.ilike("%प्रमुख प्रशासकीय%"))
                    if emp_q_tenant and emp_q_tenant not in ["panchpokhari", "default", "all", "digitaltwin", "f07c2bcc-81ad-4e27-aeff-1a65f04e9f06"]:
                        emp_q = emp_q.filter(Employee.tenant_id == emp_q_tenant)
                    cao_emp = emp_q.first()
                    if cao_emp:
                        cao_emp.full_name = info["name"]
                        if info.get("phone"):
                            cao_emp.contact_phone = info["phone"]
                        if info.get("email"):
                            cao_emp.email = info["email"]
                        db.add(cao_emp)
                except Exception as exc:
                    logger.warning("Failed to sync CAO employee info for tenant %s: %s", emp_q_tenant, exc)
        elif role_type == "spokesperson":
            # Only sync into a dedicated spokesperson representative row; never overwrite Ward 3 chairperson
            target = next(
                (r for r in reps if r.designation and "प्रवक्ता" in r.designation and "वडा अध्यक्ष" not in r.designation), None
            )

        if target:
            if info.get("name"):
                target.name = info["name"]
            if info.get("phone"):
                target.phone = info["phone"]
            if info.get("email"):
                target.email = info["email"]
            if info.get("designation") and role_type != "spokesperson":
                target.designation = info["designation"]
            db.add(target)

    active_ld = profile.leadership or {}
    if active_ld.get("mayor"):
        sync_leadership("mayor", active_ld["mayor"])
    if active_ld.get("deputyMayor"):
        sync_leadership("deputyMayor", active_ld["deputyMayor"])
    if active_ld.get("chiefOfficer"):
        sync_leadership("chiefOfficer", active_ld["chiefOfficer"])
    if active_ld.get("spokesperson"):
        sync_leadership("spokesperson", active_ld["spokesperson"])

    db.add(profile)
    db.commit()
    db.refresh(profile)
    return build_profile_response(profile, db)


@router.post("/sync-official-profile")
def sync_official_profile(
    request: Request,
    tenant_id: Optional[str] = Query(None, description="Tenant subdomain or UUID"),
    x_tenant_id: Optional[str] = Header(None, alias="X-Tenant-Id"),
    current_user: User = Depends(require_tenant_roles(
        UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.IT_ADMIN, UserRole.CAO, UserRole.PLANNING_OFFICER
    )),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """७५३ पालिका मास्टर डाटासेट तथा आधिकारिक .gov.np बाट प्रोफाइल र वडा संरचना सिङ्क गर्नुहोस्"""
    from core.nepal_master import (
        get_executive_role_labels,
        is_urban_municipality,
        lookup_nepal_master,
        official_domain_for,
    )
    from models.setting import SystemSetting
    from models.tenant import Tenant
    from models.ward import Ward

    if is_central_admin(current_user):
        eff_tenant = (tenant_id or x_tenant_id or ctx.write_tenant_id or "").strip()
    else:
        eff_tenant = ctx.write_tenant_id

    profile = seed_profile_if_empty(db, eff_tenant)
    t_row = db.query(Tenant).filter((Tenant.id == profile.tenant_id) | (Tenant.subdomain == profile.tenant_id)).first()
    master = lookup_nepal_master(profile.name_en or profile.name_np or profile.tenant_id or "", profile.district or "")

    updated_fields = []
    if master:
        if not profile.district:
            profile.district = master["district"]
            updated_fields.append("district")
        if not profile.province:
            profile.province = master["province"]
            updated_fields.append("province")
        if master.get("type"):
            profile.type = master["type"]
        if master.get("wardCount") and (not profile.ward_count or profile.ward_count != int(master["wardCount"])):
            profile.ward_count = int(master["wardCount"])
            updated_fields.append("wardCount")
        if master.get("areaSqKm") and (not profile.area_sq_km or profile.area_sq_km == 0.0):
            profile.area_sq_km = float(master["areaSqKm"])
            updated_fields.append("areaSqKm")

    slug = master["slug"] if master else (t_row.subdomain if t_row else profile.tenant_id or "palika")
    domain = official_domain_for(slug)
    is_urban = is_urban_municipality(profile.type or "", profile.name_np or "", profile.name_en or "")
    labels = get_executive_role_labels(is_urban)
    total_wards = int(profile.ward_count or (master["wardCount"] if master else 7) or 7)

    # Ensure wards 1..total_wards exist for tenant
    target_tid = t_row.id if t_row else profile.tenant_id
    existing_wards = db.query(Ward).filter(
        Ward.tenant_id.in_([k for k in {target_tid, profile.tenant_id, t_row.subdomain if t_row else None} if k])
    ).all()
    existing_nums = {w.ward_number for w in existing_wards}
    created_wards = 0
    for wn in range(1, total_wards + 1):
        if wn not in existing_nums:
            db.add(Ward(
                id=uuid.uuid4(),
                tenant_id=profile.tenant_id,
                ward_number=wn,
                name=f"वडा नं. {wn}",
                is_active=True,
            ))
            created_wards += 1

    # Sync basic SystemSetting keys
    sync_kv = {
        "palika_name": profile.name_np or (t_row.name_np if t_row else ""),
        "district": profile.district or "",
        "province": profile.province or "",
        "total_wards": str(total_wards),
        "office_title": labels["officeTitle"],
        "website": (master.get("website") if master else f"https://www.{domain}/"),
        "email": f"info@{domain}",
    }
    setting_tid = t_row.subdomain if t_row else profile.tenant_id
    for k, v in sync_kv.items():
        if not v:
            continue
        existing_s = db.query(SystemSetting).filter(SystemSetting.tenant_id == setting_tid, SystemSetting.key == k).first()
        if existing_s:
            if not existing_s.value or "panchpokharimun" in existing_s.value and "panchpokhari" not in str(setting_tid).lower():
                existing_s.value = v
        else:
            db.add(SystemSetting(id=str(uuid.uuid4()), tenant_id=setting_tid, key=k, value=v))

    db.add(profile)
    db.commit()
    db.refresh(profile)
    return {
        "success": True,
        "message": f"{profile.name_np} को प्रोफाइल र {total_wards} वडा संरचना सिङ्क गरियो।",
        "updatedFields": updated_fields,
        "createdWards": created_wards,
        "profile": build_profile_response(profile, db),
    }


@router.get("/sectors", response_model=List[SectorProfileSchema])
def get_sectors(
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """सबै क्षेत्रीय प्रोफाइलहरू प्राप्त गर्नुहोस् (शिक्षा, स्वास्थ्य, पर्यटन, आदि)"""
    return ctx.filter_query(db.query(SectorProfile), SectorProfile).all()


@router.post("/sectors", response_model=SectorProfileSchema)
def create_sector(
    data: SectorProfileCreate,
    current_user: User = Depends(require_tenant_roles(
        UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.IT_ADMIN, UserRole.CAO, UserRole.PLANNING_OFFICER
    )),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    eff_tid = data.tenant_id if (is_central_admin(current_user) and data.tenant_id) else ctx.write_tenant_id
    sector = SectorProfile(
        id=str(uuid.uuid4()),
        sector_name=data.sector_name,
        description=data.description,
        stats=data.stats,
        highlights=data.highlights,
        tenant_id=eff_tid,
    )
    db.add(sector)
    db.commit()
    db.refresh(sector)
    return sector


@router.put("/sectors/{id}", response_model=SectorProfileSchema)
def update_sector(
    id: str,
    data: SectorProfileUpdate,
    current_user: User = Depends(require_tenant_roles(
        UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.IT_ADMIN, UserRole.CAO, UserRole.PLANNING_OFFICER
    )),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    sector = ctx.filter_query(db.query(SectorProfile), SectorProfile).filter(SectorProfile.id == id).first()
    if not sector:
        raise HTTPException(status_code=404, detail="Sector not found")
    for field, value in data.dict(exclude_unset=True).items():
        if field == "tenant_id" and not is_central_admin(current_user):
            continue
        setattr(sector, field, value)
    db.commit()
    db.refresh(sector)
    return sector


@router.delete("/sectors/{id}")
def delete_sector(
    id: str,
    current_user: User = Depends(require_tenant_roles(
        UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.IT_ADMIN, UserRole.CAO, UserRole.PLANNING_OFFICER
    )),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    sector = ctx.filter_query(db.query(SectorProfile), SectorProfile).filter(SectorProfile.id == id).first()
    if not sector:
        raise HTTPException(status_code=404, detail="Sector not found")
    db.delete(sector)
    db.commit()
    return {"success": True, "message": f"Sector '{sector.sector_name}' deleted"}
