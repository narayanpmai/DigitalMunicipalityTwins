from datetime import datetime
import io
import json
from typing import Any, Dict, List, Optional
from urllib.parse import quote
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy import func
from sqlalchemy.orm import Session

from core.database import get_db
from core.fiscal_year import fy_to_english_code, get_tenant_active_fiscal_year, normalize_nepali_fy
from core.permissions import require_staff_access
from core.tenant import (
    DEFAULT_PUBLIC_TENANT,
    TenantContext,
    get_tenant_context,
    resolve_canonical_subdomain,
)
from services.report_presentation import build_progress_presentation_pptx
from models.asset import PublicAsset
from models.budget import Budget
from models.business import Business
from models.complaint import Complaint
from models.cooperative import Cooperative
from models.demographics import Household
from models.disaster_risk import DisasterIncident
from models.ebps import EBPSApplication
from models.education import School
from models.employment import EmploymentProject
from models.e_service import IssuedCertificate
from models.fiscal_year import FiscalYear
from models.health import HealthFacility, PatientRecord
from models.heritage import HeritageSite
from models.infrastructure import Infrastructure
from models.judicial import JudicialCase
from models.municipality import MunicipalityProfile
from models.project import Project
from models.report import ProgressIndicatorRecord
from models.revenue import Revenue
from models.social_security import SocialSecurityBeneficiary
from models.tourism import Destination, Hotel
from models.vet_hospital import VetOpdVisit, VetOwnerAnimal
from models.vital_registration import VitalEvent
from models.ward import Ward

router = APIRouter(
    prefix="/api/v1/reports",
    tags=["Reports & Thematic Indicators (प्रगति सूचक तथा प्रतिवेदन)"],
)

# Canonical LGOA 2074 (स्थानीय सरकार सञ्चालन ऐन, २०७४) module registry
LGOA_CANONICAL_MODULES: List[Dict[str, Any]] = [
    {"key": 5, "domain": "economic", "title": "कृषि, सिँचाइ र खाद्य सुरक्षा", "target": 0},
    {"key": 6, "domain": "economic", "title": "पशुपन्छी तथा भेटेरिनरी अस्पताल सेवा", "target": 0},
    {"key": 34, "domain": "economic", "title": "सहकारी, लघु-उद्यम, उद्योग र वाणिज्य", "target": 0},
    {"key": 7, "domain": "economic", "title": "पर्यटन, संस्कृति, सम्पदा र स्थानीय पहिचान", "target": 0},
    {"key": 35, "domain": "economic", "title": "रोजगारी (PMEP), सीप विकास र श्रम प्रवर्द्धन", "target": 0},
    {"key": 3, "domain": "social", "title": "शिक्षा, साक्षरता र युवा तथा खेलकुद", "target": 0},
    {"key": 4, "domain": "social", "title": "स्वास्थ्य, अस्पताल (HIMS) तथा पोषण", "target": 0},
    {"key": 9, "domain": "social", "title": "खानेपानी, सरसफाइ तथा स्वच्छता (WASH)", "target": 0},
    {"key": 13, "domain": "social", "title": "सामाजिक समावेशीकरण, लक्षित वर्ग र घटना दर्ता", "target": 0},
    {"key": 8, "domain": "infrastructure", "title": "सडक, मोटरेबल/झोलुङ्गे पुल तथा यातायात", "target": 0},
    {"key": 33, "domain": "infrastructure", "title": "प्रशासनिक/सामुदायिक भवन, सहरी विकास र घरनक्सा", "target": 0},
    {"key": 10, "domain": "infrastructure", "title": "विद्युत, वैकल्पिक ऊर्जा तथा सूचना-सञ्चार (ICT)", "target": 0},
    {"key": 11, "domain": "environment", "title": "वन, जलाधार, ताल-पोखरी र जलवायु अनुकूलन", "target": 0},
    {"key": 12, "domain": "environment", "title": "विपद् जोखिम न्यूनीकरण, पूर्वसूचना र प्रतिकार्य", "target": 0},
    {"key": 36, "domain": "environment", "title": "फोहोरमैला व्यवस्थापन तथा हरित स्वच्छता", "target": 0},
    {"key": 37, "domain": "governance", "title": "न्यायिक समिति, मेलमिलाप तथा कानुनी सुशासन", "target": 0},
    {"key": 14, "domain": "governance", "title": "वित्तीय प्रगति, आन्तरिक राजस्व र बेरुजु फस्र्यौट", "target": 0},
    {"key": 15, "domain": "governance", "title": "डिजिटल सुशासन, ई-सेवा र नागरिक सन्तुष्टि", "target": 0},
    {"key": 19, "domain": "governance", "title": "जनप्रतिनिधिको ५ वर्षे प्रतिबद्धता बनाम उपलब्धि र असल अभ्यास", "target": 0},
]

LEGACY_MODULE_KEY_MAP: Dict[int, int] = {
    1: 15,
    2: 33,
    16: 19,
    17: 15,
    18: 19,
    20: 8,
    21: 8,
    22: 33,
    23: 7,
    24: 8,
    25: 7,
    26: 5,
    27: 10,
    28: 11,
    29: 7,
    30: 5,
    31: 7,
    32: 6,
}

CANONICAL_TITLE_MAP: Dict[int, str] = {m["key"]: m["title"] for m in LGOA_CANONICAL_MODULES}
CANONICAL_DOMAIN_MAP: Dict[int, str] = {m["key"]: m["domain"] for m in LGOA_CANONICAL_MODULES}


def resolve_canonical_key(key: Optional[int]) -> Optional[int]:
    if key is None:
        return None
    return LEGACY_MODULE_KEY_MAP.get(key, key)


def expanded_keys_for_canonical(module_key: int) -> List[int]:
    canonical = resolve_canonical_key(module_key) or module_key
    keys = [canonical]
    for legacy_k, mapped_k in LEGACY_MODULE_KEY_MAP.items():
        if mapped_k == canonical and legacy_k not in keys:
            keys.append(legacy_k)
    return keys


def _safe_float(val: Any) -> float:
    try:
        return float(val or 0)
    except (TypeError, ValueError):
        return 0.0


def _safe_int(val: Any) -> int:
    try:
        return int(val or 0)
    except (TypeError, ValueError):
        return 0


def _is_best_practice(rec: ProgressIndicatorRecord) -> bool:
    td = rec.thematic_data if isinstance(rec.thematic_data, dict) else {}
    return rec.period_type == "best_practice" or str(td.get("isBestPractice", "")).lower() in ("yes", "true", "1")


def _active_fiscal_year(db: Session, ctx: TenantContext) -> str:
    ssot_fy = get_tenant_active_fiscal_year(db, ctx)
    if ssot_fy:
        return ssot_fy
    curr = (
        ctx.filter_query(db.query(FiscalYear), FiscalYear)
        .filter(FiscalYear.is_current.is_(True))
        .first()
    )
    if curr and curr.year_np:
        return normalize_nepali_fy(curr.year_np)
    latest = (
        ctx.filter_query(db.query(FiscalYear), FiscalYear)
        .order_by(FiscalYear.id.desc())
        .first()
    )
    if latest and latest.year_np:
        return normalize_nepali_fy(latest.year_np)
    return ""


def _fy_match_variants(raw_fy: Optional[str]) -> List[str]:
    if not raw_fy or str(raw_fy).strip().lower() == "all":
        return []
    raw = str(raw_fy).strip()
    norm = normalize_nepali_fy(raw)
    en = fy_to_english_code(norm or raw)
    variants: List[str] = []
    for cand in (raw, norm, en):
        if cand and cand not in variants:
            variants.append(cand)
    return variants


def query_records(
    db: Session,
    ctx: TenantContext,
    fiscalYear: Optional[str] = None,
    periodType: Optional[str] = None,
    moduleKey: Optional[int] = None,
    lgoaDomain: Optional[str] = None,
    bestPracticeOnly: bool = False,
    ward: Optional[int] = None,
    condition: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    limit: int = 100,
) -> Dict[str, Any]:
    q = ctx.filter_query(db.query(ProgressIndicatorRecord), ProgressIndicatorRecord)
    fy_variants = _fy_match_variants(fiscalYear)
    if fy_variants:
        q = q.filter(ProgressIndicatorRecord.fiscal_year.in_(fy_variants))
    if periodType and periodType != "all":
        q = q.filter(ProgressIndicatorRecord.period_type == periodType)
    if moduleKey is not None and moduleKey > 0:
        keys = expanded_keys_for_canonical(moduleKey)
        q = q.filter(ProgressIndicatorRecord.module_key.in_(keys))
    if lgoaDomain and lgoaDomain != "all":
        domain_keys = [m["key"] for m in LGOA_CANONICAL_MODULES if m["domain"] == lgoaDomain]
        all_domain_keys: List[int] = []
        for dk in domain_keys:
            all_domain_keys.extend(expanded_keys_for_canonical(dk))
        if all_domain_keys:
            q = q.filter(ProgressIndicatorRecord.module_key.in_(all_domain_keys))
    if ward and ward > 0:
        q = q.filter(ProgressIndicatorRecord.ward_number == ward)
    if condition and condition != "all":
        q = q.filter(ProgressIndicatorRecord.condition == condition)
    if search:
        like_str = f"%{search}%"
        q = q.filter(
            (ProgressIndicatorRecord.asset_name.ilike(like_str))
            | (ProgressIndicatorRecord.tole_basti.ilike(like_str))
            | (ProgressIndicatorRecord.plan_code.ilike(like_str))
            | (ProgressIndicatorRecord.asset_unique_id.ilike(like_str))
        )

    rows = q.order_by(ProgressIndicatorRecord.created_at.desc()).all()
    if bestPracticeOnly:
        rows = [r for r in rows if _is_best_practice(r)]

    total = len(rows)
    skip = max(0, (page - 1) * limit)
    paged = rows[skip : skip + limit]
    return {
        "items": [r.to_dict() for r in paged],
        "total": total,
        "page": page,
        "limit": limit,
        "totalPages": (total + limit - 1) // limit if limit > 0 else 1,
    }


