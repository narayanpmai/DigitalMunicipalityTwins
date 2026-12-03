from fastapi import APIRouter, Depends, Body, Query
from sqlalchemy.orm import Session
from sqlalchemy import text
from typing import Optional, Dict, Any, List
from collections import Counter
from core.database import get_db
from core.tenant import TenantContext, get_tenant_context
from models.demographics import Household

router = APIRouter(
    prefix="/api/v1/analytics",
    tags=["Analytics (विश्लेषण तथा AI पूर्वानुमान)"]
)


def _safe_query(db: Session, sql: str):
    try:
        return db.execute(text(sql)).fetchall()
    except Exception:
        return []


def _safe_one(db: Session, sql: str):
    try:
        return db.execute(text(sql)).fetchone()
    except Exception:
        return None


# ── Dashboard summary ─────────────────────────────────────────────────────────

@router.get("/dashboard")
def get_dashboard_summary(db: Session = Depends(get_db)):
    """
    एडमिन ड्यासबोर्ड सारांश: प्रयोगकर्ता, वडा, नागरिक, परियोजना, बजेट आदि।
    Uses direct SQL for cross-table aggregate speed.
    """
    queries = {
        "totalUsers":               'SELECT COUNT(*) FROM users WHERE "deletedAt" IS NULL',
        "totalWards":               'SELECT COUNT(*) FROM wards',
        "totalCitizens":            'SELECT COUNT(*) FROM citizens WHERE "deletedAt" IS NULL',
        "totalProjects":            'SELECT COUNT(*) FROM projects WHERE "deletedAt" IS NULL',
        "totalComplaints":          'SELECT COUNT(*) FROM complaints',
        "totalServiceApplications": 'SELECT COUNT(*) FROM citizen_services',
    }
    budget_sql = 'SELECT COALESCE(SUM("allocatedAmount"), 0) FROM budgets WHERE "deletedAt" IS NULL'
    contract_sql = 'SELECT COALESCE(SUM("contractAmount"), 0) FROM contracts WHERE "deletedAt" IS NULL'

    result = {}
    for key, sql in queries.items():
        row = _safe_one(db, sql)
        result[key] = int(row[0]) if row else 0

    budget_row = _safe_one(db, budget_sql)
    result["totalBudgetAllocated"] = float(budget_row[0]) if budget_row and budget_row[0] else 0.0

    contract_row = _safe_one(db, contract_sql)
    result["totalContractValue"] = float(contract_row[0]) if contract_row and contract_row[0] else 0.0

    from datetime import datetime
    result["generatedAt"] = datetime.utcnow().isoformat()
    return result


# ── Population by ward ────────────────────────────────────────────────────────

@router.get("/population")
def get_population_by_ward(db: Session = Depends(get_db)):
    """वडा अनुसार जनसंख्या वितरण"""
    rows = _safe_query(db, 'SELECT "wardNumber", population, households FROM wards ORDER BY "wardNumber" ASC')
    return [{"wardNumber": r[0], "population": r[1], "households": r[2]} for r in rows]


# ── Projects by status ────────────────────────────────────────────────────────

@router.get("/projects")
def get_projects_by_status(db: Session = Depends(get_db)):
    """स्थिति अनुसार परियोजनाहरूको सारांश"""
    rows = _safe_query(db, 'SELECT status, COUNT(*) as count FROM projects WHERE "deletedAt" IS NULL GROUP BY status')
    return [{"status": r[0], "count": int(r[1])} for r in rows]


# ── Complaints trend (6 months) ───────────────────────────────────────────────

@router.get("/complaints-trend")
def get_complaints_trend(db: Session = Depends(get_db)):
    """पछिल्लो ६ महिनाको गुनासो प्रवृत्ति"""
    rows = _safe_query(db, """
        SELECT DATE_TRUNC('month', "createdAt") as month, status, COUNT(*) as count
        FROM complaints
        WHERE "createdAt" >= NOW() - INTERVAL '6 months'
        GROUP BY month, status
        ORDER BY month ASC
    """)
    return [{"month": str(r[0]), "status": r[1], "count": int(r[2])} for r in rows]


# ── Budget utilization ────────────────────────────────────────────────────────

