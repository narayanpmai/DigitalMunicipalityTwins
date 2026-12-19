from fastapi import APIRouter, Depends, Body, Query
from sqlalchemy.orm import Session
from sqlalchemy import text
from typing import Optional, Dict, Any, List
from collections import Counter
import logging
import os
import json

logger = logging.getLogger(__name__)
from core.database import get_db
from core.tenant import TenantContext, get_tenant_context
from models.demographics import Household

DATA_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "data"))


def _load_data_json(filename: str) -> Optional[Dict[str, Any]]:
    path = os.path.join(DATA_DIR, filename)
    if not os.path.exists(path):
        return None
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None

router = APIRouter(
    prefix="/api/v1/analytics",
    tags=["Analytics (विश्लेषण तथा AI पूर्वानुमान)"]
)


def _safe_query(db: Session, sql: str, params: Optional[Dict[str, Any]] = None):
    try:
        return db.execute(text(sql), params or {}).fetchall()
    except Exception:
        return []


def _safe_one(db: Session, sql: str, params: Optional[Dict[str, Any]] = None):
    try:
        return db.execute(text(sql), params or {}).fetchone()
    except Exception:
        return None


def _tenant_sql_clause(ctx: TenantContext) -> tuple[str, Dict[str, Any]]:
    if ctx.is_all:
        return "1=1", {}
    tids = ctx.allowed_tenant_ids or [ctx.effective_tenant_id]
    if ctx.is_panchpokhari:
        return "(tenant_id = ANY(:tids) OR tenant_id IS NULL)", {"tids": tids}
    return "tenant_id = ANY(:tids)", {"tids": tids}


# ── Dashboard summary ─────────────────────────────────────────────────────────

