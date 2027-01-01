from fastapi import APIRouter, Depends, HTTPException, Query, Body, Header, UploadFile, File, Request
from sqlalchemy.orm import Session
from sqlalchemy import func, text, or_
from typing import List, Optional, Any, Dict
import logging
import uuid
from core.database import get_db
from core.tenant import TenantContext, get_tenant_context
from models.demographics import Household, DemographicCategory, DemographicIndicator, DemographicValue
from schemas.demographics import HouseholdResponse, DashboardStats
from models.user import User, UserRole
from api.routers.auth import get_current_user
from core.permissions import require_staff_access, require_tenant_roles
from utils.household_sync import (
    serialize_household,
    standardize_household_codes,
    next_available_matrix_code,
    recompute_household_rollups,
    normalize_member,
    import_kobo_excel_source,
    encode_plus_code,
)

ADMIN_ROLES = (UserRole.SUPER_ADMIN, UserRole.IT_ADMIN, UserRole.CAO, UserRole.ADMIN)
WARD_AND_ADMIN_ROLES = (*ADMIN_ROLES, UserRole.WARD_USER, UserRole.DATA_ENTRY)
logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/v1/demographics",
    tags=["Demographics"]
)

# ─── Summary endpoint ───────────────────────────────────────────────────────

@router.get("/summary")
def get_summary(
    tenant_id: Optional[str] = Query(None),
    x_tenant_id: Optional[str] = Header(None, alias="X-Tenant-Id"),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    """Comprehensive demographic summary for public portal, synced directly from Postgres DB tables."""
    from api.routers.municipality import seed_profile_if_empty

    eff_tenant = tenant_id or x_tenant_id or (ctx.tenant_subdomain if not ctx.is_all else None)
    profile = seed_profile_if_empty(db, eff_tenant)
    demo = dict(profile.demographics) if (profile and isinstance(profile.demographics, dict)) else {}

    hh_q = ctx.filter_query(db.query(Household), Household)
    total_hh_survey = hh_q.count()
    at_risk_survey = hh_q.filter(Household.is_at_risk == True).count()
    disability_count = int(hh_q.with_entities(func.sum(Household.disability_count)).scalar() or 0)

    total_pop = int(profile.total_population) if (profile and profile.total_population is not None) else int(demo.get("totalPopulation") or 0)
    total_hh = int(profile.total_households) if (profile and profile.total_households is not None) else int(demo.get("households") or 0)
    male_sum = int(demo.get("male") or 0)
    female_sum = int(demo.get("female") or 0)
    area = float(profile.area_sq_km) if (profile and profile.area_sq_km is not None) else 0.0
    wards_cnt = int(profile.ward_count) if (profile and profile.ward_count is not None) else 0

    avg_fam = demo.get("averageFamilySize") or (round(total_pop / total_hh, 2) if total_hh else 0.0)
    sex_ratio = demo.get("sexRatio") or (round((male_sum / female_sum * 100), 2) if female_sum else 0.0)
    density = demo.get("density") or (round(total_pop / area, 1) if area else 0.0)

    return {
        "municipalityName": (profile.name_np if profile and profile.name_np else "स्थानीय तह"),
        "population": {
            "total": total_pop,
            "male": male_sum,
            "female": female_sum,
            "households": total_hh,
            "avgHouseholdSize": avg_fam,
            "sexRatio": sex_ratio,
            "density": density,
            "areaSqKm": area,
            "wards": wards_cnt,
        },
        "ageStructure": {
            "under15": demo.get("ageUnder15Pct", 0),
            "workingAge": demo.get("workingAgePct", 0),
            "elderly65Plus": demo.get("elderly65PlusPct", 0),
            "dependencyRatio": demo.get("dependencyRatio", 0),
        },
        "literacy": {
            "totalRate": demo.get("literacyRate") or 0.0,
            "maleRate": demo.get("maleLiteracyRate") or 0.0,
            "femaleRate": demo.get("femaleLiteracyRate") or 0.0,
            "higherEdu": demo.get("higherEduPct", 0),
            "slcPassed": demo.get("slcPassedPct", 0),
            "noEdu": demo.get("noEduPct", 0),
        },
        "housing": {
            "privateHouses": total_hh,
            "permanent": demo.get("permanentHousingPct", 0),
            "semiPermanent": demo.get("semiPermanentHousingPct", 0),
            "temporary": demo.get("temporaryHousingPct", 0),
            "pipedWater": demo.get("pipedWaterPct", 0),
            "electricity": demo.get("electricityPct", 0),
            "toilet": demo.get("toiletPct", 0),
            "internet": demo.get("internetPct", 0),
        },
        "disability": {
            "total": disability_count,
            "rate": demo.get("disabilityRatePct") if (demo.get("disabilityRatePct") is not None and disability_count == 0) else (round((disability_count / total_pop * 100), 1) if total_pop else 0.0),
        },
        "economic": {
            "active": demo.get("economicallyActive") or 0,
            "agriculture": demo.get("agriculturePct", 0),
            "participationRate": demo.get("participationRate") or 0.0,
            "abroad": demo.get("abroad") or 0,
        },
        "householdRegistry": {
            "registeredCount": total_hh_survey,
            "highRiskCount": at_risk_survey,
            "officialHouseholds": total_hh,
        },
    }

# ─── Official NSO Nepal Census 2021 Dataset ─────────────────────────────────

@router.get("/census-2021")
def get_nso_census_2021(
    tenant_id: Optional[str] = Query(None),
    x_tenant_id: Optional[str] = Header(None, alias="X-Tenant-Id"),
    db: Session = Depends(get_db),
):
    """Returns official National Statistics Office (NSO Nepal) Census 2021 demographic dataset."""
    from core.nepal_master import load_census_summary_for_slug
    from core.tenant import resolve_canonical_subdomain

    eff_sub = resolve_canonical_subdomain(db, tenant_id or x_tenant_id)
    data = load_census_summary_for_slug(eff_sub)
    if data:
        return data
    raise HTTPException(status_code=404, detail="Census 2021 dataset not found")

# ─── Dashboard stats (legacy) ────────────────────────────────────────────────

@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    tenant_id: Optional[str] = Query(None),
    x_tenant_id: Optional[str] = Header(None, alias="X-Tenant-Id"),
    db: Session = Depends(get_db)
):
    from api.routers.municipality import seed_profile_if_empty

    eff_tenant = tenant_id or x_tenant_id
    profile = seed_profile_if_empty(db, eff_tenant)
    demo = dict(profile.demographics) if (profile and isinstance(profile.demographics, dict)) else {}

    total_households = int(profile.total_households or demo.get("households") or 0) if profile else 0
    total_population = int(profile.total_population or demo.get("totalPopulation") or 0) if profile else 0
    male_count = int(demo.get("male") or 0)
    female_count = int(demo.get("female") or 0)
    at_risk = int(demo.get("highRiskHouses") or 0)

    return DashboardStats(
        total_households=total_households,
        total_population=total_population,
        male_count=male_count,
        female_count=female_count,
        at_risk_households=at_risk,
        safe_households=max(0, total_households - at_risk),
    )

# ─── Household list ──────────────────────────────────────────────────────────

@router.get("/households")
def get_households(
    skip: int = 0,
    limit: int = 50000,
    ward: Optional[int] = None,
    search: Optional[str] = None,
    status: Optional[str] = None,
    risk: Optional[str] = None,
    current_user: User = Depends(require_staff_access),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    limit = max(1, min(int(limit or 500), 10000))
    skip = max(0, int(skip or 0))
    query = ctx.filter_query(db.query(Household), Household)
    eff_ward = ctx.scoped_ward or ward
    if eff_ward and eff_ward > 0:
        query = query.filter(Household.ward_number == eff_ward)
    if search:
        s = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Household.household_name.ilike(s),
                Household.matrix_house_no.ilike(s),
                Household.tole.ilike(s),
                Household.contact_phone.ilike(s),
                Household.citizenship_no.ilike(s),
            )
        )
    if status and status != "all":
        query = query.filter(Household.verification_status == status)
    if risk and risk != "all":
        query = query.filter(Household.risk_level == risk)
    rows = query.order_by(Household.ward_number.asc(), Household.sequence.asc(), Household.household_name.asc()).offset(skip).limit(limit).all()
    return [serialize_household(h) for h in rows]


