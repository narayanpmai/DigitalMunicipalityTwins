from fastapi import APIRouter, Depends, HTTPException, Query, Header, Request
from sqlalchemy.orm import Session
from typing import List, Optional, Dict, Any
from datetime import datetime
import logging
import uuid

logger = logging.getLogger(__name__)

from core.database import get_db
from core.tenant import TenantContext, get_tenant_context
from api.routers.auth import require_roles
from models.user import User, UserRole
from models.ward import Ward
from models.representative import Representative

WARD_EDIT_ROLES = (
    UserRole.SUPER_ADMIN,
    UserRole.ADMIN,
    UserRole.CAO,
    UserRole.IT_ADMIN,
    UserRole.PLANNING_OFFICER,
    UserRole.WARD_USER,
)
WARD_CREATE_ROLES = (UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.CAO, UserRole.IT_ADMIN)

router = APIRouter(
    prefix="/api/v1/wards",
    tags=["Wards (वडा कार्यालयहरू)"]
)


@router.get("")
@router.get("/")
def get_wards(
    request: Request,
    tenant_id: Optional[str] = Query(None),
    x_tenant_id: Optional[str] = Header(None, alias="X-Tenant-Id"),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    from core.tenant import resolve_canonical_subdomain
    eff_tenant = resolve_canonical_subdomain(
        db, tenant_id or x_tenant_id or (ctx.tenant_subdomain if not ctx.is_all else "")
    )

    query = ctx.filter_query(db.query(Ward), Ward)
    wards = query.order_by(Ward.ward_number).all()

    if not wards and eff_tenant and eff_tenant not in ["all", "*"]:
        import os as _os
        import json as _json
        from models.tenant import Tenant
        from models.municipality import MunicipalityProfile
        from models.setting import SystemSetting
        from core.nepal_master import lookup_nepal_master, load_census_summary_for_slug, canonical_district_key

        t_row = db.query(Tenant).filter((Tenant.subdomain == eff_tenant) | (Tenant.id == eff_tenant)).first()
        prof = db.query(MunicipalityProfile).filter(MunicipalityProfile.tenant_id.in_([eff_tenant, str(t_row.id) if t_row else eff_tenant])).first()
        tw_row = db.query(SystemSetting).filter(SystemSetting.tenant_id.in_([eff_tenant, str(t_row.id) if t_row else eff_tenant]), SystemSetting.key == "total_wards").first()

        dist_hint = (prof.district if prof and prof.district else "") or ""
        lookup_q = (t_row.name_np if t_row and t_row.name_np else None) or (t_row.subdomain if t_row else eff_tenant)
        master_entry = lookup_nepal_master(lookup_q, dist_hint) or lookup_nepal_master(eff_tenant, dist_hint)

        slug_for_files = (master_entry.get("slug") if master_entry else eff_tenant) or eff_tenant
        dist_key = canonical_district_key((master_entry.get("districtEn") if master_entry else "") or dist_hint)

        ward_geo_meta: Dict[int, Dict[str, Any]] = {}
        ward_geo_path = _os.path.join(_os.path.dirname(__file__), "..", "..", "data", "nepal_wards", f"{slug_for_files}_wards.json")
        if _os.path.exists(ward_geo_path):
            try:
                with open(ward_geo_path, "r", encoding="utf-8") as wf:
                    wdata = _json.load(wf)
                for feat in wdata.get("features", []):
                    wp = feat.get("properties") or {}
                    if dist_key and wp.get("district") and canonical_district_key(str(wp.get("district"))) != dist_key:
                        continue
                    wno = int(wp.get("ward_number") or wp.get("WARD") or 0)
                    if wno > 0:
                        ward_geo_meta[wno] = wp
            except Exception as exc:
                logger.warning("Failed to parse ward GeoJSON metadata %s: %s", ward_geo_path, exc)

        ward_cnt = (
            (int(tw_row.value) if tw_row and str(tw_row.value).isdigit() else 0)
            or (int(prof.ward_count) if prof and prof.ward_count else 0)
            or (int(master_entry.get("wardCount")) if master_entry and master_entry.get("wardCount") else 0)
            or len(ward_geo_meta)
            or 7
        )
        census_data = load_census_summary_for_slug(slug_for_files, dist_hint)
        c_wards = {
            int(w.get("ward_no") or 0): w
            for w in (census_data.get("wards") or [])
            if isinstance(w, dict) and w.get("ward_no")
        } if isinstance(census_data, dict) else {}

        for w_num in range(1, ward_cnt + 1):
            cw = c_wards.get(w_num) or {}
            wp = ward_geo_meta.get(w_num) or {}
            w_tot = int(cw.get("total") or 0)
            w_male = int(cw.get("male") or 0)
            w_female = int(cw.get("female") or 0)
            w_hh = int(cw.get("households") or 0)
            w_area = round(float(wp["area_km2"]), 2) if wp.get("area_km2") is not None else None
            w_name = f"वडा नं. {w_num} ({cw['name_np']})" if cw.get("name_np") else f"वडा नं. {w_num}"
            db.add(Ward(
                id=uuid.uuid4(),
                tenant_id=eff_tenant,
                ward_number=w_num,
                name=w_name,
                area_sq_km=w_area,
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
            ))
        db.commit()
        wards = query.filter(Ward.tenant_id == eff_tenant).order_by(Ward.ward_number).all()

    if ctx.allowed_tenant_ids:
        reps = db.query(Representative).filter(Representative.tenant_id.in_(ctx.allowed_tenant_ids), Representative.is_current == True).all()
    else:
        reps = ctx.filter_query(db.query(Representative), Representative).filter(Representative.is_current == True).all()

    rep_map = {}
    for r in reps:
        if r.ward_no is not None:
            rep_map[int(r.ward_no)] = r

    results = []
    for w in wards:
        d = w.to_dict()
        rep = rep_map.get(int(w.ward_number))
        if rep:
            d["wardChairName"] = rep.name
            d["chairperson"] = rep.name
            if rep.phone:
                d["phone"] = rep.phone
            if rep.email:
                d["email"] = rep.email
            if rep.photo_url:
                d["photoUrl"] = rep.photo_url
        d["wardNo"] = int(w.ward_number)
        results.append(d)
    return results


@router.get("/stats")
def get_ward_stats(
    tenant_id: Optional[str] = Query(None),
    x_tenant_id: Optional[str] = Header(None, alias="X-Tenant-Id"),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    wards = ctx.filter_query(db.query(Ward), Ward).all()

    total_pop = sum(int(w.total_population or w.population or 0) for w in wards)
    total_hh = sum(int(w.households or 0) for w in wards)
    total_schools = sum(int(w.schools or 0) for w in wards)
    total_hp = sum(int(w.health_posts or 0) for w in wards)
    total_area = sum(float(w.area_sq_km or 0) for w in wards)
    avg_literacy = round(sum(float(w.literacy_rate or 0) for w in wards) / len(wards), 1) if wards else 0.0

    return {
        "totalWards": len(wards),
        "totalPopulation": total_pop,
        "totalHouseholds": total_hh,
        "totalSchools": total_schools,
        "totalHealthPosts": total_hp,
        "totalAreaSqKm": round(total_area, 2),
        "averageLiteracyRate": avg_literacy
    }


@router.get("/{ward_number}")
def get_ward(
    ward_number: int,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    ward = ctx.filter_query(db.query(Ward), Ward).filter(Ward.ward_number == ward_number).first()
    if not ward:
        raise HTTPException(status_code=404, detail="Ward not found")
    d = ward.to_dict()
    rep = ctx.filter_query(db.query(Representative), Representative).filter(
        Representative.ward_no == ward_number,
        Representative.is_current == True
    ).first()
    if rep:
        d["wardChairName"] = rep.name
        d["chairperson"] = rep.name
        if rep.phone:
            d["phone"] = rep.phone
        if rep.email:
            d["email"] = rep.email
        if rep.photo_url:
            d["photoUrl"] = rep.photo_url
    d["wardNo"] = int(ward.ward_number)
    return d


@router.put("/{ward_number}")
def update_ward(
    ward_number: int,
    payload: Dict[str, Any],
    current_user: User = Depends(require_roles(*WARD_EDIT_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    if ctx.scoped_ward and int(ward_number) != ctx.scoped_ward:
        raise HTTPException(status_code=403, detail="तपाईंलाई अन्य वडाको प्रोफाइल सम्पादन गर्न अनुमति छैन।")

    ward = ctx.filter_query(db.query(Ward), Ward).filter(Ward.ward_number == ward_number).first()
    if not ward:
        raise HTTPException(status_code=404, detail="Ward not found")

    if "name" in payload and payload["name"]:
        ward.name = str(payload["name"]).strip()
    if "wardChairName" in payload or "chairperson" in payload:
        name = payload.get("wardChairName") or payload.get("chairperson")
        ward.ward_chair_name = name
        ward.chairperson = name
        # Also sync to representative table if exists in the same tenant
        rep = ctx.filter_query(db.query(Representative), Representative).filter(
            Representative.ward_no == ward_number,
            Representative.is_current == True
        ).first()
        if rep:
            rep.name = name
            if "phone" in payload and payload["phone"]:
                rep.phone = payload["phone"]

    if "secretary" in payload: ward.secretary = payload["secretary"]
    if "phone" in payload: ward.phone = payload["phone"]
    if "officeLocation" in payload: ward.office_location = payload["officeLocation"]
    if "population" in payload and payload["population"] not in (None, ""):
        ward.population = int(payload["population"])
        ward.total_population = int(payload["population"])
    if "households" in payload and payload["households"] not in (None, ""):
        ward.households = int(payload["households"])
    if "literacyRate" in payload and payload["literacyRate"] not in (None, ""):
        ward.literacy_rate = float(payload["literacyRate"])
    if "areaSqKm" in payload and payload["areaSqKm"] not in (None, ""):
        ward.area_sq_km = float(payload["areaSqKm"])
    if "schools" in payload and payload["schools"] not in (None, ""):
        ward.schools = int(payload["schools"])
    if "healthPosts" in payload and payload["healthPosts"] not in (None, ""):
        ward.health_posts = int(payload["healthPosts"])
    if "description" in payload: ward.description = payload["description"]
    if "mainSettlement" in payload: ward.main_settlement = payload["mainSettlement"]

    ward.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(ward)
    return ward.to_dict()


@router.post("")
@router.post("/")
def create_ward(
    payload: Dict[str, Any],
    current_user: User = Depends(require_roles(*WARD_CREATE_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    w_no = int(payload.get("wardNumber", 1))
    existing = ctx.filter_query(db.query(Ward), Ward).filter(Ward.ward_number == w_no).first()
    if existing:
        raise HTTPException(status_code=400, detail="Ward with this number already exists in this municipality")

    new_ward = Ward(
        id=uuid.uuid4(),
        tenant_id=ctx.effective_tenant_id,
        ward_number=w_no,
        name=payload.get("name", f"वडा नं. {w_no}"),
        ward_chair_name=payload.get("wardChairName") or payload.get("chairperson"),
        chairperson=payload.get("chairperson") or payload.get("wardChairName"),
        secretary=payload.get("secretary"),
        phone=payload.get("phone"),
        office_location=payload.get("officeLocation"),
        population=int(payload.get("population", 0)),
        total_population=int(payload.get("population", 0)),
        households=int(payload.get("households", 0)),
        area_sq_km=float(payload.get("areaSqKm", 0)),
        is_active=True,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow()
    )
    db.add(new_ward)
    db.commit()
    db.refresh(new_ward)
    return new_ward.to_dict()
