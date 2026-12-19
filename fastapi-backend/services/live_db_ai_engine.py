"""
Live PostgreSQL Single-Source-of-Truth (SSoT) AI Assistant Engine.

Replaces static per-municipality dictionaries with tenant-scoped live queries across
municipality_profile, wards, representatives, employees, fiscal_years, budgets,
projects, household_registries, system_settings, health, schools, tourism, recruitment,
open_data, and indexed knowledge-base documents.
"""

import json
import re
from typing import Any, Dict, List, Optional

from sqlalchemy import func
from sqlalchemy.orm import Session

from core.tenant import TenantContext
from models.ai_assistant import AIKnowledgeBaseDocument
from models.agriculture import AgricultureVetMedicine, VetVaccinationRecord
from models.branch import Branch
from models.budget import Budget
from models.citizen_services import CitizenService
from models.complaint import Complaint
from models.demographics import Household
from models.education import School
from models.employee import Employee
from models.fiscal_year import FiscalYear
from models.health import AmbulanceContact, HealthDepartment, HealthFacility, MedicineStockItem
from models.municipality import MunicipalityProfile
from models.open_data import OpenDataRecord
from models.project import Project
from models.recruitment import VacancyAnnouncement
from models.representative import Representative
from models.setting import SystemSetting
from models.social_inclusion import SocialInclusionRecord
from models.tourism import Destination, Hotel, LocalProduct, TourPackage
from models.vet_hospital import VetBillingInvoice, VetClinicalRecord, VetOpdVisit, VetOwnerAnimal
from models.ward import Ward

_NEP_DIGIT_TRANS = str.maketrans("०१२३४५६७८९", "0123456789")
_ENG_TO_NEP_TRANS = str.maketrans("0123456789", "०१२३४५६७८९")


def to_ne(val: Any) -> str:
    """Format an integer, float, or string using Nepali Devanagari numerals."""
    return str(val).translate(_ENG_TO_NEP_TRANS)


def format_ne_int(val: Any) -> str:
    """Format an integer count with grouping commas in Devanagari digits."""
    return to_ne(f"{int(val or 0):,}")


def format_npr_crore(amount_npr: Optional[float]) -> str:
    """Format NPR rupee amount into crore with two decimals in Devanagari digits."""
    amt = float(amount_npr or 0.0)
    crore = amt / 1e7
    return f"रू. {to_ne(f'{crore:.2f}')} करोड"


def _settings_map(db: Session, ctx: TenantContext) -> Dict[str, str]:
    rows = ctx.filter_query(db.query(SystemSetting), SystemSetting).all()
    return {str(r.key): str(r.value) for r in rows if r.key and r.value is not None}


def resolve_active_fiscal_year(db: Session, ctx: TenantContext) -> str:
    """Resolve the active fiscal year label dynamically from SystemSetting or FiscalYear."""
    settings = _settings_map(db, ctx)
    configured = (settings.get("active_fiscal_year") or "").strip()
    if configured:
        return configured

    fy_q = ctx.filter_query(db.query(FiscalYear), FiscalYear)
    curr = fy_q.filter(FiscalYear.is_current.is_(True)).first()
    if not curr:
        curr = db.query(FiscalYear).filter(FiscalYear.is_current.is_(True)).first()
    if curr and curr.year_np:
        return curr.year_np

    latest = db.query(FiscalYear).order_by(FiscalYear.updated_at.desc()).first()
    return latest.year_np if (latest and latest.year_np) else ""


def _parse_json_field(val: Any, default: Any = None) -> Any:
    if val is None:
        return default
    if isinstance(val, (dict, list)):
        return val
    if isinstance(val, str):
        try:
            return json.loads(val)
        except Exception:
            return default
    return default