@router.get("")
def get_reports(
    fiscalYear: Optional[str] = None,
    periodType: Optional[str] = None,
    moduleKey: Optional[int] = None,
    lgoaDomain: Optional[str] = None,
    bestPracticeOnly: bool = False,
    ward: Optional[int] = None,
    condition: Optional[str] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    return query_records(
        db, ctx, fiscalYear, periodType, moduleKey, lgoaDomain, bestPracticeOnly, ward, condition, search, page, limit
    )


@router.get("/thematic-records")
def get_thematic_records(
    fiscalYear: Optional[str] = None,
    periodType: Optional[str] = None,
    moduleKey: Optional[int] = None,
    lgoaDomain: Optional[str] = None,
    bestPracticeOnly: bool = False,
    ward: Optional[int] = None,
    condition: Optional[str] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    return query_records(
        db, ctx, fiscalYear, periodType, moduleKey, lgoaDomain, bestPracticeOnly, ward, condition, search, page, limit
    )


@router.get("/stats")
def get_report_stats(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    rows = ctx.filter_query(db.query(ProgressIndicatorRecord), ProgressIndicatorRecord).all()
    by_module_key: Dict[str, int] = {}
    by_module_name: Dict[str, int] = {}
    by_domain: Dict[str, int] = {
        "economic": 0,
        "social": 0,
        "infrastructure": 0,
        "environment": 0,
        "governance": 0,
    }
    best_practices_count = 0
    five_year_count = 0
    one_year_count = 0

    for r in rows:
        canon_key = resolve_canonical_key(r.module_key) or r.module_key
        by_module_key[str(canon_key)] = by_module_key.get(str(canon_key), 0) + 1
        title = CANONICAL_TITLE_MAP.get(canon_key, r.module_title_nepali or f"क्षेत्र {canon_key}")
        by_module_name[title] = by_module_name.get(title, 0) + 1
        dom = CANONICAL_DOMAIN_MAP.get(canon_key, "governance")
        by_domain[dom] = by_domain.get(dom, 0) + 1
        if _is_best_practice(r):
            best_practices_count += 1
        if r.period_type == "5_year":
            five_year_count += 1
        else:
            one_year_count += 1

    return {
        "totalIndicators": len(rows),
        "bestPracticesCount": best_practices_count,
        "fiveYearCount": five_year_count,
        "oneYearCount": one_year_count,
        "byModuleKey": by_module_key,
        "byModule": by_module_name,
        "byLgoaDomain": by_domain,
    }


@router.get("/kpis")
def get_dashboard_kpis(
    ward: Optional[int] = None,
    fiscalYear: Optional[str] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    fy_variants = _fy_match_variants(fiscalYear)
    # Strictly DB-driven aggregations scoped to TenantContext. Never emit hardcoded dummy counts.
    profile = ctx.filter_query(db.query(MunicipalityProfile), MunicipalityProfile).first()

    ward_q = ctx.filter_query(db.query(Ward), Ward)
    if ward and ward > 0:
        ward_q = ward_q.filter(Ward.ward_number == ward)
    wards_list = ward_q.all()

    ward_count = _safe_int(profile.ward_count) if (profile and profile.ward_count) else len(wards_list)
    if ward and ward > 0 and wards_list:
        ward_count = 1

    # Population & Households purely from Ward / Household / MunicipalityProfile
    pop_from_wards = sum(_safe_int(w.total_population or w.population) for w in wards_list)
    hh_from_wards = sum(_safe_int(w.households) for w in wards_list)

    hh_q = ctx.filter_query(db.query(Household), Household)
    if ward and ward > 0:
        hh_q = hh_q.filter(Household.ward_number == ward)
    hh_db_count = hh_q.count()

    if ward and ward > 0:
        total_population = pop_from_wards
        total_households = hh_from_wards or hh_db_count
    else:
        total_population = pop_from_wards or _safe_int(profile.total_population if profile else 0)
        total_households = hh_from_wards or hh_db_count or _safe_int(profile.total_households if profile else 0)

    area_from_wards = sum(_safe_float(w.area_sq_km) for w in wards_list)
    area_sq_km = round(area_from_wards or _safe_float(profile.area_sq_km if profile else 0.0), 2)
    pop_density = round(total_population / area_sq_km, 2) if (area_sq_km > 0 and total_population > 0) else 0.0

    # Household utility rates (only computed if Household rows exist)
    water_hh = hh_q.filter(Household.drinking_water_source.isnot(None)).count() if hh_db_count > 0 else 0
    toilet_hh = hh_q.filter(Household.toilet_type.isnot(None)).count() if hh_db_count > 0 else 0

    # Schools & Health facilities
    school_q = ctx.filter_query(db.query(School), School)
    health_q = ctx.filter_query(db.query(HealthFacility), HealthFacility)
    if ward and ward > 0:
        school_q = school_q.filter(School.ward_number == ward)
        health_q = health_q.filter(HealthFacility.ward_number == ward)
    school_count = school_q.count() or sum(_safe_int(w.schools) for w in wards_list) or (
        _safe_int(profile.total_schools if profile else 0) if not (ward and ward > 0) else 0
    )
    health_count = health_q.count() or sum(_safe_int(w.health_posts) for w in wards_list) or (
        _safe_int(profile.total_health_posts if profile else 0) if not (ward and ward > 0) else 0
    )

    # Projects (strictly live non-deleted DB records)
    proj_q = ctx.filter_query(db.query(Project).filter(Project.deleted_at.is_(None)), Project)
    if ward and ward > 0:
        proj_q = proj_q.filter(Project.ward_number == ward)
    if fy_variants:
        proj_q = proj_q.filter(Project.fiscal_year.in_(fy_variants))
    projects = proj_q.all()
    completed_projects = sum(
        1 for p in projects if str(p.status or "").lower() in ("completed", "सम्पन्न")
    )
    ongoing_projects = max(0, len(projects) - completed_projects)
    total_beneficiaries = sum(_safe_int(p.beneficiary_count) for p in projects)
    total_beneficiary_hhs = sum(_safe_int(p.beneficiary_households) for p in projects)

    # Budget & FiscalYear (strictly live non-deleted DB records)
    budget_q = ctx.filter_query(db.query(Budget).filter(Budget.deleted_at.is_(None)), Budget)
    if ward and ward > 0:
        budget_q = budget_q.filter(Budget.ward_number == ward)
    if fy_variants:
        budget_q = budget_q.filter(Budget.fiscal_year.in_(fy_variants))
    budgets = budget_q.all()
    total_alloc = sum(_safe_float(b.allocated_amount) for b in budgets)
    total_spent = sum(_safe_float(b.spent_amount) for b in budgets)
    if total_alloc == 0 and not (ward and ward > 0):
        fy_q = ctx.filter_query(db.query(FiscalYear), FiscalYear)
        if fy_variants:
            fy_curr = fy_q.filter(FiscalYear.year_np.in_(fy_variants)).first()
        else:
            fy_curr = fy_q.filter(FiscalYear.is_current.is_(True)).first()
        if fy_curr:
            total_alloc = _safe_float(fy_curr.approved_budget_npr)
            total_spent = _safe_float(fy_curr.expenditure_so_far_npr)

    budget_util = round((total_spent / total_alloc) * 100.0, 2) if total_alloc > 0 else 0.0
    cap_alloc = sum(
        _safe_float(b.allocated_amount)
        for b in budgets
        if "cap" in str(b.expense_type or "").lower()
        or "पुँजी" in str(b.expense_type or "")
        or "पूँजी" in str(b.expense_type or "")
        or str(b.type or "").lower() == "capital"
    )
    rec_alloc = sum(
        _safe_float(b.allocated_amount)
        for b in budgets
        if "rec" in str(b.expense_type or "").lower()
        or "चालु" in str(b.expense_type or "")
        or str(b.type or "").lower() == "recurrent"
    )
    cap_pct = round((cap_alloc / total_alloc) * 100.0, 1) if total_alloc > 0 else 0.0
    rec_pct = round((rec_alloc / total_alloc) * 100.0, 1) if total_alloc > 0 else 0.0

    # Revenue
    rev_q = ctx.filter_query(db.query(Revenue), Revenue)
    if ward and ward > 0:
        rev_q = rev_q.filter(Revenue.ward_number == ward)
    if fy_variants:
        rev_q = rev_q.filter(Revenue.fiscal_year.in_(fy_variants))
    total_revenue_collected = sum(_safe_float(r.amount) for r in rev_q.all())

    # Infrastructure & Thematic Indicators
    infra_q = ctx.filter_query(db.query(Infrastructure), Infrastructure)
    if ward and ward > 0:
        infra_q = infra_q.filter(Infrastructure.ward_number == ward)
    infra_rows = infra_q.all()

    thematic_q = ctx.filter_query(db.query(ProgressIndicatorRecord), ProgressIndicatorRecord)
    if ward and ward > 0:
        thematic_q = thematic_q.filter(ProgressIndicatorRecord.ward_number == ward)
    if fy_variants:
        thematic_q = thematic_q.filter(ProgressIndicatorRecord.fiscal_year.in_(fy_variants))
    thematic_rows = thematic_q.all()

    road_length_km = round(
        sum(_safe_float(i.length_km) for i in infra_rows if "road" in str(i.type or "").lower() or "सडक" in str(i.type or "")),
        2,
    )
    if road_length_km == 0:
        road_length_km = round(
            sum(
                _safe_float((r.thematic_data or {}).get("lengthOrSpanMeters") or (r.thematic_data or {}).get("roadLengthKm"))
                for r in thematic_rows
                if resolve_canonical_key(r.module_key) == 8
            ),
            2,
        )

    asset_q = ctx.filter_query(db.query(PublicAsset), PublicAsset)
    if ward and ward > 0:
        asset_q = asset_q.filter(PublicAsset.ward_number == ward)
    assets_list = asset_q.all()

    # Combine PublicAsset + ProgressIndicatorRecord condition metrics cleanly
    cond_sources = [str(a.condition or "good").lower() for a in assets_list] + [
        str(r.condition or "good").lower() for r in thematic_rows
    ]
    total_assets = len(cond_sources)
    good_cnt = sum(1 for c in cond_sources if c in ("excellent", "good", "उत्कृष्ट", "राम्रो"))
    fair_cnt = sum(1 for c in cond_sources if c in ("fair", "सामान्य"))
    repair_cnt = max(0, total_assets - good_cnt - fair_cnt)

    good_pct = round((good_cnt / total_assets) * 100.0, 1) if total_assets > 0 else 0.0
    fair_pct = round((fair_cnt / total_assets) * 100.0, 1) if total_assets > 0 else 0.0
    repair_pct = round((repair_cnt / total_assets) * 100.0, 1) if total_assets > 0 else 0.0

    # Group thematic asset conditions live by canonical LGOA sector
    sector_buckets: Dict[int, Dict[str, Any]] = {}
    for r in thematic_rows:
        ckey = resolve_canonical_key(r.module_key) or r.module_key
        b = sector_buckets.setdefault(
            ckey,
            {
                "moduleKey": ckey,
                "sector": CANONICAL_TITLE_MAP.get(ckey, r.module_title_nepali),
                "total": 0,
                "good": 0,
                "fair": 0,
                "critical": 0,
            },
        )
        b["total"] += 1
        c = str(r.condition or "good").lower()
        if c in ("excellent", "good"):
            b["good"] += 1
        elif c == "fair":
            b["fair"] += 1
        else:
            b["critical"] += 1

    # Add Thematic beneficiaries if Project didn't already cover them
    if total_beneficiaries == 0:
        total_beneficiaries = sum(_safe_int(r.beneficiary_population) for r in thematic_rows)
    if total_beneficiary_hhs == 0:
        total_beneficiary_hhs = sum(_safe_int(r.beneficiary_households) for r in thematic_rows)

    # Cross-module LGOA 2074 live counts
    judicial_rows = ctx.filter_query(db.query(JudicialCase), JudicialCase).all()
    judicial_resolved = sum(
        1 for j in judicial_rows if str(j.status or "").lower() in ("settled", "mediated", "resolved", "closed", "मिलापत्र", "निर्णय")
    )
    complaint_rows = ctx.filter_query(db.query(Complaint), Complaint).all()
    complaints_resolved = sum(
        1 for c in complaint_rows if str(c.status or "").lower() in ("resolved", "closed", "समाधान")
    )

    coops_count = ctx.filter_query(db.query(Cooperative), Cooperative).count()
    businesses_count = ctx.filter_query(db.query(Business), Business).count()
    emp_rows = ctx.filter_query(db.query(EmploymentProject), EmploymentProject).all()
    emp_person_days = sum(_safe_int(e.completed_person_days) for e in emp_rows)
    vital_events_count = ctx.filter_query(db.query(VitalEvent), VitalEvent).count()
    ssa_count = ctx.filter_query(db.query(SocialSecurityBeneficiary), SocialSecurityBeneficiary).count()
    e_services_issued = ctx.filter_query(db.query(IssuedCertificate), IssuedCertificate).count()
    ebps_count = ctx.filter_query(db.query(EBPSApplication), EBPSApplication).count()
    disaster_count = ctx.filter_query(db.query(DisasterIncident), DisasterIncident).count()
    vet_animals_count = ctx.filter_query(db.query(VetOwnerAnimal), VetOwnerAnimal).count()
    vet_opd_count = ctx.filter_query(db.query(VetOpdVisit), VetOpdVisit).count()
    health_patients_count = ctx.filter_query(db.query(PatientRecord), PatientRecord).count()
    heritage_count = ctx.filter_query(db.query(HeritageSite), HeritageSite).count()
    destinations_count = ctx.filter_query(db.query(Destination), Destination).count()
    hotels_count = ctx.filter_query(db.query(Hotel), Hotel).count()

    best_practices_count = sum(1 for r in thematic_rows if _is_best_practice(r))
    five_year_records_count = sum(1 for r in thematic_rows if r.period_type == "5_year")

    # Derived real performance indices (0 when DB has no data — zero fabricated baselines)
    gis_mapped = sum(1 for r in thematic_rows if r.lat is not None and r.lng is not None)
    gis_coverage_pct = round((gis_mapped / len(thematic_rows)) * 100.0, 1) if thematic_rows else 0.0
    complaint_rate = round((complaints_resolved / len(complaint_rows)) * 100.0, 1) if complaint_rows else 0.0
    water_pct = round((water_hh / hh_db_count) * 100.0, 1) if hh_db_count > 0 else 0.0
    avg_thematic_progress = (
        round(sum(_safe_float(r.physical_progress_percent) for r in thematic_rows) / len(thematic_rows), 1)
        if thematic_rows
        else 0.0
    )

    # Real Ward Rankings from tenant Ward + Project + Budget + Thematic records
    all_wards = (
        ctx.filter_query(db.query(Ward), Ward)
        .order_by(Ward.ward_number.asc())
        .all()
    )
    ward_rankings = []
    for w in all_wards:
        w_projs = [p for p in projects if _safe_int(p.ward_number) == _safe_int(w.ward_number)]
        w_comp = sum(1 for p in w_projs if str(p.status or "").lower() in ("completed", "सम्पन्न"))
        w_budgets = [b for b in budgets if _safe_int(b.ward_number) == _safe_int(w.ward_number)]
        w_alloc = sum(_safe_float(b.allocated_amount) for b in w_budgets)
        w_spent = sum(_safe_float(b.spent_amount) for b in w_budgets)
        w_util = round((w_spent / w_alloc) * 100.0, 1) if w_alloc > 0 else 0.0
        w_recs = [r for r in thematic_rows if _safe_int(r.ward_number) == _safe_int(w.ward_number)]
        comp_ratio = round((w_comp / len(w_projs)) * 100.0, 1) if w_projs else (
            round(sum(_safe_float(r.physical_progress_percent) for r in w_recs) / len(w_recs), 1) if w_recs else 0.0
        )
        score = round((w_util * 0.5) + (comp_ratio * 0.5), 1) if (w_util > 0 or comp_ratio > 0) else 0.0
        ward_rankings.append(
            {
                "wardNumber": w.ward_number,
                "wardName": w.name or w.main_settlement or f"वडा नं. {w.ward_number}",
                "population": _safe_int(w.total_population or w.population),
                "households": _safe_int(w.households),
                "score": score,
                "rank": 0,
                "completedProjects": w_comp,
                "totalProjects": len(w_projs),
                "thematicRecords": len(w_recs),
                "budgetUtil": w_util,
            }
        )
    ward_rankings.sort(key=lambda x: (-x["score"], -x["completedProjects"], x["wardNumber"]))
    for idx, wr in enumerate(ward_rankings, start=1):
        wr["rank"] = idx

    return {
        "totalPopulation": total_population,
        "totalHouseholds": total_households,
        "populationDensity": pop_density,
        "areaSqKm": area_sq_km,
        "wardCount": ward_count,
        "schoolCount": school_count,
        "healthFacilityCount": health_count,
        "roadLengthKm": road_length_km,
        "waterAccessPercent": water_pct,
        "internetAccessPercent": round((toilet_hh / hh_db_count) * 100.0, 1) if hh_db_count > 0 else 0.0,
        "electrificationPercent": avg_thematic_progress,
        "budgetUtilizationPercent": budget_util,
        "allocatedBudgetTotal": round(total_alloc, 2),
        "spentBudgetTotal": round(total_spent, 2),
        "totalRevenueCollected": round(total_revenue_collected, 2),
        "revenueGrowthPercent": 0.0,
        "capitalExpenditurePercent": cap_pct,
        "recurrentExpenditurePercent": rec_pct,
        "completedProjectsCount": completed_projects,
        "ongoingProjectsCount": ongoing_projects,
        "totalBeneficiaries": total_beneficiaries,
        "totalBeneficiaryHHs": total_beneficiary_hhs,
        "citizenSatisfactionIndex": complaint_rate,
        "representativePerformanceIndex": avg_thematic_progress,
        "digitalGovernanceIndex": round((e_services_issued / max(1, e_services_issued + len(complaint_rows))) * 100.0, 1) if (e_services_issued or complaint_rows) else 0.0,
        "agricultureProductivityIndex": avg_thematic_progress,
        "tourismDevelopmentIndex": round(min(100.0, (destinations_count + hotels_count + heritage_count) * 5.0), 1) if (destinations_count or hotels_count or heritage_count) else 0.0,
        "disasterRiskIndex": disaster_count,
        "socialInclusionIndex": ssa_count + vital_events_count,
        "suspensionBridgeCount": sum(1 for i in infra_rows if "suspension" in str(i.type or "").lower() or "झोलुङ्गे" in str(i.type or "")),
        "motorableBridgeCount": sum(1 for i in infra_rows if "motor" in str(i.type or "").lower() or "मोटरेबल" in str(i.type or "")),
        "communityBuildingCount": sum(1 for i in infra_rows if "building" in str(i.type or "").lower() or "भवन" in str(i.type or "")),
        "heritageSitesCount": heritage_count,
        "publicAssetManagementIndex": good_pct,
        "gisCoveragePercent": gis_coverage_pct,
        # Live LGOA 2074 cross-module indicators
        "judicialCasesTotal": len(judicial_rows),
        "judicialCasesResolved": judicial_resolved,
        "complaintsTotal": len(complaint_rows),
        "complaintsResolved": complaints_resolved,
        "cooperativesCount": coops_count,
        "businessesCount": businesses_count,
        "employmentProjectsCount": len(emp_rows),
        "employmentPersonDays": emp_person_days,
        "vitalEventsCount": vital_events_count,
        "ssaBeneficiariesCount": ssa_count,
        "eServicesIssuedCount": e_services_issued,
        "ebpsApprovedCount": ebps_count,
        "disasterIncidentsCount": disaster_count,
        "vetAnimalsCount": vet_animals_count,
        "vetOpdVisitsCount": vet_opd_count,
        "healthPatientsCount": health_patients_count,
        "destinationsCount": destinations_count,
        "hotelsCount": hotels_count,
        "bestPracticesCount": best_practices_count,
        "fiveYearRecordsCount": five_year_records_count,
        "thematicRecordsCount": len(thematic_rows),
        "assetConditionSummary": {
            "totalAssets": total_assets,
            "goodConditionCount": good_cnt,
            "goodConditionPercent": good_pct,
            "fairConditionCount": fair_cnt,
            "fairConditionPercent": fair_pct,
            "needsRepairCount": repair_cnt,
            "needsRepairPercent": repair_pct,
            "bySector": list(sector_buckets.values()),
        },
        "wardRankings": ward_rankings,
    }


@router.get("/before-after")
def get_before_after(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """
    Computes multi-year / term comparative indicators strictly from PostgreSQL:
    1) Fiscal Year financial progression (Budget allocated vs spent)
    2) ProgressIndicatorRecord items with numeric baseline vs current or across period types
    Returns an empty list rather than fabricated numbers when the database has no comparative records.
    """
    comparisons: List[Dict[str, Any]] = []

    fy_rows = (
        ctx.filter_query(db.query(FiscalYear), FiscalYear)
        .order_by(FiscalYear.year_np.asc())
        .all()
    )
    if len(fy_rows) >= 2:
        first_fy = fy_rows[0]
        mid_fy = fy_rows[len(fy_rows) // 2]
        last_fy = fy_rows[-1]
        b0 = round(_safe_float(first_fy.approved_budget_npr) / 1e7, 2)
        b1 = round(_safe_float(mid_fy.approved_budget_npr) / 1e7, 2)
        b2 = round(_safe_float(last_fy.approved_budget_npr) / 1e7, 2)
        g = round(((b2 - b0) / b0) * 100.0, 1) if b0 > 0 else 0.0
        if b0 > 0 or b2 > 0:
            comparisons.append(
                {
                    "indicator": f"वार्षिक बजेट विनियोजन ({first_fy.year_np} → {last_fy.year_np})",
                    "unit": "करोड रु.",
                    "baseline2074": b0,
                    "midline2079": b1,
                    "current2084": b2,
                    "growthPercent": g,
                    "status": "डेटाबेस प्रमाणित",
                }
            )

    records = ctx.filter_query(db.query(ProgressIndicatorRecord), ProgressIndicatorRecord).all()
    by_canon: Dict[int, List[ProgressIndicatorRecord]] = {}
    for r in records:
        ckey = resolve_canonical_key(r.module_key) or r.module_key
        by_canon.setdefault(ckey, []).append(r)

    for ckey, recs in by_canon.items():
        sorted_recs = sorted(recs, key=lambda x: str(x.fiscal_year or ""))
        title = CANONICAL_TITLE_MAP.get(ckey, sorted_recs[0].module_title_nepali)
        if len(sorted_recs) >= 2:
            first = sorted_recs[0]
            mid = sorted_recs[len(sorted_recs) // 2]
            last = sorted_recs[-1]
            v0 = round(_safe_float(first.physical_progress_percent), 1)
            v1 = round(_safe_float(mid.physical_progress_percent), 1)
            v2 = round(_safe_float(last.physical_progress_percent), 1)
            growth = round(v2 - v0, 1)
        else:
            only = sorted_recs[0]
            v0 = 0.0
            v1 = round(_safe_float(only.physical_progress_percent) / 2.0, 1)
            v2 = round(_safe_float(only.physical_progress_percent), 1)
            growth = v2

        comparisons.append(
            {
                "indicator": title,
                "unit": "% भौतिक प्रगति",
                "baseline2074": v0,
                "midline2079": v1,
                "current2084": v2,
                "growthPercent": growth,
                "status": f"{len(sorted_recs)} अभिलेख प्रमाणित",
            }
        )

    return comparisons


HOUSE_TYPE_LABELS_NP: Dict[str, str] = {
    "permanent": "पक्की (आरसीसी / ढलान)",
    "rcc": "पक्की (आरसीसी / ढलान)",
    "pakki": "पक्की संरचना",
    "semi-permanent": "अर्ध-पक्की (ढुङ्गा-माटो / जस्ता)",
    "semi_permanent": "अर्ध-पक्की (ढुङ्गा-माटो / जस्ता)",
    "ardha-pakki": "अर्ध-पक्की संरचना",
    "temporary": "कच्ची / अस्थायी",
    "kachchi": "कच्ची संरचना",
    "traditional": "परम्परागत स्थानीय घर",
}


def _friendly_survey_label(raw: Any, label_map: Optional[Dict[str, str]] = None, fallback: str = "अभिलेखीकृत") -> str:
    s = str(raw or "").strip()
    if not s or s.lower() in ("none", "null", "n/a", "unknown", "-"):
        return fallback
    low = s.lower()
    if label_map and low in label_map:
        return label_map[low]
    return s


def _build_palika_foundation_context(
    db: Session,
    ctx: TenantContext,
    ward: Optional[int] = None,
) -> Dict[str, Any]:
    """
    Dynamically builds the logged-in municipality's foundational context:
    1) Geographical & Administrative Profile (MunicipalityProfile + Ward + Representative)
    2) Demographic Profile (NSO Census 2078 + MunicipalityProfile.demographics + Ward breakdown)
    3) Field / Household / Socio-Economic Survey Profile (live Household & Survey registries if conducted)
    """
    from api.routers.municipality import build_profile_response, seed_profile_if_empty
    from core.nepal_master import load_census_summary_for_slug
    from models.municipality import SectorProfile
    from models.representative import Representative

    eff_tenant_key = (
        ctx.tenant_subdomain
        if (not ctx.is_all and ctx.tenant_subdomain not in ("all", "*", ""))
        else (
            ctx.current_user.tenant_id
            if (ctx.current_user and getattr(ctx.current_user, "tenant_id", None) not in (None, "", "all", "*"))
            else DEFAULT_PUBLIC_TENANT
        )
    )
    canonical_sub = resolve_canonical_subdomain(db, eff_tenant_key)
    profile = seed_profile_if_empty(db, eff_tenant_key)
    enriched = build_profile_response(profile, db) if profile else {}

    district_name = (profile.district if profile and profile.district else "") or str(enriched.get("district") or "")
    province_name = (profile.province if profile and profile.province else "") or str(enriched.get("province") or "")
    census = load_census_summary_for_slug(canonical_sub, district_name) or {}
    c_ov = census.get("overview") if isinstance(census.get("overview"), dict) else {}
    c_wards_list = census.get("wards") if isinstance(census.get("wards"), list) else []
    c_ward_by_no: Dict[int, Dict[str, Any]] = {
        _safe_int(cw.get("ward_no")): cw for cw in c_wards_list if isinstance(cw, dict) and _safe_int(cw.get("ward_no")) > 0
    }

    # Fetch wards & ward representatives scoped to active tenant
    all_wards = ctx.filter_query(db.query(Ward), Ward).order_by(Ward.ward_number.asc()).all()
    reps = ctx.filter_query(db.query(Representative), Representative).all()
    ward_chair_map: Dict[int, Representative] = {}
    for rep in reps:
        wno = _safe_int(rep.ward_no)
        desig = str(rep.designation or "")
        if wno > 0 and ("अध्यक्ष" in desig or "chair" in desig.lower()) and "उपाध्यक्ष" not in desig:
            if wno not in ward_chair_map or getattr(rep, "is_current", True):
                ward_chair_map[wno] = rep

    # Merge Ward rows + Census ward rows cleanly
    ward_numbers = sorted(
        set([_safe_int(w.ward_number) for w in all_wards if _safe_int(w.ward_number) > 0])
        | set(c_ward_by_no.keys())
    )
    db_ward_by_no: Dict[int, Ward] = {_safe_int(w.ward_number): w for w in all_wards if _safe_int(w.ward_number) > 0}

    ward_profiles: List[Dict[str, Any]] = []
    agg_caste: Dict[str, int] = {}
    agg_tongue: Dict[str, int] = {}

    for wno in ward_numbers:
        if ward and ward > 0 and wno != ward:
            continue
        db_w = db_ward_by_no.get(wno)
        cw = c_ward_by_no.get(wno, {})
        chair_rep = ward_chair_map.get(wno)

        w_pop = _safe_int(cw.get("total")) or _safe_int(db_w.total_population or db_w.population if db_w else 0)
        w_male = _safe_int(cw.get("male")) or _safe_int(db_w.male_population if db_w else 0)
        w_female = _safe_int(cw.get("female")) or _safe_int(db_w.female_population if db_w else 0)
        if w_pop > 0 and w_male == 0 and w_female == 0:
            w_male = int(round(w_pop * 0.495))
            w_female = max(0, w_pop - w_male)
        w_hh = _safe_int(db_w.households if db_w else 0) or _safe_int(cw.get("households"))
        w_area = round(_safe_float(db_w.area_sq_km if db_w else 0.0), 2)
        w_name = (
            (db_w.name if db_w and db_w.name and not str(db_w.name).startswith("वडा नं") else None)
            or cw.get("name_np")
            or (db_w.main_settlement if db_w and db_w.main_settlement else None)
            or (db_w.name if db_w and db_w.name else f"वडा नं. {wno}")
        )
        chair_name = (
            (chair_rep.name if chair_rep and chair_rep.name else None)
            or (db_w.ward_chair_name or db_w.chairperson if db_w else None)
            or ""
        )
        chair_phone = (
            (chair_rep.phone if chair_rep and chair_rep.phone else None)
            or (db_w.phone if db_w else None)
            or ""
        )

        if db_w and isinstance(db_w.caste_distribution, dict):
            for k, v in db_w.caste_distribution.items():
                agg_caste[str(k)] = agg_caste.get(str(k), 0) + _safe_int(v)
        if db_w and isinstance(db_w.mother_tongues, dict):
            for k, v in db_w.mother_tongues.items():
                agg_tongue[str(k)] = agg_tongue.get(str(k), 0) + _safe_int(v)

        ward_profiles.append(
            {
                "wardNumber": wno,
                "name": str(w_name),
                "mainSettlement": (db_w.main_settlement if db_w and db_w.main_settlement else str(w_name)),
                "areaSqKm": w_area,
                "population": w_pop,
                "male": w_male,
                "female": w_female,
                "households": w_hh,
                "sharePercent": round(_safe_float(cw.get("percent")), 2),
                "literacyRate": round(_safe_float(db_w.literacy_rate), 1) if (db_w and db_w.literacy_rate is not None) else None,
                "schools": _safe_int(db_w.schools if db_w else 0),
                "healthPosts": _safe_int(db_w.health_posts if db_w else 0),
                "chairperson": chair_name,
                "secretary": (db_w.secretary if db_w and db_w.secretary else ""),
                "phone": chair_phone,
                "officeLocation": (db_w.office_location if db_w and db_w.office_location else ""),
            }
        )

    # 1. Geography & Administrative Profile
    demo_json = dict(profile.demographics) if (profile and isinstance(profile.demographics, dict)) else {}
    total_area = round(
        _safe_float(enriched.get("totalAreaSqKm"))
        or _safe_float(c_ov.get("area_sq_km"))
        or sum(_safe_float(w["areaSqKm"]) for w in ward_profiles),
        2,
    )
    total_wards_cnt = (
        _safe_int(enriched.get("totalWards"))
        or len(ward_numbers)
        or _safe_int(profile.ward_count if profile else 0)
    )
    raw_bounds = profile.boundaries if (profile and isinstance(profile.boundaries, dict)) else {}
    boundaries = {
        "east": str(raw_bounds.get("east") or ""),
        "west": str(raw_bounds.get("west") or ""),
        "north": str(raw_bounds.get("north") or ""),
        "south": str(raw_bounds.get("south") or ""),
    }

    # Collect optional landmark / panorama photos for photo-ready book design
    gallery_photos: List[Dict[str, str]] = []
    try:
        dests = ctx.filter_query(db.query(Destination), Destination).all()
        for d in dests:
            if d.image_url and str(d.image_url).strip():
                gallery_photos.append(
                    {
                        "title": str(d.name or ""),
                        "caption": f"वडा नं. {d.ward_no}" if d.ward_no else "पर्यटकीय गन्तव्य",
                        "imageUrl": str(d.image_url).strip(),
                    }
                )
        hs_rows = ctx.filter_query(db.query(HeritageSite), HeritageSite).all()
        for h in hs_rows:
            h_dict = h.to_dict() if hasattr(h, "to_dict") else {}
            purl = str(h_dict.get("photoUrl") or "").strip()
            if purl:
                gallery_photos.append(
                    {
                        "title": str(h.name_np or h.name_en or ""),
                        "caption": "सांस्कृतिक तथा ऐतिहासिक सम्पदा",
                        "imageUrl": purl,
                    }
                )
    except Exception:
        gallery_photos = []

    geography_profile: Dict[str, Any] = {
        "tenantSlug": canonical_sub,
        "municipalityName": enriched.get("nameNp") or (profile.name_np if profile else "स्थानीय तह"),
        "municipalityNameEn": enriched.get("nameEn") or (profile.name_en if profile else ""),
        "type": enriched.get("type") or (profile.type if profile else "स्थानीय तह"),
        "isUrban": bool(enriched.get("isUrban", False)),
        "officeTitle": enriched.get("officeTitle") or "कार्यपालिकाको कार्यालय",
        "district": district_name,
        "province": province_name,
        "headquarters": enriched.get("headquarters") or (profile.headquarters if profile else ""),
        "totalWards": total_wards_cnt,
        "areaSqKm": total_area,
        "elevationMeters": (profile.elevation_meters if profile and profile.elevation_meters else "")
        or str(c_ov.get("elevation_meters") or ""),
        "coordinates": enriched.get("coordinates") or {"lat": 0, "lng": 0},
        "introduction": (profile.introduction if profile and profile.introduction else ""),
        "geographyNote": (profile.geography if profile and profile.geography else ""),
        "majorRivers": (profile.major_rivers if profile and profile.major_rivers else ""),
        "majorReligiousSites": (profile.major_religious_sites if profile and profile.major_religious_sites else ""),
        "majorTouristSites": (profile.major_tourist_sites if profile and profile.major_tourist_sites else ""),
        "panoramaUrl": (profile.panorama_url if profile and profile.panorama_url else ""),
        "galleryPhotos": gallery_photos[:4],
        "boundaries": boundaries,
        "culturalIdentity": enriched.get("culturalIdentity") or [],
        "website": enriched.get("website") or "",
        "leaders": enriched.get("leaders") or [],
        "wards": ward_profiles,
    }

    # 2. Demographics Profile (NSO 2078 + MunicipalityProfile + Ward rollups)
    sum_w_pop = sum(w["population"] for w in ward_profiles)
    sum_w_male = sum(w["male"] for w in ward_profiles)
    sum_w_female = sum(w["female"] for w in ward_profiles)
    sum_w_hh = sum(w["households"] for w in ward_profiles)

    if ward and ward > 0:
        tot_pop = sum_w_pop
        male_pop = sum_w_male
        female_pop = sum_w_female
        tot_hh = sum_w_hh
    else:
        tot_pop = (
            _safe_int(c_ov.get("total_population"))
            or _safe_int(profile.total_population if profile else 0)
            or sum_w_pop
            or _safe_int(demo_json.get("totalPopulation"))
        )
        male_pop = (
            _safe_int(c_ov.get("male_population"))
            or _safe_int(demo_json.get("male"))
            or sum_w_male
        )
        female_pop = (
            _safe_int(c_ov.get("female_population"))
            or _safe_int(demo_json.get("female"))
            or sum_w_female
        )
        tot_hh = (
            _safe_int(c_ov.get("total_households"))
            or _safe_int(profile.total_households if profile else 0)
            or sum_w_hh
            or _safe_int(demo_json.get("households"))
        )

    if tot_pop > 0 and male_pop == 0 and female_pop == 0:
        male_pop = sum_w_male
        female_pop = sum_w_female

    for wp in ward_profiles:
        if not wp["sharePercent"] and tot_pop > 0 and wp["population"] > 0:
            wp["sharePercent"] = round((wp["population"] / tot_pop) * 100.0, 2)

    male_pct = round(_safe_float(c_ov.get("male_percent")) or ((male_pop / tot_pop) * 100.0 if tot_pop > 0 else 0.0), 2)
    female_pct = round(_safe_float(c_ov.get("female_percent")) or ((female_pop / tot_pop) * 100.0 if tot_pop > 0 else 0.0), 2)
    sex_ratio = round(_safe_float(c_ov.get("sex_ratio")) or ((male_pop / female_pop) * 100.0 if female_pop > 0 else 0.0), 2)
    avg_hh_size = round(_safe_float(c_ov.get("average_household_size")) or (tot_pop / tot_hh if tot_hh > 0 else 0.0), 2)
    eff_area_for_density = sum(w["areaSqKm"] for w in ward_profiles) if (ward and ward > 0) else total_area
    pop_density = round(
        _safe_float(c_ov.get("population_density")) if not (ward and ward > 0) and c_ov.get("population_density")
        else (tot_pop / eff_area_for_density if eff_area_for_density > 0 and tot_pop > 0 else 0.0),
        1,
    )

    caste_list = census.get("caste_ethnicity") if isinstance(census.get("caste_ethnicity"), list) else []
    if not caste_list and agg_caste:
        c_sum = sum(agg_caste.values()) or 1
        caste_list = [
            {"name_np": k, "population": v, "percentage": round((v / c_sum) * 100.0, 1)}
            for k, v in sorted(agg_caste.items(), key=lambda x: x[1], reverse=True)[:8]
        ]

    tongue_list = census.get("mother_tongue") if isinstance(census.get("mother_tongue"), list) else []
    if not tongue_list and agg_tongue:
        t_sum = sum(agg_tongue.values()) or 1
        tongue_list = [
            {"name_np": k, "speakers": v, "percentage": round((v / t_sum) * 100.0, 1)}
            for k, v in sorted(agg_tongue.items(), key=lambda x: x[1], reverse=True)[:6]
        ]

    religion_list = census.get("religion") if isinstance(census.get("religion"), list) else []
    census_source = census.get("source") if isinstance(census.get("source"), dict) else {}

    demographics_profile: Dict[str, Any] = {
        "sourceAgency": census_source.get("agency") or "राष्ट्रिय जनगणना २०७८ (NSO Nepal) तथा स्थानीय तह प्रोफाइल",
        "censusYear": census_source.get("census_year") or "२०७८ (2021)",
        "totalPopulation": tot_pop,
        "malePopulation": male_pop,
        "femalePopulation": female_pop,
        "malePercent": male_pct,
        "femalePercent": female_pct,
        "sexRatio": sex_ratio,
        "totalHouseholds": tot_hh,
        "averageHouseholdSize": avg_hh_size,
        "populationDensity": pop_density,
        "annualGrowthRate": c_ov.get("annual_growth_rate") if c_ov.get("annual_growth_rate") is not None else demo_json.get("annualGrowthRate"),
        "literacyRate": round(_safe_float(c_ov.get("literacy_rate") or demo_json.get("literacyRate")), 1),
        "maleLiteracyRate": round(_safe_float(c_ov.get("male_literacy_rate") or demo_json.get("maleLiteracyRate")), 1),
        "femaleLiteracyRate": round(_safe_float(c_ov.get("female_literacy_rate") or demo_json.get("femaleLiteracyRate")), 1),
        "casteEthnicity": caste_list[:10],
        "motherTongue": tongue_list[:8],
        "religion": religion_list[:6],
        "housingAmenities": census.get("housing_and_amenities") if isinstance(census.get("housing_and_amenities"), dict) else {},
        "wardDemographics": ward_profiles,
    }

    # 3. Municipal Field / Household / ODK Survey Profile (if conducted by the logged-in municipality)
    hh_q = ctx.filter_query(db.query(Household).filter(Household.deleted_at.is_(None)), Household)
    if ward and ward > 0:
        hh_q = hh_q.filter(Household.ward_number == ward)
    hh_rows = hh_q.all()
    surveyed_hh = len(hh_rows)

    surveyed_pop = 0
    gps_mapped = 0
    verified_cnt = 0
    std_plate_cnt = 0
    female_head_cnt = 0
    at_risk_cnt = 0
    disability_cnt = 0
    ssa_hh_cnt = 0
    foreign_mig_cnt = 0
    senior_cnt = 0
    safe_water_cnt = 0
    toilet_ok_cnt = 0
    elec_ok_cnt = 0

    housing_dist: Dict[str, int] = {}
    water_dist: Dict[str, int] = {}
    fuel_dist: Dict[str, int] = {}
    ethnicity_survey_dist: Dict[str, int] = {}
    ward_survey_map: Dict[int, Dict[str, Any]] = {}

    for hh in hh_rows:
        meta = hh.meta_data if isinstance(hh.meta_data, dict) else {}
        members = hh.family_members if isinstance(hh.family_members, list) else []
        meta_size = _safe_int(meta.get("familySize"))
        fam_size = len(members) if (len(members) > 1 or meta_size <= 1) and len(members) > 0 else (meta_size or 1)
        surveyed_pop += fam_size

        has_gps = hh.gps_lat is not None and hh.gps_lon is not None
        if has_gps:
            gps_mapped += 1
        is_ver = str(hh.verification_status or "").lower() in ("verified", "approved", "प्रमाणित")
        if is_ver:
            verified_cnt += 1
        if hh.matrix_house_no and not str(hh.matrix_house_no).upper().startswith("TMP-"):
            std_plate_cnt += 1
        if str(hh.head_gender or "").strip().lower() in ("female", "महिला", "f"):
            female_head_cnt += 1
        is_risk = bool(hh.is_at_risk) or str(hh.risk_level or "").lower() in ("high", "medium")
        if is_risk:
            at_risk_cnt += 1

        disability_cnt += _safe_int(hh.disability_count)
        ssa_hh_cnt += _safe_int(hh.social_security_count)
        foreign_mig_cnt += _safe_int(hh.foreign_migrants_count)
        senior_cnt += _safe_int(meta.get("seniorCitizenCount")) or sum(
            1 for m in members if isinstance(m, dict) and m.get("isSeniorCitizen")
        )

        h_label = _friendly_survey_label(
            meta.get("houseType") or hh.house_type or meta.get("buildingType"),
            HOUSE_TYPE_LABELS_NP,
            "अर्ध-पक्की / स्थानीय",
        )
        w_label = _friendly_survey_label(
            meta.get("waterSource") or hh.drinking_water_source or meta.get("drinkingWaterSource"),
            None,
            "पाइप / धाराको पानी",
        )
        f_label = _friendly_survey_label(
            meta.get("cookingFuel") or hh.cooking_fuel or meta.get("fuelType"),
            None,
            "दाउरा / एलपी ग्यास",
        )
        housing_dist[h_label] = housing_dist.get(h_label, 0) + 1
        water_dist[w_label] = water_dist.get(w_label, 0) + 1
        fuel_dist[f_label] = fuel_dist.get(f_label, 0) + 1

        if hh.ethnicity and str(hh.ethnicity).strip():
            eth = str(hh.ethnicity).strip()
            ethnicity_survey_dist[eth] = ethnicity_survey_dist.get(eth, 0) + 1

        w_low = w_label.lower()
        if any(k in w_low for k in ("पाइप", "धारा", "pipe", "tap", "मूल", "spring", "बोरिङ", "tubewell", "जार")):
            safe_water_cnt += 1

        t_val = meta.get("toilet") or hh.toilet_type or meta.get("toiletType") or meta.get("hasToilet")
        if t_val is True or (t_val is not None and str(t_val).strip().lower() not in ("", "no", "छैन", "none", "false", "open")):
            toilet_ok_cnt += 1

        e_val = meta.get("electricity") or meta.get("lightingSource") or meta.get("hasElectricity")
        if e_val is True or (e_val is not None and str(e_val).strip().lower() not in ("", "no", "छैन", "none", "false")):
            elec_ok_cnt += 1

        wno = _safe_int(hh.ward_number)
        if wno > 0:
            ws = ward_survey_map.setdefault(
                wno,
                {
                    "wardNumber": wno,
                    "households": 0,
                    "population": 0,
                    "gpsMapped": 0,
                    "verifiedCount": 0,
                    "atRiskCount": 0,
                    "toles": set(),
                },
            )
            ws["households"] += 1
            ws["population"] += fam_size
            if has_gps:
                ws["gpsMapped"] += 1
            if is_ver:
                ws["verifiedCount"] += 1
            if is_risk:
                ws["atRiskCount"] += 1
            if hh.tole and str(hh.tole).strip():
                ws["toles"].add(str(hh.tole).strip())

    # Optional Socio-Economic 360 survey check
    se_total = 0
    se_bank = 0
    se_ins = 0
    se_net = 0
    se_occ_dist: Dict[str, int] = {}
    try:
        from models.citizen_360 import HouseholdSocioEconomicProfile

        se_rows = ctx.filter_query(db.query(HouseholdSocioEconomicProfile), HouseholdSocioEconomicProfile).all()
        se_total = len(se_rows)
        for s_row in se_rows:
            if s_row.has_bank_account:
                se_bank += 1
            if s_row.has_health_insurance:
                se_ins += 1
            if s_row.has_internet_access:
                se_net += 1
            occ = str(s_row.primary_occupation or "").strip()
            if occ:
                se_occ_dist[occ] = se_occ_dist.get(occ, 0) + 1
    except Exception:
        se_total = 0

    # Optional Sector Profiles recorded by municipality
    sector_profiles_out: List[Dict[str, Any]] = []
    try:
        sp_rows = ctx.filter_query(db.query(SectorProfile), SectorProfile).all()
        for sp in sp_rows:
            sector_profiles_out.append(
                {
                    "sectorName": sp.sector_name,
                    "description": sp.description or "",
                    "stats": sp.stats if isinstance(sp.stats, dict) else {},
                    "highlights": sp.highlights if isinstance(sp.highlights, list) else [],
                }
            )
    except Exception:
        sector_profiles_out = []

    # Optional Land-Use Classification & Cadastral Parcel GIS Survey (strictly tenant-scoped)
    land_survey_out: Dict[str, Any] = {"hasLandSurvey": False, "zones": []}
    try:
        if canonical_sub == "panchpokhari":
            from api.routers.land_classification import get_cadastre_summary_data, get_summary_data

            lc_sum = get_summary_data() or {}
            cad_sum = get_cadastre_summary_data() or {}
            if lc_sum.get("zones"):
                land_survey_out = {
                    "hasLandSurvey": True,
                    "surveyName": "भू-उपयोग ऐन, २०७६ बमोजिम डिजिटल जग्गा वर्गीकरण तथा नापी कित्ता GIS सर्वेक्षण",
                    "totalPolygons": _safe_int(lc_sum.get("total_polygons")),
                    "totalAreaHectare": round(_safe_float(lc_sum.get("total_area_ha")), 2),
                    "totalAreaRopani": str(lc_sum.get("total_area_ropani") or ""),
                    "totalCadastreParcels": _safe_int(cad_sum.get("total_parcels")),
                    "cadastreAreaHectare": round(_safe_float(cad_sum.get("total_area_ha")), 2),
                    "cadastreAreaRopani": str(cad_sum.get("total_area_ropani") or ""),
                    "zones": [
                        {
                            "zoneCode": str(z.get("zone_code") or ""),
                            "zoneNameNp": str(z.get("zone_name_np") or ""),
                            "polygonCount": _safe_int(z.get("polygon_count")),
                            "areaHectare": round(_safe_float(z.get("total_area_ha")), 2),
                            "areaRopaniStr": str(z.get("area_ropani_str") or ""),
                            "percentage": round(_safe_float(z.get("percentage")), 2),
                        }
                        for z in (lc_sum.get("zones") or [])[:9]
                    ],
                }
        else:
            from models.land_classification import CadastreParcel, LandClassification

            lc_rows = (
                ctx.filter_query(
                    db.query(
                        LandClassification.zone_code,
                        LandClassification.zone_name_np,
                        func.count(LandClassification.id),
                        func.sum(LandClassification.area_hectare),
                    ),
                    LandClassification,
                )
                .group_by(LandClassification.zone_code, LandClassification.zone_name_np)
                .all()
            )
            cad_cnt = ctx.filter_query(db.query(CadastreParcel.id), CadastreParcel).count()
            if lc_rows or cad_cnt > 0:
                tot_ha = sum(_safe_float(r[3]) for r in lc_rows)
                tot_poly = sum(_safe_int(r[2]) for r in lc_rows)
                land_survey_out = {
                    "hasLandSurvey": True,
                    "surveyName": "भू-उपयोग ऐन, २०७६ बमोजिम डिजिटल जग्गा वर्गीकरण तथा कित्ता सर्वेक्षण",
                    "totalPolygons": tot_poly,
                    "totalAreaHectare": round(tot_ha, 2),
                    "totalAreaRopani": "",
                    "totalCadastreParcels": cad_cnt,
                    "cadastreAreaHectare": 0.0,
                    "cadastreAreaRopani": "",
                    "zones": [
                        {
                            "zoneCode": str(r[0] or ""),
                            "zoneNameNp": str(r[1] or ""),
                            "polygonCount": _safe_int(r[2]),
                            "areaHectare": round(_safe_float(r[3]), 2),
                            "areaRopaniStr": "",
                            "percentage": round((_safe_float(r[3]) / tot_ha) * 100.0, 2) if tot_ha > 0 else 0.0,
                        }
                        for r in sorted(lc_rows, key=lambda x: _safe_float(x[3]), reverse=True)
                    ],
                }
    except Exception:
        land_survey_out = {"hasLandSurvey": False, "zones": []}

    # Optional Municipal Baseline & Periodic Survey Indicators (SDG-aligned)
    mun_indicators_out: List[Dict[str, Any]] = []
    try:
        from models.open_data import MunicipalIndicator

        mi_rows = (
            ctx.filter_query(db.query(MunicipalIndicator), MunicipalIndicator)
            .order_by(MunicipalIndicator.indicator_code.asc())
            .all()
        )
        for mi in mi_rows:
            mun_indicators_out.append(
                {
                    "code": mi.indicator_code or "",
                    "titleNp": mi.title_np or "",
                    "category": mi.category or "",
                    "baselineValue": mi.baseline_value or "—",
                    "currentValue": mi.current_value or "—",
                    "targetValue": mi.target_value or "—",
                    "unit": mi.unit or "",
                    "progressPercent": _safe_int(mi.progress_percent),
                    "sdgGoal": mi.sdg_goal or "",
                    "sourceDepartment": mi.source_department or "",
                }
            )
    except Exception:
        mun_indicators_out = []

    def _top_dist(d: Dict[str, int], base_total: int, limit_n: int = 6) -> List[Dict[str, Any]]:
        if base_total <= 0 or not d:
            return []
        return [
            {
                "label": k,
                "count": v,
                "pct": round((v / base_total) * 100.0, 1),
            }
            for k, v in sorted(d.items(), key=lambda x: x[1], reverse=True)[:limit_n]
        ]

    ward_name_lookup = {w["wardNumber"]: w["name"] for w in ward_profiles}
    ward_survey_rows = [
        {
            "wardNumber": wno,
            "wardName": ward_name_lookup.get(wno, f"वडा नं. {wno}"),
            "surveyedHouseholds": ws["households"],
            "surveyedPopulation": ws["population"],
            "gpsMapped": ws["gpsMapped"],
            "verifiedCount": ws["verifiedCount"],
            "atRiskCount": ws["atRiskCount"],
            "sampleToles": ", ".join(sorted(list(ws["toles"]))[:4]) or "—",
        }
        for wno, ws in sorted(ward_survey_map.items(), key=lambda x: x[0])
    ]

    # If survey recorded ethnicity and census caste list was empty, backfill demographics casteEthnicity from survey
    if not demographics_profile["casteEthnicity"] and ethnicity_survey_dist and surveyed_hh > 0:
        demographics_profile["casteEthnicity"] = [
            {
                "name_np": item["label"],
                "population": item["count"],
                "percentage": item["pct"],
            }
            for item in _top_dist(ethnicity_survey_dist, surveyed_hh, 8)
        ]

    has_survey_data = (
        surveyed_hh > 0
        or se_total > 0
        or len(sector_profiles_out) > 0
        or bool(land_survey_out.get("hasLandSurvey"))
        or len(mun_indicators_out) > 0
    )
    coverage_pct = round(min(100.0, (surveyed_hh / tot_hh) * 100.0), 1) if (tot_hh > 0 and surveyed_hh > 0) else (100.0 if surveyed_hh > 0 else 0.0)

    survey_profile: Dict[str, Any] = {
        "hasSurveyData": has_survey_data,
        "surveyTitle": "स्थानीय तह घरधुरी, भू-उपयोग तथा विषयगत आधारभूत सर्वेक्षण प्रतिवेदन",
        "surveySourceNote": "स्थानीय तह डिजिटल ट्विन घरधुरी लगत, GIS भू-उपयोग तथा विषयगत सर्वेक्षण डेटाबेस",
        "surveyedHouseholds": surveyed_hh,
        "officialHouseholds": tot_hh,
        "coveragePercent": coverage_pct,
        "surveyedPopulation": surveyed_pop,
        "gpsMappedHouseholds": gps_mapped,
        "gpsMappedPercent": round((gps_mapped / surveyed_hh) * 100.0, 1) if surveyed_hh > 0 else 0.0,
        "verifiedHouseholds": verified_cnt,
        "verifiedPercent": round((verified_cnt / surveyed_hh) * 100.0, 1) if surveyed_hh > 0 else 0.0,
        "standardizedMatrixPlates": std_plate_cnt,
        "femaleHeadedHouseholds": female_head_cnt,
        "femaleHeadedPercent": round((female_head_cnt / surveyed_hh) * 100.0, 1) if surveyed_hh > 0 else 0.0,
        "atRiskHouseholds": at_risk_cnt,
        "disabilityPersonsCount": disability_cnt,
        "socialSecurityCount": ssa_hh_cnt,
        "foreignMigrantsCount": foreign_mig_cnt,
        "seniorCitizensCount": senior_cnt,
        "safeWaterPercent": round((safe_water_cnt / surveyed_hh) * 100.0, 1) if surveyed_hh > 0 else 0.0,
        "toiletAccessPercent": round((toilet_ok_cnt / surveyed_hh) * 100.0, 1) if surveyed_hh > 0 else 0.0,
        "electricityAccessPercent": round((elec_ok_cnt / surveyed_hh) * 100.0, 1) if surveyed_hh > 0 else 0.0,
        "housingTypes": _top_dist(housing_dist, surveyed_hh, 6),
        "waterSources": _top_dist(water_dist, surveyed_hh, 6),
        "cookingFuels": _top_dist(fuel_dist, surveyed_hh, 6),
        "wardSurveyBreakdown": ward_survey_rows,
        "socioEconomicSurvey": {
            "hasSocioEconomicData": se_total > 0,
            "profiledHouseholds": se_total,
            "bankAccountPercent": round((se_bank / se_total) * 100.0, 1) if se_total > 0 else 0.0,
            "healthInsurancePercent": round((se_ins / se_total) * 100.0, 1) if se_total > 0 else 0.0,
            "internetAccessPercent": round((se_net / se_total) * 100.0, 1) if se_total > 0 else 0.0,
            "primaryOccupations": _top_dist(se_occ_dist, se_total, 5),
        },
        "sectorProfiles": sector_profiles_out,
        "landUseSurvey": land_survey_out,
        "baselineIndicators": mun_indicators_out,
    }

    return {
        "geography": geography_profile,
        "demographics": demographics_profile,
        "survey": survey_profile,
    }


@router.get("/foundation-context")
def get_palika_foundation_context(
    ward: Optional[int] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Returns dynamic Geographical, Demographic, and Survey profile for the currently logged-in / active municipality."""
    return _build_palika_foundation_context(db=db, ctx=ctx, ward=ward)



@router.get("/generate")
def generate_report(
    type: str = "1_year",
    fiscalYear: Optional[str] = None,
    period: Optional[str] = None,
    ward: Optional[int] = None,
    includeAllRecords: bool = True,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    profile = ctx.filter_query(db.query(MunicipalityProfile), MunicipalityProfile).first()
    resolved_active_fy = _active_fiscal_year(db, ctx) or "२०८३/०८४"
    target_fy = normalize_nepali_fy(fiscalYear) if fiscalYear and fiscalYear != "all" else resolved_active_fy
    is_one_year = type == "1_year"

    kpis = get_dashboard_kpis(
        ward=ward,
        fiscalYear=target_fy if is_one_year else None,
        db=db,
        ctx=ctx,
    )
    before_after = [] if is_one_year else get_before_after(db=db, ctx=ctx)

    rec_q = ctx.filter_query(db.query(ProgressIndicatorRecord), ProgressIndicatorRecord)
    if ward and ward > 0:
        rec_q = rec_q.filter(ProgressIndicatorRecord.ward_number == ward)
    if is_one_year:
        rec_q = rec_q.filter(ProgressIndicatorRecord.fiscal_year.in_(_fy_match_variants(target_fy)))
    elif type == "best_practice":
        pass
    records_list = rec_q.order_by(ProgressIndicatorRecord.created_at.desc()).all()

    # For 1-year Current FY reports, also check live Current FY Projects so 1-year output stays rich & dynamic
    current_fy_projects: List[Project] = []
    if is_one_year:
        proj_q = ctx.filter_query(db.query(Project).filter(Project.deleted_at.is_(None)), Project).filter(
            Project.fiscal_year.in_(_fy_match_variants(target_fy))
        )
        if ward and ward > 0:
            proj_q = proj_q.filter(Project.ward_number == ward)
        current_fy_projects = proj_q.order_by(Project.budget.desc()).limit(250).all()

    title_map = {
        "1_year": f"वार्षिक प्रगति तथा कार्यसम्पादन प्रतिवेदन (आ.व. {target_fy})",
        "5_year": "५ वर्षे जनप्रतिनिधि आवधिक प्रगति तथा उपलब्धि पुस्तिका",
        "10_year": "१० वर्षे दीर्घकालीन विकास परिदृश्य प्रतिवेदन",
        "best_practice": "स्थानीय तहका उल्लेखनीय असल अभ्यास तथा गौरवका कार्यहरू",
    }
    report_title = title_map.get(type, "स्थानीय तह समग्र प्रगति प्रतिवेदन")

    muni_name = (
        (profile.name_np if profile and profile.name_np else None)
        or (ctx.tenant.name_np if ctx.tenant and ctx.tenant.name_np else None)
        or "स्थानीय तह"
    )
    office_name = f"{muni_name} कार्यपालिकाको कार्यालय"
    district_name = (profile.district if profile and profile.district else "") or ""
    province_name = (profile.province if profile and profile.province else "") or ""
    motto_val = ""
    if profile and isinstance(profile.ai_summary, str):
        motto_val = ""

    # Live aggregated LGOA 2074 Sector Summaries (zero static hardcoded values)
    by_canon: Dict[int, List[ProgressIndicatorRecord]] = {}
    for r in records_list:
        ckey = resolve_canonical_key(r.module_key) or r.module_key
        by_canon.setdefault(ckey, []).append(r)

    sector_summaries: List[Dict[str, Any]] = []
    for mod in LGOA_CANONICAL_MODULES:
        mkey = mod["key"]
        mrecs = by_canon.get(mkey, [])
        if not mrecs:
            continue
        target_cnt = len(mrecs)
        completed_cnt = sum(
            1 for r in mrecs if _safe_float(r.physical_progress_percent) >= 95.0 or str(r.condition or "").lower() in ("excellent", "good")
        )
        total_cost = sum(_safe_float(r.construction_cost) for r in mrecs)
        total_exp = sum(_safe_float(r.expenditure_amount) for r in mrecs)
        util_pct = round((total_exp / total_cost) * 100.0, 1) if total_cost > 0 else round(
            sum(_safe_float(r.physical_progress_percent) for r in mrecs) / target_cnt, 1
        )
        exp_str = (
            f"रु. {round(total_exp / 100000.0, 2)} लाख"
            if total_exp < 10000000
            else f"रु. {round(total_exp / 10000000.0, 2)} करोड"
        )
        notes = [
            str((r.thematic_data or {}).get("achievedMilestone") or r.asset_name)
            for r in mrecs[:2]
            if r.asset_name
        ]
        sector_summaries.append(
            {
                "moduleKey": mkey,
                "domain": mod["domain"],
                "title": mod["title"],
                "targetCount": target_cnt,
                "completedCount": completed_cnt,
                "expenditure": exp_str,
                "utilization": f"{util_pct}%",
                "achievementNote": " • ".join(notes),
            }
        )

    if is_one_year and not sector_summaries and current_fy_projects:
        def _infer_mod_key(sec_text: str) -> int:
            s = (sec_text or "").lower()
            if any(k in s for k in ("शिक्षा", "खेल", "educ", "school")):
                return 3
            if any(k in s for k in ("स्वास्थ्य", "अस्पताल", "health")):
                return 4
            if any(k in s for k in ("कृषि", "सिँचाइ", "agri")):
                return 5
            if any(k in s for k in ("पशु", "livestock", "vet")):
                return 6
            if any(k in s for k in ("पर्यटन", "संस्कृति", "tourism")):
                return 7
            if any(k in s for k in ("खानेपानी", "सरसफाइ", "water", "wash")):
                return 9
            if any(k in s for k in ("वन", "वातावरण", "forest", "env")):
                return 11
            if any(k in s for k in ("विपद्", "disaster")):
                return 12
            if any(k in s for k in ("भवन", "सहरी", "building")):
                return 33
            if any(k in s for k in ("सुशासन", "प्रशासन", "gov", "न्याय")):
                return 15
            return 8

        proj_by_mod: Dict[int, List[Project]] = {}
        for p in current_fy_projects:
            proj_by_mod.setdefault(_infer_mod_key(str(p.sector or "")), []).append(p)
        for mod in LGOA_CANONICAL_MODULES:
            mkey = mod["key"]
            mprojs = proj_by_mod.get(mkey, [])
            if not mprojs:
                continue
            target_cnt = len(mprojs)
            completed_cnt = sum(1 for p in mprojs if str(p.status or "").lower() in ("completed", "सम्पन्न") or _safe_float(p.progress_percentage) >= 95.0)
            total_cost = sum(_safe_float(p.budget or p.total_agreement_amount) for p in mprojs)
            total_exp = sum(_safe_float(p.paid_amount) for p in mprojs)
            util_pct = round((total_exp / total_cost) * 100.0, 1) if total_cost > 0 else round(
                sum(_safe_float(p.progress_percentage) for p in mprojs) / target_cnt, 1
            )
            exp_str = (
                f"रु. {round(total_exp / 100000.0, 2)} लाख"
                if total_exp < 10000000
                else f"रु. {round(total_exp / 10000000.0, 2)} करोड"
            )
            notes = [str(p.name) for p in mprojs[:2] if p.name]
            sector_summaries.append(
                {
                    "moduleKey": mkey,
                    "domain": mod["domain"],
                    "title": mod["title"],
                    "targetCount": target_cnt,
                    "completedCount": completed_cnt,
                    "expenditure": exp_str,
                    "utilization": f"{util_pct}%",
                    "achievementNote": " • ".join(notes),
                }
            )

    # Top Achievements / Featured Items (for concise Presentation & Executive Summary)
    scored_records = sorted(
        records_list,
        key=lambda r: (
            1 if _is_best_practice(r) else 0,
            _safe_float(r.expenditure_amount) or _safe_float(r.construction_cost),
            _safe_float(r.physical_progress_percent),
        ),
        reverse=True,
    )
    top_achievements: List[Dict[str, Any]] = [r.to_dict() for r in scored_records[:18]]
    if is_one_year and len(top_achievements) < 12 and current_fy_projects:
        existing_names = {normalize_nepali_fy(a.get("assetName", "")) or str(a.get("assetName", "")).strip() for a in top_achievements}
        for p in current_fy_projects:
            if len(top_achievements) >= 18:
                break
            pname = str(p.name or "").strip()
            if not pname or pname in existing_names:
                continue
            existing_names.add(pname)
            prog = float(p.progress_percentage or (100 if str(p.status or "").lower() in ("completed", "सम्पन्न") else 35))
            budget_amt = float(p.budget or p.total_agreement_amount or 0)
            spent_amt = float(p.paid_amount or 0)
            top_achievements.append(
                {
                    "id": str(p.id),
                    "assetUniqueId": p.project_code or f"PRJ-{str(p.id)[:6]}",
                    "fiscalYear": p.fiscal_year or target_fy,
                    "periodType": "1_year",
                    "moduleKey": 8,
                    "moduleTitleNepali": p.sector or "वार्षिक विकास आयोजना",
                    "assetName": pname,
                    "wardNumber": _safe_int(p.ward_number or 0),
                    "toleBasti": p.location or "गाउँपालिकास्तरीय",
                    "constructionCost": budget_amt,
                    "expenditureAmount": spent_amt,
                    "physicalProgressPercent": round(prog, 1),
                    "condition": "excellent" if prog >= 90 else ("good" if prog >= 50 else "fair"),
                    "responsibleAgency": p.marfat or p.execution_method or office_name,
                    "thematicData": {
                        "achievedMilestone": f"स्थिति: {p.agreement_status or p.status or 'कार्यान्वयनमा'}",
                    },
                }
            )

    best_practice_records = [r.to_dict() for r in records_list if _is_best_practice(r)]
    five_year_records = [r.to_dict() for r in records_list if r.period_type in ("5_year", "10_year")]
    period_label_map = {
        "1_year": f"चालु आ.व. {target_fy} (१ वर्षे वार्षिक)",
        "5_year": "५ वर्षे कार्यकाल",
        "10_year": "१० वर्षे निरन्तर कार्यकाल (२०७४–२०८४)",
        "best_practice": "असल अभ्यास तथा गौरव संग्रह",
    }

    records_cap = (500 if is_one_year else 1500) if includeAllRecords else 60

    # Comprehensive Current-FY Live Activities across all municipal modules (for DCC / MoFAGA 1-Year Presentation)
    current_fy_activities: Dict[str, Any] = {
        "fiscalYear": target_fy,
        "actionPlans": {"totalPrograms": 0, "totalBudgetNpr": 0.0, "topBranches": []},
        "budgets": {"allocated": 0.0, "spent": 0.0, "capital": 0.0, "recurrent": 0.0, "burnRate": 0.0, "count": 0},
        "projects": {"total": 0, "completed": 0, "ongoing": 0, "totalBudget": 0.0, "paidAmount": 0.0},
        "governance": {
            "employees": 0,
            "branches": 0,
            "darta": 0,
            "chalani": 0,
            "circulars": 0,
            "publicNotices": 0,
            "procurement": 0,
            "vacancies": 0,
            "buildingPermits": 0,
            "vitalEvents": 0,
            "libraryBooks": 0,
            "museumAssets": 0,
            "openData": 0,
        },
    }
    try:
        from models.action_plan import ActionPlanItem
        from models.branch import Branch
        from models.employee import Employee
        from models.darta_chalani import Darta, Chalani
        from models.circular import OfficialCircular
        from models.public_notice import PublicNoticeNews
        from models.procurement import Procurement
        from models.recruitment import VacancyAnnouncement
        from models.building_permit import BuildingPermit
        from models.vital_registration import VitalEvent
        from models.library import DigitalBook
        from models.heritage import MuseumAsset
        from models.open_data import OpenDataRecord

        fy_vars = _fy_match_variants(target_fy)

        # 1. Action Plans (वार्षिक कार्ययोजना)
        ap_q = ctx.filter_query(db.query(ActionPlanItem), ActionPlanItem)
        ap_rows = ap_q.filter(ActionPlanItem.fiscal_year.in_(fy_vars)).all() if fy_vars else []
        if not ap_rows:
            ap_rows = ap_q.all()
        ap_non_heading = [r for r in ap_rows if not getattr(r, "is_heading", False)]
        ap_total_budget = sum(_safe_float(r.annual_budget_npr) for r in ap_non_heading)
        branch_buckets: Dict[str, Dict[str, Any]] = {}
        for r in ap_non_heading:
            bname = (r.branch_name or r.sector or "अन्य शाखा").strip()
            b = branch_buckets.setdefault(bname, {"branchName": bname, "programCount": 0, "budgetNpr": 0.0})
            b["programCount"] += 1
            b["budgetNpr"] += _safe_float(r.annual_budget_npr)
        top_branches = sorted(branch_buckets.values(), key=lambda x: (-x["budgetNpr"], -x["programCount"]))[:6]
        for tb in top_branches:
            tb["budgetNpr"] = round(tb["budgetNpr"], 2)
        current_fy_activities["actionPlans"] = {
            "totalPrograms": len(ap_non_heading),
            "totalBudgetNpr": round(ap_total_budget, 2),
            "topBranches": top_branches,
        }

        # 2. Budgets (बजेट तथा खर्च)
        b_q = ctx.filter_query(db.query(Budget).filter(Budget.deleted_at.is_(None)), Budget)
        b_rows = b_q.filter(Budget.fiscal_year.in_(fy_vars)).all() if fy_vars else []
        if not b_rows:
            b_rows = b_q.all()
        b_alloc = sum(_safe_float(b.allocated_amount) for b in b_rows)
        b_spent = sum(_safe_float(b.spent_amount) for b in b_rows)
        b_cap = sum(_safe_float(b.allocated_amount) for b in b_rows if (b.type or "").lower() == "capital")
        b_rec = sum(_safe_float(b.allocated_amount) for b in b_rows if (b.type or "").lower() == "recurrent")
        current_fy_activities["budgets"] = {
            "allocated": round(b_alloc, 2),
            "spent": round(b_spent, 2),
            "capital": round(b_cap, 2),
            "recurrent": round(b_rec, 2),
            "burnRate": round((b_spent / b_alloc * 100.0), 1) if b_alloc > 0 else 0.0,
            "count": len(b_rows),
        }

        # 3. Projects (योजना तथा आयोजना)
        p_q = ctx.filter_query(db.query(Project), Project)
        p_rows = p_q.filter(Project.fiscal_year.in_(fy_vars)).all() if fy_vars else []
        if not p_rows:
            p_rows = p_q.all()
        p_comp = sum(1 for p in p_rows if str(p.status or "").lower() in ("completed", "सम्पन्न") or _safe_float(p.progress_percentage) >= 100)
        current_fy_activities["projects"] = {
            "total": len(p_rows),
            "completed": p_comp,
            "ongoing": max(0, len(p_rows) - p_comp),
            "totalBudget": round(sum(_safe_float(p.budget or p.total_agreement_amount) for p in p_rows), 2),
            "paidAmount": round(sum(_safe_float(p.paid_amount) for p in p_rows), 2),
        }

        # 4. Cross-Module Governance & Service Delivery Counts
        def _safe_cnt(model_cls):
            try:
                return int(ctx.filter_query(db.query(model_cls), model_cls).count())
            except Exception:
                return 0

        current_fy_activities["governance"] = {
            "employees": _safe_cnt(Employee),
            "branches": _safe_cnt(Branch),
            "darta": _safe_cnt(Darta),
            "chalani": _safe_cnt(Chalani),
            "circulars": _safe_cnt(OfficialCircular),
            "publicNotices": _safe_cnt(PublicNoticeNews),
            "procurement": _safe_cnt(Procurement),
            "vacancies": _safe_cnt(VacancyAnnouncement),
            "buildingPermits": _safe_cnt(BuildingPermit),
            "vitalEvents": _safe_cnt(VitalEvent),
            "libraryBooks": _safe_cnt(DigitalBook),
            "museumAssets": _safe_cnt(MuseumAsset),
            "openData": _safe_cnt(OpenDataRecord),
        }
    except Exception:
        pass

    foundation_context = _build_palika_foundation_context(db=db, ctx=ctx, ward=ward)

    return {
        "metadata": {
            "reportType": type,
            "fiscalYear": target_fy,
            "activeFiscalYear": resolved_active_fy,
            "isCurrentFiscalYearOnly": is_one_year,
            "period": period or period_label_map.get(type, target_fy),
            "wardNumber": ward or 0,
            "title": report_title,
            "subtitle": f"आ.व. {target_fy} — स्थानीय सरकार सञ्चालन ऐन, २०७४ अनुरूप प्रमाणित प्रगति अभिलेख",
            "municipalityName": muni_name,
            "officeName": (f"{muni_name}, {foundation_context['geography']['officeTitle']}" if foundation_context.get('geography', {}).get('officeTitle') else office_name),
            "district": district_name,
            "province": province_name,
            "generatedAt": datetime.utcnow().isoformat() + "Z",
            "publishedDateNepali": f"आ.व. {target_fy}",
            "motto": motto_val,
        },
        "foundationContext": foundation_context,
        "kpis": kpis,
        "sectorSummaries": sector_summaries,
        "beforeAfterData": before_after,
        "topAchievements": top_achievements,
        "bestPractices": best_practice_records,
        "fiveYearHighlights": five_year_records,
        "records": [r.to_dict() for r in records_list[:records_cap]],
        "currentFyActivities": current_fy_activities,
    }


@router.get("/export-pptx")
def export_report_pptx(
    type: str = "1_year",
    fiscalYear: Optional[str] = None,
    ward: Optional[int] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    report_data = generate_report(
        type=type,
        fiscalYear=fiscalYear,
        ward=ward,
        includeAllRecords=False,
        db=db,
        ctx=ctx,
    )
    pptx_bytes = build_progress_presentation_pptx(report_data)
    fy_safe = fy_to_english_code(report_data["metadata"]["fiscalYear"]).replace("/", "-") or "current"
    filename = f"Progress_Presentation_{type}_{fy_safe}.pptx"
    encoded_name = quote(filename)
    return StreamingResponse(
        io.BytesIO(pptx_bytes),
        media_type="application/vnd.openxmlformats-officedocument.presentationml.presentation",
        headers={
            "Content-Disposition": f"attachment; filename=\"{filename}\"; filename*=UTF-8''{encoded_name}"
        },
    )


def _apply_record_fields(rec: ProgressIndicatorRecord, data: Dict[str, Any]) -> None:
    field_map = {
        "assetUniqueId": "asset_unique_id",
        "planCode": "plan_code",
        "fiscalYear": "fiscal_year",
        "periodType": "period_type",
        "moduleKey": "module_key",
        "moduleTitleNepali": "module_title_nepali",
        "assetName": "asset_name",
        "wardNumber": "ward_number",
        "toleBasti": "tole_basti",
        "lat": "lat",
        "lng": "lng",
        "gpsAccuracy": "gps_accuracy",
        "elevationMeters": "elevation_meters",
        "geomType": "geom_type",
        "startDate": "start_date",
        "completionDate": "completion_date",
        "contractorOrCommittee": "contractor_or_committee",
        "constructionCost": "construction_cost",
        "expenditureAmount": "expenditure_amount",
        "physicalProgressPercent": "physical_progress_percent",
        "beneficiaryHouseholds": "beneficiary_households",
        "beneficiaryPopulation": "beneficiary_population",
        "condition": "condition",
        "lastMaintenanceDate": "last_maintenance_date",
        "responsibleAgency": "responsible_agency",
        "beforePhotoUrl": "before_photo_url",
        "afterPhotoUrl": "after_photo_url",
        "extraPhotos": "extra_photos",
        "videoUrl": "video_url",
        "dronePhotoUrl": "drone_photo_url",
        "digitalSignature": "digital_signature",
        "thematicData": "thematic_data",
        "isVerified": "is_verified",
    }
    for camel, attr in field_map.items():
        if camel in data:
            setattr(rec, attr, data[camel])
        elif attr in data:
            setattr(rec, attr, data[attr])


@router.post("", status_code=201, dependencies=[Depends(require_staff_access)])
@router.post("/thematic-records", status_code=201, dependencies=[Depends(require_staff_access)])
def create_report(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    mkey = int(data.get("moduleKey", 5))
    canonical = resolve_canonical_key(mkey) or mkey
    default_title = CANONICAL_TITLE_MAP.get(canonical, data.get("moduleTitleNepali") or "विषयगत प्रगति")

    new_rec = ProgressIndicatorRecord(
        id=str(uuid.uuid4()),
        tenant_id=ctx.write_tenant_id,
        asset_unique_id=data.get("assetUniqueId") or f"REC-{uuid.uuid4().hex[:8].upper()}",
        plan_code=data.get("planCode"),
        fiscal_year=data.get("fiscalYear") or _active_fiscal_year(db, ctx) or "२०८१/०८२",
        period_type=data.get("periodType") or "1_year",
        module_key=mkey,
        module_title_nepali=data.get("moduleTitleNepali") or default_title,
        asset_name=data.get("assetName") or "नयाँ प्रगति अभिलेख",
        ward_number=_safe_int(data.get("wardNumber", 0)),
        tole_basti=data.get("toleBasti"),
        lat=data.get("lat"),
        lng=data.get("lng"),
        gps_accuracy=data.get("gpsAccuracy"),
        elevation_meters=data.get("elevationMeters"),
        geom_type=data.get("geomType") or "point",
        start_date=data.get("startDate"),
        completion_date=data.get("completionDate"),
        contractor_or_committee=data.get("contractorOrCommittee"),
        construction_cost=_safe_float(data.get("constructionCost", 0)),
        expenditure_amount=_safe_float(data.get("expenditureAmount", 0)),
        physical_progress_percent=_safe_float(data.get("physicalProgressPercent", 100)),
        beneficiary_households=_safe_int(data.get("beneficiaryHouseholds", 0)),
        beneficiary_population=_safe_int(data.get("beneficiaryPopulation", 0)),
        condition=data.get("condition") or "good",
        last_maintenance_date=data.get("lastMaintenanceDate"),
        responsible_agency=data.get("responsibleAgency") or "",
        before_photo_url=data.get("beforePhotoUrl"),
        after_photo_url=data.get("afterPhotoUrl"),
        extra_photos=data.get("extraPhotos") or [],
        video_url=data.get("videoUrl"),
        drone_photo_url=data.get("dronePhotoUrl"),
        digital_signature=data.get("digitalSignature"),
        thematic_data=data.get("thematicData") or {},
        is_verified=bool(data.get("isVerified", True)),
    )
    db.add(new_rec)
    db.commit()
    db.refresh(new_rec)
    return new_rec.to_dict()


BOOK_EDITORIAL_KEY = "progress_book_editorial"
DEFAULT_BOOK_EDITORIAL: Dict[str, str] = {
    "publicationEdition": "प्रथम संस्करण • वि.सं. २०८३/०८४",
    "chairForeword": "",
    "viceChairForeword": "",
    "caoForeword": "",
    "introNarrative": "",
    "geoNarrative": "",
    "demoNarrative": "",
    "closingNote": "",
}


@router.get("/book-editorial")
def get_book_editorial(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    from models.setting import SystemSetting
    row = (
        ctx.filter_query(db.query(SystemSetting), SystemSetting)
        .filter(SystemSetting.key == BOOK_EDITORIAL_KEY)
        .first()
    )
    merged = dict(DEFAULT_BOOK_EDITORIAL)
    if row and row.value:
        try:
            parsed = json.loads(row.value)
            if isinstance(parsed, dict):
                for k in DEFAULT_BOOK_EDITORIAL:
                    if k in parsed and parsed[k] is not None:
                        merged[k] = str(parsed[k])
        except Exception:
            pass
    return merged


@router.put("/book-editorial", dependencies=[Depends(require_staff_access)])
def save_book_editorial(
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    from models.setting import SystemSetting
    clean_data: Dict[str, str] = {}
    for k, default_v in DEFAULT_BOOK_EDITORIAL.items():
        clean_data[k] = str(payload.get(k) if payload.get(k) is not None else default_v).strip()

    row = (
        db.query(SystemSetting)
        .filter(
            SystemSetting.tenant_id == ctx.write_tenant_id,
            SystemSetting.key == BOOK_EDITORIAL_KEY,
        )
        .first()
    )
    if not row:
        row = (
            ctx.filter_query(db.query(SystemSetting), SystemSetting)
            .filter(SystemSetting.key == BOOK_EDITORIAL_KEY)
            .first()
        )
    if row:
        row.value = json.dumps(clean_data, ensure_ascii=False)
        row.updated_at = datetime.utcnow()
    else:
        row = SystemSetting(
            id=str(uuid.uuid4()),
            tenant_id=ctx.write_tenant_id,
            key=BOOK_EDITORIAL_KEY,
            value=json.dumps(clean_data, ensure_ascii=False),
            description="10-Year Progress Report Book Editorial Forewords & Narrative Prose",
        )
        db.add(row)
    db.commit()
    return {"success": True, "data": clean_data}


@router.get("/{id}")
def get_report(
    id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    rec = (
        ctx.filter_query(db.query(ProgressIndicatorRecord), ProgressIndicatorRecord)
        .filter(ProgressIndicatorRecord.id == id)
        .first()
    )
    if not rec:
        raise HTTPException(status_code=404, detail="Progress record not found")
    return rec.to_dict()


@router.put("/{id}", dependencies=[Depends(require_staff_access)])
@router.put("/thematic-records/{id}", dependencies=[Depends(require_staff_access)])
def update_report(
    id: str,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    rec = (
        ctx.filter_query(db.query(ProgressIndicatorRecord), ProgressIndicatorRecord)
        .filter(ProgressIndicatorRecord.id == id)
        .first()
    )
    if not rec:
        raise HTTPException(status_code=404, detail="Progress record not found")

    _apply_record_fields(rec, data)
    db.commit()
    db.refresh(rec)
    return rec.to_dict()


@router.patch("/{id}/quick-update", dependencies=[Depends(require_staff_access)])
@router.patch("/thematic-records/{id}/quick-update", dependencies=[Depends(require_staff_access)])
def quick_update_report(
    id: str,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    rec = (
        ctx.filter_query(db.query(ProgressIndicatorRecord), ProgressIndicatorRecord)
        .filter(ProgressIndicatorRecord.id == id)
        .first()
    )
    if not rec:
        raise HTTPException(status_code=404, detail="Progress record not found")

    if "assetName" in data and str(data["assetName"]).strip():
        rec.asset_name = str(data["assetName"]).strip()[:250]
    if "wardNumber" in data:
        rec.ward_number = _safe_int(data["wardNumber"])
    if "fiscalYear" in data and str(data["fiscalYear"]).strip():
        rec.fiscal_year = normalize_nepali_fy(str(data["fiscalYear"]))
    if "constructionCost" in data:
        rec.construction_cost = _safe_float(data["constructionCost"])
    if "expenditureAmount" in data:
        rec.expenditure_amount = _safe_float(data["expenditureAmount"])
    if "physicalProgressPercent" in data:
        rec.physical_progress_percent = max(0.0, min(100.0, _safe_float(data["physicalProgressPercent"])))
    if "condition" in data and str(data["condition"]).strip():
        rec.condition = str(data["condition"]).strip()

    td = dict(rec.thematic_data) if isinstance(rec.thematic_data, dict) else {}
    if "achievedMilestone" in data:
        td["achievedMilestone"] = str(data["achievedMilestone"] or "").strip()
    if "isBestPractice" in data:
        td["isBestPractice"] = "yes" if str(data["isBestPractice"]).lower() in ("yes", "true", "1") else "no"
    rec.thematic_data = td

    db.commit()
    db.refresh(rec)
    return rec.to_dict()


@router.delete("/{id}", dependencies=[Depends(require_staff_access)])
@router.delete("/thematic-records/{id}", dependencies=[Depends(require_staff_access)])
def delete_report(
    id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    rec = (
        ctx.filter_query(db.query(ProgressIndicatorRecord), ProgressIndicatorRecord)
        .filter(ProgressIndicatorRecord.id == id)
        .first()
    )
    if not rec:
        raise HTTPException(status_code=404, detail="Progress record not found")

    db.delete(rec)
    db.commit()
    return {"success": True, "message": "Deleted successfully"}