@router.get("/budget")
def get_budget_utilization(db: Session = Depends(get_db)):
    """क्षेत्र अनुसार बजेट विनियोजन र खर्च विश्लेषण"""
    rows = _safe_query(db, """
        SELECT sector, SUM("allocatedAmount") as allocated, SUM("spentAmount") as spent
        FROM budgets WHERE "deletedAt" IS NULL
        GROUP BY sector ORDER BY allocated DESC
    """)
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
    "overview": {
        "title": "१. समग्र घरधुरी तथा जनसांख्यिक सारांश",
        "subtitle": "कुल घरधुरी, जनसंख्या, घरमूली लिङ्ग, उमेर समूह र समग्र विपद् जोखिम अवस्था",
        "primaryMetricLabel": "कुल घरधुरी",
    },
    "social": {
        "title": "२. जनसांख्यिक तथा सामाजिक बनोट",
        "subtitle": "सदस्य उमेर वर्गीकरण, लिङ्ग अनुपात, वैवाहिक अवस्था र जाति/नागरिकता विवरण",
        "primaryMetricLabel": "कुल जनसंख्या",
    },
    "education_occupation": {
        "title": "३. शिक्षा, पेसा तथा रोजगारी",
        "subtitle": "शैक्षिक योग्यता स्तर, मुख्य पेसा/रोजगार क्षेत्र र नागरिकता प्रमाणपत्र स्थिति",
        "primaryMetricLabel": "सदस्य लगत",
    },
    "housing": {
        "title": "४. आवास तथा भवन संरचना",
        "subtitle": "घरको संरचना प्रकार, तला संख्या, र नक्सा पास / पुनर्निर्माण विवरण",
        "primaryMetricLabel": "भवन लगत",
    },
    "wash_energy": {
        "title": "५. खानेपानी, सरसफाइ तथा ऊर्जा (WASH)",
        "subtitle": "पिउने पानीको स्रोत, सुरक्षित चर्पी अवस्था, खाना पकाउने इन्धन र विद्युत पहुँच",
        "primaryMetricLabel": "WASH आबद्ध घर",
    },
    "disaster_risk": {
        "title": "६. विपद् जोखिम तथा सुरक्षित बस्ती",
        "subtitle": "उच्च/मध्यम/न्यून जोखिम स्तर, नदी तटीय तथा पहिरो संवेदनशील घरधुरी विश्लेषण",
        "primaryMetricLabel": "जोखिममा रहेका घर",
    },
    "social_security": {
        "title": "७. सामाजिक सुरक्षा, अपाङ्गता र स्वास्थ्य",
        "subtitle": "सामाजिक सुरक्षा भत्ता लाभग्राही, अपाङ्गता परिचयपत्र र दीर्घरोग स्वास्थ्य अवस्था",
        "primaryMetricLabel": "भत्ता तथा अपाङ्गता",
    },
    "agri_finance": {
        "title": "८. कृषि, पशुपालन, वित्तीय र प्रविधि पहुँच",
        "subtitle": "कृषि/पशुपालन आबद्धता, वैदेशिक रोजगार, बैंक खाता/बीमा र डिजिटल सञ्चार पहुँच",
        "primaryMetricLabel": "कृषि/वित्तीय लगत",
    },
}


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
    norm_sector = sector if sector in SECTOR_META else "overview"
    effective_ward = ctx.scoped_ward if (ctx.scoped_ward and ward is None) else ward

    base_q = ctx.filter_query(db.query(Household), Household)
    all_tenant_rows = base_q.all()

    # Ward comparison is always computed across all accessible wards in the tenant
    ward_buckets: Dict[int, Dict[str, Any]] = {}
    for w_no in range(1, 9):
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

    # Build sector-specific charts
    ward_sorted = [ward_buckets[k] for k in sorted(ward_buckets.keys())]
    ward_hh_chart = {
        "id": "ward_households",
        "title": "वडागत घरधुरी वितरण",
        "subtitle": "प्रत्येक वडामा दर्ता भएका कुल घरधुरी संख्या",
        "chartType": "bar",
        "unit": "घरधुरी",
        "items": [{"name": w["wardLabel"], "value": w["households"], "color": "#2460B9"} for w in ward_sorted if w["households"] > 0],
    }

    charts: List[Dict[str, Any]] = []
    if norm_sector == "overview":
        charts = [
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
        ]
    elif norm_sector == "social":
        charts = [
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
                "id": "citizenship_or_caste",
                "title": "जाति/समुदाय वा नागरिकता जारी जिल्ला",
                "subtitle": "सर्भेमा उपलब्ध जाति वा नागरिकता जिल्ला विवरण",
                "chartType": "pie",
                "unit": "अभिलेख",
                "items": _counter_to_items(caste_ctr if caste_ctr else citizenship_dist_ctr, limit=7),
            },
        ]
    elif norm_sector == "education_occupation":
        charts = [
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
        ]
    elif norm_sector == "housing":
        charts = [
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
            {
                "id": "permit_land",
                "title": "भवन नक्सा पास / जग्गा स्वामित्व",
                "subtitle": "सर्भे वा e-BPS बाट प्रविष्ट विवरण",
                "chartType": "pie",
                "unit": "घरधुरी",
                "items": _counter_to_items(permit_ctr, limit=6, empty_label="नक्सा/स्वामित्व सर्भे संकलन बाँकी"),
            },
        ]
    elif norm_sector == "wash_energy":
        charts = [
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
        ]
    elif norm_sector == "disaster_risk":
        charts = [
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
        ]
    elif norm_sector == "social_security":
        charts = [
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
    else:  # agri_finance
        charts = [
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
        ]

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
        example={
            "crop_name": "आलु",
            "area_hectares": 2.5,
            "rainfall_factor": 1.0,
            "fertilizer_applied": True,
        }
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
    except Exception:
        pass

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


@router.get('/realtime')
def get_analytics_realtime():
    return {'total': 0}