def get_live_ai_context(
    db: Session,
    ctx: TenantContext,
    fiscal_year: Optional[str] = None,
) -> Dict[str, Any]:
    """Build a strictly DB-derived Single-Source-of-Truth snapshot for the active tenant."""
    profile = None
    if not ctx.is_all:
        profile = ctx.filter_query(db.query(MunicipalityProfile), MunicipalityProfile).first()

    settings = _settings_map(db, ctx)
    active_fy = (fiscal_year or "").strip() or resolve_active_fiscal_year(db, ctx)

    wards = ctx.filter_query(db.query(Ward), Ward).order_by(Ward.ward_number).all()
    ward_pop_sum = sum(int(w.total_population or w.population or 0) for w in wards)
    ward_hh_sum = sum(int(w.households or 0) for w in wards)

    total_pop = ward_pop_sum or int(getattr(profile, "total_population", 0) or 0)
    total_hh = ward_hh_sum or int(getattr(profile, "total_households", 0) or 0)
    total_wards = len(wards) or int(getattr(profile, "ward_count", 0) or 0) or int(settings.get("total_wards") or 0)

    gps_hh_count = (
        ctx.filter_query(db.query(Household), Household)
        .filter(Household.deleted_at.is_(None))
        .count()
    )

    proj_q = ctx.filter_query(db.query(Project), Project).filter(Project.deleted_at.is_(None))
    if active_fy and active_fy != "all":
        proj_q_fy = proj_q.filter(Project.fiscal_year == active_fy)
        total_projects = proj_q_fy.count() or proj_q.count()
    else:
        total_projects = proj_q.count()

    budget_q = ctx.filter_query(db.query(Budget), Budget).filter(Budget.deleted_at.is_(None))
    if active_fy and active_fy != "all":
        budget_fy_sum = budget_q.filter(Budget.fiscal_year == active_fy).with_entities(func.sum(Budget.allocated_amount)).scalar()
        total_allocated_budget = float(budget_fy_sum or budget_q.with_entities(func.sum(Budget.allocated_amount)).scalar() or 0.0)
    else:
        total_allocated_budget = float(budget_q.with_entities(func.sum(Budget.allocated_amount)).scalar() or 0.0)

    fy_row = db.query(FiscalYear).filter(FiscalYear.year_np == active_fy).first() if active_fy else None
    fy_approved_npr = int(fy_row.approved_budget_npr or 0) if fy_row else 0

    reps_count = (
        ctx.filter_query(db.query(Representative), Representative)
        .filter(Representative.is_current.is_(True))
        .count()
    )
    emps = ctx.filter_query(db.query(Employee), Employee).all()
    emps_count = len(emps)
    info_officer = next((e for e in emps if getattr(e, "is_information_officer", False)), None)
    it_disaster_officer = next(
        (
            e
            for e in emps
            if any(k in (e.designation or "").lower() for k in ("प्रविधि", "विपद्", "it", "disaster"))
        ),
        None,
    )
    open_vacancies = (
        ctx.filter_query(db.query(VacancyAnnouncement), VacancyAnnouncement)
        .filter(VacancyAnnouncement.status.like("%खुला%"))
        .count()
    )
    tourism_count = ctx.filter_query(db.query(Destination), Destination).count()
    vet_animals_count = (
        ctx.filter_query(db.query(VetOwnerAnimal), VetOwnerAnimal)
        .filter(VetOwnerAnimal.deleted_at.is_(None))
        .count()
    )
    vet_opd_count = (
        ctx.filter_query(db.query(VetOpdVisit), VetOpdVisit)
        .filter(VetOpdVisit.deleted_at.is_(None))
        .count()
    )
    citizen_services_count = ctx.filter_query(db.query(CitizenService), CitizenService).count()
    ambulances_count = (
        ctx.filter_query(db.query(AmbulanceContact), AmbulanceContact)
        .filter(AmbulanceContact.deleted_at.is_(None))
        .count()
    )

    palika_name = (
        getattr(profile, "name_np", None)
        or settings.get("palika_name")
        or (ctx.tenant_subdomain or "स्थानीय तह")
    )

    return {
        "tenantId": ctx.tenant_subdomain,
        "palikaName": palika_name,
        "palikaNameEn": getattr(profile, "name_en", None) or settings.get("palika_name_en") or "",
        "activeFiscalYear": active_fy,
        "totalWards": total_wards,
        "totalPopulation": total_pop,
        "totalHouseholds": total_hh,
        "verifiedGpsHouseholds": gps_hh_count,
        "totalProjects": total_projects,
        "totalAllocatedBudget": total_allocated_budget,
        "fyApprovedBudgetNpr": fy_approved_npr,
        "profileAnnualBudget": getattr(profile, "annual_budget", None) or "",
        "totalRepresentatives": reps_count,
        "totalEmployees": emps_count,
        "totalSchools": int(getattr(profile, "total_schools", 0) or 0) or ctx.filter_query(db.query(School), School).count(),
        "totalHealthPosts": int(getattr(profile, "total_health_posts", 0) or 0) or ctx.filter_query(db.query(HealthFacility), HealthFacility).count(),
        "openVacancies": open_vacancies,
        "tourismSpots": tourism_count,
        "vetAnimalsCount": vet_animals_count,
        "vetOpdCount": vet_opd_count,
        "citizenServicesCount": citizen_services_count,
        "ambulancesCount": ambulances_count,
        "hospitalName": settings.get("hospital_name") or "",
        "ambulancePhone": settings.get("emergency_ambulance") or settings.get("phone") or "",
        "officePhone": settings.get("phone") or "",
        "officeEmail": settings.get("email") or "",
        "infoOfficerName": info_officer.full_name if info_officer else "",
        "infoOfficerDesignation": (info_officer.designation or "सूचना अधिकारी") if info_officer else "सूचना अधिकारी",
        "infoOfficerPhone": (info_officer.contact_phone or settings.get("phone") or "") if info_officer else (settings.get("phone") or ""),
        "itOfficerName": it_disaster_officer.full_name if it_disaster_officer else "",
        "itOfficerDesignation": (it_disaster_officer.designation or "IT / विपद् फोकल") if it_disaster_officer else "सूचना प्रविधि / विपद् फोकल",
        "itOfficerPhone": (it_disaster_officer.contact_phone or settings.get("emergency_disaster") or settings.get("phone") or "") if it_disaster_officer else (settings.get("emergency_disaster") or settings.get("phone") or ""),
    }


def _extract_ward_number(text: str) -> Optional[int]:
    eng = str(text or "").translate(_NEP_DIGIT_TRANS)
    m = re.search(r"(?:वडा|ward)\s*(?:नं\.?|न\.?|no\.?)?\s*[-:.]?\s*(\d{1,2})", eng, re.IGNORECASE)
    if m:
        return int(m.group(1))
    return None


def _answer_ward_detail(db: Session, ctx: TenantContext, summary: Dict[str, Any], ward_no: int) -> Optional[Dict[str, Any]]:
    palika = summary["palikaName"]
    ward = (
        ctx.filter_query(db.query(Ward), Ward)
        .filter(Ward.ward_number == ward_no)
        .first()
    )
    if not ward and (summary["totalWards"] and ward_no > summary["totalWards"]):
        return {
            "reply": f"**{palika}** मा कुल **{to_ne(summary['totalWards'])} वटा** मात्र वडा रहेका छन्। कृपया वडा नं. १ देखि {to_ne(summary['totalWards'])} भित्र सोध्नुहोस्।",
            "sources": [f"{palika} वडा अभिलेख (PostgreSQL)"],
            "actions": ["वडा विवरण हेर्नुहोस्"],
            "navigation_url": "/profile?tab=wards",
            "confidence": "high",
        }
    if not ward:
        return None

    rep = (
        ctx.filter_query(db.query(Representative), Representative)
        .filter(Representative.ward_no == ward_no, Representative.is_current.is_(True))
        .first()
    )
    gps_cnt = (
        ctx.filter_query(db.query(Household), Household)
        .filter(Household.ward_number == ward_no, Household.deleted_at.is_(None))
        .count()
    )
    proj_cnt = (
        ctx.filter_query(db.query(Project), Project)
        .filter(Project.ward_number == ward_no, Project.deleted_at.is_(None))
        .count()
    )

    pop = int(ward.total_population or ward.population or 0)
    hh = int(ward.households or 0)
    chair = (rep.name if rep else None) or ward.ward_chair_name or ward.chairperson or "अद्यावधिक हुन बाँकी"
    chair_title = rep.designation if rep else "वडा अध्यक्ष"
    phone = (rep.phone if rep and rep.phone else None) or ward.phone or summary["officePhone"] or "-"
    email = (rep.email if rep and rep.email else None) or "-"

    lines = [
        f"**{palika} — {ward.name or f'वडा नं. {to_ne(ward_no)}'} (प्रत्यक्ष डाटाबेस विवरण):**",
        f"• **जनसंख्या:** {format_ne_int(pop)} जना | **घरधुरी:** {format_ne_int(hh)} (GPS दर्ता: {format_ne_int(gps_cnt)})",
        f"• **{chair_title}:** {chair} (सम्पर्क: {phone}, इमेल: {email})",
        f"• **दर्ता भएका विकास योजना:** {to_ne(proj_cnt)} वटा",
    ]
    if ward.office_location:
        lines.append(f"• **वडा कार्यालय स्थान:** {ward.office_location}")
    if ward.main_settlement:
        lines.append(f"• **मुख्य बस्तीहरू:** {ward.main_settlement}")
    if ward.description:
        lines.append(f"• **विवरण:** {ward.description}")

    return {
        "reply": "\n".join(lines),
        "sources": [f"{palika} वडा तथा जनप्रतिनिधि डाटाबेस"],
        "actions": ["वडा प्रोफाइल हेर्नुहोस्", "GIS नक्सा"],
        "navigation_url": f"/profile?tab=wards&ward={ward_no}",
        "confidence": "high",
    }