@router.get("/dashboard")
def get_dashboard_summary(db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    """
    एडमिन ड्यासबोर्ड सारांश: प्रयोगकर्ता, वडा, नागरिक, परियोजना, बजेट आदि (Tenant-Scoped)।
    """
    t_clause, t_params = _tenant_sql_clause(ctx)
    queries = {
        "totalUsers":               f'SELECT COUNT(*) FROM users WHERE "deletedAt" IS NULL AND {t_clause}',
        "totalWards":               f'SELECT COUNT(*) FROM wards WHERE {t_clause}',
        "totalCitizens":            f'SELECT COUNT(*) FROM citizens WHERE "deletedAt" IS NULL AND {t_clause}',
        "totalProjects":            f'SELECT COUNT(*) FROM projects WHERE "deletedAt" IS NULL AND {t_clause}',
        "totalComplaints":          f'SELECT COUNT(*) FROM complaints WHERE {t_clause}',
        "totalServiceApplications": f'SELECT COUNT(*) FROM citizen_services WHERE {t_clause}',
    }
    budget_sql = f'SELECT COALESCE(SUM("allocatedAmount"), 0) FROM budgets WHERE "deletedAt" IS NULL AND {t_clause}'
    contract_sql = f'SELECT COALESCE(SUM("contractAmount"), 0) FROM contracts WHERE "deletedAt" IS NULL AND {t_clause}'

    result = {}
    for key, sql in queries.items():
        row = _safe_one(db, sql, t_params)
        result[key] = int(row[0]) if row else 0

    budget_row = _safe_one(db, budget_sql, t_params)
    result["totalBudgetAllocated"] = float(budget_row[0]) if budget_row and budget_row[0] else 0.0

    contract_row = _safe_one(db, contract_sql, t_params)
    result["totalContractValue"] = float(contract_row[0]) if contract_row and contract_row[0] else 0.0

    from datetime import datetime
    result["generatedAt"] = datetime.utcnow().isoformat()
    return result


# ── Population by ward ────────────────────────────────────────────────────────

@router.get("/population")
def get_population_by_ward(db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    """वडा अनुसार जनसंख्या वितरण (Tenant-Scoped)"""
    t_clause, t_params = _tenant_sql_clause(ctx)
    rows = _safe_query(db, f'SELECT "wardNumber", population, households FROM wards WHERE {t_clause} ORDER BY "wardNumber" ASC', t_params)
    return [{"wardNumber": r[0], "population": r[1], "households": r[2]} for r in rows]


# ── Projects by status ────────────────────────────────────────────────────────

@router.get("/projects")
def get_projects_by_status(db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    """स्थिति अनुसार परियोजनाहरूको सारांश (Tenant-Scoped)"""
    t_clause, t_params = _tenant_sql_clause(ctx)
    rows = _safe_query(db, f'SELECT status, COUNT(*) as count FROM projects WHERE "deletedAt" IS NULL AND {t_clause} GROUP BY status', t_params)
    return [{"status": r[0], "count": int(r[1])} for r in rows]


# ── Complaints trend (6 months) ───────────────────────────────────────────────

@router.get("/complaints-trend")
def get_complaints_trend(db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    """पछिल्लो ६ महिनाको गुनासो प्रवृत्ति (Tenant-Scoped)"""
    t_clause, t_params = _tenant_sql_clause(ctx)
    rows = _safe_query(db, f"""
        SELECT DATE_TRUNC('month', "createdAt") as month, status, COUNT(*) as count
        FROM complaints
        WHERE "createdAt" >= NOW() - INTERVAL '6 months' AND {t_clause}
        GROUP BY month, status
        ORDER BY month ASC
    """, t_params)
    return [{"month": str(r[0]), "status": r[1], "count": int(r[2])} for r in rows]


# ── Budget utilization ────────────────────────────────────────────────────────

@router.get("/budget")
def get_budget_utilization(db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    """क्षेत्र अनुसार बजेट विनियोजन र खर्च विश्लेषण (Tenant-Scoped)"""
    t_clause, t_params = _tenant_sql_clause(ctx)
    rows = _safe_query(db, f"""
        SELECT sector, SUM("allocatedAmount") as allocated, SUM("spentAmount") as spent
        FROM budgets WHERE "deletedAt" IS NULL AND {t_clause}
        GROUP BY sector ORDER BY allocated DESC
    """, t_params)
    return [
        {
            "sector": r[0],
            "allocated": float(r[1]) if r[1] else 0.0,
            "spent": float(r[2]) if r[2] else 0.0,
        }
        for r in rows
    ]


# ── Demographics analytics ────────────────────────────────────────────────────

SECTOR_META: Dict[str, Dict[str, str]] = {
    "all": {
        "title": "०. सबै क्षेत्र एकैसाथ (All Sectors Dashboard)",
        "subtitle": "जनसांख्यिक, शिक्षा/पेसा, आवास/भू–उपयोग, WASH, विपद् जोखिम, सामाजिक सुरक्षा, व्यक्तिगत घटना र पालिका प्रगति एकैपटक",
        "primaryMetricLabel": "कुल घरधुरी",
    },
    "overview": {
        "title": "१. समग्र घरधुरी तथा जनसांख्यिक सारांश",
        "subtitle": "कुल घरधुरी, जनसंख्या, घरमूली लिङ्ग, उमेर समूह र समग्र विपद् जोखिम अवस्था",
        "primaryMetricLabel": "कुल घरधुरी",
    },
    "social": {
        "title": "२. जनसांख्यिक, जाति, धर्म, भाषा र सामाजिक बनोट",
        "subtitle": "उमेर वर्गीकरण, लिङ्ग अनुपात, वैवाहिक अवस्था तथा जाति/धर्म/मातृभाषा वितरण",
        "primaryMetricLabel": "कुल जनसंख्या",
    },
    "education_occupation": {
        "title": "३. शिक्षा, पेसा तथा रोजगारी",
        "subtitle": "शैक्षिक योग्यता स्तर, मुख्य पेसा/रोजगार क्षेत्र र नागरिकता प्रमाणपत्र स्थिति",
        "primaryMetricLabel": "सदस्य लगत",
    },
    "housing": {
        "title": "४. आवास, भवन तथा भू–उपयोग वर्गीकरण",
        "subtitle": "घरको संरचना प्रकार, तला संख्या र पालिका भू–उपयोग क्षेत्रफल वर्गीकरण",
        "primaryMetricLabel": "भवन लगत",
    },
    "wash_energy": {
        "title": "५. खानेपानी, सरसफाइ तथा ऊर्जा (WASH)",
        "subtitle": "पिउने पानीको स्रोत, सुरक्षित चर्पी अवस्था र खाना पकाउने इन्धन/विद्युत विवरण",
        "primaryMetricLabel": "WASH आबद्ध घर",
    },
    "disaster_risk": {
        "title": "६. विपद् जोखिम तथा सुरक्षित बस्ती",
        "subtitle": "उच्च/मध्यम/न्यून जोखिम स्तर, नदी तटीय तथा पहिरो संवेदनशील घरधुरी विश्लेषण",
        "primaryMetricLabel": "जोखिममा रहेका घर",
    },
    "social_security": {
        "title": "७. सामाजिक सुरक्षा, अपाङ्गता, स्वास्थ्य र घटना दर्ता",
        "subtitle": "सामाजिक सुरक्षा भत्ता, अपाङ्गता परिचयपत्र, दीर्घरोग तथा जन्म/मृत्यु/विवाह दर्ता (SSIS)",
        "primaryMetricLabel": "भत्ता तथा अपाङ्गता",
    },
    "agri_finance": {
        "title": "८. कृषि, पशुपालन, वित्तीय र प्रविधि पहुँच",
        "subtitle": "कृषि/पशुपालन आबद्धता, नियमित आय पेसा र डिजिटल सञ्चार/भर्ना अभिलेख",
        "primaryMetricLabel": "कृषि/वित्तीय लगत",
    },
    "palika_mis": {
        "title": "९. पालिका कार्यप्रगति, SDG सूचक र संस्थागत अभिलेख",
        "subtitle": "योजना/राजस्व/स्वास्थ्य/शिक्षा विभागीय प्रगति सूचक, पुस्तकालय र सांस्कृतिक सम्पदा अभिलेख",
        "primaryMetricLabel": "सक्रिय घरधुरी",
    },
}

SINGLE_SECTOR_ORDER = [
    "overview",
    "social",
    "education_occupation",
    "housing",
    "wash_energy",
    "disaster_risk",
    "social_security",
    "agri_finance",
    "palika_mis",
]


def _counter_to_items(counter: Counter, limit: int = 8, palette: Optional[List[str]] = None, empty_label: str = "संकलन प्रक्रियामा") -> List[Dict[str, Any]]:
    default_colors = palette or ["#2460B9", "#059669", "#D97706", "#7C3AED", "#DC2626", "#0891B2", "#EA580C", "#475569"]
    entries = [(str(k), int(v)) for k, v in counter.most_common(limit) if int(v) > 0]
    if not entries:
        return [{"name": empty_label, "value": 0, "color": "#94a3b8"}]
    return [
        {"name": name, "value": val, "color": default_colors[idx % len(default_colors)]}
        for idx, (name, val) in enumerate(entries)
    ]


def _normalize_house_type(raw: Optional[str]) -> str:
    s = str(raw or "").strip()
    low = s.lower()
    if not s:
        return "उल्लेख नभएको"
    if low == "semi-permanent":
        return "अर्ध-पक्की (Semi-Permanent)"
    if low == "permanent":
        return "पक्की भवन"
    if low == "temporary":
        return "अस्थायी / कच्ची"
    return s


@router.get("/demographics")
def get_demographics_analytics(
    sector: str = Query("overview"),
    ward: Optional[int] = Query(None, ge=1, le=35),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """
    डिजिटल घरधुरी सर्भे क्षेत्रगत तथा वडागत विश्लेषण (Sectoral & Ward-wise Survey Analytics)
    """
    norm_sector = sector if sector in SECTOR_META else "all"
    effective_ward = ctx.scoped_ward if (ctx.scoped_ward and ward is None) else ward

    base_q = ctx.filter_query(db.query(Household), Household)
    all_tenant_rows = base_q.all()

    # Ward comparison is always computed across all accessible wards in the tenant
    from models.municipality import MunicipalityProfile
    from models.ward import Ward
    prof_w = ctx.filter_query(db.query(MunicipalityProfile), MunicipalityProfile).first()
    tenant_ward_nums = [int(w.ward_number or 0) for w in ctx.filter_query(db.query(Ward), Ward).all() if w.ward_number]
    row_ward_nums = [int(h.ward_number or 0) for h in all_tenant_rows if h.ward_number]
    max_ward_no = max([int(prof_w.ward_count or 0) if prof_w else 0, max(tenant_ward_nums or [0]), max(row_ward_nums or [0]), 8 if ctx.is_panchpokhari else 5])

    ward_buckets: Dict[int, Dict[str, Any]] = {}
    for w_no in range(1, max_ward_no + 1):
        ward_buckets[w_no] = {
            "wardNumber": w_no,
            "wardLabel": f"वडा नं. {w_no}",
            "households": 0,
            "population": 0,
            "atRisk": 0,
            "highRisk": 0,
            "mediumRisk": 0,
            "socialSecurity": 0,
            "disability": 0,
            "permanentHomes": 0,
            "safeToilet": 0,
            "agriOccupation": 0,
            "eduLiterate": 0,
        }

    # Counters for filtered rows (selected ward or full palika)
    rows = [h for h in all_tenant_rows if (effective_ward is None or int(h.ward_number or 0) == int(effective_ward))]

    head_gender_ctr = Counter()
    member_gender_ctr = Counter()
    age_band_ctr = Counter()
    age_band_overview_ctr = Counter()
    marital_ctr = Counter()
    citizenship_dist_ctr = Counter()
    citizenship_status_ctr = Counter()
    caste_ctr = Counter()
    edu_ctr = Counter()
    occ_ctr = Counter()
    house_type_ctr = Counter()
    storeys_ctr = Counter()
    permit_ctr = Counter()
    water_ctr = Counter()
    toilet_ctr = Counter()
    fuel_energy_ctr = Counter()
    risk_ctr = Counter()
    risk_cause_ctr = Counter()
    ss_allowance_ctr = Counter()
    disability_ctr = Counter()
    chronic_ctr = Counter()
    agri_livestock_ctr = Counter()
    finance_ctr = Counter()
    tech_migration_ctr = Counter()

    total_hh = len(rows)
    total_pop = 0
    male_pop = 0
    female_pop = 0
    senior_cnt = 0
    disability_total = 0
    ss_total = 0
    at_risk_total = 0
    high_risk_total = 0
    medium_risk_total = 0
    riverbank_total = 0
    safe_total = 0
    approved_cnt = 0
    pending_cnt = 0

    for h in all_tenant_rows:
        w = int(h.ward_number or 1)
        wb = ward_buckets.setdefault(w, {
            "wardNumber": w, "wardLabel": f"वडा नं. {w}",
            "households": 0, "population": 0, "atRisk": 0, "highRisk": 0,
            "mediumRisk": 0, "socialSecurity": 0, "disability": 0,
            "permanentHomes": 0, "safeToilet": 0, "agriOccupation": 0, "eduLiterate": 0,
        })
        meta = h.meta_data if isinstance(h.meta_data, dict) else {}
        members = h.family_members if isinstance(h.family_members, list) else []
        fam_size = len(members) if len(members) > 0 else int(meta.get("familySize") or 1)
        wb["households"] += 1
        wb["population"] += fam_size

        rl = str(h.risk_level or "low").lower()
        is_risk = bool(h.is_at_risk) or bool(h.is_riverbank_house) or rl in ("high", "medium")
        if is_risk:
            wb["atRisk"] += 1
        if rl == "high":
            wb["highRisk"] += 1
        elif rl == "medium":
            wb["mediumRisk"] += 1

        wb["socialSecurity"] += int(h.social_security_count or 0)
        wb["disability"] += int(h.disability_count or 0)
        if "पक्की" in str(h.house_type or "") and "अर्ध" not in str(h.house_type or ""):
            wb["permanentHomes"] += 1
        if h.toilet_type and "असुरक्षित" not in str(h.toilet_type) and "छैन" not in str(h.toilet_type):
            wb["safeToilet"] += 1
        for m in members:
            if not isinstance(m, dict):
                continue
            occ = str(m.get("occupation") or "")
            if any(k in occ for k in ("कृषि", "पशुपालन", "Agriculture", "Farmer")):
                wb["agriOccupation"] += 1
            edu = str(m.get("education") or "")
            if edu and edu not in ("निरक्षर", "छैन", "अशिक्षित", "Illiterate"):
                wb["eduLiterate"] += 1

    for h in rows:
        meta = h.meta_data if isinstance(h.meta_data, dict) else {}
        members = h.family_members if isinstance(h.family_members, list) else []

        if str(h.verification_status or "approved").lower() == "pending":
            pending_cnt += 1
        else:
            approved_cnt += 1

        # Head Gender
        hg = str(h.head_gender or "female").strip().lower()
        head_gender_ctr["पुरुष घरमुली" if hg in ("male", "पुरुष", "m") else "महिला घरमुली"] += 1

        # Risk Classification
        rl = str(h.risk_level or "low").lower()
        if rl == "high":
            high_risk_total += 1
            at_risk_total += 1
            risk_ctr["उच्च जोखिम (पहिरो/प्रकोप)"] += 1
            risk_cause_ctr["पहिरो / उच्च जोखिम"] += 1
        elif rl == "medium" or h.is_riverbank_house:
            medium_risk_total += 1
            at_risk_total += 1
            risk_ctr["मध्यम जोखिम (नदी तटीय)"] += 1
            risk_cause_ctr["नदी तटीय जोखिम"] += 1
        elif h.is_at_risk:
            at_risk_total += 1
            risk_ctr["अन्य जोखिम क्षेत्र"] += 1
            risk_cause_ctr["अन्य विपद् संवेदनशील"] += 1
        else:
            safe_total += 1
            risk_ctr["सुरक्षित (न्यून जोखिम)"] += 1
            risk_cause_ctr["सुरक्षित क्षेत्र"] += 1

        if h.is_riverbank_house:
            riverbank_total += 1

        # Housing
        house_type_ctr[_normalize_house_type(h.house_type)] += 1
        st_num = int(h.storeys or 2)
        storeys_ctr[f"{st_num} तले" if st_num < 3 else "३+ तले"] += 1
        if h.building_permit_status:
            permit_ctr[str(h.building_permit_status)] += 1
        elif h.land_ownership:
            permit_ctr[str(h.land_ownership)] += 1

        # WASH & Fuel
        water_ctr[str(h.drinking_water_source or "धाराको पानी").strip()] += 1
        toilet_ctr[str(h.toilet_type or "सुरक्षित चर्पी").strip()] += 1
        fuel_val = h.cooking_fuel or meta.get("cooking_sources")
        if fuel_val:
            fuel_energy_ctr[str(fuel_val)] += 1
        if meta.get("electricity_access"):
            fuel_energy_ctr[f"विद्युत: {meta.get('electricity_access')}"] += 1

        # Caste / Ethnicity (real DB or Kobo meta)
        eth = h.ethnicity or meta.get("ethnicity_of_family") or meta.get("caste")
        if eth:
            caste_ctr[str(eth)] += 1

        # Agri / Finance Kobo meta
        if meta.get("dependency_on_agriculture"):
            agri_livestock_ctr[f"कृषि आश्रित: {meta.get('dependency_on_agriculture')}"] += 1
        if meta.get("Type_of_livestock"):
            agri_livestock_ctr[str(meta.get("Type_of_livestock"))] += 1
        if meta.get("Bank_Account"):
            finance_ctr[f"बैंक खाता: {meta.get('Bank_Account')}"] += 1
        if meta.get("Life_Insura"):
            finance_ctr[f"जीवन बीमा: {meta.get('Life_Insura')}"] += 1
        if meta.get("Loan_liyako"):
            finance_ctr[f"ऋण लिएको: {meta.get('Loan_liyako')}"] += 1
        if meta.get("mobile_phone_access"):
            tech_migration_ctr[f"मोबाइल पहुँच: {meta.get('mobile_phone_access')}"] += 1
        if meta.get("Internet_service"):
            tech_migration_ctr[f"इन्टरनेट: {meta.get('Internet_service')}"] += 1
        if int(h.foreign_migrants_count or 0) > 0:
            tech_migration_ctr["वैदेशिक रोजगार भएका घर"] += 1

        disability_total += int(h.disability_count or 0)
        ss_total += int(h.social_security_count or 0)

        # Population & Members rollups
        if len(members) > 0:
            for m in members:
                if not isinstance(m, dict):
                    continue
                total_pop += 1
                mg = str(m.get("gender") or "").strip().lower()
                if mg in ("male", "पुरुष", "m"):
                    male_pop += 1
                    member_gender_ctr["पुरुष"] += 1
                elif mg in ("female", "महिला", "f"):
                    female_pop += 1
                    member_gender_ctr["महिला"] += 1
                else:
                    member_gender_ctr["अन्य"] += 1

                try:
                    age = int(float(m.get("age") or 25))
                except Exception:
                    age = 25
                if age >= 60:
                    senior_cnt += 1
                    age_band_overview_ctr["६०+ (ज्येष्ठ नागरिक)"] += 1
                    age_band_ctr["६०+ ज्येष्ठ"] += 1
                elif age >= 15:
                    age_band_overview_ctr["१५–५९ (युवा/उत्पादनशील)"] += 1
                    age_band_ctr["१५–२९ युवा" if age <= 29 else "३०–५९ वयस्क"] += 1
                else:
                    age_band_overview_ctr["०–१४ (बालबालिका)"] += 1
                    age_band_ctr["०–५ शिशु" if age <= 5 else "६–१४ बालबालिका"] += 1

                if m.get("maritalStatus"):
                    marital_ctr[str(m.get("maritalStatus"))] += 1
                if m.get("citizenshipDistrict"):
                    citizenship_dist_ctr[str(m.get("citizenshipDistrict"))] += 1
                if m.get("citizenshipNo") or m.get("citizenshipDistrict"):
                    citizenship_status_ctr["नागरिकता विवरण भएको"] += 1
                else:
                    citizenship_status_ctr["नागरिकता विवरण नभएको/नाबालक"] += 1

                if m.get("education"):
                    edu_ctr[str(m.get("education"))] += 1
                if m.get("occupation"):
                    occ_val = str(m.get("occupation"))
                    occ_ctr[occ_val] += 1
                    if any(k in occ_val for k in ("कृषि", "पशुपालन", "Agriculture", "Farmer")):
                        agri_livestock_ctr["कृषि तथा पशुपालन पेसा"] += 1
                    elif any(k in occ_val for k in ("वैदेशिक", "Foreign")):
                        tech_migration_ctr["वैदेशिक रोजगार सदस्य"] += 1
                    elif any(k in occ_val for k in ("व्यापार", "नोकरी", "सरकारी", "व्यवसाय")):
                        finance_ctr["नियमित आय/रोजगार पेशा"] += 1

                if m.get("socialSecurityAllowance"):
                    ss_allowance_ctr[str(m.get("socialSecurityAllowance"))] += 1
                elif m.get("receivesSocialSecurity") or m.get("isSeniorCitizen"):
                    ss_allowance_ctr["ज्येष्ठ/लक्षित भत्ता पात्र"] += 1

                if m.get("disabilityCard"):
                    disability_ctr[str(m.get("disabilityCard"))] += 1
                elif m.get("disabilityStatus") or m.get("hasDisability"):
                    disability_ctr["अपाङ्गता भएका (वर्ग उल्लेखित)"] += 1

                if m.get("hasChronicIllness") or m.get("chronicDisease"):
                    chronic_ctr["दीर्घरोग भएका सदस्य"] += 1
                else:
                    chronic_ctr["सामान्य स्वास्थ्य"] += 1
        else:
            fsize = int(meta.get("familySize") or 1)
            total_pop += fsize
            male_pop += int(meta.get("maleCount") or round(fsize * 0.49))
            female_pop += int(meta.get("femaleCount") or (fsize - round(fsize * 0.49)))

    # Build sector-specific charts across ALL 9 collected domains
    ward_sorted = [ward_buckets[k] for k in sorted(ward_buckets.keys())]
    ward_hh_chart = {
        "id": "ward_households",
        "title": "वडागत घरधुरी वितरण",
        "subtitle": "प्रत्येक वडामा दर्ता भएका कुल घरधुरी संख्या",
        "chartType": "bar",
        "unit": "घरधुरी",
        "items": [{"name": w["wardLabel"], "value": w["households"], "color": "#2460B9"} for w in ward_sorted if w["households"] > 0],
    }

    is_panchpokhari = (
        "f07c2bcc" in str(ctx.effective_tenant_id or "")
        or "panchpokhari" in str(ctx.tenant_subdomain or "").lower()
        or ctx.is_all
    )

    nso_census = _load_data_json("panchpokhari_nso_census_2021.json") if is_panchpokhari else None
    land_summary = _load_data_json("land_classification_summary.json") if is_panchpokhari else None
    ssis_report = _load_data_json("ssis_vital_report.json") if is_panchpokhari else None

    # Social charts (include NSO verified caste, religion, mother tongue baselines for Panchpokhari)
    caste_items = _counter_to_items(caste_ctr, limit=8)
    if not caste_ctr and nso_census and isinstance(nso_census.get("caste_ethnicity"), list):
        caste_items = [
            {"name": str(c.get("name_np")), "value": int(c.get("population") or 0), "color": DEFAULT_COLOR}
            for DEFAULT_COLOR, c in zip(
                ["#2460B9", "#059669", "#D97706", "#7C3AED", "#0891B2", "#DC2626", "#EA580C", "#475569"],
                nso_census["caste_ethnicity"][:8],
            )
        ]

    religion_items = []
    if nso_census and isinstance(nso_census.get("religion"), list):
        religion_items = [
            {"name": str(r.get("name_np")), "value": int(r.get("population") or 0), "color": str(r.get("color") or "#2460B9")}
            for r in nso_census["religion"]
        ]

    mother_tongue_items = []
    if nso_census and isinstance(nso_census.get("mother_tongue"), list):
        mother_tongue_items = [
            {"name": str(m.get("name_np")), "value": int(m.get("speakers") or 0), "color": clr}
            for clr, m in zip(
                ["#2460B9", "#059669", "#D97706", "#7C3AED", "#0891B2", "#64748B"],
                nso_census["mother_tongue"],
            )
        ]

    # Land classification items (hectares)
    land_items = []
    if land_summary and isinstance(land_summary.get("zones"), list):
        land_items = [
            {
                "name": str(z.get("zone_name_np") or z.get("zone_code")),
                "value": round(float(z.get("total_area_ha") or 0), 1),
                "color": str(z.get("color") or "#059669"),
            }
            for z in land_summary["zones"]
            if float(z.get("total_area_ha") or 0) > 0
        ]

    # Vital Events (SSIS / VERSP-MIS) filtered by ward or full palika
    vital_items = []
    if ssis_report and isinstance(ssis_report.get("wards"), list):
        vital_wards = ssis_report["wards"]
        if effective_ward is not None:
            vital_wards = [vw for vw in vital_wards if int(vw.get("ward") or 0) == int(effective_ward)]
        b_tot = sum(int((vw.get("birth") or {}).get("total") or 0) for vw in vital_wards)
        d_tot = sum(int((vw.get("death") or {}).get("total") or 0) for vw in vital_wards)
        m_tot = sum(int(vw.get("marriage") or 0) for vw in vital_wards)
        dv_tot = sum(int(vw.get("divorce") or 0) for vw in vital_wards)
        mo_tot = sum(int((vw.get("migration_out") or {}).get("members") or 0) for vw in vital_wards)
        vital_items = [
            {"name": "जन्म दर्ता", "value": b_tot, "color": "#059669"},
            {"name": "मृत्यु दर्ता", "value": d_tot, "color": "#475569"},
            {"name": "विवाह दर्ता", "value": m_tot, "color": "#2460B9"},
            {"name": "सम्बन्ध विच्छेद", "value": dv_tot, "color": "#DC2626"},
            {"name": "बसाइँसराइ (बाहिर)", "value": mo_tot, "color": "#D97706"},
        ]

    # Municipal Progress Indicators (municipal_indicators table)
    ind_rows = _safe_query(db, "SELECT title_np, progress_percent, category FROM municipal_indicators ORDER BY progress_percent DESC")
    ind_items = [
        {
            "name": str(r[0])[:34] + ("..." if len(str(r[0])) > 34 else ""),
            "value": int(r[1] or 0),
            "color": "#059669" if int(r[1] or 0) >= 90 else ("#2460B9" if int(r[1] or 0) >= 75 else "#D97706"),
        }
        for r in ind_rows
    ]

    # Other institutional datasets collected across modules
    lib_cnt = _safe_one(db, "SELECT COUNT(*) FROM library_books")
    mus_cnt = _safe_one(db, "SELECT COUNT(*) FROM museum_assets")
    rep_cnt = _safe_one(db, "SELECT COUNT(*) FROM representatives")
    rec_cnt = _safe_one(db, "SELECT COUNT(*) FROM recruitment_applications")
    open_cnt = _safe_one(db, 'SELECT COUNT(*) FROM open_data_records WHERE "deletedAt" IS NULL')
    vet_cnt = _safe_one(db, "SELECT COUNT(*) FROM agriculture_vet_vaccinations")
    inst_items = [
        {"name": "पुस्तकालय पुस्तक अभिलेख", "value": int(lib_cnt[0]) if lib_cnt and lib_cnt[0] else 0, "color": "#2460B9"},
        {"name": "सांस्कृतिक संग्रहालय सम्पदा", "value": int(mus_cnt[0]) if mus_cnt and mus_cnt[0] else 0, "color": "#D97706"},
        {"name": "जनप्रतिनिधि अभिलेख", "value": int(rep_cnt[0]) if rep_cnt and rep_cnt[0] else 0, "color": "#059669"},
        {"name": "खुला तथ्याङ्क सेट", "value": int(open_cnt[0]) if open_cnt and open_cnt[0] else 0, "color": "#0891B2"},
        {"name": "अनलाइन दरखास्त (e-Recruit)", "value": int(rec_cnt[0]) if rec_cnt and rec_cnt[0] else 0, "color": "#7C3AED"},
        {"name": "पशु खोप / कृषि अभिलेख", "value": int(vet_cnt[0]) if vet_cnt and vet_cnt[0] else 0, "color": "#16A34A"},
    ]

    social_charts = [
        {
            "id": "age_bands",
            "title": "विस्तृत उमेर समूह वितरण",
            "subtitle": "शिशु, बालबालिका, युवा, वयस्क र ज्येष्ठ नागरिक",
            "chartType": "bar",
            "unit": "जना",
            "items": [
                {"name": k, "value": age_band_ctr.get(k, 0), "color": c}
                for k, c in [
                    ("०–५ शिशु", "#0EA5E9"),
                    ("६–१४ बालबालिका", "#3B82F6"),
                    ("१५–२९ युवा", "#10B981"),
                    ("३०–५९ वयस्क", "#2460B9"),
                    ("६०+ ज्येष्ठ", "#F59E0B"),
                ]
            ],
        },
        {
            "id": "member_gender",
            "title": "कुल सदस्य लिङ्ग अनुपात",
            "subtitle": "परिवार सदस्यको लिङ्ग अनुसार वितरण",
            "chartType": "pie",
            "unit": "जना",
            "items": _counter_to_items(member_gender_ctr, limit=4, palette=["#DB2777", "#2460B9", "#64748B"]),
        },
        {
            "id": "marital_status",
            "title": "वैवाहिक अवस्था",
            "subtitle": "सदस्यहरूको वैवाहिक विवरण",
            "chartType": "bar",
            "unit": "जना",
            "items": _counter_to_items(marital_ctr, limit=6),
        },
        {
            "id": "caste_ethnicity",
            "title": "जाति तथा समुदायगत वितरण" + (" (NSO जनगणना आधार)" if not caste_ctr and nso_census else ""),
            "subtitle": "तामाङ, क्षेत्री, नेवाः, ह्योल्मो तथा अन्य समुदाय",
            "chartType": "pie",
            "unit": "जना",
            "items": caste_items,
        },
    ]
    if religion_items:
        social_charts.append({
            "id": "religion_nso",
            "title": "धार्मिक बनोट (NSO जनगणना २०७८)",
            "subtitle": "बौद्ध, हिन्दु, इसाई तथा बोन धर्मावलम्बी वितरण",
            "chartType": "pie",
            "unit": "जना",
            "items": religion_items,
        })
    if mother_tongue_items:
        social_charts.append({
            "id": "mother_tongue_nso",
            "title": "मातृभाषा वितरण (NSO जनगणना २०७८)",
            "subtitle": "तामाङ, नेपाली, ह्योल्मो, नेवारी तथा अन्य भाषा",
            "chartType": "horizontal_bar",
            "unit": "जना",
            "items": mother_tongue_items,
        })

    housing_charts = [
        {
            "id": "house_types",
            "title": "आवास / घरको संरचना प्रकार",
            "subtitle": "पक्की, अर्ध-पक्की तथा कच्ची घरधुरी वितरण",
            "chartType": "pie",
            "unit": "घरधुरी",
            "items": _counter_to_items(house_type_ctr, limit=6, palette=["#2460B9", "#059669", "#D97706", "#DC2626", "#7C3AED"]),
        },
        {
            "id": "storeys",
            "title": "भवन तला संख्या (Storeys)",
            "subtitle": "दर्ता भएका घरहरूको तला वितरण",
            "chartType": "bar",
            "unit": "घरधुरी",
            "items": _counter_to_items(storeys_ctr, limit=5, palette=["#0891B2", "#2460B9", "#7C3AED"]),
        },
    ]
    if land_items:
        housing_charts.append({
            "id": "land_classification",
            "title": "पालिका भू–उपयोग वर्गीकरण (क्षेत्रफल: हेक्टर)",
            "subtitle": "वन, सार्वजनिक खुला क्षेत्र, कृषि, नदी र आवासीय क्षेत्र (GIS लगत)",
            "chartType": "horizontal_bar",
            "unit": "हेक्टर",
            "items": land_items,
        })

    ss_charts = [
        {
            "id": "ss_allowances",
            "title": "सामाजिक सुरक्षा भत्ता वितरण",
            "subtitle": "ज्येष्ठ नागरिक, एकल महिला र लक्षित भत्ता",
            "chartType": "horizontal_bar",
            "unit": "जना",
            "items": _counter_to_items(ss_allowance_ctr, limit=7, palette=["#D97706", "#2460B9", "#059669", "#7C3AED", "#DC2626"]),
        },
        {
            "id": "disability_cards",
            "title": "अपाङ्गता परिचयपत्र तथा वर्ग विवरण",
            "subtitle": "क, ख, ग, घ वर्ग वा पहिचान भएका सदस्य",
            "chartType": "pie",
            "unit": "जना",
            "items": _counter_to_items(disability_ctr, limit=6, palette=["#7C3AED", "#2460B9", "#F59E0B", "#10B981"]),
        },
        {
            "id": "chronic_illness",
            "title": "दीर्घरोग स्वास्थ्य अवस्था (Chronic Illness)",
            "subtitle": "सदस्यहरूको दीर्घरोग स्क्रिनिङ स्थिति",
            "chartType": "pie",
            "unit": "जना",
            "items": _counter_to_items(chronic_ctr, limit=4, palette=["#10B981", "#EF4444"]),
        },
    ]
    if vital_items:
        ss_charts.append({
            "id": "vital_events_ssis",
            "title": "व्यक्तिगत घटना दर्ता (SSIS / पञ्जीकरण)",
            "subtitle": f"जन्म, मृत्यु, विवाह, सम्बन्ध विच्छेद र बसाइँसराइ ({'वडा ' + str(effective_ward) if effective_ward else 'समग्र पालिका'})",
            "chartType": "bar",
            "unit": "घटना",
            "items": vital_items,
        })

    sector_charts_map: Dict[str, List[Dict[str, Any]]] = {
        "overview": [
            {
                "id": "risk_overview",
                "title": "विपद् जोखिम अवस्था (घरधुरी स्तर)",
                "subtitle": "क्लिक गरी सम्बन्धित जोखिम घरधुरी सूची हेर्नुहोस्",
                "chartType": "pie",
                "unit": "घरधुरी",
                "clickableRisk": True,
                "items": _counter_to_items(risk_ctr, limit=6, palette=["#10B981", "#F59E0B", "#EF4444", "#8B5CF6"]),
            },
            {
                "id": "head_gender",
                "title": "घरमुलीको लिङ्ग वितरण (Head of Household)",
                "subtitle": "घरमूली महिला र पुरुष अनुपात",
                "chartType": "bar",
                "unit": "घरधुरी",
                "items": [
                    {"name": "पुरुष घरमुली", "value": head_gender_ctr.get("पुरुष घरमुली", 0), "color": "#2460B9"},
                    {"name": "महिला घरमुली", "value": head_gender_ctr.get("महिला घरमुली", 0), "color": "#DB2777"},
                ],
            },
            ward_hh_chart,
            {
                "id": "age_overview",
                "title": "उमेर समूह विभाजन (नागरिक सदस्य)",
                "subtitle": "लगतमा प्रविष्ट पारिवारिक सदस्य उमेर वितरण",
                "chartType": "pie",
                "unit": "जना",
                "items": _counter_to_items(age_band_overview_ctr, limit=5, palette=["#2460B9", "#10B981", "#F59E0B"]),
            },
        ],
        "social": social_charts,
        "education_occupation": [
            {
                "id": "education_levels",
                "title": "शैक्षिक योग्यता स्तर (Education)",
                "subtitle": "पारिवारिक सदस्यहरूको शैक्षिक अवस्था",
                "chartType": "horizontal_bar",
                "unit": "जना",
                "items": _counter_to_items(edu_ctr, limit=8, palette=["#2460B9", "#1D4ED8", "#059669", "#0891B2", "#7C3AED", "#D97706", "#DC2626", "#475569"]),
            },
            {
                "id": "occupations",
                "title": "मुख्य पेसा तथा रोजगारी (Occupation)",
                "subtitle": "नागरिकहरूको प्रमुख आयआर्जन तथा कार्य क्षेत्र",
                "chartType": "horizontal_bar",
                "unit": "जना",
                "items": _counter_to_items(occ_ctr, limit=8, palette=["#059669", "#2460B9", "#D97706", "#7C3AED", "#0891B2", "#DC2626", "#EA580C", "#475569"]),
            },
            {
                "id": "citizenship_status",
                "title": "नागरिकता विवरण प्रविष्टि स्थिति",
                "subtitle": "नागरिकता विवरण अद्यावधिक भएका बनाम बाँकी सदस्य",
                "chartType": "pie",
                "unit": "जना",
                "items": _counter_to_items(citizenship_status_ctr, limit=4, palette=["#059669", "#94A3B8"]),
            },
        ],
        "housing": housing_charts,
        "wash_energy": [
            {
                "id": "water_sources",
                "title": "पिउने पानीको मुख्य स्रोत (Drinking Water)",
                "subtitle": "घरधुरीअनुसार खानेपानी पहुँच",
                "chartType": "pie",
                "unit": "घरधुरी",
                "items": _counter_to_items(water_ctr, limit=6, palette=["#0284C7", "#059669", "#2460B9", "#0891B2", "#D97706"]),
            },
            {
                "id": "toilet_types",
                "title": "चर्पी तथा सरसफाइ अवस्था (Sanitation)",
                "subtitle": "सुरक्षित र व्यवस्थित चर्पी पहुँच",
                "chartType": "pie",
                "unit": "घरधुरी",
                "items": _counter_to_items(toilet_ctr, limit=6, palette=["#10B981", "#2460B9", "#F59E0B", "#EF4444"]),
            },
            {
                "id": "fuel_energy",
                "title": "खाना पकाउने इन्धन तथा विद्युत पहुँच",
                "subtitle": "दाउरा, एलपी ग्यास, बायोग्यास र बिजुली विवरण",
                "chartType": "bar",
                "unit": "घरधुरी",
                "items": _counter_to_items(fuel_energy_ctr, limit=6, empty_label="इन्धन/ऊर्जा Kobo संकलन बाँकी"),
            },
        ],
        "disaster_risk": [
            {
                "id": "risk_levels",
                "title": "विपद् जोखिम स्तर वर्गीकरण",
                "subtitle": "क्लिक गरी जोखिम घरधुरी लगत हेर्नुहोस्",
                "chartType": "pie",
                "unit": "घरधुरी",
                "clickableRisk": True,
                "items": _counter_to_items(risk_ctr, limit=5, palette=["#10B981", "#F59E0B", "#EF4444", "#8B5CF6"]),
            },
            {
                "id": "risk_by_ward",
                "title": "वडागत जोखिममा रहेका घरधुरी",
                "subtitle": "प्रत्येक वडामा उच्च तथा मध्यम जोखिम घरधुरी",
                "chartType": "bar",
                "unit": "घरधुरी",
                "items": [{"name": w["wardLabel"], "value": w["atRisk"], "color": "#DC2626"} for w in ward_sorted if w["households"] > 0],
            },
            {
                "id": "risk_causes",
                "title": "पहिरो बनाम नदी तटीय जोखिम तुलना",
                "subtitle": "विपद् प्रकोप प्रकारअनुसार वितरण",
                "chartType": "pie",
                "unit": "घरधुरी",
                "items": _counter_to_items(risk_cause_ctr, limit=5, palette=["#10B981", "#EF4444", "#F59E0B", "#7C3AED"]),
            },
        ],
        "social_security": ss_charts,
        "agri_finance": [
            {
                "id": "agri_livestock",
                "title": "कृषि पेसा तथा पशुपालन आबद्धता",
                "subtitle": "कृषिमा संलग्न जनशक्ति र Kobo पशुपालन विवरण",
                "chartType": "bar",
                "unit": "अभिलेख",
                "items": _counter_to_items(agri_livestock_ctr, limit=6, palette=["#059669", "#10B981", "#D97706", "#2460B9"]),
            },
            {
                "id": "finance_access",
                "title": "वित्तीय पहुँच, आय पेसा र बीमा",
                "subtitle": "नियमित आय पेसा, बैंक खाता र जीवन बीमा",
                "chartType": "pie",
                "unit": "अभिलेख",
                "items": _counter_to_items(finance_ctr, limit=6, empty_label="बैंक/बीमा Kobo संकलन बाँकी"),
            },
            {
                "id": "tech_migration",
                "title": "डिजिटल सञ्चार र वैदेशिक रोजगार",
                "subtitle": "मोबाइल/इन्टरनेट पहुँच र वैदेशिक रोजगार विवरण",
                "chartType": "bar",
                "unit": "अभिलेख",
                "items": _counter_to_items(tech_migration_ctr, limit=6, empty_label="सञ्चार/प्रविधि Kobo संकलन बाँकी"),
            },
        ],
        "palika_mis": [
            {
                "id": "municipal_indicators_prog",
                "title": "पालिका विभागीय तथा SDG प्रगति सूचक (%)",
                "subtitle": "जनसांख्यिक, शिक्षा, स्वास्थ्य, राजस्व, खानेपानी र सुशासन लक्ष्य प्रगति",
                "chartType": "horizontal_bar",
                "unit": "% प्रगति",
                "items": ind_items or [{"name": "सूचक संकलन बाँकी", "value": 0, "color": "#94a3b8"}],
            },
            {
                "id": "institutional_records",
                "title": "पालिकामा संकलित अन्य क्षेत्रगत डिजिटल अभिलेख",
                "subtitle": "पुस्तकालय, संग्रहालय, जनप्रतिनिधि, खुला तथ्याङ्क, भर्ना र कृषि",
                "chartType": "bar",
                "unit": "अभिलेख",
                "items": inst_items,
            },
        ],
    }

    if norm_sector == "all":
        sector_groups = [
            {
                "id": sid,
                "title": SECTOR_META[sid]["title"],
                "subtitle": SECTOR_META[sid]["subtitle"],
                "charts": sector_charts_map[sid],
            }
            for sid in SINGLE_SECTOR_ORDER
        ]
        charts = [c for g in sector_groups for c in g["charts"]]
    else:
        sector_groups = [
            {
                "id": norm_sector,
                "title": SECTOR_META[norm_sector]["title"],
                "subtitle": SECTOR_META[norm_sector]["subtitle"],
                "charts": sector_charts_map.get(norm_sector, []),
            }
        ]
        charts = sector_charts_map.get(norm_sector, [])

    # Highlight metric per ward based on selected sector
    sector_metric_map = {
        "overview": lambda w: w["households"],
        "social": lambda w: w["population"],
        "education_occupation": lambda w: w["eduLiterate"],
        "housing": lambda w: w["permanentHomes"],
        "wash_energy": lambda w: w["safeToilet"],
        "disaster_risk": lambda w: w["atRisk"],
        "social_security": lambda w: w["socialSecurity"] + w["disability"],
        "agri_finance": lambda w: w["agriOccupation"],
    }
    metric_fn = sector_metric_map.get(norm_sector, lambda w: w["households"])
    ward_comparison = [
        {
            **w,
            "sectorMetricValue": metric_fn(w),
            "sectorMetricLabel": SECTOR_META[norm_sector]["primaryMetricLabel"],
        }
        for w in ward_sorted
        if w["households"] > 0
    ]

    return {
        "sector": norm_sector,
        "sectorMeta": SECTOR_META[norm_sector],
        "selectedWard": effective_ward,
        "risk": {
            "riverbank_households": riverbank_total,
            "at_risk_households": at_risk_total,
            "high_risk": high_risk_total,
            "medium_risk": medium_risk_total,
            "safe_households": safe_total,
        },
        "gender": [
            {"headGender": "male", "count": head_gender_ctr.get("पुरुष घरमुली", 0)},
            {"headGender": "female", "count": head_gender_ctr.get("महिला घरमुली", 0)},
        ],
        "summary": {
            "totalHouseholds": total_hh,
            "totalPopulation": total_pop,
            "malePop": male_pop,
            "femalePop": female_pop,
            "seniorCitizens": senior_cnt,
            "disabilityCount": disability_total,
            "socialSecurityCount": ss_total,
            "atRiskHouseholds": at_risk_total,
            "highRiskCount": high_risk_total,
            "mediumRiskCount": medium_risk_total,
            "approvedCount": approved_cnt,
            "pendingCount": pending_cnt,
        },
        "charts": charts,
        "sectorGroups": sector_groups,
        "wardComparison": ward_comparison,
        "availableSectors": [
            {"id": k, "title": v["title"], "subtitle": v["subtitle"]}
            for k, v in SECTOR_META.items()
        ],
    }


# ── Crop yield forecast (AI / fallback) ──────────────────────────────────────

BASE_YIELD_MAP = {
    "आलु": 12.0,
    "किवी": 6.0,
    "स्याउ": 6.0,
    "मकै": 2.5,
    "अलैँची": 0.5,
    "potato": 12.0,
    "kiwi": 6.0,
    "apple": 6.0,
    "maize": 2.5,
    "cardamom": 0.5,
}


@router.post("/crop-yield-forecast")
async def forecast_crop_yield(
    body: dict = Body(
        ...,
        examples=[
            {
                "crop_name": "आलु",
                "area_hectares": 2.5,
                "rainfall_factor": 1.0,
                "fertilizer_applied": True,
            }
        ],
    )
):
    """
    AI कृषि उपज पूर्वानुमान — AI microservice उपलब्ध छ भने त्यसलाई call गर्छ,
    अन्यथा स्थानीय heuristic fallback प्रयोग गर्छ।
    """
    import os, httpx
    crop_name = body.get("crop_name", "")
    area_ha = float(body.get("area_hectares", 1.0))
    rainfall = float(body.get("rainfall_factor", 1.0))
    fertilizer = bool(body.get("fertilizer_applied", False))

    # Try AI microservice
    ai_url = os.getenv("AI_SERVICE_URL", "http://ai_service:8000")
    try:
        async with httpx.AsyncClient(timeout=4.0) as client:
            resp = await client.post(
                f"{ai_url}/api/v1/analytics/crop-yield-forecast",
                json=body,
            )
            if resp.status_code == 200:
                return resp.json()
    except Exception as exc:
        logger.warning("AI crop yield forecast service unavailable; using heuristic fallback: %s", exc)

    # Heuristic fallback
    base_yield = BASE_YIELD_MAP.get(crop_name, 4.0)
    fertilizer_boost = 1.15 if fertilizer else 0.9
    adjusted_yield = round(base_yield * rainfall * fertilizer_boost, 2)
    total_production = round(area_ha * adjusted_yield, 2)
    revenue = round(total_production * 35000)

    return {
        "crop_name": crop_name,
        "cultivated_area_hectares": area_ha,
        "predicted_yield_ton_per_ha": adjusted_yield,
        "total_estimated_production_metric_tons": total_production,
        "projected_revenue_npr": revenue,
        "source": "heuristic_fallback",
    }


@router.post("/revenue-forecast")
def forecast_revenue(
    body: dict = Body(default={}),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Live DB-backed municipal internal revenue projection."""
    from models.revenue import Revenue
    from models.budget import Budget

    fiscal_year = str(body.get("fiscal_year") or "2082/083")
    growth_rate = max(0.0, min(1.0, float(body.get("target_growth_rate", 0.08))))

    rev_rows = ctx.filter_query(db.query(Revenue), Revenue).all()
    baseline = sum(float(getattr(r, "amount", 0) or 0) for r in rev_rows)
    by_sector: dict = {}
    for r in rev_rows:
        sec = getattr(r, "revenue_type", None) or getattr(r, "category", None) or "आन्तरिक राजश्व"
        by_sector[sec] = by_sector.get(sec, 0.0) + float(getattr(r, "amount", 0) or 0)

    source = "live_revenue_db"
    if baseline <= 0:
        budgets = ctx.filter_query(db.query(Budget).filter(Budget.deleted_at.is_(None)), Budget).all()
        baseline = sum(float(getattr(b, "allocated_amount", 0) or 0) for b in budgets) * 0.05
        for b in budgets:
            sec = getattr(b, "sector", None) or "पूर्वाधार"
            by_sector[sec] = by_sector.get(sec, 0.0) + float(getattr(b, "allocated_amount", 0) or 0)
        source = "live_budget_baseline" if baseline > 0 else "empty_baseline"

    projected = round(baseline * (1.0 + growth_rate))
    top_sectors = [k for k, _ in sorted(by_sector.items(), key=lambda x: x[1], reverse=True)[:4]]
    if not top_sectors:
        top_sectors = ["एकीकृत सम्पत्ति कर", "व्यवसाय दर्ता तथा नवीकरण", "सिफारिस दस्तुर", "भवन नक्सा पास"]

    return {
        "forecast_fiscal_year": fiscal_year,
        "baseline_revenue_npr": round(baseline),
        "target_growth_rate": growth_rate,
        "projected_revenue_npr": projected,
        "top_growing_sectors": top_sectors,
        "source": source,
    }


@router.get('/realtime')
def get_analytics_realtime(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    summary = get_dashboard_summary(db=db, ctx=ctx)
    return {"total": summary.get("totalCitizens", 0), **summary}