@router.get("/households/lg-stats")
def get_households_lg_stats(
    ward: Optional[int] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    """Returns dynamic LGProfile-style summary counters computed from Household & FamilyMembers."""
    q = ctx.filter_query(db.query(Household), Household)
    eff_ward = ctx.scoped_ward or ward
    if eff_ward and eff_ward > 0:
        q = q.filter(Household.ward_number == eff_ward)
    rows = q.all()
    total_households = len(rows)
    total_pop = 0
    senior_cnt = 0
    disability_cnt = 0
    social_sec_cnt = 0
    at_risk_cnt = 0
    standardized_cnt = 0
    members_populated_cnt = 0

    for hh in rows:
        members = hh.family_members if isinstance(hh.family_members, list) else []
        meta = hh.meta_data if isinstance(hh.meta_data, dict) else {}
        meta_size = int(meta.get("familySize") or 0) if str(meta.get("familySize") or "").isdigit() else 0
        fam_size = len(members) if (len(members) > 1 or meta_size <= 1) and len(members) > 0 else (meta_size or 1)
        total_pop += fam_size
        senior_cnt += int(meta.get("seniorCitizenCount") or 0) if str(meta.get("seniorCitizenCount") or "").isdigit() else sum(1 for m in members if isinstance(m, dict) and m.get("isSeniorCitizen"))
        disability_cnt += int(hh.disability_count or 0)
        social_sec_cnt += int(hh.social_security_count or 0)
        if hh.is_at_risk or (hh.risk_level in ("medium", "high")):
            at_risk_cnt += 1
        if hh.matrix_house_no and str(hh.matrix_house_no).startswith("P"):
            standardized_cnt += 1
        if len(members) > 0:
            members_populated_cnt += 1

    return {
        "totalHouseholds": total_households,
        "totalPopulation": total_pop,
        "seniorCitizensCount": senior_cnt,
        "disabilityCount": disability_cnt,
        "socialSecurityCount": social_sec_cnt,
        "atRiskHouseholds": at_risk_cnt,
        "standardizedCount": standardized_cnt,
        "membersPopulatedCount": members_populated_cnt,
    }


@router.get("/households/matrix-summary")
def get_households_matrix_summary(
    ward: Optional[int] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Privacy-safe public household matrix distributions computed from live PostgreSQL household_registries."""
    q = ctx.filter_query(db.query(Household), Household)
    eff_ward = ctx.scoped_ward or ward
    if eff_ward and eff_ward > 0:
        q = q.filter(Household.ward_number == eff_ward)
    rows = q.all()
    total = len(rows)

    housing_counts: Dict[str, int] = {}
    water_counts: Dict[str, int] = {}
    fuel_counts: Dict[str, int] = {}
    ward_stats: Dict[int, Dict[str, Any]] = {}
    safe_water = 0
    electricity_ok = 0
    toilet_ok = 0

    for hh in rows:
        meta = hh.meta_data if isinstance(hh.meta_data, dict) else {}
        h_type = str(
            meta.get("houseType")
            or meta.get("house_type")
            or meta.get("buildingType")
            or meta.get("roofType")
            or "अन्य / अभिलेखीकृत"
        ).strip() or "अन्य / अभिलेखीकृत"
        w_src = str(
            meta.get("waterSource")
            or meta.get("drinkingWaterSource")
            or meta.get("water_source")
            or "पाइप/धारा वा स्थानीय स्रोत"
        ).strip() or "पाइप/धारा वा स्थानीय स्रोत"
        f_type = str(
            meta.get("cookingFuel")
            or meta.get("fuelType")
            or meta.get("cooking_fuel")
            or "दाउरा / एलपी ग्यास"
        ).strip() or "दाउरा / एलपी ग्यास"

        housing_counts[h_type] = housing_counts.get(h_type, 0) + 1
        water_counts[w_src] = water_counts.get(w_src, 0) + 1
        fuel_counts[f_type] = fuel_counts.get(f_type, 0) + 1

        w_low = w_src.lower()
        if any(k in w_low for k in ("पाइप", "धारा", "pipe", "tap", "मूल", "spring", "बोरिङ", "tubewell")):
            safe_water += 1

        elec = meta.get("electricity") or meta.get("lightingSource") or meta.get("hasElectricity")
        if elec is True or (isinstance(elec, str) and elec.lower() not in ("", "no", "छैन", "none", "false")):
            electricity_ok += 1

        toilet = meta.get("toilet") or meta.get("toiletType") or meta.get("hasToilet")
        if toilet is True or (isinstance(toilet, str) and toilet.lower() not in ("", "no", "छैन", "none", "false")):
            toilet_ok += 1

        w_no = int(hh.ward_number or 0)
        if w_no not in ward_stats:
            ward_stats[w_no] = {
                "wardNo": w_no,
                "households": 0,
                "members": 0,
                "verifiedCount": 0,
                "atRiskCount": 0,
                "toles": set(),
            }
        ws = ward_stats[w_no]
        ws["households"] += 1
        members = hh.family_members if isinstance(hh.family_members, list) else []
        meta_size = int(meta.get("familySize") or 0) if str(meta.get("familySize") or "").isdigit() else 0
        ws["members"] += len(members) if len(members) > 0 else (meta_size or 1)
        if str(hh.verification_status or "").lower() in ("verified", "approved", "प्रमाणित"):
            ws["verifiedCount"] += 1
        if hh.is_at_risk or (hh.risk_level in ("medium", "high")):
            ws["atRiskCount"] += 1
        if hh.tole:
            ws["toles"].add(str(hh.tole).strip())

    palette = ["#0284c7", "#10b981", "#f59e0b", "#8b5cf6", "#ef4444", "#0d9488"]

    def _to_dist(counts: Dict[str, int], key_name: str):
        ordered = sorted(counts.items(), key=lambda x: x[1], reverse=True)[:6]
        return [
            {
                key_name: k,
                "count": v,
                "pct": round((v / total) * 100, 1) if total else 0.0,
                "color": palette[i % len(palette)],
            }
            for i, (k, v) in enumerate(ordered)
        ]

    ward_rows = [
        {
            "wardNo": w["wardNo"],
            "households": w["households"],
            "members": w["members"],
            "verifiedCount": w["verifiedCount"],
            "atRiskCount": w["atRiskCount"],
            "sampleToles": ", ".join(sorted(list(w["toles"]))[:4]) or "—",
        }
        for _, w in sorted(ward_stats.items(), key=lambda x: x[0])
        if w["wardNo"] > 0
    ]

    return {
        "totalHouseholds": total,
        "safeWaterCount": safe_water,
        "safeWaterPct": round((safe_water / total) * 100, 1) if total else 0.0,
        "electricityPct": round((electricity_ok / total) * 100, 1) if total else 0.0,
        "toiletPct": round((toilet_ok / total) * 100, 1) if total else 0.0,
        "housingTypes": _to_dist(housing_counts, "type"),
        "waterSources": _to_dist(water_counts, "source"),
        "fuelTypes": _to_dist(fuel_counts, "fuel"),
        "wardSummary": ward_rows,
    }


@router.post("/households/standardize-codes")
def run_standardize_codes(
    payload: Dict[str, Any] = Body(default={}),
    current_user: User = Depends(require_tenant_roles(*ADMIN_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    force_all = bool((payload or {}).get("forceAll", False))
    numbering_mode = str((payload or {}).get("numberingMode") or "odd")
    rows = ctx.filter_query(db.query(Household), Household).all()
    res = standardize_household_codes(db, rows, ctx.effective_tenant_id, force_all=force_all, numbering_mode=numbering_mode)
    return {"status": "ok", **res}


@router.get("/households/next-code")
def get_next_household_code(
    ward: int = Query(1, ge=1, le=35),
    mode: str = Query("even"),
    after: Optional[str] = Query(None),
    current_user: User = Depends(require_tenant_roles(*WARD_AND_ADMIN_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Returns next available odd or even Government Matrix code for a ward."""
    target_ward = ctx.scoped_ward if ctx.scoped_ward else ward
    return next_available_matrix_code(db, ctx.effective_tenant_id, target_ward, mode=mode, after_house_no=after)


@router.post("/households/import-excel")
async def import_households_excel(
    file: UploadFile = File(...),
    current_user: User = Depends(require_tenant_roles(*ADMIN_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Imports single- or multi-sheet Kobo/Census .xlsx workbooks including family_members_details."""
    if not (file.filename or "").lower().endswith((".xlsx", ".xlsm")):
        raise HTTPException(status_code=400, detail="कृपया .xlsx वा .xlsm Excel फाइल अपलोड गर्नुहोस्।")
    data = await file.read()
    existing = ctx.filter_query(db.query(Household), Household).all()
    summary = import_kobo_excel_source(db, data, ctx.effective_tenant_id, existing_households=existing)
    all_rows = ctx.filter_query(db.query(Household), Household).all()
    std_res = standardize_household_codes(db, all_rows, ctx.effective_tenant_id, force_all=False)
    return {"status": "ok", **summary, "standardized": std_res["updated"]}

# ─── Map points (MUST be before /{id}) ───────────────────────────────────────

@router.get("/households/map-points")
def get_map_points(
    ward: Optional[int] = None,
    risk: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    query = db.query(
        Household.id,
        Household.household_name,
        Household.ward_number,
        Household.gps_lat,
        Household.gps_lon,
        Household.risk_level,
        Household.verification_status,
        Household.tole,
        Household.tenant_id,
    )
    query = ctx.filter_query(query, Household)
    eff_ward = ctx.scoped_ward or ward
    if eff_ward and eff_ward > 0:
        query = query.filter(Household.ward_number == eff_ward)
    if risk and risk != "all":
        query = query.filter(Household.risk_level == risk)
    if status and status != "all":
        query = query.filter(Household.verification_status == status)

    rows = query.filter(Household.gps_lat.isnot(None)).limit(50000).all()
    is_auth = ctx.current_user is not None
    return [
        {
            "id":                 str(r.id),
            "householdName":      r.household_name if is_auth else f"घरधुरी #W{r.ward_number or 1}",
            "wardNumber":         r.ward_number,
            "gpsLat":             r.gps_lat,
            "gpsLon":             r.gps_lon,
            "lat":                r.gps_lat,
            "lon":                r.gps_lon,
            "lng":                r.gps_lon,
            "riskLevel":          r.risk_level,
            "verificationStatus": r.verification_status,
            "tole":               r.tole,
        }
        for r in rows
    ]

# ─── Sync GPS ─────────────────────────────────────────────────────────────────

@router.post("/households/sync-gps")
def sync_gps(
    current_user: User = Depends(require_tenant_roles(*ADMIN_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    count = ctx.filter_query(db.query(Household), Household).filter(Household.gps_lat.isnot(None)).count()
    return {"message": "GPS sync complete", "count": count}

# ─── Bulk import ──────────────────────────────────────────────────────────────

@router.post("/households/bulk-import")
@router.post("/households-bulk-import", include_in_schema=False)
def bulk_import(
    payload: Dict[str, Any] = Body(...),
    current_user: User = Depends(require_tenant_roles(*ADMIN_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    try:
        replace_all = payload.get("replaceAll", False)
        households = payload.get("households", [])
        
        if replace_all:
            if ctx.is_all:
                if payload.get("confirmGlobalWipe") is not True:
                    raise HTTPException(
                        status_code=400,
                        detail="सबै पालिकाको घरधुरी डेटा एकैचोटि मेटाउन निषेध गरिएको छ — कृपया विशेष पालिका छान्नुहोस्।"
                    )
                db.query(Household).delete(synchronize_session=False)
            else:
                db.query(Household).filter(Household.tenant_id.in_(ctx.allowed_tenant_ids)).delete(synchronize_session=False)
            db.commit()
            
        count = 0
        import uuid
        for data in households:
            # Generate a new ID if not present
            data_id = data.get("id") or str(uuid.uuid4())
            
            def parse_float(v):
                try:
                    return float(v) if v not in (None, "") else None
                except (ValueError, TypeError):
                    return None
                    
            def parse_int(v):
                try:
                    return int(float(v)) if v not in (None, "") else None
                except (ValueError, TypeError):
                    return None

            # Map keys that might be in camelCase to snake_case for SQLAlchemy model
            hh = Household(
                id=data_id,
                tenant_id=ctx.effective_tenant_id,
                matrix_house_no=data.get("matrixHouseNo") or data.get("matrix_house_no") or f"TMP-{uuid.uuid4().hex[:8]}",
                legacy_house_no=data.get("legacyHouseNo") or data.get("legacy_house_no"),
                former_vdc=data.get("formerVdc") or data.get("former_vdc"),
                ward_number=parse_int(data.get("wardNumber") or data.get("ward_number")) or 1,
                household_name=data.get("householdName") or data.get("household_name") or "Unknown",
                contact_phone=data.get("contactPhone") or data.get("contact_phone"),
                head_gender=data.get("headGender") or data.get("head_gender", "female"),
                ethnicity=data.get("ethnicity"),
                citizenship_no=data.get("citizenshipNo") or data.get("citizenship_no"),
                family_members=data.get("familyMembers") or data.get("family_members", []),
                gps_lat=parse_float(data.get("gpsLat") or data.get("gps_lat") or data.get("latitude")),
                gps_lon=parse_float(data.get("gpsLon") or data.get("gps_lon") or data.get("longitude")),
                tole=data.get("tole"),
                address=data.get("address", "पालिका"),
                house_type=data.get("houseType") or data.get("house_type", "semi-permanent"),
                drinking_water_source=data.get("drinkingWaterSource") or data.get("drinking_water_source"),
                toilet_type=data.get("toiletType") or data.get("toilet_type"),
                cooking_fuel=data.get("cookingFuel") or data.get("cooking_fuel"),
                cadastral_parcel_no=data.get("cadastralParcelNo") or data.get("cadastral_parcel_no"),
                land_ownership=data.get("landOwnership") or data.get("land_ownership"),
                building_permit_status=data.get("buildingPermitStatus") or data.get("building_permit_status"),
                reconstruction_status=data.get("reconstructionStatus") or data.get("reconstruction_status"),
                is_at_risk=bool(data.get("isAtRisk") or data.get("is_at_risk", False)),
                risk_level=data.get("riskLevel") or data.get("risk_level", "low"),
                risk_score=parse_int(data.get("riskScore") or data.get("risk_score")) or 1,
                risk_details=data.get("riskDetails") or data.get("risk_details"),
                verification_status=data.get("verificationStatus") or data.get("verification_status", "approved"),
                meta_data={
                    "familySize": data.get("familySize", 0),
                    "maleCount": data.get("maleCount", 0),
                    "femaleCount": data.get("femaleCount", 0)
                }
            )
            db.add(hh)
            count += 1
            
        db.commit()
        return {"message": f"Successfully imported {count} households", "count": count}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

# ─── Clear all ────────────────────────────────────────────────────────────────

@router.post("/households-clear-all")
def clear_all(
    current_user: User = Depends(require_tenant_roles(*ADMIN_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    if ctx.is_all:
        raise HTTPException(
            status_code=400,
            detail="सुरक्षाको लागि सबै पालिकाको डेटा एकैचोटि खाली गर्न निषेध छ — कृपया पालिका छान्नुहोस्।"
        )
    count = ctx.filter_query(db.query(Household), Household).count()
    ctx.filter_query(db.query(Household), Household).delete(synchronize_session=False)
    db.commit()
    return {"message": "Tenant households cleared", "count": count}

# ─── Demographic Categories ──────────────────────────────────────────────────

@router.get("/categories")
def get_categories(db: Session = Depends(get_db)):
    """All demographic thematic categories."""
    cats = db.query(DemographicCategory).filter(DemographicCategory.is_active == True).order_by(DemographicCategory.display_order).all()
    return [
        {
            "id": c.id, "code": c.code, "name": c.name, "nameEn": c.name_en,
            "description": c.description, "displayOrder": c.display_order,
            "indicatorCount": len(c.indicators)
        }
        for c in cats
    ]

# ─── Demographic Indicators ───────────────────────────────────────────────────

@router.get("/indicators")
def get_demographic_indicators(
    category_id: Optional[str] = None,
    unit_type: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """All demographic indicators, optionally filtered by category."""
    q = db.query(DemographicIndicator).filter(DemographicIndicator.is_active == True)
    if category_id:
        q = q.filter(DemographicIndicator.category_id == category_id)
    if unit_type:
        q = q.filter(DemographicIndicator.unit_type == unit_type)
    inds = q.order_by(DemographicIndicator.display_order).all()
    return [
        {
            "id": i.id, "code": i.code, "name": i.name, "nameEn": i.name_en,
            "categoryId": i.category_id, "unitType": i.unit_type,
            "sourceYear": i.source_year, "displayOrder": i.display_order,
            "valueCount": len(i.values)
        }
        for i in inds
    ]

# ─── Demographic Values ───────────────────────────────────────────────────────

@router.get("/values")
def get_demographic_values(
    indicator_id: Optional[str] = None,
    ward_number: Optional[int] = None,
    segment_key: Optional[str] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    """Demographic values/data points with flexible filters."""
    q = ctx.filter_query(db.query(DemographicValue), DemographicValue)
    if indicator_id:
        q = q.filter(DemographicValue.indicator_id == indicator_id)
    if ward_number is not None:
        q = q.filter(DemographicValue.ward_number == ward_number)
    if segment_key:
        q = q.filter(DemographicValue.segment_key == segment_key)
    vals = q.all()
    return [
        {
            "id": v.id, "indicatorId": v.indicator_id,
            "segmentKey": v.segment_key, "segmentLabel": v.segment_label,
            "wardNumber": v.ward_number,
            "valueNumber": float(v.value_number) if v.value_number is not None else None,
            "valueText": v.value_text, "sourceNote": v.source_note,
            "capturedOn": v.captured_on.isoformat() if v.captured_on else None,
            "localLevelName": v.local_level_name,
        }
        for v in vals
    ]

# ─── Demographic Ward Analytics ───────────────────────────────────────────────

@router.get("/ward-analytics")
def get_ward_analytics(db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    """Live ward-wise population and household breakdown scoped to active tenant."""
    from models.ward import Ward
    from models.master_data import WardMaster, AddressMaster, HouseholdMaster, CitizenMaster
    from models.citizen_360 import HouseholdSocioEconomicProfile

    ward_rows = ctx.filter_query(db.query(Ward), Ward).order_by(Ward.ward_number).all()
    if ward_rows and not ctx.is_panchpokhari:
        hh_rows = ctx.filter_query(db.query(Household).filter(Household.deleted_at.is_(None)), Household).all()
        out = []
        for w in ward_rows:
            w_hh = [h for h in hh_rows if int(h.ward_number or 0) == int(w.ward_number or 0)]
            out.append({
                "ward_number": w.ward_number,
                "total_population": int(w.total_population or w.population or 0),
                "total_households": len(w_hh) or int(w.households or 0),
                "male_count": int(w.male_population or 0),
                "female_count": int(w.female_population or 0),
                "vulnerable_households": sum(1 for h in w_hh if getattr(h, "is_at_risk", False)),
                "bank_access_households": 0,
                "health_insurance_households": 0,
            })
        return out

    wards = ctx.filter_query(db.query(WardMaster), WardMaster).order_by(WardMaster.ward_number).all()
    results = []
    
    for w in wards:
        addr_ids = [a.id for a in ctx.filter_query(db.query(AddressMaster.id).filter(AddressMaster.ward_id == w.id), AddressMaster).all()]
        if not addr_ids:
            hh_count = 0
            pop_count = 0
            male_count = 0
            female_count = 0
            vulnerable_hh = 0
            bank_access = 0
            health_insurance = 0
        else:
            hh_ids = [h.id for h in ctx.filter_query(
                db.query(HouseholdMaster.id).filter(
                    HouseholdMaster.address_id.in_(addr_ids),
                    HouseholdMaster.deleted_at.is_(None)
                ),
                HouseholdMaster,
            ).all()]
            hh_count = len(hh_ids)
            
            if not hh_ids:
                pop_count = 0
                male_count = 0
                female_count = 0
                vulnerable_hh = 0
                bank_access = 0
                health_insurance = 0
            else:
                citizens = ctx.filter_query(
                    db.query(CitizenMaster).filter(
                        CitizenMaster.household_id.in_(hh_ids),
                        CitizenMaster.deleted_at.is_(None)
                    ),
                    CitizenMaster,
                ).all()
                pop_count = len(citizens)
                male_count = sum(1 for c in citizens if c.gender == "पुरुष")
                female_count = sum(1 for c in citizens if c.gender == "महिला")
                
                se_profiles = db.query(HouseholdSocioEconomicProfile).filter(
                    HouseholdSocioEconomicProfile.household_id.in_(hh_ids)
                ).all()
                vulnerable_hh = sum(1 for p in se_profiles if (p.vulnerability_score or 0) >= 60)
                bank_access = sum(1 for p in se_profiles if p.has_bank_account)
                health_insurance = sum(1 for p in se_profiles if p.has_health_insurance)
        
        # Fallback to Ward / Household tables when MDM household master rows are not yet populated
        if hh_count == 0:
            from models.ward import Ward
            ward_rec = ctx.filter_query(db.query(Ward), Ward).filter(Ward.ward_number == w.ward_number).first()
            if ward_rec:
                hh_count = int(getattr(ward_rec, "households", 0) or 0)
                pop_count = int(getattr(ward_rec, "population", 0) or 0)
                male_count = int(getattr(ward_rec, "male_population", 0) or 0)
                female_count = int(getattr(ward_rec, "female_population", 0) or 0)
            if hh_count == 0:
                hh_rows = ctx.filter_query(db.query(Household), Household).filter(Household.ward_number == w.ward_number).all()
                if hh_rows:
                    hh_count = len(hh_rows)
                    pop_count = sum(int(h.total_members or 0) for h in hh_rows)
                    male_count = sum(int(h.male_count or 0) for h in hh_rows)
                    female_count = sum(int(h.female_count or 0) for h in hh_rows)
                    vulnerable_hh = sum(1 for h in hh_rows if h.is_at_risk)

        results.append({
            "ward_number": w.ward_number,
            "total_population": pop_count,
            "total_households": hh_count,
            "male_count": male_count,
            "female_count": female_count,
            "vulnerable_households": vulnerable_hh,
            "bank_access_households": bank_access,
            "health_insurance_households": health_insurance
        })
        
    return results


@router.get("/ward-profile-summary/{ward_number}")
def get_ward_profile_summary(
    ward_number: int,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """
    Comprehensive Ward Profile Summary (वडा वस्तुस्थिति अध्ययन) combining:
      - 14 Population Data indicators (जनसांख्यिक तथ्याङ्क)
      - 10 Household & Economic Status indicators (घरधुरी तथा आर्थिक अवस्था)
    Dynamically aggregated from Household Matrix Registry (`households`),
    Ward Profile (`wards`), Census 2021, Vital Events, Businesses & Cooperatives.
    """
    from models.ward import Ward

    hh_rows = (
        ctx.filter_query(db.query(Household).filter(Household.deleted_at.is_(None)), Household)
        .filter(Household.ward_number == ward_number)
        .all()
    )
    ward_rec = (
        ctx.filter_query(db.query(Ward), Ward)
        .filter(Ward.ward_number == ward_number)
        .first()
    )

    # ── Population accumulators ────────────────────────────────────────────
    surveyed_hh = len(hh_rows)
    total_pop = 0
    male_pop = 0
    female_pop = 0
    other_pop = 0

    age_0_5 = 0
    age_6_15 = 0
    age_16_40 = 0
    age_41_59 = 0
    age_60_plus = 0

    disability_total = 0
    disability_by_class: Dict[str, int] = {"क (पूर्ण)": 0, "ख (अति)": 0, "ग (मध्यम)": 0, "घ (सामान्य)": 0}
    single_women = 0
    single_men = 0

    caste_counts: Dict[str, int] = {}
    language_counts: Dict[str, int] = {}
    religion_counts: Dict[str, int] = {}

    permanent_pop = 0
    temporary_pop = 0
    in_migration_hh = 0
    out_migration_hh = 0

    # ── Household & Economic accumulators ──────────────────────────────────
    house_pakki = 0
    house_ardhapakki = 0
    house_kachhi = 0

    landless_hh = 0
    own_house_hh = 0
    rented_house_hh = 0

    income_bands: Dict[str, int] = {
        "रु. १५,००० भन्दा कम": 0,
        "रु. १५,००० – ३०,०००": 0,
        "रु. ३०,००० – ५०,०००": 0,
        "रु. ५०,००० माथि": 0,
    }
    below_poverty_hh = 0
    foreign_migrants = 0
    remittance_hh = 0
    unemployed_youth = 0
    unemployed_women = 0
    self_employed = 0
    bank_account_hh = 0
    cooperative_hh = 0
    social_security_total = 0

    def _safe_int(val, default=0):
        try:
            return int(float(val))
        except Exception:
            return default

    for h in hh_rows:
        meta = h.meta_data if isinstance(h.meta_data, dict) else {}
        members = h.family_members if isinstance(h.family_members, list) else []

        # Members & gender & age breakdown
        if members:
            h_pop = len(members)
            for m in members:
                if not isinstance(m, dict):
                    continue
                g = str(m.get("gender") or m.get("sex") or "").strip().lower()
                if g in ("male", "m", "पुरुष"):
                    male_pop += 1
                elif g in ("female", "f", "महिला"):
                    female_pop += 1
                else:
                    other_pop += 1

                age = _safe_int(m.get("age"), -1)
                if 0 <= age <= 5:
                    age_0_5 += 1
                elif 6 <= age <= 15:
                    age_6_15 += 1
                elif 16 <= age <= 40:
                    age_16_40 += 1
                elif 41 <= age <= 59:
                    age_41_59 += 1
                elif age >= 60:
                    age_60_plus += 1

                marital = str(m.get("marital_status") or m.get("maritalStatus") or "").lower()
                if any(k in marital for k in ("widow", "single_woman", "एकल महिला", "विधवा")):
                    single_women += 1
                elif any(k in marital for k in ("widower", "single_man", "एकल पुरुष", "विधुर")):
                    single_men += 1

                occ = str(m.get("occupation") or m.get("employmentStatus") or "").lower()
                if any(k in occ for k in ("unemployed", "बेरोजगार", "नभएको")):
                    if 16 <= age <= 40:
                        unemployed_youth += 1
                    if g in ("female", "f", "महिला"):
                        unemployed_women += 1
                elif any(k in occ for k in ("business", "self", "entrepreneur", "स्वरोजगार", "उद्यम", "व्यापार")):
                    self_employed += 1
        else:
            h_pop = _safe_int(meta.get("total_members") or meta.get("family_size"), 4)
            hm = _safe_int(meta.get("male_count"), h_pop // 2)
            hf = _safe_int(meta.get("female_count"), h_pop - hm)
            male_pop += hm
            female_pop += hf

        total_pop += h_pop

        # Disability
        d_cnt = _safe_int(h.disability_count, 0)
        disability_total += d_cnt
        if d_cnt > 0:
            dc = str(h.disability_card_type or "").lower()
            if "क" in dc or "red" in dc or "रातो" in dc or "a" == dc:
                disability_by_class["क (पूर्ण)"] += d_cnt
            elif "ख" in dc or "blue" in dc or "निलो" in dc or "b" == dc:
                disability_by_class["ख (अति)"] += d_cnt
            elif "ग" in dc or "yellow" in dc or "पहेंलो" in dc or "c" == dc:
                disability_by_class["ग (मध्यम)"] += d_cnt
            else:
                disability_by_class["घ (सामान्य)"] += d_cnt

        # Caste / Ethnicity, Language, Religion
        eth = (h.ethnicity or meta.get("caste") or meta.get("ethnicity") or "").strip()
        if eth:
            caste_counts[eth] = caste_counts.get(eth, 0) + 1
        lang = (meta.get("mother_tongue") or meta.get("language") or "").strip()
        if lang:
            language_counts[lang] = language_counts.get(lang, 0) + 1
        rel = (meta.get("religion") or "").strip()
        if rel:
            religion_counts[rel] = religion_counts.get(rel, 0) + 1

        # Residence & Migration
        res_type = str(meta.get("residence_type") or meta.get("residenceStatus") or "permanent").lower()
        if "temp" in res_type or "अस्थायी" in res_type or "rent" in res_type or "भाडा" in res_type:
            temporary_pop += h_pop
        else:
            permanent_pop += h_pop
        mig = str(meta.get("migration_status") or "").lower()
        if "in" in mig or "आएको" in mig:
            in_migration_hh += 1
        elif "out" in mig or "गएको" in mig or "बाहिर" in mig:
            out_migration_hh += 1

        # House type
        ht = str(h.house_type or "").lower()
        if any(k in ht for k in ("rcc", "permanent", "पक्की")) and "अर्ध" not in ht and "semi" not in ht:
            house_pakki += 1
        elif any(k in ht for k in ("semi", "अर्धपक्की", "अर्ध")):
            house_ardhapakki += 1
        else:
            house_kachhi += 1

        # Land / House ownership
        lo = str(h.land_ownership or meta.get("ownership") or "").lower()
        if any(k in lo for k in ("landless", "squatter", "सुकुम्बासी", "भूमिहीन", "अव्यवस्थित", "घरविहीन")):
            landless_hh += 1
        elif any(k in lo for k in ("rent", "भाडा", "डेरा")):
            rented_house_hh += 1
        else:
            own_house_hh += 1

        # Income & Poverty
        inc = _safe_int(meta.get("monthly_income_npr") or meta.get("monthlyIncome"), -1)
        if inc >= 0:
            if inc < 15000:
                income_bands["रु. १५,००० भन्दा कम"] += 1
                below_poverty_hh += 1
            elif inc < 30000:
                income_bands["रु. १५,००० – ३०,०००"] += 1
            elif inc < 50000:
                income_bands["रु. ३०,००० – ५०,०००"] += 1
            else:
                income_bands["रु. ५०,००० माथि"] += 1
        elif meta.get("below_poverty") or meta.get("is_poor"):
            below_poverty_hh += 1

        # Foreign Employment / Remittance
        fm = _safe_int(h.foreign_migrants_count, 0)
        foreign_migrants += fm
        if fm > 0 or meta.get("remittance_dependent"):
            remittance_hh += 1

        # Bank & Cooperative & Social Security
        if meta.get("has_bank_account") or meta.get("bank_account"):
            bank_account_hh += 1
        if meta.get("in_cooperative") or meta.get("cooperative_member"):
            cooperative_hh += 1
        social_security_total += _safe_int(h.social_security_count, 0)

    # Fallback / Enrich from Ward Profile & Cross-Module Live Tables
    ward_pop = int(getattr(ward_rec, "population", 0) or 0) if ward_rec else 0
    ward_hh = int(getattr(ward_rec, "households", 0) or 0) if ward_rec else 0
    ward_male = int(getattr(ward_rec, "male_population", 0) or 0) if ward_rec else 0
    ward_female = int(getattr(ward_rec, "female_population", 0) or 0) if ward_rec else 0

    eff_hh = max(surveyed_hh, ward_hh)
    eff_pop = max(total_pop, ward_pop)
    eff_male = male_pop if male_pop > 0 else ward_male
    eff_female = female_pop if female_pop > 0 else ward_female
    avg_family_size = round(eff_pop / eff_hh, 2) if eff_hh > 0 else 0.0

    if not caste_counts and ward_rec and isinstance(getattr(ward_rec, "caste_distribution", None), dict):
        caste_counts = {str(k): _safe_int(v) for k, v in ward_rec.caste_distribution.items() if _safe_int(v) > 0}
    if not language_counts and ward_rec and isinstance(getattr(ward_rec, "mother_tongues", None), dict):
        language_counts = {str(k): _safe_int(v) for k, v in ward_rec.mother_tongues.items() if _safe_int(v) > 0}

    # Cross-module counts for this ward (Businesses, Vital Migration, Cooperatives)
    try:
        from models.business import Business
        ward_businesses = ctx.filter_query(db.query(Business), Business).filter(Business.ward_number == ward_number).count()
        self_employed = max(self_employed, ward_businesses)
    except Exception:
        pass
    try:
        from models.vital_registration import VitalEvent
        mig_events = (
            ctx.filter_query(db.query(VitalEvent).filter(VitalEvent.deleted_at.is_(None)), VitalEvent)
            .filter(VitalEvent.ward_number == ward_number)
            .all()
        )
        for ev in mig_events:
            et = (ev.event_type or "").lower()
            if "बसाइँसराइ" in et or "migration" in et:
                if "बाहिर" in et or "out" in et:
                    out_migration_hh += 1
                else:
                    in_migration_hh += 1
    except Exception:
        pass

    def _top_list(d: Dict[str, int], limit: int = 6):
        return [{"label": k, "count": v} for k, v in sorted(d.items(), key=lambda x: -x[1])[:limit] if v > 0]

    result = {
        "wardNumber": ward_number,
        "wardName": getattr(ward_rec, "name", None) or f"वडा नं. {ward_number}",
        "surveyedHouseholds": surveyed_hh,
        "hasManualOverride": False,
        "population": {
            "totalPopulation": eff_pop,
            "male": eff_male,
            "female": eff_female,
            "otherGender": other_pop,
            "totalHouseholds": eff_hh,
            "averageFamilySize": avg_family_size,
            "children0To5": age_0_5,
            "children6To15": age_6_15,
            "youth16To40": age_16_40,
            "adult41To59": age_41_59,
            "senior60Plus": age_60_plus,
            "disabilityTotal": disability_total,
            "disabilityByClass": disability_by_class,
            "singleWomen": single_women,
            "singleMen": single_men,
            "casteCommunities": _top_list(caste_counts, 8),
            "languageCommunities": _top_list(language_counts, 6),
            "religionCommunities": _top_list(religion_counts, 6),
            "permanentPopulation": permanent_pop if permanent_pop > 0 else eff_pop,
            "temporaryPopulation": temporary_pop,
            "inMigrationHouseholds": in_migration_hh,
            "outMigrationHouseholds": out_migration_hh,
        },
        "economic": {
            "houseTypes": {
                "pakki": house_pakki,
                "ardhapakki": house_ardhapakki,
                "kachhi": house_kachhi,
            },
            "landlessHouseholds": landless_hh,
            "ownHouseHouseholds": own_house_hh,
            "rentedHouseHouseholds": rented_house_hh,
            "incomeBands": [{"label": k, "count": v} for k, v in income_bands.items()],
            "belowPovertyHouseholds": below_poverty_hh,
            "foreignMigrantsCount": foreign_migrants,
            "remittanceDependentHouseholds": remittance_hh,
            "unemployedYouth": unemployed_youth,
            "unemployedWomen": unemployed_women,
            "selfEmployedEntrepreneurs": self_employed,
            "bankAccountHouseholds": bank_account_hh,
            "cooperativeHouseholds": cooperative_hh,
            "socialSecurityBeneficiaries": social_security_total,
        },
    }

    # Merge any admin/ward-secretary saved overrides from SystemSetting
    try:
        import json as _json
        from models.setting import SystemSetting

        ov_key = f"ward_profile_override_{ward_number}"
        ov_row = (
            ctx.filter_query(db.query(SystemSetting), SystemSetting)
            .filter(SystemSetting.key == ov_key)
            .first()
        )
        if ov_row and ov_row.value:
            ov = _json.loads(ov_row.value)
            if isinstance(ov, dict):
                result["hasManualOverride"] = True
                if isinstance(ov.get("population"), dict):
                    for k, v in ov["population"].items():
                        if k in result["population"] and v is not None:
                            result["population"][k] = v
                if isinstance(ov.get("economic"), dict):
                    for k, v in ov["economic"].items():
                        if k in result["economic"] and v is not None:
                            result["economic"][k] = v
                # Recompute averageFamilySize if pop/hh updated
                p_tot = _safe_int(result["population"].get("totalPopulation"), 0)
                h_tot = _safe_int(result["population"].get("totalHouseholds"), 0)
                if p_tot > 0 and h_tot > 0:
                    result["population"]["averageFamilySize"] = round(p_tot / h_tot, 2)
    except Exception:
        pass

    return result


@router.put("/ward-profile-summary/{ward_number}", dependencies=[Depends(require_staff_access)])
def update_ward_profile_summary(
    ward_number: int,
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Saves admin / ward-secretary edits to the 24 Ward Profile Population & Economic indicators."""
    import json as _json
    from models.setting import SystemSetting

    ov_key = f"ward_profile_override_{ward_number}"
    existing = (
        ctx.filter_query(db.query(SystemSetting), SystemSetting)
        .filter(SystemSetting.key == ov_key)
        .first()
    )
    clean_payload = {
        "population": payload.get("population") if isinstance(payload.get("population"), dict) else {},
        "economic": payload.get("economic") if isinstance(payload.get("economic"), dict) else {},
    }
    serialized = _json.dumps(clean_payload, ensure_ascii=False)
    if existing:
        existing.value = serialized
        existing.updated_at = datetime.utcnow()
    else:
        db.add(
            SystemSetting(
                id=str(uuid.uuid4()),
                tenant_id=ctx.write_tenant_id,
                key=ov_key,
                value=serialized,
                category="ward_profile",
            )
        )
    db.commit()
    return get_ward_profile_summary(ward_number=ward_number, db=db, ctx=ctx)


@router.get("/ward-profile-summary-all")
def get_all_ward_profile_summaries(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Returns full Population & Household/Economic summaries for all wards (for Book Publication)."""
    from models.ward import Ward

    wards = (
        ctx.filter_query(db.query(Ward), Ward)
        .order_by(Ward.ward_number.asc())
        .all()
    )
    ward_nums = sorted({int(w.ward_number) for w in wards if getattr(w, "ward_number", None)})
    if not ward_nums:
        ward_nums = list(range(1, 9))
    return [get_ward_profile_summary(ward_number=wn, db=db, ctx=ctx) for wn in ward_nums]

# ─── Baseline Indicators (indicators table, tenant-isolated & fail-closed) ───

def _indicators_tenant_column(db: Session) -> Optional[str]:
    try:
        from sqlalchemy import inspect as sa_inspect
        bind = db.get_bind()
        if bind is None:
            return None
        insp = sa_inspect(bind)
        if not insp.has_table("indicators"):
            return None
        cols = {c["name"] for c in insp.get_columns("indicators")}
        if "tenant_id" in cols:
            return "tenant_id"
        if "tenantId" in cols:
            return '"tenantId"'
    except Exception:
        return None
    return None


@router.get("/baseline-indicators")
def get_baseline_indicators(
    category: Optional[str] = None,
    fiscal_year: Optional[str] = None,
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Document-extracted baseline indicators scoped strictly to the requesting tenant."""
    clauses = []
    params: Dict[str, Any] = {}
    tcol = _indicators_tenant_column(db)
    if not ctx.is_all:
        if tcol:
            clauses.append(f"{tcol} = ANY(:t_ids)")
            params["t_ids"] = list(ctx.allowed_tenant_ids)
        elif not ctx.is_panchpokhari:
            return []
    if category:
        clauses.append('category = :cat')
        params["cat"] = category
    if fiscal_year:
        clauses.append('"fiscalYear" = :fy')
        params["fy"] = fiscal_year
    where = ("WHERE " + " AND ".join(clauses)) if clauses else ""
    params["lim"] = limit
    rows = db.execute(text(f"""
        SELECT id, "nameEn", "nameNp", category, "subCategory", value, unit,
               "fiscalYear", target, percentage, "wardNumber", "verificationStatus", "createdAt"
        FROM indicators {where}
        ORDER BY category, "createdAt" DESC
        LIMIT :lim
    """), params).fetchall()
    return [
        {
            "id": str(r[0]), "nameEn": r[1], "nameNp": r[2], "category": r[3],
            "subCategory": r[4], "value": r[5], "unit": r[6],
            "fiscalYear": r[7], "target": r[8], "percentage": r[9],
            "wardNumber": r[10], "verificationStatus": r[11],
            "createdAt": r[12].isoformat() if r[12] else None,
        }
        for r in rows
    ]

@router.get("/baseline-indicators/stats")
def get_baseline_indicator_stats(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Summary stats for the indicators table scoped strictly to the requesting tenant."""
    clauses = []
    params: Dict[str, Any] = {}
    tcol = _indicators_tenant_column(db)
    if not ctx.is_all:
        if tcol:
            clauses.append(f"{tcol} = ANY(:t_ids)")
            params["t_ids"] = list(ctx.allowed_tenant_ids)
        elif not ctx.is_panchpokhari:
            return {"total": 0, "byCategory": [], "byStatus": {}}
    where = ("WHERE " + " AND ".join(clauses)) if clauses else ""
    total = db.execute(text(f"SELECT COUNT(*) FROM indicators {where}"), params).scalar() or 0
    by_cat = db.execute(text(f"""
        SELECT category, COUNT(*), AVG(percentage), AVG(value)
        FROM indicators {where} GROUP BY category ORDER BY category
    """), params).fetchall()
    by_status = db.execute(text(f"""
        SELECT "verificationStatus", COUNT(*) FROM indicators {where} GROUP BY "verificationStatus"
    """), params).fetchall()
    return {
        "total": total,
        "byCategory": [
            {"category": r[0], "count": r[1], "avgCompletion": round(float(r[2] or 0), 1), "avgValue": round(float(r[3] or 0), 2)}
            for r in by_cat
        ],
        "byStatus": {r[0]: r[1] for r in by_status},
    }

# ─── Upload survey ────────────────────────────────────────────────────────────

@router.post("/upload-survey", dependencies=[Depends(require_staff_access)])
def upload_survey():
    return {"message": "Survey upload received", "count": 0}

@router.post("/import-google-sheet", dependencies=[Depends(require_staff_access)])
def import_google_sheet(payload: Any = Body(...)):
    return {"message": "Google Sheet import queued", "count": 0}

# ─── Single household by ID (MUST be last among /households/* routes) ────────

_VERIFY_RATE_BUCKET: Dict[str, List[float]] = {}

@router.get("/households/verify/{token}")
def verify_house_plate_public(
    token: str,
    request: Request,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Public QR door-plate verification endpoint with rate limiting and anti-enumeration privacy protection."""
    import time

    client_ip = (request.headers.get("x-forwarded-for") or (request.client.host if request.client else "unknown")).split(",")[0].strip()
    now = time.time()
    recent = [t for t in _VERIFY_RATE_BUCKET.get(client_ip, []) if now - t < 60.0]
    if len(recent) >= 30:
        raise HTTPException(status_code=429, detail="धेरै पटक प्रयास गरियो। कृपया १ मिनेट पछि पुनः प्रयास गर्नुहोस्।")
    recent.append(now)
    _VERIFY_RATE_BUCKET[client_ip] = recent

    clean = token.strip()
    hh_by_qr = ctx.filter_query(db.query(Household), Household).filter(Household.qr_token == clean).first()
    if hh_by_qr:
        hh = hh_by_qr
        lookup_mode = "qr_token"
    else:
        hh = ctx.filter_query(db.query(Household), Household).filter(Household.matrix_house_no == clean).first()
        lookup_mode = "matrix_no"

    if not hh:
        raise HTTPException(status_code=404, detail="उल्लेखित QR कोड वा घर नम्बर फेला परेन।")

    from models.municipality import MunicipalityProfile
    prof = ctx.filter_query(db.query(MunicipalityProfile), MunicipalityProfile).first()
    palika_addr_fallback = (prof.name_np if prof and prof.name_np else None) or "स्थानीय तह"

    if lookup_mode == "qr_token":
        raw_name = (hh.household_name or "").strip()
        masked_name = (raw_name[:1] + "***") if len(raw_name) >= 1 else "प्रमाणित घरमूली"
        meta = hh.meta_data if isinstance(hh.meta_data, dict) else {}
        plus_code = str(meta.get("googlePlusCode") or "") or encode_plus_code(
            float(hh.gps_lat) if hh.gps_lat is not None else None,
            float(hh.gps_lon) if hh.gps_lon is not None else None,
        )
        tole_val = hh.tole or ""
        addr_val = hh.address or palika_addr_fallback
    else:
        # Anti-enumeration: sequential matrixHouseNo lookups do not expose GPS Plus Code, tole, or owner name
        masked_name = "गोपनीयताका लागि लुकाइएको (QR स्क्यान गर्नुहोस्)"
        plus_code = ""
        tole_val = ""
        addr_val = palika_addr_fallback

    return {
        "verified": True,
        "lookupMode": lookup_mode,
        "matrixHouseNo": hh.matrix_house_no,
        "wardNumber": hh.ward_number,
        "tole": tole_val,
        "address": addr_val,
        "googlePlusCode": plus_code,
        "verificationStatus": hh.verification_status or "approved",
        "maskedHead": masked_name,
        "isAtRisk": bool(hh.is_at_risk),
        "riskLevel": hh.risk_level or "low",
    }


@router.get("/households/{id}")
def get_household(
    id: str,
    current_user: User = Depends(require_staff_access),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    household = ctx.filter_query(db.query(Household), Household).filter(Household.id == id).first()
    if not household:
        raise HTTPException(status_code=404, detail="Household not found")
    if ctx.scoped_ward and household.ward_number != ctx.scoped_ward:
        raise HTTPException(status_code=403, detail="अन्य वडाको घरधुरी विवरण हेर्न अनुमति छैन।")
    return serialize_household(household)


@router.post("/households/{id}/members")
def add_household_member(
    id: str,
    payload: Dict[str, Any] = Body(...),
    current_user: User = Depends(require_tenant_roles(*WARD_AND_ADMIN_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    hh = ctx.filter_query(db.query(Household), Household).filter(Household.id == id).first()
    if not hh:
        raise HTTPException(status_code=404, detail="Household not found")
    if ctx.scoped_ward and hh.ward_number != ctx.scoped_ward:
        raise HTTPException(status_code=403, detail="अन्य वडाको घरधुरीमा सदस्य थप्न अनुमति छैन।")
    members = list(hh.family_members) if isinstance(hh.family_members, list) else []
    new_member = normalize_member(payload, idx=len(members), house_head_name=hh.household_name or "")
    members.append(new_member)
    hh.family_members = members
    recompute_household_rollups(hh, force_size_from_members=True)
    db.add(hh)
    db.commit()
    db.refresh(hh)
    return serialize_household(hh)


@router.put("/households/{id}/members/{member_id}")
def update_household_member(
    id: str,
    member_id: str,
    payload: Dict[str, Any] = Body(...),
    current_user: User = Depends(require_tenant_roles(*WARD_AND_ADMIN_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    hh = ctx.filter_query(db.query(Household), Household).filter(Household.id == id).first()
    if not hh:
        raise HTTPException(status_code=404, detail="Household not found")
    if ctx.scoped_ward and hh.ward_number != ctx.scoped_ward:
        raise HTTPException(status_code=403, detail="अन्य वडाको परिवार सदस्य सम्पादन गर्न अनुमति छैन।")
    members = list(hh.family_members) if isinstance(hh.family_members, list) else []
    updated_list = []
    found = False
    for idx, m in enumerate(members):
        if str(m.get("id")) == str(member_id) or str(idx) == str(member_id):
            merged = {**m, **payload, "id": m.get("id") or member_id}
            updated_list.append(normalize_member(merged, idx=idx, house_head_name=hh.household_name or ""))
            found = True
        else:
            updated_list.append(m)
    if not found:
        raise HTTPException(status_code=404, detail="परिवार सदस्य फेला परेन।")
    hh.family_members = updated_list
    recompute_household_rollups(hh, force_size_from_members=True)
    db.add(hh)
    db.commit()
    db.refresh(hh)
    return serialize_household(hh)


@router.delete("/households/{id}/members/{member_id}")
def delete_household_member(
    id: str,
    member_id: str,
    current_user: User = Depends(require_tenant_roles(*WARD_AND_ADMIN_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    hh = ctx.filter_query(db.query(Household), Household).filter(Household.id == id).first()
    if not hh:
        raise HTTPException(status_code=404, detail="Household not found")
    if ctx.scoped_ward and hh.ward_number != ctx.scoped_ward:
        raise HTTPException(status_code=403, detail="अन्य वडाको परिवार सदस्य हटाउन अनुमति छैन।")
    members = list(hh.family_members) if isinstance(hh.family_members, list) else []
    remaining = [m for idx, m in enumerate(members) if str(m.get("id")) != str(member_id) and str(idx) != str(member_id)]
    if len(remaining) == len(members):
        raise HTTPException(status_code=404, detail="परिवार सदस्य फेला परेन।")
    hh.family_members = remaining
    recompute_household_rollups(hh, force_size_from_members=True)
    db.add(hh)
    db.commit()
    db.refresh(hh)
    return serialize_household(hh)

@router.put("/households/{id}")
def update_household(
    id: str,
    payload: Any = Body(...),
    current_user: User = Depends(require_tenant_roles(*WARD_AND_ADMIN_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    hh = ctx.filter_query(db.query(Household), Household).filter(Household.id == id).first()
    if not hh:
        raise HTTPException(status_code=404, detail="Household not found")
    if ctx.scoped_ward and hh.ward_number != ctx.scoped_ward:
        raise HTTPException(status_code=403, detail="अन्य वडाको घरधुरी विवरण सम्पादन गर्न अनुमति छैन।")
    
    import re
    def to_snake(name):
        name = re.sub('(.)([A-Z][a-z]+)', r'\1_\2', name)
        return re.sub('([a-z0-9])([A-Z])', r'\1_\2', name).lower()

    for k, v in (payload if isinstance(payload, dict) else {}).items():
        snake_k = to_snake(k)
        if hasattr(hh, snake_k):
            setattr(hh, snake_k, v)
        elif hasattr(hh, k):
            setattr(hh, k, v)
    if ctx.scoped_ward:
        hh.ward_number = ctx.scoped_ward
    if hh.gps_lat is not None and hh.gps_lon is not None:
        meta = dict(hh.meta_data) if isinstance(hh.meta_data, dict) else {}
        meta["googlePlusCode"] = encode_plus_code(float(hh.gps_lat), float(hh.gps_lon))
        hh.meta_data = meta
    recompute_household_rollups(hh, force_size_from_members=bool(isinstance(payload, dict) and "familyMembers" in payload))
    db.commit()
    db.refresh(hh)
    return serialize_household(hh)

@router.put("/households/{id}/verify")
def verify_household(
    id: str,
    payload: Any = Body(...),
    current_user: User = Depends(require_tenant_roles(*WARD_AND_ADMIN_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    hh = ctx.filter_query(db.query(Household), Household).filter(Household.id == id).first()
    if not hh:
        raise HTTPException(status_code=404, detail="Household not found")
    if ctx.scoped_ward and hh.ward_number != ctx.scoped_ward:
        raise HTTPException(status_code=403, detail="अन्य वडाको घरधुरी प्रमाणीकरण गर्न अनुमति छैन।")
    data = payload if isinstance(payload, dict) else {}
    hh.verification_status = data.get("status", "approved")
    hh.verification_remarks = data.get("remarks")
    db.commit()
    db.refresh(hh)
    return hh

@router.delete("/households/{id}")
def delete_household(
    id: str,
    current_user: User = Depends(require_tenant_roles(*WARD_AND_ADMIN_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    hh = ctx.filter_query(db.query(Household), Household).filter(Household.id == id).first()
    if not hh:
        raise HTTPException(status_code=404, detail="Household not found")
    if ctx.scoped_ward and hh.ward_number != ctx.scoped_ward:
        raise HTTPException(status_code=403, detail="अन्य वडाको घरधुरी हटाउन अनुमति छैन।")
    db.delete(hh)
    db.commit()
    return {"message": "Household deleted"}

@router.post("/households")
def create_household(
    payload: Any = Body(...),
    current_user: User = Depends(require_tenant_roles(*WARD_AND_ADMIN_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    import re
    data = payload if isinstance(payload, dict) else {}

    def to_snake(name: str) -> str:
        name = re.sub('(.)([A-Z][a-z]+)', r'\1_\2', name)
        return re.sub('([a-z0-9])([A-Z])', r'\1_\2', name).lower()

    mapped: Dict[str, Any] = {}
    for k, v in data.items():
        snake_k = to_snake(k)
        if hasattr(Household, snake_k):
            mapped[snake_k] = v
        elif hasattr(Household, k):
            mapped[k] = v

    hh = Household(**mapped)
    if not hh.id:
        hh.id = str(uuid.uuid4())
    if not hh.qr_token:
        hh.qr_token = uuid.uuid4().hex[:16]
    hh.tenant_id = ctx.effective_tenant_id
    if ctx.scoped_ward:
        hh.ward_number = ctx.scoped_ward
    elif not hh.ward_number:
        hh.ward_number = 1

    raw_matrix = str(hh.matrix_house_no or "").strip()
    if not raw_matrix or raw_matrix.startswith("TMP-"):
        mode = str(data.get("numberingMode") or "even")
        after_no = data.get("afterHouseNo")
        gen = next_available_matrix_code(db, ctx.effective_tenant_id, int(hh.ward_number), mode=mode, after_house_no=after_no)
        hh.matrix_house_no = gen["matrixHouseNo"]
        hh.sequence = gen["sequence"]
    else:
        existing_dup = db.query(Household).filter(Household.matrix_house_no == raw_matrix).first()
        if existing_dup:
            raise HTTPException(
                status_code=400,
                detail=f"सरकारी म्याट्रिक्स नम्बर '{raw_matrix}' पहिले नै दर्ता छ। कृपया अर्को खाली नम्बर रोज्नुहोस्।",
            )
        hh.matrix_house_no = raw_matrix
        m_seq = re.search(r"-H(\d+)$", raw_matrix, re.IGNORECASE)
        if m_seq:
            hh.sequence = int(m_seq.group(1))

    if hh.gps_lat is not None and hh.gps_lon is not None:
        meta = dict(hh.meta_data) if isinstance(hh.meta_data, dict) else {}
        if not meta.get("googlePlusCode"):
            meta["googlePlusCode"] = encode_plus_code(float(hh.gps_lat), float(hh.gps_lon))
        hh.meta_data = meta

    recompute_household_rollups(hh, force_size_from_members=True)
    db.add(hh)
    db.commit()
    db.refresh(hh)
    return serialize_household(hh)


# ─── GIS Boundary Layers (वडा तथा पालिका सिमाना) ───────────────────────────
import os
import json

DATA_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "data"))
BOUNDARIES_DIR = os.path.join(DATA_DIR, "boundaries")

def _resolve_palika_slug(ctx: TenantContext, explicit_tenant: Optional[str] = None, db: Optional[Session] = None) -> str:
    raw = explicit_tenant or ctx.tenant_subdomain or ctx.effective_tenant_id or ""
    if hasattr(ctx, "allowed_tenant_ids") and ctx.allowed_tenant_ids:
        raw += " " + " ".join(ctx.allowed_tenant_ids)
    raw = raw.lower()
    if any(k in raw for k in ("gaushala", "7c9f1805")):
        return "gaushala"
    if any(k in raw for k in ("benighat", "050b8da4")):
        return "benighatrorang"
    if any(k in raw for k in ("galchhi", "0cea29fe")):
        return "galchhi"
    if any(k in raw for k in ("khadadevi", "khandadevi", "94bf02d3")):
        return "khadadevi"
    if any(k in raw for k in ("helambu", "a18b3cde")):
        return "helambu"
    if any(k in raw for k in ("melamchi", "e4a22081", "c7a7e816")):
        return "melamchi"
    if any(k in raw for k in ("ramechhap", "ramechhapmun", "c65f1379")):
        return "ramechhap"
    if any(k in raw for k in ("panchpokhari", "p5digital", "panchpokharimun", "f07c2bcc")):
        return "panchpokhari"

    import re
    from core.nepal_master import lookup_nepal_master

    def _clean_palika(val: str) -> str:
        c = val.strip().lower()
        for suffix in ("rural municipality", "sub-metropolitan", "metropolitan", "municipality", "gaunpalika", "nagarpalika"):
            c = c.replace(suffix, "")
        hit = lookup_nepal_master(c)
        if hit and hit.get("slug"):
            return str(hit["slug"])
        return re.sub(r"[^a-z0-9]+", "", c) or val.strip().lower()

    if db is not None and explicit_tenant:
        from models.tenant import Tenant
        t = db.query(Tenant).filter((Tenant.id == explicit_tenant) | (Tenant.subdomain == explicit_tenant)).first()
        if t:
            return _clean_palika(t.subdomain or t.name_en or explicit_tenant)

    if explicit_tenant:
        return _clean_palika(explicit_tenant)
    if ctx.tenant_subdomain and ctx.tenant_subdomain not in ("all", "default", "central"):
        return _clean_palika(ctx.tenant_subdomain)
    return "panchpokhari"


_NEPAL_753_CACHE: Optional[List[Dict[str, Any]]] = None

def _lookup_753_municipality(slug: str, district_hint: str = "") -> Optional[Dict[str, Any]]:
    """Auto-match any of Nepal's 753 municipalities from nepal_753_municipalities.geojson."""
    global _NEPAL_753_CACHE
    if _NEPAL_753_CACHE is None:
        master_path = os.path.join(DATA_DIR, "nepal_753_municipalities.geojson")
        if os.path.exists(master_path):
            try:
                with open(master_path, "r", encoding="utf-8") as f:
                    _NEPAL_753_CACHE = json.load(f).get("features", [])
            except Exception:
                _NEPAL_753_CACHE = []
        else:
            _NEPAL_753_CACHE = []

    from core.nepal_master import canonical_district_key, clean_palika_slug

    q_clean = clean_palika_slug(slug)
    q_dist = canonical_district_key(district_hint) if district_hint else ""
    valid_types = {"Gaunpalika", "Nagarpalika", "Upamahanagarpalika", "Mahanagarpalika"}

    candidates = []
    for feat in _NEPAL_753_CACHE:
        props = feat.get("properties") or {}
        if props.get("locallevel_type") not in valid_types or not props.get("locallevel_name_nepali"):
            continue
        if q_dist and canonical_district_key(str(props.get("district") or "")) != q_dist:
            continue
        candidates.append(feat)
    if not candidates:
        candidates = [
            f for f in _NEPAL_753_CACHE
            if (f.get("properties") or {}).get("locallevel_type") in valid_types
        ]

    for feat in candidates:
        props = feat.get("properties") or {}
        en_clean = clean_palika_slug(str(props.get("locallevel_name") or ""))
        if q_clean and en_clean == q_clean:
            return feat
    return None


def _get_tenant_district_hint(db: Optional[Session], ctx: TenantContext, slug: str) -> str:
    if db is None:
        return ""
    try:
        from models.municipality import MunicipalityProfile
        from models.tenant import Tenant
        keys = [k for k in (slug, ctx.tenant_subdomain, ctx.effective_tenant_id) if k]
        prof = db.query(MunicipalityProfile).filter(MunicipalityProfile.tenant_id.in_(keys)).first()
        if prof and prof.district:
            return prof.district
        t = db.query(Tenant).filter((Tenant.subdomain.in_(keys)) | (Tenant.id.in_(keys))).first()
        if t:
            from core.nepal_master import lookup_nepal_master
            m = lookup_nepal_master(t.subdomain or "") or (lookup_nepal_master(t.name_np) if t.name_np else None)
            if m:
                return m.get("districtEn") or m.get("district") or ""
    except Exception as exc:
        logger.warning("Failed to resolve district hint for tenant %s: %s", slug, exc)
    return ""


def _filter_ward_geojson_by_district(wdata: Dict[str, Any], district_hint: str) -> Dict[str, Any]:
    feats = wdata.get("features") or []
    if not feats or not district_hint:
        return wdata
    from core.nepal_master import canonical_district_key
    d_key = canonical_district_key(district_hint)
    if not d_key:
        return wdata
    filtered = [
        ft for ft in feats
        if canonical_district_key(str((ft.get("properties") or {}).get("district") or "")) == d_key
    ]
    if filtered:
        return {**wdata, "features": filtered}
    return wdata


def _geom_center(geom: Optional[Dict[str, Any]]) -> Optional[List[float]]:
    if not isinstance(geom, dict):
        return None
    coords = geom.get("coordinates")
    if not coords:
        return None
    lons: List[float] = []
    lats: List[float] = []

    def _walk(node: Any) -> None:
        if isinstance(node, (list, tuple)):
            if len(node) >= 2 and isinstance(node[0], (int, float)) and isinstance(node[1], (int, float)):
                lons.append(float(node[0]))
                lats.append(float(node[1]))
            else:
                for child in node:
                    _walk(child)

    _walk(coords)
    if not lons or not lats:
        return None
    return [round((min(lats) + max(lats)) / 2.0, 6), round((min(lons) + max(lons)) / 2.0, 6)]


def _fetch_tenant_ward_map(
    db: Optional[Session],
    ctx: Optional[TenantContext] = None,
    explicit_tenant: Optional[str] = None,
) -> Dict[int, Dict[str, Any]]:
    if db is None:
        return {}
    try:
        from models.ward import Ward
        from models.representative import Representative
        from models.tenant import Tenant

        keys: List[str] = []
        if ctx is not None and getattr(ctx, "allowed_tenant_ids", None):
            keys.extend([str(k) for k in ctx.allowed_tenant_ids if k])
        if explicit_tenant:
            t_key = str(explicit_tenant).strip()
            if t_key:
                keys.append(t_key)
                t_row = db.query(Tenant).filter(
                    (Tenant.subdomain == t_key) | (Tenant.id == t_key)
                ).first()
                if t_row:
                    if t_row.subdomain:
                        keys.append(str(t_row.subdomain))
                    if t_row.id:
                        keys.append(str(t_row.id))
        elif ctx is not None:
            for k in (ctx.tenant_subdomain, ctx.effective_tenant_id):
                if k and k not in ("all", "*"):
                    keys.append(str(k))

        dedup_keys = list(dict.fromkeys([k for k in keys if k and k not in ("all", "*")]))
        if dedup_keys:
            wards = db.query(Ward).filter(Ward.tenant_id.in_(dedup_keys)).order_by(Ward.ward_number).all()
            reps = db.query(Representative).filter(
                Representative.tenant_id.in_(dedup_keys),
                Representative.is_current == True
            ).all()
        elif ctx is not None:
            wards = ctx.filter_query(db.query(Ward), Ward).order_by(Ward.ward_number).all()
            reps = ctx.filter_query(db.query(Representative), Representative).filter(Representative.is_current == True).all()
        else:
            return {}

        rep_map = {}
        for r in reps:
            if r.ward_no is not None:
                rep_map[int(r.ward_no)] = r

        ward_map: Dict[int, Dict[str, Any]] = {}
        for w in wards:
            if w.ward_number is None:
                continue
            wno = int(w.ward_number)
            d = w.to_dict()
            rep = rep_map.get(wno)
            if rep:
                d["wardChairName"] = rep.name
                d["chairperson"] = rep.name
                if rep.phone:
                    d["phone"] = rep.phone
                if rep.email:
                    d["email"] = rep.email
            d["wardNo"] = wno
            ward_map[wno] = d
        return ward_map
    except Exception:
        return {}


def _normalize_ward_geojson(
    wdata: Dict[str, Any],
    slug: str,
    db: Optional[Session] = None,
    ctx: Optional[TenantContext] = None,
    explicit_tenant: Optional[str] = None,
    is_outer_fallback: bool = False,
) -> Dict[str, Any]:
    feats = wdata.get("features") or []
    ward_map = _fetch_tenant_ward_map(db, ctx, explicit_tenant)
    normalized: List[Dict[str, Any]] = []

    for ft in feats:
        if not isinstance(ft, dict):
            continue
        props = dict(ft.get("properties") or {})
        raw_wno = props.get("ward_no") or props.get("ward_number") or props.get("WARD")
        w_no: Optional[int] = None
        if raw_wno is not None:
            try:
                parsed = int(float(str(raw_wno).strip()))
                if parsed > 0:
                    w_no = parsed
            except (TypeError, ValueError):
                w_no = None

        if w_no is not None:
            props["ward_no"] = w_no
            props["ward_number"] = w_no
            props["WARD"] = w_no
            props["tenant_id"] = slug

            db_w = ward_map.get(w_no)
            if db_w:
                resolved_name = db_w.get("name") or props.get("ward_name") or props.get("name") or f"वडा नं. {w_no}"
                chair = db_w.get("wardChairName") or db_w.get("chairperson") or ""
                props["ward_name"] = resolved_name
                props["name"] = resolved_name
                props["chairperson"] = chair
                props["ward_chair_name"] = chair
                props["secretary"] = db_w.get("secretary") or ""
                props["phone"] = db_w.get("phone") or ""
                props["email"] = db_w.get("email") or ""
                props["office_location"] = db_w.get("officeLocation") or ""
                props["population"] = int(db_w.get("totalPopulation") or db_w.get("population") or 0)
                props["households"] = int(db_w.get("households") or 0)
                db_area = float(db_w["areaSqKm"]) if db_w.get("areaSqKm") else None
                geo_area = float(props["area_sqkm"]) if props.get("area_sqkm") else None
                preserve_park_geo = bool(
                    props.get("includes_national_park")
                    and geo_area
                    and db_area
                    and db_area < geo_area * 0.8
                )
                if db_area and not preserve_park_geo:
                    props["area_sqkm"] = round(db_area, 2)
                if (
                    not preserve_park_geo
                    and db_w.get("centerLat") is not None
                    and db_w.get("centerLng") is not None
                ):
                    props["center"] = [float(db_w["centerLat"]), float(db_w["centerLng"])]
            else:
                resolved_name = props.get("ward_name") or props.get("name") or f"वडा नं. {w_no}"
                props["ward_name"] = resolved_name
                props["name"] = resolved_name

            if props.get("area_sqkm") is None and props.get("area_km2") is not None:
                try:
                    props["area_sqkm"] = round(float(props["area_km2"]), 2)
                except (TypeError, ValueError):
                    pass

            if not props.get("center"):
                center = _geom_center(ft.get("geometry"))
                if center:
                    props["center"] = center
        elif is_outer_fallback:
            props["is_outer_boundary"] = True
            props["tenant_id"] = slug

        normalized.append({**ft, "properties": props})

    return {**wdata, "tenant_id": slug, "features": normalized}


def _load_tenant_ward_geojson(
    db: Optional[Session],
    ctx: Optional[TenantContext],
    explicit_tenant: Optional[str] = None,
    slug_override: Optional[str] = None,
    dist_override: Optional[str] = None,
) -> Dict[str, Any]:
    """Load, filter by district, normalize, and enrich ward GeoJSON for any tenant."""
    import re
    slug = slug_override or (_resolve_palika_slug(ctx, explicit_tenant, db=db) if ctx is not None else (explicit_tenant or "panchpokhari"))
    dist_hint = dist_override if dist_override is not None else (_get_tenant_district_hint(db, ctx, slug) if ctx is not None else "")

    ward_path = os.path.join(BOUNDARIES_DIR, f"{slug}_wards.json")
    if os.path.exists(ward_path):
        try:
            with open(ward_path, "r", encoding="utf-8") as f:
                raw_geo = _filter_ward_geojson_by_district(json.load(f), dist_hint)
                return _normalize_ward_geojson(raw_geo, slug, db=db, ctx=ctx, explicit_tenant=explicit_tenant)
        except Exception as exc:
            logger.warning("Failed to load ward GeoJSON %s: %s", ward_path, exc)

    clean_slug = re.sub(r"[^a-z0-9]+", "", slug.lower())
    nepal_ward_path = os.path.join(DATA_DIR, "nepal_wards", f"{clean_slug}_wards.json")
    if os.path.exists(nepal_ward_path):
        try:
            with open(nepal_ward_path, "r", encoding="utf-8") as f:
                raw_geo = _filter_ward_geojson_by_district(json.load(f), dist_hint)
                return _normalize_ward_geojson(raw_geo, slug, db=db, ctx=ctx, explicit_tenant=explicit_tenant)
        except Exception as exc:
            logger.warning("Failed to load Nepal ward GeoJSON %s: %s", nepal_ward_path, exc)

    feat_753 = _lookup_753_municipality(slug, dist_hint)
    if feat_753:
        return _normalize_ward_geojson(
            {"type": "FeatureCollection", "tenant_id": slug, "features": [feat_753]},
            slug, db=db, ctx=ctx, explicit_tenant=explicit_tenant, is_outer_fallback=True
        )

    if slug == "panchpokhari":
        default_path = os.path.join(DATA_DIR, "ward_boundaries_geojson.json")
        if os.path.exists(default_path):
            with open(default_path, "r", encoding="utf-8") as f:
                return _normalize_ward_geojson(json.load(f), slug, db=db, ctx=ctx, explicit_tenant=explicit_tenant)

    return {"type": "FeatureCollection", "tenant_id": slug, "features": []}


@router.get("/ward-boundaries")
def get_ward_boundaries(
    tenant_id: Optional[str] = Query(None),
    x_tenant_id: Optional[str] = Header(None, alias="X-Tenant-Id"),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    explicit = tenant_id or x_tenant_id
    return _load_tenant_ward_geojson(db, ctx, explicit_tenant=explicit)


@router.get("/municipality-boundary")
def get_municipality_boundary(
    tenant_id: Optional[str] = Query(None),
    x_tenant_id: Optional[str] = Header(None, alias="X-Tenant-Id"),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    slug = _resolve_palika_slug(ctx, tenant_id or x_tenant_id, db=db)
    dist_hint = _get_tenant_district_hint(db, ctx, slug)
    outer_path = os.path.join(BOUNDARIES_DIR, f"{slug}_outer.json")
    if os.path.exists(outer_path):
        try:
            with open(outer_path, "r", encoding="utf-8") as f:
                feat = json.load(f)
                return {
                    "type": "FeatureCollection",
                    "tenant_id": slug,
                    "features": [feat]
                }
        except Exception as exc:
            logger.warning("Failed to load outer boundary GeoJSON %s: %s", outer_path, exc)

    feat_753 = _lookup_753_municipality(slug, dist_hint)
    if feat_753:
        return {"type": "FeatureCollection", "tenant_id": slug, "features": [feat_753]}

    return {"type": "FeatureCollection", "tenant_id": slug, "features": []}