def _answer_all_wards(db: Session, ctx: TenantContext, summary: Dict[str, Any]) -> Dict[str, Any]:
    palika = summary["palikaName"]
    wards = ctx.filter_query(db.query(Ward), Ward).order_by(Ward.ward_number).all()
    reps = (
        ctx.filter_query(db.query(Representative), Representative)
        .filter(Representative.is_current.is_(True), Representative.ward_no.isnot(None))
        .all()
    )
    rep_by_ward = {r.ward_no: r for r in reps}

    lines = [f"**{palika} — {to_ne(len(wards))} वटै वडाको प्रत्यक्ष विवरण:**"]
    for w in wards:
        pop = int(w.total_population or w.population or 0)
        hh = int(w.households or 0)
        r = rep_by_ward.get(w.ward_number)
        chair_info = f" | {r.designation}: {r.name} ({r.phone or '-'})" if r else ""
        lines.append(
            f"{to_ne(w.ward_number)}. **{w.name or f'वडा नं. {to_ne(w.ward_number)}'}:** जनसंख्या **{format_ne_int(pop)}**, घरधुरी **{format_ne_int(hh)}**{chair_info}"
        )
    lines.append(
        f"• **कुल जम्मा:** जनसंख्या **{format_ne_int(summary['totalPopulation'])} जना**, घरधुरी **{format_ne_int(summary['totalHouseholds'])}**, GPS प्रमाणीकरण घरधुरी **{format_ne_int(summary['verifiedGpsHouseholds'])}**"
    )

    return {
        "reply": "\n".join(lines),
        "sources": [f"{palika} वडा तथा जनप्रतिनिधि डाटाबेस"],
        "actions": ["वडागत विवरण हेर्नुहोस्", "पालिका प्रोफाइल"],
        "navigation_url": "/profile?tab=wards",
        "confidence": "high",
    }


def _answer_leadership(db: Session, ctx: TenantContext, summary: Dict[str, Any]) -> Dict[str, Any]:
    palika = summary["palikaName"]
    profile = ctx.filter_query(db.query(MunicipalityProfile), MunicipalityProfile).first()
    leadership = _parse_json_field(getattr(profile, "leadership", None), {}) or {}
    reps = (
        ctx.filter_query(db.query(Representative), Representative)
        .filter(Representative.is_current.is_(True))
        .all()
    )
    emps = ctx.filter_query(db.query(Employee), Employee).all()
    cao_emp = next(
        (e for e in emps if "प्रमुख प्रशासकीय" in (e.designation or "") or "cao" in (e.designation or "").lower()),
        None,
    )
    info_officer = next((e for e in emps if getattr(e, "is_information_officer", False)), None)
    branches_count = ctx.filter_query(db.query(Branch), Branch).count()

    lines = [f"**{palika} — नेतृत्व, पदाधिकारी तथा आधिकारिक सम्पर्क (डाटाबेस SSoT):**"]

    # Executive leadership (Mayor/Chair, Deputy Mayor, CAO, Spokesperson)
    exec_reps = [r for r in reps if r.ward_no is None]
    if exec_reps:
        for r in exec_reps:
            lines.append(f"• **{r.designation}:** {r.name} (फोन: {r.phone or '-'}, इमेल: {r.email or '-'})")
    else:
        for role_key in ("mayor", "deputyMayor"):
            item = leadership.get(role_key)
            if isinstance(item, dict) and item.get("name"):
                lines.append(
                    f"• **{item.get('designation', role_key)}:** {item['name']} (फोन: {item.get('phone', '-')}, इमेल: {item.get('email', '-')})"
                )

    chief_meta = leadership.get("chiefOfficer") if isinstance(leadership.get("chiefOfficer"), dict) else {}
    if cao_emp:
        lines.append(
            f"• **{cao_emp.designation}:** {cao_emp.full_name} (फोन: {cao_emp.contact_phone or chief_meta.get('phone', '-')}, इमेल: {cao_emp.email or chief_meta.get('email', '-')})"
        )
    elif chief_meta.get("name"):
        lines.append(
            f"• **{chief_meta.get('designation', 'प्रमुख प्रशासकीय अधिकृत')}:** {chief_meta['name']} (फोन: {chief_meta.get('phone', '-')}, इमेल: {chief_meta.get('email', '-')})"
        )

    spokes = leadership.get("spokesperson") if isinstance(leadership.get("spokesperson"), dict) else None
    if spokes and spokes.get("name"):
        lines.append(
            f"• **{spokes.get('designation', 'प्रवक्ता')}:** {spokes['name']} (फोन: {spokes.get('phone', '-')}, इमेल: {spokes.get('email', '-')})"
        )

    if info_officer:
        lines.append(
            f"• **सूचना अधिकारी:** {info_officer.full_name} ({info_officer.designation}, फोन: {info_officer.contact_phone or '-'})"
        )

    ward_reps = sorted([r for r in reps if r.ward_no is not None], key=lambda r: r.ward_no or 0)
    if ward_reps:
        lines.append("\n**वडा अध्यक्षज्यूहरू:**")
        for r in ward_reps:
            lines.append(f"• **वडा नं. {to_ne(r.ward_no)}:** {r.name} ({r.designation}) — {r.phone or '-'} | {r.email or '-'}")

    lines.append(
        f"\n• **कार्यालय सम्पर्क:** फोन {summary['officePhone'] or '-'}, इमेल {summary['officeEmail'] or '-'} | **कुल कर्मचारी अभिलेख:** {format_ne_int(len(emps))} जना, **शाखाहरू:** {to_ne(branches_count)}"
    )

    return {
        "reply": "\n".join(lines),
        "sources": [f"{palika} जनप्रतिनिधि र HRMS कर्मचारी डाटाबेस"],
        "actions": ["जनप्रतिनिधि विवरण", "कर्मचारी निर्देशिका"],
        "navigation_url": "/representatives",
        "confidence": "high",
    }


def _answer_budget_projects(db: Session, ctx: TenantContext, summary: Dict[str, Any]) -> Dict[str, Any]:
    palika = summary["palikaName"]
    active_fy = summary["activeFiscalYear"] or "चालु आ.व."
    fys = db.query(FiscalYear).order_by(FiscalYear.year_np.desc()).all()
    budgets = ctx.filter_query(db.query(Budget), Budget).filter(Budget.deleted_at.is_(None)).all()
    projects = ctx.filter_query(db.query(Project), Project).filter(Project.deleted_at.is_(None)).all()

    profile = ctx.filter_query(db.query(MunicipalityProfile), MunicipalityProfile).first()
    internal_rev = getattr(profile, "internal_revenue", None)

    lines = [f"**{palika} — बजेट तथा विकास योजना विवरण (प्रत्यक्ष डाटाबेस स्थिति):**"]
    lines.append(f"• **सक्रिय आर्थिक वर्ष:** **{active_fy}**")
    if summary["profileAnnualBudget"]:
        lines.append(f"• **पालिका प्रोफाइलमा अभिलेखित वार्षिक बजेट:** **{summary['profileAnnualBudget']}**")
    if internal_rev:
        lines.append(f"• **आन्तरिक राजस्व लक्ष्य/स्थिति:** {internal_rev}")

    if budgets:
        alloc_sum = sum(float(b.allocated_amount or 0) for b in budgets)
        spent_sum = sum(float(b.spent_amount or 0) for b in budgets)
        lines.append(
            f"• **बजेट प्रणाली (Budgets तालिका):** {to_ne(len(budgets))} शीर्षक, विनियोजित **{format_npr_crore(alloc_sum)}**, खर्च **{format_npr_crore(spent_sum)}**"
        )
    else:
        lines.append("• **विस्तृत बजेट शीर्षक (Budgets मोड्युल):** हाल प्रणालीमा ० वटा शीर्षक प्रविष्ट छन्।")

    if projects:
        lines.append(f"• **दर्ता भएका विकास योजना (Projects तालिका):** जम्मा **{to_ne(len(projects))} वटा**:")
        for p in projects[:5]:
            lines.append(
                f"  - वडा {to_ne(p.ward_number or '-')}: {p.name} ({p.status or '-'}, प्रगति {to_ne(int(p.progress_percentage or 0))}%)"
            )
    else:
        lines.append("• **दर्ता भएका विकास योजना (Projects मोड्युल):** हाल प्रणालीमा **० वटा** योजना प्रविष्ट छन् (योजना दर्ता हुनासाथ यहाँ स्वतः देखिनेछ)।")

    funded_fys = [f for f in fys if (f.approved_budget_npr or 0) > 0]
    if funded_fys:
        lines.append("• **आर्थिक वर्षगत स्वीकृत अभिलेख (Fiscal Years):**")
        for f in funded_fys[:4]:
            lines.append(
                f"  - आ.व. {f.year_np}: स्वीकृत {format_npr_crore(f.approved_budget_npr)}, खर्च {format_npr_crore(f.expenditure_so_far_npr)}"
            )

    return {
        "reply": "\n".join(lines),
        "sources": [f"{palika} बजेट, आर्थिक वर्ष र योजना डाटाबेस"],
        "actions": ["बजेट तथा वित्तीय ट्र्याकर", "आयोजना सूची"],
        "navigation_url": "/app/projects",
        "confidence": "high",
    }


def _answer_demographics(db: Session, ctx: TenantContext, summary: Dict[str, Any]) -> Dict[str, Any]:
    palika = summary["palikaName"]
    profile = ctx.filter_query(db.query(MunicipalityProfile), MunicipalityProfile).first()
    demo = _parse_json_field(getattr(profile, "demographics", None), {}) or {}

    lines = [f"**{palika} — जनसांख्यिकी तथा घरधुरी तथ्याङ्क (SSoT डाटाबेस):**"]
    lines.append(
        f"• **कुल जनसंख्या (वडा/प्रोफाइल):** **{format_ne_int(summary['totalPopulation'])} जना** | **घरधुरी:** **{format_ne_int(summary['totalHouseholds'])}**"
    )
    if demo.get("male") is not None and demo.get("female") is not None:
        lines.append(
            f"• **लैङ्गिक विवरण:** पुरुष **{format_ne_int(demo['male'])}**, महिला **{format_ne_int(demo['female'])}** (लैङ्गिक अनुपात: {to_ne(demo.get('sexRatio', '-'))})"
        )
    if demo.get("literacyRate") is not None:
        lines.append(
            f"• **साक्षरता दर:** **{to_ne(demo['literacyRate'])}%** (पुरुष: {to_ne(demo.get('maleLiteracyRate', '-'))}%, महिला: {to_ne(demo.get('femaleLiteracyRate', '-'))}%)"
        )
    lines.append(
        f"• **डिजिटल घरधुरी म्याट्रिक्स (GPS प्रमाणीकरण):** हाल डाटाबेसमा **{format_ne_int(summary['verifiedGpsHouseholds'])} वटा** घरधुरी डिजिटल नक्सासहित दर्ता छन्।"
    )
    if demo.get("averageFamilySize") is not None:
        lines.append(f"• **औसत परिवार आकार:** {to_ne(demo['averageFamilySize'])} जना")

    return {
        "reply": "\n".join(lines),
        "sources": [f"{palika} डिजिटल प्रोफाइल तथा घरधुरी म्याट्रिक्स (PostgreSQL)"],
        "actions": ["जनसांख्यिकी ड्यासबोर्ड", "घरधुरी म्याट्रिक्स"],
        "navigation_url": "/demographics",
        "confidence": "high",
    }


def _answer_health_emergency(db: Session, ctx: TenantContext, summary: Dict[str, Any]) -> Dict[str, Any]:
    palika = summary["palikaName"]
    settings = _settings_map(db, ctx)
    facilities = (
        ctx.filter_query(db.query(HealthFacility), HealthFacility)
        .filter(HealthFacility.deleted_at.is_(None))
        .all()
    )
    ambulances = (
        ctx.filter_query(db.query(AmbulanceContact), AmbulanceContact)
        .filter(AmbulanceContact.deleted_at.is_(None))
        .all()
    )
    dept_cnt = (
        ctx.filter_query(db.query(HealthDepartment), HealthDepartment)
        .filter(HealthDepartment.deleted_at.is_(None))
        .count()
    )
    med_cnt = (
        ctx.filter_query(db.query(MedicineStockItem), MedicineStockItem)
        .filter(MedicineStockItem.deleted_at.is_(None))
        .count()
    )

    lines = [f"**{palika} — अस्पताल (HIMS), एम्बुलेन्स तथा स्वास्थ्य सेवा (प्रत्यक्ष डाटाबेस):**"]
    if settings.get("hospital_name"):
        lines.append(
            f"• **प्रमुख स्वास्थ्य संस्था / अस्पताल:** {settings['hospital_name']} ({settings.get('facility_type', 'अस्पताल / स्वास्थ्य केन्द्र')}) — प्रमुख: {settings.get('hospital_head', '-')}"
        )
    lines.append(
        f"• **दर्ता स्वास्थ्य संस्था:** {to_ne(len(facilities) or summary['totalHealthPosts'])} वटा | **OPD विभाग:** {to_ne(dept_cnt)} | **औषधि मौज्दात (e-LMIS):** {to_ne(med_cnt)} प्रकार"
    )
    lines.append(
        f"• **आकस्मिक हेल्पलाइन:** एम्बुलेन्स **{settings.get('emergency_ambulance') or summary['officePhone'] or '१०२'}** | प्रहरी: **{settings.get('emergency_police', '१००')}** | दमकल: **{settings.get('emergency_fire', '१०१')}** | विपद्: **{settings.get('emergency_disaster', '११४४')}**"
    )
    if ambulances:
        amb_txt = ", ".join(
            f"{a.station_name or 'एम्बुलेन्स'} ({a.phone or '-'}{f', {a.driver_name}' if a.driver_name else ''})"
            for a in ambulances[:5]
        )
        lines.append(f"• **सक्रिय एम्बुलेन्स सम्पर्क ({to_ne(len(ambulances))}):** {amb_txt}")
    if facilities:
        lines.append("• **प्रणालीमा दर्ता स्वास्थ्य संस्थाहरू:** " + ", ".join(f.name for f in facilities[:6] if f.name))

    return {
        "reply": "\n".join(lines),
        "sources": [f"{palika} HIMS तथा स्वास्थ्य डाटाबेस (PostgreSQL)"],
        "actions": ["स्वास्थ्य सेवा (HIMS)", "पालिका प्रोफाइल"],
        "navigation_url": "/health",
        "confidence": "high",
    }


def _answer_veterinary(db: Session, ctx: TenantContext, summary: Dict[str, Any]) -> Dict[str, Any]:
    palika = summary["palikaName"]
    animals_cnt = (
        ctx.filter_query(db.query(VetOwnerAnimal), VetOwnerAnimal)
        .filter(VetOwnerAnimal.deleted_at.is_(None))
        .count()
    )
    opd_cnt = (
        ctx.filter_query(db.query(VetOpdVisit), VetOpdVisit)
        .filter(VetOpdVisit.deleted_at.is_(None))
        .count()
    )
    ehr_cnt = (
        ctx.filter_query(db.query(VetClinicalRecord), VetClinicalRecord)
        .filter(VetClinicalRecord.deleted_at.is_(None))
        .count()
    )
    bills_cnt = (
        ctx.filter_query(db.query(VetBillingInvoice), VetBillingInvoice)
        .filter(VetBillingInvoice.deleted_at.is_(None))
        .count()
    )
    meds = ctx.filter_query(db.query(AgricultureVetMedicine), AgricultureVetMedicine).all()
    vac_cnt = ctx.filter_query(db.query(VetVaccinationRecord), VetVaccinationRecord).count()

    lines = [
        f"**{palika} — भेटेरिनरी अस्पताल तथा पशु स्वास्थ्य प्रणाली (प्रत्यक्ष डाटाबेस):**",
        f"• **दर्ता भएका पशु र पशुधनी:** {format_ne_int(animals_cnt)} | **कुल ओपीडी (OPD) भिजिट:** {format_ne_int(opd_cnt)}",
        f"• **इलेक्ट्रोनिक हेल्थ रेकर्ड (EHR):** {format_ne_int(ehr_cnt)} | **जारी बिल/रसिद:** {format_ne_int(bills_cnt)}",
        f"• **भेटेरिनरी औषधि मौज्दात:** {to_ne(len(meds))} प्रकार | **खोप अभियान अभिलेख:** {format_ne_int(vac_cnt)}",
    ]
    if meds:
        lines.append("• **उपलब्ध औषधिहरू:** " + ", ".join(f"{m.medicine_name} ({to_ne(m.stock_quantity or 0)} {m.unit})" for m in meds[:5]))

    return {
        "reply": "\n".join(lines),
        "sources": [f"{palika} भेटेरिनरी अस्पताल डाटाबेस (PostgreSQL)"],
        "actions": ["भेटेरिनरी सेवा पोर्टल", "कृषि तथा पशुपन्छी"],
        "navigation_url": "/vet-medicine",
        "confidence": "high",
    }


def _answer_tourism(db: Session, ctx: TenantContext, summary: Dict[str, Any]) -> Dict[str, Any]:
    palika = summary["palikaName"]
    profile = ctx.filter_query(db.query(MunicipalityProfile), MunicipalityProfile).first()
    spots = ctx.filter_query(db.query(Destination), Destination).all()
    hotels = ctx.filter_query(db.query(Hotel), Hotel).all()
    packages = ctx.filter_query(db.query(TourPackage), TourPackage).count()
    products = ctx.filter_query(db.query(LocalProduct), LocalProduct).all()

    lines = [f"**{palika} — पर्यटन गन्तव्य, होटल/होमस्टे र स्थानीय उत्पादन (डाटाबेस):**"]
    if spots:
        lines.append(f"• **दर्ता पर्यटकीय गन्तव्यहरू ({to_ne(len(spots))} वटा):**")
        for s in spots[:6]:
            alt = f", उचाइ {to_ne(s.altitude_meters)} मी." if s.altitude_meters else ""
            season = f", उपयुक्त मौसम: {s.best_season}" if s.best_season else ""
            lines.append(f"  - **{s.name}** (वडा {to_ne(s.ward_no or '-')}{alt}{season})")
    elif getattr(profile, "major_tourist_sites", None):
        lines.append(f"• **प्रमुख पर्यटकीय स्थल:** {profile.major_tourist_sites}")

    if hotels:
        lines.append(
            f"• **होटल तथा होमस्टे ({to_ne(len(hotels))} वटा):** "
            + ", ".join(f"{h.name} (वडा {to_ne(h.ward_no or '-')}, {h.contact_number or h.phone or '-'})" for h in hotels[:5])
        )
    if packages:
        lines.append(f"• **टुर प्याकेज:** {to_ne(packages)} वटा उपलब्ध")
    if products:
        lines.append("• **स्थानीय उत्पादन:** " + ", ".join(p.name for p in products[:5] if getattr(p, "name", None)))

    return {
        "reply": "\n".join(lines),
        "sources": [f"{palika} पर्यटन डाटाबेस"],
        "actions": ["पर्यटन पोर्टल हेर्नुहोस्", "होटल/होमस्टे बुकिङ"],
        "navigation_url": "/tourism",
        "confidence": "high",
    }


def _answer_recruitment(db: Session, ctx: TenantContext, summary: Dict[str, Any]) -> Dict[str, Any]:
    palika = summary["palikaName"]
    open_vacs = (
        ctx.filter_query(db.query(VacancyAnnouncement), VacancyAnnouncement)
        .filter(VacancyAnnouncement.status.like("%खुला%"))
        .all()
    )
    all_cnt = ctx.filter_query(db.query(VacancyAnnouncement), VacancyAnnouncement).count()
    lines = [f"**{palika} — ई-भर्ना (e-Recruit) विज्ञापन स्थिति (डाटाबेस):**"]
    if open_vacs:
        lines.append(f"• हाल **{to_ne(len(open_vacs))} वटा** विज्ञापन खुला छन्:")
        for v in open_vacs[:5]:
            lines.append(f"  - विज्ञापन नं. {v.vacancy_no}: **{v.title}** (पद संख्या: {to_ne(v.openings_count or 1)}, अन्तिम मिति: {v.deadline_date_bs or '-'})")
    else:
        lines.append(f"• हाल खुला विज्ञापन ० वटा छन् (कुल अभिलेखित विज्ञापन: {to_ne(all_cnt)} वटा)।")

    return {
        "reply": "\n".join(lines),
        "sources": [f"{palika} ई-भर्ना (e-Recruit) डाटाबेस"],
        "actions": ["अनलाइन दरखास्त पोर्टल", "प्रवेशपत्र"],
        "navigation_url": "/recruitment",
        "confidence": "high",
    }


def _answer_introduction(db: Session, ctx: TenantContext, summary: Dict[str, Any]) -> Dict[str, Any]:
    palika = summary["palikaName"]
    profile = ctx.filter_query(db.query(MunicipalityProfile), MunicipalityProfile).first()
    settings = _settings_map(db, ctx)
    bounds = _parse_json_field(getattr(profile, "boundaries", None), {}) or {}

    lines = [f"**{palika} ({summary['palikaNameEn'] or ''}) — आधिकारिक परिचय:**"]
    if getattr(profile, "introduction", None):
        lines.append(profile.introduction)
    lines.append(
        f"• **प्रदेश / जिल्ला:** {getattr(profile, 'province', None) or settings.get('province', '-')} / {getattr(profile, 'district', None) or settings.get('district', '-')} | **केन्द्र:** {getattr(profile, 'headquarters', None) or settings.get('headquarters', '-')}"
    )
    lines.append(
        f"• **क्षेत्रफल / वडा:** {to_ne(getattr(profile, 'area_sq_km', None) or '-')} वर्ग कि.मि. | **{to_ne(summary['totalWards'])} वडा** | **उचाइ:** {getattr(profile, 'elevation_meters', None) or '-'}"
    )
    if bounds:
        lines.append(
            f"• **सिमाना:** पूर्व: {bounds.get('east', '-')}, पश्चिम: {bounds.get('west', '-')}, उत्तर: {bounds.get('north', '-')}, दक्षिण: {bounds.get('south', '-')}"
        )
    if settings.get("slogan"):
        lines.append(f"• **नारा:** {settings['slogan']}")

    return {
        "reply": "\n".join(lines),
        "sources": [f"{palika} आधिकारिक डिजिटल प्रोफाइल (PostgreSQL)"],
        "actions": ["पालिका प्रोफाइल हेर्नुहोस्", "वडागत विवरण"],
        "navigation_url": "/profile",
        "confidence": "high",
    }


def _answer_statutory_service(cleaned: str, db: Session, ctx: TenantContext, summary: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    palika = summary["palikaName"]
    office_contact = f"{summary['officePhone'] or '-'} / {summary['officeEmail'] or '-'}"

    # Check live Badapatra service fees & checklists first
    from services.hybrid_ai_rag import lookup_badapatra_service, retrieve_rag_chunks

    badapatra_resp = lookup_badapatra_service(cleaned, palika)
    if badapatra_resp:
        return badapatra_resp

    # Check if RAG knowledge chunks match prompt tokens
    rag_hits = retrieve_rag_chunks(db, ctx, cleaned, top_k=3)
    if rag_hits:
        chunk_lines = "\n\n".join(
            f"• **{h['documentTitle']} ({h['documentType']}):**\n  {h['chunkText']}"
            for h in rag_hits
        )
        return {
            "reply": f"**{palika} — ज्ञान भण्डार (RAG) बाट प्राप्त सम्बन्धित प्रावधान:**\n{chunk_lines}",
            "sources": list({f"{h['documentTitle']} (RAG)" for h in rag_hits}),
            "actions": ["डिजिटल अभिलेखालय", "नागरिक बडापत्र"],
            "navigation_url": "/open-data",
            "confidence": "high",
        }

    if "नागरिकता" in cleaned:
        return {
            "reply": f"**{palika} — नागरिकता सिफारिस प्रक्रिया (कानुनी चेकलिस्ट):**\n१. बाबु र आमाको नागरिकता प्रमाणपत्रको सक्कल र प्रतिलिपि\n२. जन्म दर्ता प्रमाणपत्र (न्यूनतम १६ वर्ष उमेर पूरा)\n३. शैक्षिक योग्यता प्रमाणपत्र / बसाइँसराइ दर्ता (लागू भएमा)\n४. पासपोर्ट साइजको फोटो २ प्रति तथा सम्बन्धित वडा कार्यालयमा सनाखत\n• **सम्पर्क:** सम्बन्धित वडा कार्यालय वा {palika} ({office_contact})",
            "sources": [f"{palika} नागरिक बडापत्र तथा सिफारिस निर्देशिका"],
            "actions": ["डिजिटल ई-सिफारिस", "नागरिक बडापत्र"],
            "navigation_url": "/badapatra",
            "confidence": "high",
        }
    if any(k in cleaned for k in ("जन्म दर्ता", "जन्मदर्ता", "मृत्यु दर्ता", "विवाह दर्ता", "बसाइँसराइ", "व्यक्तिगत घटना")):
        return {
            "reply": f"**{palika} — व्यक्तिगत घटना दर्ता (जन्म, मृत्यु, विवाह, बसाइँसराइ):**\n• घटना घटेको **३५ दिनभित्र** सम्बन्धित वडा कार्यालयमा निःशुल्क दर्ता गरिन्छ।\n• आवश्यक कागजात: सूचकको नागरिकता, जन्म/अस्पताल प्रतिवेदन वा विवाह/मृत्यु प्रमाण, तथा वडा अनलाइन VERSP-MIS फाराम।\n• **कार्यालय सम्पर्क:** {office_contact}",
            "sources": ["व्यक्तिगत घटना दर्ता ऐन तथा वडा बडापत्र"],
            "actions": ["नागरिक बडापत्र", "वडा सम्पर्क"],
            "navigation_url": "/badapatra",
            "confidence": "high",
        }
    if any(k in cleaned for k in ("नक्सापास", "नक्सा पास", "ebps", "e-bps", "भवन निर्माण")):
        return {
            "reply": f"**{palika} — अनलाइन भवन नक्सापास (e-BPS) प्रक्रिया:**\n१. जग्गाधनी प्रमाणपुर्जा, मालपोत रसिद, नागरिकता, नापी नक्सा र सूचीकृत इन्जिनियरबाट तयार **AutoCAD/Structural नक्सा** तयार गर्नुहोस्।\n२. अनलाइन e-BPS पोर्टलमा आवेदन दर्ता गरी प्राविधिक जाँच र १५-दिने सँधियार सूचना पश्चात् निर्माण इजाजत लिनुहोस्।",
            "sources": [f"{palika} भवन इजाजत (e-BPS) प्रणाली"],
            "actions": ["अनलाइन नक्सापास (e-BPS)", "नागरिक बडापत्र"],
            "navigation_url": "/building-permit",
            "confidence": "high",
        }
    if any(k in cleaned for k in ("सम्पत्ति कर", "मालपोत", "राजस्व", "कर तिर्न", "e-tax")):
        return {
            "reply": f"**{palika} — सम्पत्ति कर, मालपोत तथा स्थानीय राजस्व:**\n• जग्गाधनी प्रमाणपुर्जा र अघिल्लो वर्षको रसिद सहित वडा कार्यालय वा ई-ट्याक्स (e-Tax) प्रणालीबाट कर मूल्याङ्कन र भुक्तानी गर्न सकिन्छ।\n• **कार्यालय सम्पर्क:** {office_contact}",
            "sources": [f"{palika} राजस्व प्रशासन निर्देशिका"],
            "actions": ["नागरिक बडापत्र", "पालिका सम्पर्क"],
            "navigation_url": "/badapatra",
            "confidence": "high",
        }

    # Check if indexed knowledge docs match prompt tokens
    kb_docs = ctx.filter_query(db.query(AIKnowledgeBaseDocument), AIKnowledgeBaseDocument).all()
    matched_docs = [d for d in kb_docs if d.document_title and any(tok in d.document_title.lower() for tok in cleaned.split() if len(tok) > 2)]
    if matched_docs:
        doc_lines = "\n".join(f"• {d.document_title} ({d.document_type or 'दस्तावेज'})" for d in matched_docs[:5])
        return {
            "reply": f"**प्रणाली ज्ञान भण्डारमा भेटिएका सम्बन्धित दस्तावेजहरू:**\n{doc_lines}",
            "sources": [f"{palika} एआई ज्ञान भण्डार (PostgreSQL)"],
            "actions": ["डिजिटल अभिलेखालय", "नागरिक बडापत्र"],
            "navigation_url": "/open-data",
            "confidence": "medium",
        }
    return None


def answer_municipal_query(
    db: Session,
    ctx: TenantContext,
    query: str,
    history: Optional[List[Dict[str, str]]] = None,
    session_id: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Answer user prompt using Multi-turn Context, Live PostgreSQL SSoT,
    Badapatra/Token lookup, Knowledge Chunk RAG, and optional Hybrid LLM synthesis.
    """
    from services.hybrid_ai_rag import (
        lookup_token_status,
        resolve_followup_query,
        retrieve_rag_chunks,
        synthesize_with_llm,
    )

    effective_query, hist_turns = resolve_followup_query(
        db, ctx, query, history=history, session_id=session_id
    )
    cleaned = " ".join((effective_query or "").strip().lower().split())
    summary = get_live_ai_context(db, ctx)
    palika = summary["palikaName"]

    def _finalize(resp: Dict[str, Any]) -> Dict[str, Any]:
        rag_hits = retrieve_rag_chunks(db, ctx, effective_query, top_k=3)
        llm_reply = synthesize_with_llm(
            query=query,
            palika_name=palika,
            db_answer_text=resp.get("reply", ""),
            summary=summary,
            rag_chunks=rag_hits,
            history=hist_turns,
        )
        out = dict(resp)
        if llm_reply:
            out["reply"] = llm_reply
            out["mode"] = "hybrid_llm_rag"
            if rag_hits:
                existing_sources = list(out.get("sources") or [])
                for h in rag_hits:
                    src = f"{h['documentTitle']} (RAG)"
                    if src not in existing_sources:
                        existing_sources.append(src)
                out["sources"] = existing_sources
        else:
            out["mode"] = "live_ssot_db"
        return out

    token_resp = lookup_token_status(db, ctx, effective_query, palika)
    if token_resp:
        return _finalize(token_resp)

    ward_no = _extract_ward_number(cleaned)
    if ward_no:
        ward_resp = _answer_ward_detail(db, ctx, summary, ward_no)
        if ward_resp:
            return _finalize(ward_resp)

    if any(k in cleaned for k in ("सबै वडा", "कति वडा", "वडा संख्या", "वडागत विवरण", "वडाहरू", "wards")):
        return _finalize(_answer_all_wards(db, ctx, summary))

    if any(k in cleaned for k in ("अध्यक्ष", "उपाध्यक्ष", "प्रमुख", "उपप्रमुख", "प्रमुख प्रशासकीय", "हाकिम", "पदाधिकारी", "जनप्रतिनिधि", "कर्मचारी", "सम्पर्क", "फोन", "इमेल", "contact", "mayor", "leadership", "cao")):
        return _finalize(_answer_leadership(db, ctx, summary))

    if any(k in cleaned for k in ("बजेट", "योजना", "आयोजना", "खर्च", "आर्थिक वर्ष", "budget", "project", "spending")):
        return _finalize(_answer_budget_projects(db, ctx, summary))

    if any(k in cleaned for k in ("जनसंख्या", "घरधुरी", "जनसांख्यिकी", "जनगणना", "साक्षरता", "population", "household", "demographic")):
        return _finalize(_answer_demographics(db, ctx, summary))

    if any(k in cleaned for k in ("भेटेरिनरी", "पशु", "पशुपन्छी", "गाई", "भैंसी", "बाख्रा", "खोप", "vet", "veterinary", "livestock")):
        return _finalize(_answer_veterinary(db, ctx, summary))

    if any(k in cleaned for k in ("एम्बुलेन्स", "अस्पताल", "स्वास्थ्य", "प्रसूति", "डाक्टर", "hims", "ehr", "ambulance", "health", "hospital")):
        return _finalize(_answer_health_emergency(db, ctx, summary))

    if any(k in cleaned for k in ("पर्यटन", "गन्तव्य", "होटल", "होमस्टे", "पदयात्रा", "घुम्न", "मन्दिर", "ताल", "कुण्ड", "tourism", "hotel", "trek")):
        return _finalize(_answer_tourism(db, ctx, summary))

    if any(k in cleaned for k in ("भर्ना", "विज्ञापन", "दरखास्त", "जागिर", "vacancy", "recruit", "job")):
        return _finalize(_answer_recruitment(db, ctx, summary))

    if any(k in cleaned for k in ("परिचय", "सिमाना", "क्षेत्रफल", "भूगोल", "अवस्थिति", "केन्द्र", "introduction", "about")):
        return _finalize(_answer_introduction(db, ctx, summary))

    if any(k in cleaned for k in ("खुला तथ्याङ्क", "विद्यालय", "शिक्षा", "गुनासो", "पुस्तकालय", "open data", "school", "complaint")):
        schools_cnt = summary["totalSchools"]
        open_data_cnt = ctx.filter_query(db.query(OpenDataRecord), OpenDataRecord).count()
        complaints_cnt = ctx.filter_query(db.query(Complaint), Complaint).count()
        social_cnt = ctx.filter_query(db.query(SocialInclusionRecord), SocialInclusionRecord).count()
        return _finalize({
            "reply": (
                f"**{palika} — क्षेत्रगत प्रत्यक्ष तथ्याङ्क (डाटाबेस):**\n"
                f"• **विद्यालय संख्या (प्रोफाइल):** {to_ne(schools_cnt)} | **स्वास्थ्य संस्था:** {to_ne(summary['totalHealthPosts'])}\n"
                f"• **खुला तथ्याङ्क अभिलेख (Open Data):** {to_ne(open_data_cnt)} सेट\n"
                f"• **सामाजिक समावेशीकरण अभिलेख:** {to_ne(social_cnt)} | **दर्ता गुनासो:** {to_ne(complaints_cnt)}"
            ),
            "sources": [f"{palika} एकीकृत डिजिटल ट्विन डाटाबेस"],
            "actions": ["खुला तथ्याङ्क पोर्टल", "पालिका प्रोफाइल"],
            "navigation_url": "/open-data",
            "confidence": "high",
        })

    service_resp = _answer_statutory_service(cleaned, db, ctx, summary)
    if service_resp:
        return _finalize(service_resp)

    # Live overview summary for greetings or general queries
    fy_text = summary["activeFiscalYear"] or "-"
    budget_text = summary["profileAnnualBudget"] or format_npr_crore(summary["totalAllocatedBudget"])
    return _finalize({
        "reply": (
            f"नमस्ते! म **{palika}** को प्रत्यक्ष डाटाबेसमा आधारित **एआई डिजिटल सहायक** हुँ।\n\n"
            f"**प्रणालीमा हाल उपलब्ध वास्तविक सारांश (आ.व. {fy_text}):**\n"
            f"• **वडा / जनसंख्या / घरधुरी:** {to_ne(summary['totalWards'])} वडा | {format_ne_int(summary['totalPopulation'])} जनसंख्या | {format_ne_int(summary['totalHouseholds'])} घरधुरी (GPS दर्ता: {format_ne_int(summary['verifiedGpsHouseholds'])})\n"
            f"• **जनप्रतिनिधि / कर्मचारी:** {to_ne(summary['totalRepresentatives'])} जनप्रतिनिधि | {format_ne_int(summary['totalEmployees'])} कर्मचारी\n"
            f"• **अभिलेखित बजेट / दर्ता योजना:** {budget_text} | {to_ne(summary['totalProjects'])} वटा दर्ता योजना\n"
            f"• **स्वास्थ्य / भेटेरिनरी / सेवा:** {to_ne(summary['totalHealthPosts'])} स्वास्थ्य संस्था | {format_ne_int(summary['vetAnimalsCount'])} दर्ता पशु | {format_ne_int(summary['citizenServicesCount'])} ई-सिफारिस\n"
            f"• **आकस्मिक एम्बुलेन्स / सम्पर्क:** {summary['ambulancePhone'] or '-'} | खुला विज्ञापन: {to_ne(summary['openVacancies'])} वटा\n\n"
            "तपाईं वडागत विवरण, जनप्रतिनिधि/प्रमुख प्रशासकीय अधिकृत, बजेट/योजना, अस्पताल/भेटेरिनरी सेवा, पर्यटन, गुनासो/सिफारिस टोकन वा बडापत्रबारे प्रश्न सोध्न सक्नुहुन्छ।"
        ),
        "sources": [f"{palika} लाइभ PostgreSQL डाटाबेस (SSoT)"],
        "actions": ["नागरिक बडापत्र हेर्नुहोस्", "डिजिटल प्रोफाइल", "अनलाइन सिफारिस"],
        "navigation_url": "/profile",
        "confidence": "high",
    })
