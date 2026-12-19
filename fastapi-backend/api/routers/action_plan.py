"""Red Book Action Plan, Procurement Plan & Branch Monthly (7-Day SLA) / Quarterly Reporting Router."""
from datetime import datetime, timedelta
from html.parser import HTMLParser
import csv
import io
import json
import logging
import re
from typing import Any, Dict, List, Optional, Tuple
import uuid

logger = logging.getLogger(__name__)

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from sqlalchemy import or_
from sqlalchemy.orm import Session

from core.database import get_db
from core.fiscal_year import get_tenant_active_fiscal_year
from core.permissions import require_admin_access, require_staff_access
from core.tenant import TenantContext, get_tenant_context, get_tenant_identity
from core.branch_ssot import get_default_branch, get_official_branches, resolve_official_branch
from core.budget_cascade import (
    get_action_plan_to_project_map,
    get_works_sync_candidates,
    run_budget_book_cascade,
    sync_works_action_plans_to_projects,
)
from models.action_plan import (
    ActionPlanItem,
    BranchMonthlyProgressReport,
    BranchQuarterlyProgressReport,
    ProactiveDisclosureReport,
    QuarterlyExecutiveReport,
)
from models.branch import Branch
from models.budget import Budget
from models.fiscal_year import FiscalYear
from models.municipality import MunicipalityProfile
from models.procurement import Procurement
from models.public_notice import PublicNoticeNews

router = APIRouter(
    prefix="/api/v1/action-plans",
    tags=["Action Plans, Procurement Plan & Branch M&E"],
)

NEPALI_MONTH_QUARTER: Dict[str, str] = {
    "बैशाख": "Q4",
    "वैशाख": "Q4",
    "जेठ": "Q4",
    "ज्येष्ठ": "Q4",
    "असार": "Q4",
    "आषाढ": "Q4",
    "साउन": "Q1",
    "श्रावण": "Q1",
    "भदौ": "Q1",
    "भाद्र": "Q1",
    "असोज": "Q1",
    "आश्विन": "Q1",
    "कात्तिक": "Q2",
    "कार्तिक": "Q2",
    "मङ्सिर": "Q2",
    "मंसिर": "Q2",
    "मार्गशीर्ष": "Q2",
    "पुस": "Q2",
    "पुष": "Q2",
    "पौष": "Q2",
    "माघ": "Q3",
    "फागुन": "Q3",
    "फाल्गुन": "Q3",
    "चैत": "Q3",
    "चैत्र": "Q3",
}

NEPAL_FISCAL_QUARTERS: Dict[str, Dict[str, Any]] = {
    "Q1": {
        "code": "Q1",
        "titleNp": "प्रथम त्रैमासिक",
        "monthsNp": "साउन, भदौ र असोज",
        "labelNp": "प्रथम त्रैमासिक: साउन, भदौ र असोज",
        "order": 1,
    },
    "Q2": {
        "code": "Q2",
        "titleNp": "दोस्रो त्रैमासिक",
        "monthsNp": "कात्तिक, मङ्सिर र पुस",
        "labelNp": "दोस्रो त्रैमासिक: कात्तिक, मङ्सिर र पुस",
        "order": 2,
    },
    "Q3": {
        "code": "Q3",
        "titleNp": "तेस्रो त्रैमासिक",
        "monthsNp": "माघ, फागुन र चैत",
        "labelNp": "तेस्रो त्रैमासिक: माघ, फागुन र चैत",
        "order": 3,
    },
    "Q4": {
        "code": "Q4",
        "titleNp": "चौथो त्रैमासिक",
        "monthsNp": "वैशाख, जेठ र असार",
        "labelNp": "चौथो त्रैमासिक: वैशाख, जेठ र असार",
        "order": 4,
    },
}

DEFAULT_RTI_LEGAL_BASIS_NP = (
    "नेपालको सूचनाको हकसम्बन्धी ऐन, २०६४ को दफा ५ (३) तथा सूचनाको हकसम्बन्धी नियमावली, २०६५ को नियम ३ "
    "बमोजिम प्रत्येक ३ महिनामा (त्रैमासिक रूपमा) नागरिकले नमागे पनि सार्वजनिक निकायले आफैँ अद्यावधिक गरी "
    "सार्वजनिक गर्नुपर्ने काम, कारबाही, बजेट, योजना र सेवा प्रवाहको विवरण (स्वतः प्रकाशन)।"
)

DEFAULT_MUNICIPAL_BRANCHES: List[str] = [
    "सामान्य प्रशासन तथा सुशासन शाखा",
    "स्वास्थ्य शाखा",
    "शिक्षा, युवा तथा खेलकुद शाखा",
    "पूर्वाधार विकास तथा इन्जिनियरिङ शाखा",
    "कृषि तथा पशुपन्छी विकास शाखा",
    "महिला, बालबालिका तथा सामाजिक समावेशीकरण शाखा",
    "राजस्व तथा आर्थिक प्रशासन शाखा",
    "विपद् तथा वातावरण व्यवस्थापन शाखा",
    "सूचना प्रविधि (IT) तथा ई-गभर्नेन्स शाखा",
]


_NEP_TO_ENG = str.maketrans("०१२३४५६७८९", "0123456789")
PPR_RULE_8_MANDATORY_THRESHOLD_NPR = 1_000_000.0
PPR_NCB_THRESHOLD_NPR = 2_000_000.0
PPR_SQ_THRESHOLD_NPR = 500_000.0

_NON_PROCUREMENT_KEYWORDS = (
    "तलब", "तलव", "पारिश्रमिक", "भत्ता", "छात्रवृत्ति", "छात्रबृत्ति", "पोशाक", "पोसाक",
    "सामाजिक सुरक्षा", "आर्थिक सहायता", "पानी तथा बिजुली", "बिजुली महशुल", "महशुल", "महसुल",
    "इन्धन", "भ्रमण खर्च", "बैठक भत्ता", "खाजा खर्च", "खानाखाजा", "खाना खाजा", "अतिथी सत्कार",
    "घरभाडा", "भाडा खर्च", "छुट भुक्तानि", "छुट भुक्तानी", "प्रोत्साहन", "शव ढुवानी",
    "कल्याण कोष", "करार सेवा शुल्क", "शिक्षण सहयोग अनुदान", "दिवा खाजा", "सञ्चालन अनुदान",
    "व्यवस्थापन अनुदान", "ज्यालादारी", "सम्मान कार्यक्रम", "यातायात खर्च", "सञ्चार खर्च", "संचार खर्च",
)
_EXPLICIT_PROCUREMENT_KEYWORDS = (
    "खरिद", "औषधि", "औषधी", "छपाई", "छपाइ", "प्रकाशन", "प्रकासन", "स्मार्ट बोर्ड", "smart board",
    "सिसिटिभी", "cctv", "जडान", "मेसिन", "सामग्री", "सामाग्री", "सामाग्रि", "उपकरण", "विरुवा",
    "बिरुवा", "विउविजन", "खोप", "निर्माण", "मर्मत", "प्याड", "सफ्टवेयर", "software", "सर्वेक्षण",
    "परामर्श", "वृत्तचित्र", "बृत्तचित्र", "पुस्तक", "बुकलेट", "साइनेज", "फर्निचर", "पोल", "पाइप",
)
_EGP_SIGNAL_KEYWORDS = ("ebid", "e-bid", "e-gp", "egp", "बोलपत्र", "bolpatra")
_WARD_IN_TITLE_RE = re.compile(r"वडा\s*(?:नं\.?|न\.?)?\s*([०-९0-9]+)")


def _extract_location_hint(program_title: str, ward_number: int = 0) -> str:
    if ward_number and ward_number > 0:
        return f"वडा नं. {ward_number}"
    m = _WARD_IN_TITLE_RE.search(program_title or "")
    if m:
        return f"वडा नं. {m.group(1)}"
    return ""


def _classify_procurement_row(
    sub_head_no: Optional[str],
    program_title: str,
    annual_budget_npr: float,
    is_egp: bool = False,
    ward_number: int = 0,
) -> Dict[str, Any]:
    """
    Dynamically classifies a budget line under Nepal Public Procurement Regulation 2064 Rule 8(1)
    (> NPR 10 lakh mandatory APP) + e-GP directive (any amount mandatory if procured via e-GP).
    """
    code = str(sub_head_no or "").translate(_NEP_TO_ENG).strip()
    title = str(program_title or "").strip()
    low = title.lower()
    amt = float(annual_budget_npr or 0.0)
    has_non_proc = any(k in low for k in _NON_PROCUREMENT_KEYWORDS)
    has_proc_kw = any(k in low for k in _EXPLICIT_PROCUREMENT_KEYWORDS)
    has_egp_kw = any(k in low for k in _EGP_SIGNAL_KEYWORDS)
    loc = _extract_location_hint(title, ward_number)

    if code.startswith(("211", "212", "221", "222", "226", "227", "272", "281")):
        egp_flag = bool(is_egp)
        return {
            "category": "non_procurement",
            "inclusion": "included" if egp_flag else "excluded",
            "isEgp": egp_flag,
            "method": "sq" if egp_flag else "direct",
            "location": loc,
            "note": "e-GP खरिद (अनिवार्य समावेश)" if egp_flag else "तलब/भत्ता/भ्रमण/अनुदान/गैर-खरिद खर्च — खरिद योजना बाहिर",
        }

    if code.startswith("311"):
        egp_flag = bool(is_egp) or has_egp_kw or amt > PPR_NCB_THRESHOLD_NPR
        is_equip = code.startswith(("31122", "31123", "31134", "31135"))
        if amt <= 0:
            inclusion = "excluded"
            note = "बजेट रकम शून्य — खरिद योजना बाहिर"
        elif amt > PPR_RULE_8_MANDATORY_THRESHOLD_NPR or egp_flag:
            inclusion = "included"
            note = "नियम ८(१) (> रु. १० लाख) वा e-GP अनिवार्य खरिद"
        else:
            inclusion = "pending_review"
            note = "रु. १० लाख मुनि — e-GP भए समावेश वा उपभोक्ता समिति/सोझै"
        method = "ncb" if amt > PPR_NCB_THRESHOLD_NPR else ("sq" if (egp_flag or is_equip) and amt > PPR_SQ_THRESHOLD_NPR else ("users_committee" if amt > PPR_SQ_THRESHOLD_NPR else ("sq" if egp_flag else "direct")))
        return {
            "category": "works",
            "inclusion": inclusion,
            "isEgp": egp_flag,
            "method": method,
            "location": loc,
            "note": note,
        }

    if code.startswith("223"):
        if has_non_proc and not has_proc_kw and not is_egp:
            return {
                "category": "non_procurement",
                "inclusion": "excluded",
                "isEgp": False,
                "method": "direct",
                "location": loc,
                "note": "भाडा/यातायात/बैठक खर्च — गैर-खरिद",
            }
        egp_flag = bool(is_egp) or has_egp_kw or amt > PPR_NCB_THRESHOLD_NPR
        inclusion = "excluded" if amt <= 0 else ("included" if (amt > PPR_RULE_8_MANDATORY_THRESHOLD_NPR or egp_flag) else "pending_review")
        method = "ncb" if amt > PPR_NCB_THRESHOLD_NPR else ("sq" if (amt > PPR_SQ_THRESHOLD_NPR or egp_flag) else "direct")
        return {
            "category": "goods",
            "inclusion": inclusion,
            "isEgp": egp_flag,
            "method": method,
            "location": loc,
            "note": "मालसामान खरिद — नियम ८(१)/e-GP अनिवार्य" if inclusion == "included" else "मालसामान खरिद — स्पेसिफिकेसन तथा e-GP आवश्यकता यकिन",
        }

    if code.startswith("224"):
        if has_non_proc and not has_proc_kw and not is_egp:
            return {
                "category": "non_procurement",
                "inclusion": "excluded",
                "isEgp": False,
                "method": "direct",
                "location": loc,
                "note": "करार तलब/ज्यालादारी/अनुदान — गैर-खरिद",
            }
        egp_flag = bool(is_egp) or has_egp_kw or amt > PPR_NCB_THRESHOLD_NPR
        inclusion = "excluded" if amt <= 0 else ("included" if (amt > PPR_RULE_8_MANDATORY_THRESHOLD_NPR or egp_flag) else "pending_review")
        method = "consulting" if amt > PPR_SQ_THRESHOLD_NPR else ("sq" if egp_flag else "direct")
        return {
            "category": "services",
            "inclusion": inclusion,
            "isEgp": egp_flag,
            "method": method,
            "location": loc,
            "note": "सेवा/परामर्श खरिद — नियम ८(१)/e-GP अनिवार्य" if inclusion == "included" else "सेवा खरिद — सेवाको प्रकृति यकिन गर्ने",
        }

    if code.startswith("225"):
        if has_non_proc and not has_proc_kw and not is_egp:
            return {
                "category": "non_procurement",
                "inclusion": "excluded",
                "isEgp": False,
                "method": "direct",
                "location": loc,
                "note": "तलब/अनुदान/छात्रवृत्ति/भत्ता — गैर-खरिद",
            }
        egp_flag = bool(is_egp) or has_egp_kw or (has_proc_kw and amt > PPR_NCB_THRESHOLD_NPR)
        if amt <= 0:
            inclusion = "excluded"
            note = "बजेट रकम शून्य"
        elif (has_proc_kw and amt > PPR_RULE_8_MANDATORY_THRESHOLD_NPR) or egp_flag:
            inclusion = "included"
            note = "२२५ भित्रको खरिद (> रु. १० लाख वा e-GP) — समावेश"
        else:
            inclusion = "pending_review"
            note = "छनोट आवश्यक — वास्तविक खरिद हो/होइन शाखाले यकिन गर्ने"
        method = "ncb" if amt > PPR_NCB_THRESHOLD_NPR else ("sq" if (amt > PPR_SQ_THRESHOLD_NPR or egp_flag) else "direct")
        return {
            "category": "program_review",
            "inclusion": inclusion,
            "isEgp": egp_flag,
            "method": method,
            "location": loc,
            "note": note,
        }

    egp_flag = bool(is_egp) or has_egp_kw or amt > PPR_NCB_THRESHOLD_NPR
    inclusion = "excluded" if (amt <= 0 or (has_non_proc and not egp_flag)) else ("included" if (amt > PPR_RULE_8_MANDATORY_THRESHOLD_NPR or egp_flag) else "pending_review")
    return {
        "category": "works" if amt > PPR_RULE_8_MANDATORY_THRESHOLD_NPR else "program_review",
        "inclusion": inclusion,
        "isEgp": egp_flag,
        "method": "ncb" if amt > PPR_NCB_THRESHOLD_NPR else ("sq" if (amt > PPR_SQ_THRESHOLD_NPR or egp_flag) else "direct"),
        "location": loc,
        "note": "नियम ८(१) / e-GP वर्गीकरण",
    }


def _generate_package_code(tenant_id: str, fiscal_year: str, category: str, method: str, seq: int) -> str:
    t_code = re.sub(r"[^A-Za-z0-9]", "", str(tenant_id or "MUN"))[:5].upper() or "MUN"
    cat_code = {"works": "W", "goods": "G", "services": "S"}.get(category or "", "P")
    meth_code = {"ncb": "NCB", "sq": "SQ", "direct": "DIR", "users_committee": "UC", "consulting": "CS"}.get(method or "", "NCB")
    fy_eng = str(fiscal_year or "2083-84").translate(_NEP_TO_ENG).replace("/", "-")
    return f"{t_code}/{cat_code}/{meth_code}/{fy_eng}/{seq:02d}"


def _safe_float(val: Any) -> float:
    try:
        if val is None or val == "":
            return 0.0
        cleaned = str(val).translate(_NEP_TO_ENG).replace(",", "").replace("रु.", "").replace("रु", "").strip()
        if not cleaned or cleaned in ("-", "--", "N/A"):
            return 0.0
        return float(cleaned)
    except (TypeError, ValueError):
        return 0.0


def _safe_int(val: Any) -> int:
    return int(round(_safe_float(val)))


def _active_fy(db: Session, ctx: TenantContext) -> str:
    return get_tenant_active_fiscal_year(db, ctx)


def _month_to_quarter(month_nepali: str) -> str:
    clean = (month_nepali or "").strip()
    return NEPALI_MONTH_QUARTER.get(clean, "Q1")


def _extract_bs_month_num(date_bs: Optional[str]) -> Optional[int]:
    if not date_bs:
        return None
    nep_to_eng = str.maketrans("०१२३४५६७८९", "0123456789")
    normalized = str(date_bs).translate(nep_to_eng)
    parts = re.split(r"[-/]", normalized.strip())
    if len(parts) >= 2:
        try:
            m = int(parts[1])
            if 1 <= m <= 12:
                return m
        except ValueError:
            pass
    return None


def _compute_freeze_risk(
    contract_date_bs: Optional[str],
    quarter_focus: Optional[str],
    q4_fin: float,
    annual_budget: float,
) -> bool:
    """
    Flags 'Budget Freeze Risk' if procurement contract or majority execution is deferred past Poush (Q1-Q2).
    In Nepal BS fiscal calendar, months 04..09 (Shrawan..Poush) are Q1-Q2;
    months 10, 11, 12, 01, 02, 03 (Magh..Asar) fall in Q3-Q4.
    """
    if str(quarter_focus or "").upper() in ("Q3", "Q4"):
        return True
    m_num = _extract_bs_month_num(contract_date_bs)
    if m_num is not None and m_num in (10, 11, 12, 1, 2, 3):
        return True
    if annual_budget > 0 and (q4_fin / annual_budget) > 0.5:
        return True
    return False


def _quarters_to_months(q1f: float, q2f: float, q3f: float, q4f: float) -> List[int]:
    months: List[int] = []
    if q1f > 0:
        months.extend([1, 2, 3])
    if q2f > 0:
        months.extend([4, 5, 6])
    if q3f > 0:
        months.extend([7, 8, 9])
    if q4f > 0:
        months.extend([10, 11, 12])
    return months


def _distribute_by_months(total_val: float, clean_months: List[int]) -> Tuple[float, float, float, float]:
    """Proportionally distributes an annual total into Q1..Q4 based on selected fiscal months (1..12)."""
    if not clean_months or total_val <= 0:
        return (0.0, 0.0, 0.0, 0.0)
    counts = [
        sum(1 for m in clean_months if 1 <= m <= 3),
        sum(1 for m in clean_months if 4 <= m <= 6),
        sum(1 for m in clean_months if 7 <= m <= 9),
        sum(1 for m in clean_months if 10 <= m <= 12),
    ]
    total_m = sum(counts)
    if total_m <= 0:
        return (0.0, 0.0, 0.0, 0.0)
    vals = [round(total_val * (c / total_m), 2) if c > 0 else 0.0 for c in counts]
    last_active = max(i for i, c in enumerate(counts) if c > 0)
    diff = round(total_val - sum(vals), 2)
    vals[last_active] = round(vals[last_active] + diff, 2)
    return (vals[0], vals[1], vals[2], vals[3])


def _apply_action_plan_payload(item: ActionPlanItem, data: Dict[str, Any], default_fy: str) -> None:
    if "fiscalYear" in data:
        item.fiscal_year = str(data.get("fiscalYear") or default_fy)
    elif not item.fiscal_year:
        item.fiscal_year = default_fy

    if "branchId" in data:
        item.branch_id = data.get("branchId")
    if "branchName" in data or not item.branch_name:
        item.branch_name = str(data.get("branchName") or item.branch_name or DEFAULT_MUNICIPAL_BRANCHES[0])
    if "budgetId" in data:
        item.budget_id = data.get("budgetId")
    if "subHeadNo" in data:
        item.sub_head_no = str(data.get("subHeadNo") or "").strip() or None
    if "activityCode" in data:
        item.activity_code = str(data.get("activityCode") or "").strip() or None
    if "isHeading" in data:
        item.is_heading = bool(data.get("isHeading"))
    if "programTitle" in data:
        item.program_title = str(data.get("programTitle") or "").strip() or "वार्षिक कार्यक्रम"
    if "sector" in data:
        item.sector = str(data.get("sector") or "विविध")
    if "subSector" in data:
        item.sub_sector = str(data.get("subSector") or "").strip() or None
    if "sourceOfFund" in data:
        item.source_of_fund = str(data.get("sourceOfFund") or "").strip() or None
    if "costCenter" in data:
        item.cost_center = str(data.get("costCenter") or "").strip() or None
    if "wardNumber" in data:
        item.ward_number = _safe_int(data.get("wardNumber"))

    if "measurableUnit" in data:
        item.measurable_unit = str(data.get("measurableUnit") or "वटा")
    if "annualPhysicalTarget" in data:
        item.annual_physical_target = _safe_float(data.get("annualPhysicalTarget"))
    if "annualBudgetNpr" in data:
        item.annual_budget_npr = _safe_float(data.get("annualBudgetNpr"))
    prev_months = sorted(int(m) for m in (item.schedule_months or []) if str(m).isdigit() and 1 <= int(m) <= 12)
    schedule_months_changed = False
    if "scheduleMonths" in data:
        raw_m = data.get("scheduleMonths")
        if isinstance(raw_m, list):
            clean_m = sorted({int(m) for m in raw_m if str(m).isdigit() and 1 <= int(m) <= 12})
            schedule_months_changed = clean_m != prev_months
            item.schedule_months = clean_m
            if clean_m and "quarterFocus" not in data:
                first_m = clean_m[0]
                item.quarter_focus = "Q1" if first_m <= 3 else ("Q2" if first_m <= 6 else ("Q3" if first_m <= 9 else "Q4"))
        else:
            schedule_months_changed = bool(prev_months)
            item.schedule_months = []
    if "responsiblePerson" in data:
        item.responsible_person = str(data.get("responsiblePerson") or "").strip() or None
    if "sortOrder" in data:
        item.sort_order = _safe_int(data.get("sortOrder"))

    for qk in ("q1PhysicalTarget", "q2PhysicalTarget", "q3PhysicalTarget", "q4PhysicalTarget"):
        if qk in data:
            setattr(item, qk.replace("PhysicalTarget", "_physical_target"), _safe_float(data[qk]))

    q_fin_updated = False
    for qk in ("q1FinancialTarget", "q2FinancialTarget", "q3FinancialTarget", "q4FinancialTarget"):
        if qk in data:
            setattr(item, qk.replace("FinancialTarget", "_financial_target"), _safe_float(data[qk]))
            q_fin_updated = True

    if q_fin_updated:
        q1f = _safe_float(item.q1_financial_target)
        q2f = _safe_float(item.q2_financial_target)
        q3f = _safe_float(item.q3_financial_target)
        q4f = _safe_float(item.q4_financial_target)
        if "annualBudgetNpr" not in data or data.get("syncQuarterlyTotal"):
            item.annual_budget_npr = round(q1f + q2f + q3f + q4f, 2)
        if data.get("syncScheduleFromQuarters") and "scheduleMonths" not in data:
            item.schedule_months = _quarters_to_months(q1f, q2f, q3f, q4f)
        if "quarterFocus" not in data and (q1f + q2f + q3f + q4f) > 0:
            q_pairs = [("Q1", q1f), ("Q2", q2f), ("Q3", q3f), ("Q4", q4f)]
            item.quarter_focus = max(q_pairs, key=lambda x: x[1])[0]
    elif "scheduleMonths" in data and (schedule_months_changed or data.get("syncQuartersFromSchedule")):
        clean_m = item.schedule_months if isinstance(item.schedule_months, list) else []
        annual_b = _safe_float(item.annual_budget_npr)
        annual_p = _safe_float(item.annual_physical_target)
        q1f, q2f, q3f, q4f = _distribute_by_months(annual_b, clean_m)
        q1p, q2p, q3p, q4p = _distribute_by_months(annual_p, clean_m)
        item.q1_financial_target, item.q2_financial_target, item.q3_financial_target, item.q4_financial_target = q1f, q2f, q3f, q4f
        item.q1_physical_target, item.q2_physical_target, item.q3_physical_target, item.q4_physical_target = q1p, q2p, q3p, q4p
        if "quarterFocus" not in data and clean_m:
            q_pairs = [("Q1", q1f), ("Q2", q2f), ("Q3", q3f), ("Q4", q4f)]
            if annual_b > 0:
                item.quarter_focus = max(q_pairs, key=lambda x: x[1])[0]
            else:
                first_m = clean_m[0]
                item.quarter_focus = "Q1" if first_m <= 3 else ("Q2" if first_m <= 6 else ("Q3" if first_m <= 9 else "Q4"))

    if "procurementCategory" in data:
        item.procurement_category = str(data.get("procurementCategory") or "").strip() or None
    if "procurementInclusion" in data:
        item.procurement_inclusion = str(data.get("procurementInclusion") or "").strip() or None
    if "isEgp" in data:
        item.is_egp = bool(data.get("isEgp"))
        # PPR 2064 e-GP directive: any e-GP procurement must be included in APP regardless of amount
        if item.is_egp and "procurementInclusion" not in data:
            item.procurement_inclusion = "included"
    if "packageNo" in data:
        item.package_no = str(data.get("packageNo") or "").strip() or None
    if "implementationLocation" in data:
        item.implementation_location = str(data.get("implementationLocation") or "").strip() or None
    if "procurementDecisionNote" in data:
        item.procurement_decision_note = str(data.get("procurementDecisionNote") or "").strip() or None
    if "procurementMethod" in data:
        item.procurement_method = str(data.get("procurementMethod") or "users_committee")
    if not item.procurement_category or not item.procurement_inclusion:
        cls_auto = _classify_procurement_row(
            item.sub_head_no,
            item.program_title,
            _safe_float(item.annual_budget_npr),
            bool(item.is_egp),
            int(item.ward_number or 0),
        )
        if not item.procurement_category:
            item.procurement_category = cls_auto["category"]
        if not item.procurement_inclusion:
            item.procurement_inclusion = cls_auto["inclusion"]
        if not item.implementation_location and cls_auto["location"]:
            item.implementation_location = cls_auto["location"]
        if not item.procurement_decision_note and cls_auto["note"]:
            item.procurement_decision_note = cls_auto["note"]
    if "estimateTargetDateBs" in data:
        item.estimate_target_date_bs = data.get("estimateTargetDateBs")
    if "tenderPublishDateBs" in data:
        item.tender_publish_date_bs = data.get("tenderPublishDateBs")
    if "contractTargetDateBs" in data:
        item.contract_target_date_bs = data.get("contractTargetDateBs")
    if "completionTargetDateBs" in data:
        item.completion_target_date_bs = data.get("completionTargetDateBs")
    if "quarterFocus" in data:
        item.quarter_focus = str(data.get("quarterFocus") or "Q2").upper()
    if "status" in data:
        item.status = str(data.get("status") or "planned")
    if "implementationStage" in data:
        item.implementation_stage = str(data.get("implementationStage") or "not_started")
    if "actualExpenditureNpr" in data:
        item.actual_expenditure_npr = _safe_float(data.get("actualExpenditureNpr"))
    if "physicalProgressPercent" in data:
        item.physical_progress_percent = min(100.0, max(0.0, _safe_float(data.get("physicalProgressPercent"))))
    if "lastProgressNote" in data:
        item.last_progress_note = str(data.get("lastProgressNote") or "").strip() or None
    if "remarks" in data:
        item.remarks = data.get("remarks")

    item.freeze_risk_flag = _compute_freeze_risk(
        item.contract_target_date_bs,
        item.quarter_focus,
        _safe_float(item.q4_financial_target),
        _safe_float(item.annual_budget_npr),
    )


@router.get("")
@router.get("/")
def list_action_plans(
    fiscalYear: Optional[str] = Query(None),
    branchName: Optional[str] = Query(None),
    sourceOfFund: Optional[str] = Query(None),
    subSector: Optional[str] = Query(None),
    quarterFocus: Optional[str] = Query(None),
    freezeRiskOnly: bool = False,
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    base_q = ctx.filter_query(db.query(ActionPlanItem), ActionPlanItem)
    if fiscalYear and fiscalYear != "all":
        base_q = base_q.filter(ActionPlanItem.fiscal_year == fiscalYear)

    q = base_q
    if branchName and branchName != "all":
        q = q.filter(ActionPlanItem.branch_name == branchName)
    if sourceOfFund and sourceOfFund != "all":
        q = q.filter(ActionPlanItem.source_of_fund == sourceOfFund)
    if subSector and subSector != "all":
        q = q.filter(ActionPlanItem.sub_sector == subSector)
    if quarterFocus and quarterFocus != "all":
        q = q.filter(ActionPlanItem.quarter_focus == quarterFocus.upper())
    if freezeRiskOnly:
        q = q.filter(ActionPlanItem.freeze_risk_flag.is_(True))
    if search and search.strip():
        like = f"%{search.strip()}%"
        q = q.filter(
            (ActionPlanItem.program_title.ilike(like))
            | (ActionPlanItem.sub_head_no.ilike(like))
            | (ActionPlanItem.branch_name.ilike(like))
            | (ActionPlanItem.sub_sector.ilike(like))
            | (ActionPlanItem.source_of_fund.ilike(like))
            | (ActionPlanItem.activity_code.ilike(like))
        )

    rows = q.order_by(ActionPlanItem.sort_order.asc(), ActionPlanItem.created_at.asc()).all()
    non_heading_rows = [r for r in rows if not r.is_heading]
    q1_q2_count = sum(1 for r in non_heading_rows if not r.freeze_risk_flag and r.quarter_focus in ("Q1", "Q2"))
    freeze_cnt = sum(1 for r in non_heading_rows if r.freeze_risk_flag)
    total_budget = sum(_safe_float(r.annual_budget_npr) for r in non_heading_rows)
    q1_total = sum(_safe_float(r.q1_financial_target) for r in non_heading_rows)
    q2_total = sum(_safe_float(r.q2_financial_target) for r in non_heading_rows)
    q3_total = sum(_safe_float(r.q3_financial_target) for r in non_heading_rows)
    q4_total = sum(_safe_float(r.q4_financial_target) for r in non_heading_rows)

    # Aggregate source-wise quarterly summary
    source_agg: Dict[str, Dict[str, Any]] = {}
    for r in non_heading_rows:
        src = (r.source_of_fund or "स्रोत नखुलेको").strip() or "स्रोत नखुलेको"
        bucket = source_agg.setdefault(
            src,
            {
                "sourceOfFund": src,
                "planCount": 0,
                "q1Total": 0.0,
                "q2Total": 0.0,
                "q3Total": 0.0,
                "q4Total": 0.0,
                "totalBudgetNpr": 0.0,
            },
        )
        bucket["planCount"] += 1
        bucket["q1Total"] += _safe_float(r.q1_financial_target)
        bucket["q2Total"] += _safe_float(r.q2_financial_target)
        bucket["q3Total"] += _safe_float(r.q3_financial_target)
        bucket["q4Total"] += _safe_float(r.q4_financial_target)
        bucket["totalBudgetNpr"] += _safe_float(r.annual_budget_npr)

    source_summary = sorted(
        [
            {
                **v,
                "q1Total": round(v["q1Total"], 2),
                "q2Total": round(v["q2Total"], 2),
                "q3Total": round(v["q3Total"], 2),
                "q4Total": round(v["q4Total"], 2),
                "totalBudgetNpr": round(v["totalBudgetNpr"], 2),
            }
            for v in source_agg.values()
        ],
        key=lambda x: x["totalBudgetNpr"],
        reverse=True,
    )

    # Distinct sources and sub-sectors across the current fiscal year for filter dropdowns
    fy_rows_meta = base_q.with_entities(
        ActionPlanItem.branch_name, ActionPlanItem.source_of_fund, ActionPlanItem.sub_sector
    ).all()
    sources_list = sorted({(s or "").strip() for _, s, _ in fy_rows_meta if (s or "").strip()})
    sub_sectors_list = sorted({(ss or "").strip() for _, _, ss in fy_rows_meta if (ss or "").strip()})

    # Build official branch list strictly from `/app/admin?tab=branches` (`branches` table) first
    db_branches = get_official_branches(db, ctx, include_inactive=False)
    branch_names: List[str] = []
    seen_b = set()
    for b in db_branches:
        if b.name and b.name.strip() and b.name.strip() not in seen_b:
            seen_b.add(b.name.strip())
            branch_names.append(b.name.strip())
    for bn, _, _ in fy_rows_meta:
        if bn and bn.strip() and bn.strip() not in seen_b:
            seen_b.add(bn.strip())
            branch_names.append(bn.strip())
    if not branch_names:
        branch_names = list(DEFAULT_MUNICIPAL_BRANCHES)

    # Compute PPR 2064 Rule 8(1) + e-GP procurement summary & detect multi-source split rows
    proc_stats = {
        "rule8ThresholdNpr": PPR_RULE_8_MANDATORY_THRESHOLD_NPR,
        "totalRows": len(non_heading_rows),
        "includedCount": 0,
        "mandatoryOver10LakhCount": 0,
        "mandatoryEgpUnder10LakhCount": 0,
        "pendingReviewCount": 0,
        "excludedCount": 0,
        "worksCount": 0,
        "goodsCount": 0,
        "servicesCount": 0,
        "programReviewCount": 0,
        "nonProcurementCount": 0,
        "includedBudgetNpr": 0.0,
    }
    title_groups: Dict[Tuple[str, str], List[ActionPlanItem]] = {}
    for r in non_heading_rows:
        amt_r = _safe_float(r.annual_budget_npr)
        cat_r = (r.procurement_category or "").strip()
        inc_r = (r.procurement_inclusion or "").strip()
        egp_r = bool(r.is_egp)
        if not cat_r or not inc_r:
            auto_c = _classify_procurement_row(r.sub_head_no, r.program_title, amt_r, egp_r, int(r.ward_number or 0))
            cat_r = cat_r or auto_c["category"]
            inc_r = inc_r or auto_c["inclusion"]
            egp_r = egp_r or auto_c["isEgp"]

        if cat_r == "works":
            proc_stats["worksCount"] += 1
        elif cat_r == "goods":
            proc_stats["goodsCount"] += 1
        elif cat_r == "services":
            proc_stats["servicesCount"] += 1
        elif cat_r == "program_review":
            proc_stats["programReviewCount"] += 1
        else:
            proc_stats["nonProcurementCount"] += 1

        if inc_r == "included":
            proc_stats["includedCount"] += 1
            proc_stats["includedBudgetNpr"] += amt_r
            if amt_r > PPR_RULE_8_MANDATORY_THRESHOLD_NPR:
                proc_stats["mandatoryOver10LakhCount"] += 1
            elif egp_r:
                proc_stats["mandatoryEgpUnder10LakhCount"] += 1
        elif inc_r == "pending_review":
            proc_stats["pendingReviewCount"] += 1
        else:
            proc_stats["excludedCount"] += 1

        if cat_r != "non_procurement" and amt_r > 0:
            tk = ((r.program_title or "").strip().lower(), (r.sub_head_no or "").translate(_NEP_TO_ENG).strip())
            title_groups.setdefault(tk, []).append(r)

    multi_source_groups = []
    for (_, sh), grp in title_groups.items():
        if len(grp) > 1:
            comb = round(sum(_safe_float(x.annual_budget_npr) for x in grp), 2)
            pkgs = {x.package_no for x in grp if x.package_no}
            multi_source_groups.append({
                "programTitle": grp[0].program_title,
                "subHeadNo": grp[0].sub_head_no or sh,
                "rowCount": len(grp),
                "combinedBudgetNpr": comb,
                "planIds": [x.id for x in grp],
                "sources": sorted({(x.source_of_fund or "").strip() for x in grp if (x.source_of_fund or "").strip()}),
                "alreadyMerged": len(pkgs) == 1 and all(bool(x.package_no) for x in grp),
                "packageNo": next(iter(pkgs), "") if len(pkgs) == 1 else "",
            })
    multi_source_groups.sort(key=lambda x: x["combinedBudgetNpr"], reverse=True)
    proc_stats["includedBudgetNpr"] = round(proc_stats["includedBudgetNpr"], 2)
    proc_stats["multiSourceDuplicateCount"] = len(multi_source_groups)

    # Attach live `/app/projects` sync status to each action plan row via contract_details.sourceActionPlanId
    ap_to_proj = get_action_plan_to_project_map(db, ctx)
    serialized_items: List[Dict[str, Any]] = []
    synced_to_projects_count = 0
    for r in rows:
        d = r.to_dict()
        linked_proj = ap_to_proj.get(str(r.id))
        d["alreadySyncedToProject"] = linked_proj is not None
        d["linkedProjectId"] = linked_proj.id if linked_proj else None
        d["linkedProjectCode"] = linked_proj.project_code if linked_proj else None
        if linked_proj is not None and not r.is_heading:
            synced_to_projects_count += 1
        serialized_items.append(d)

    return {
        "items": serialized_items,
        "branches": branch_names,
        "sources": sources_list,
        "subSectors": sub_sectors_list,
        "sourceSummary": source_summary,
        "procurementSummary": proc_stats,
        "multiSourceGroups": multi_source_groups,
        "summary": {
            "totalPlans": len(non_heading_rows),
            "totalBudgetNpr": round(total_budget, 2),
            "q1TotalNpr": round(q1_total, 2),
            "q2TotalNpr": round(q2_total, 2),
            "q3TotalNpr": round(q3_total, 2),
            "q4TotalNpr": round(q4_total, 2),
            "distinctSourcesCount": len(source_summary),
            "q1Q2TimelyCount": q1_q2_count,
            "freezeRiskCount": freeze_cnt,
            "pushedToProcurementCount": sum(1 for r in non_heading_rows if r.pushed_procurement_id),
            "syncedToProjectsCount": synced_to_projects_count,
        },
    }


@router.get("/unlinked-budgets")
def get_unlinked_red_book_budgets(
    fiscalYear: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    fy = fiscalYear if (fiscalYear and fiscalYear != "all") else _active_fy(db, ctx)
    budgets = (
        ctx.filter_query(db.query(Budget).filter(Budget.deleted_at.is_(None)), Budget)
        .filter(Budget.fiscal_year == fy)
        .all()
    )
    linked_ids = {
        r.budget_id
        for r in ctx.filter_query(db.query(ActionPlanItem), ActionPlanItem).all()
        if r.budget_id
    }
    unlinked = [b.to_dict() for b in budgets if str(b.id) not in linked_ids]
    return {"fiscalYear": fy, "totalUnlinked": len(unlinked), "items": unlinked}


@router.post("/from-budget", status_code=201)
def create_action_plans_from_red_book(
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    fy = str(payload.get("fiscalYear") or _active_fy(db, ctx))
    official_br = resolve_official_branch(
        db, ctx, raw_name=payload.get("branchName"), branch_id=payload.get("branchId"), fallback_default=True
    )
    branch_name = official_br.name if official_br else str(payload.get("branchName") or DEFAULT_MUNICIPAL_BRANCHES[0])
    branch_id_resolved = official_br.id if official_br else payload.get("branchId")
    quarter_focus = str(payload.get("quarterFocus") or "Q2").upper()
    contract_bs = payload.get("contractTargetDateBs")
    proc_method = str(payload.get("procurementMethod") or "users_committee")
    unit = str(payload.get("measurableUnit") or "इकाई")
    default_target = _safe_float(payload.get("annualPhysicalTarget") or 1)
    req_ids = [str(x) for x in (payload.get("budgetIds") or []) if x]

    b_q = ctx.filter_query(db.query(Budget).filter(Budget.deleted_at.is_(None)), Budget).filter(Budget.fiscal_year == fy)
    budgets = b_q.all()
    if req_ids:
        budgets = [b for b in budgets if str(b.id) in req_ids]

    existing_linked = {
        r.budget_id
        for r in ctx.filter_query(db.query(ActionPlanItem), ActionPlanItem).all()
        if r.budget_id
    }

    created = []
    for b in budgets:
        if str(b.id) in existing_linked:
            continue
        amt = _safe_float(b.allocated_amount)
        # Split default financial quarterly targets emphasizing Q2-Q3 completion
        item = ActionPlanItem(
            id=str(uuid.uuid4()),
            tenant_id=ctx.write_tenant_id,
            fiscal_year=fy,
            branch_id=branch_id_resolved,
            branch_name=branch_name,
            budget_id=str(b.id),
            sub_head_no=b.sub_head_no,
            program_title=b.title,
            sector=b.sector or "विविध",
            sub_sector=b.sector or "विविध",
            source_of_fund=b.source_of_fund or "आन्तरीक स्रोत",
            ward_number=_safe_int(b.ward_number or 0),
            measurable_unit=unit,
            annual_physical_target=default_target,
            annual_budget_npr=amt,
            q1_physical_target=round(default_target * 0.15, 2),
            q2_physical_target=round(default_target * 0.35, 2),
            q3_physical_target=round(default_target * 0.35, 2),
            q4_physical_target=round(default_target * 0.15, 2),
            q1_financial_target=round(amt * 0.15, 2),
            q2_financial_target=round(amt * 0.35, 2),
            q3_financial_target=round(amt * 0.35, 2),
            q4_financial_target=round(amt * 0.15, 2),
            procurement_method=proc_method,
            contract_target_date_bs=contract_bs,
            quarter_focus=quarter_focus,
            status="planned",
        )
        item.freeze_risk_flag = _compute_freeze_risk(contract_bs, quarter_focus, _safe_float(item.q4_financial_target), amt)
        db.add(item)
        created.append(item)

    db.commit()
    for c in created:
        db.refresh(c)
    return {"createdCount": len(created), "items": [c.to_dict() for c in created]}


@router.post("", status_code=201)
@router.post("/", status_code=201)
def create_action_plan(
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    if not str(payload.get("programTitle") or "").strip():
        raise HTTPException(status_code=400, detail="कार्यक्रमको नाम (programTitle) अनिवार्य छ।")
    item = ActionPlanItem(id=str(uuid.uuid4()), tenant_id=ctx.write_tenant_id)
    _apply_action_plan_payload(item, payload, _active_fy(db, ctx))
    matched_br = resolve_official_branch(
        db,
        ctx,
        raw_name=payload.get("branchName") or item.branch_name,
        branch_id=payload.get("branchId") or item.branch_id,
        sector=item.sector,
        sub_sector=item.sub_sector,
        title=item.program_title,
        fallback_default=True,
    )
    if matched_br:
        item.branch_id = matched_br.id
        item.branch_name = matched_br.name
    item.responsible_person = item.branch_name
    db.add(item)
    db.commit()
    db.refresh(item)
    return item.to_dict()


@router.post("/bulk-import", status_code=201)
def bulk_import_action_plans(
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    rows = payload.get("rows") or []
    fy = str(payload.get("fiscalYear") or _active_fy(db, ctx))
    official_pool = get_official_branches(db, ctx, include_inactive=False)
    inserted = 0
    for r in rows[:500]:
        if not isinstance(r, dict):
            continue
        title = str(r.get("programTitle") or "").strip()
        if not title:
            continue
        item = ActionPlanItem(id=str(uuid.uuid4()), tenant_id=ctx.write_tenant_id)
        _apply_action_plan_payload(item, r, fy)
        matched_br = resolve_official_branch(
            db,
            ctx,
            raw_name=r.get("branchName") or item.branch_name,
            branch_id=r.get("branchId") or item.branch_id,
            sector=item.sector,
            sub_sector=item.sub_sector,
            title=item.program_title,
            branches=official_pool,
            fallback_default=True,
        )
        if matched_br:
            item.branch_id = matched_br.id
            item.branch_name = matched_br.name
        db.add(item)
        inserted += 1
    db.commit()
    return {"success": True, "inserted": inserted}


@router.post("/procurement/auto-classify")
def auto_classify_procurement_plan(
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    """
    Dynamically classifies all action plans for the current municipality & fiscal year
    according to PPR 2064 Rule 8(1) (> 10 lakh mandatory) + e-GP directive (any amount mandatory).
    """
    fy = str(payload.get("fiscalYear") or _active_fy(db, ctx)).strip()
    overwrite = bool(payload.get("overwriteExisting", False))
    auto_merge_multi = bool(payload.get("autoMergeMultiSource", False))

    q = ctx.filter_query(db.query(ActionPlanItem), ActionPlanItem)
    if fy and fy != "all":
        q = q.filter(ActionPlanItem.fiscal_year == fy)
    rows = q.order_by(ActionPlanItem.sort_order.asc(), ActionPlanItem.created_at.asc()).all()

    classified_count = 0
    included_count = 0
    excluded_count = 0
    pending_count = 0

    for r in rows:
        if r.is_heading:
            continue
        if not overwrite and r.procurement_category and r.procurement_inclusion:
            continue
        cls = _classify_procurement_row(
            r.sub_head_no,
            r.program_title,
            _safe_float(r.annual_budget_npr),
            bool(r.is_egp),
            int(r.ward_number or 0),
        )
        r.procurement_category = cls["category"]
        r.procurement_inclusion = cls["inclusion"]
        r.is_egp = cls["isEgp"]
        r.procurement_method = cls["method"]
        if cls["location"] and (overwrite or not r.implementation_location):
            r.implementation_location = cls["location"]
        if cls["note"] and (overwrite or not r.procurement_decision_note):
            r.procurement_decision_note = cls["note"]
        r.updated_at = datetime.utcnow()
        classified_count += 1
        if cls["inclusion"] == "included":
            included_count += 1
        elif cls["inclusion"] == "excluded":
            excluded_count += 1
        else:
            pending_count += 1

    merged_packages = 0
    if auto_merge_multi:
        groups: Dict[Tuple[str, str], List[ActionPlanItem]] = {}
        for r in rows:
            if r.is_heading or r.procurement_category == "non_procurement" or _safe_float(r.annual_budget_npr) <= 0:
                continue
            k = ((r.program_title or "").strip().lower(), (r.sub_head_no or "").translate(_NEP_TO_ENG).strip())
            groups.setdefault(k, []).append(r)
        seq = 1
        for grp in groups.values():
            if len(grp) < 2:
                continue
            if not overwrite and any(x.package_no for x in grp):
                continue
            comb_amt = sum(_safe_float(x.annual_budget_npr) for x in grp)
            cat = grp[0].procurement_category or "works"
            meth = "ncb" if comb_amt > PPR_NCB_THRESHOLD_NPR else ("sq" if comb_amt > PPR_SQ_THRESHOLD_NPR else grp[0].procurement_method)
            pkg_code = _generate_package_code(ctx.write_tenant_id, fy, cat, meth, seq)
            seq += 1
            for x in grp:
                x.package_no = pkg_code
                x.procurement_method = meth
                if comb_amt > PPR_RULE_8_MANDATORY_THRESHOLD_NPR:
                    x.procurement_inclusion = "included"
                if comb_amt > PPR_NCB_THRESHOLD_NPR:
                    x.is_egp = True
            merged_packages += 1

    db.commit()
    return {
        "fiscalYear": fy,
        "classifiedCount": classified_count,
        "includedCount": included_count,
        "pendingReviewCount": pending_count,
        "excludedCount": excluded_count,
        "mergedPackages": merged_packages,
    }


@router.post("/procurement/merge-package")
def merge_or_unmerge_procurement_package(
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    """Groups multiple split budget lines into a single anti-splitting procurement package (or unmerges)."""
    plan_ids = [str(x) for x in (payload.get("planIds") or []) if x]
    if not plan_ids:
        raise HTTPException(status_code=400, detail="कम्तीमा एक कार्यक्रम छान्नुहोस्।")

    items = (
        ctx.filter_query(db.query(ActionPlanItem), ActionPlanItem)
        .filter(ActionPlanItem.id.in_(plan_ids))
        .all()
    )
    if not items:
        raise HTTPException(status_code=404, detail="छानिएका कार्यक्रमहरू फेला परेनन्।")

    if payload.get("unmerge"):
        for it in items:
            it.package_no = None
            it.updated_at = datetime.utcnow()
        db.commit()
        return {"success": True, "unmergedCount": len(items), "packageNo": ""}

    fy = items[0].fiscal_year
    combined_budget = round(sum(_safe_float(it.annual_budget_npr) for it in items), 2)
    cat = items[0].procurement_category or "works"
    req_method = str(payload.get("procurementMethod") or "").strip()
    if not req_method:
        req_method = "ncb" if combined_budget > PPR_NCB_THRESHOLD_NPR else ("sq" if combined_budget > PPR_SQ_THRESHOLD_NPR else "direct")
    req_egp = payload.get("isEgp")
    egp_flag = bool(req_egp) if req_egp is not None else (combined_budget > PPR_NCB_THRESHOLD_NPR or any(bool(it.is_egp) for it in items))

    pkg_no = str(payload.get("packageNo") or "").strip()
    if not pkg_no:
        existing_pkgs = {
            r[0]
            for r in ctx.filter_query(db.query(ActionPlanItem.package_no), ActionPlanItem)
            .filter(ActionPlanItem.fiscal_year == fy, ActionPlanItem.package_no.isnot(None))
            .all()
            if r[0]
        }
        pkg_no = _generate_package_code(ctx.write_tenant_id, fy, cat, req_method, len(existing_pkgs) + 1)

    for it in items:
        it.package_no = pkg_no
        it.procurement_method = req_method
        it.is_egp = egp_flag
        if combined_budget > PPR_RULE_8_MANDATORY_THRESHOLD_NPR or egp_flag:
            it.procurement_inclusion = "included"
        it.procurement_decision_note = (
            str(payload.get("decisionNote") or "").strip()
            or f"एकीकृत प्याकेज ({len(items)} बजेट स्रोत • जम्मा रु. {combined_budget:,.2f})"
        )
        it.updated_at = datetime.utcnow()

    db.commit()
    return {
        "success": True,
        "packageNo": pkg_no,
        "mergedCount": len(items),
        "combinedBudgetNpr": combined_budget,
        "procurementMethod": req_method,
        "isEgp": egp_flag,
    }


@router.get("/procurement/works-candidates")
def list_procurement_works_candidates(
    fiscal_year: Optional[str] = Query(None),
    fiscalYear: Optional[str] = Query(None),
    include_scope: str = Query("all_works"),
    includeScope: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    """
    Lists physical construction (`works`) candidates from Action Plans / Annual Procurement Plan
    with live `/app/projects` sync status (`alreadySyncedToProject`, `linkedProjectId`, `linkedProjectCode`).
    Supports `include_scope`: `all_works` (default, included + under-10-lakh UC works), `included_only`, or `pending_only`.
    """
    fy = fiscal_year or fiscalYear
    scope = includeScope or include_scope or "all_works"
    return get_works_sync_candidates(db=db, ctx=ctx, fiscal_year=fy, include_scope=scope)


@router.post("/procurement/sync-to-projects")
def sync_procurement_works_to_projects(
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    """
    Idempotently syncs selected `planIds` (or all `syncAll: true`) physical construction Works items
    into `projects` (`/app/projects`), auto-mapping all fields and preventing duplicates via
    `contract_details.sourceActionPlanId`.
    """
    fy = payload.get("fiscalYear") or payload.get("fiscal_year")
    plan_ids = payload.get("planIds") or payload.get("plan_ids")
    sync_all = bool(payload.get("syncAll", payload.get("sync_all", False)))
    include_scope = str(payload.get("includeScope") or payload.get("include_scope") or "all_works")
    update_existing = bool(payload.get("updateExistingBudget", False))
    if not plan_ids and not sync_all:
        raise HTTPException(
            status_code=400,
            detail="कम्तीमा एक निर्माण कार्य योजना (planIds) छान्नुहोस् वा syncAll: true पठाउनुहोस्।",
        )
    return sync_works_action_plans_to_projects(
        db=db,
        ctx=ctx,
        fiscal_year=str(fy).strip() if fy else None,
        plan_ids=plan_ids,
        sync_all=sync_all,
        include_scope=include_scope,
        update_existing_budget=update_existing,
        commit=True,
    )


@router.put("/{plan_id}")
def update_action_plan(
    plan_id: str,
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    item = (
        ctx.filter_query(db.query(ActionPlanItem), ActionPlanItem)
        .filter(ActionPlanItem.id == plan_id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="कार्ययोजना फेला परेन")
    _apply_action_plan_payload(item, payload, _active_fy(db, ctx))
    if "branchName" in payload or "branchId" in payload:
        matched_br = resolve_official_branch(
            db,
            ctx,
            raw_name=payload.get("branchName") or item.branch_name,
            branch_id=payload.get("branchId") or item.branch_id,
            fallback_default=False,
        )
        if matched_br:
            item.branch_id = matched_br.id
            item.branch_name = matched_br.name
    item.responsible_person = item.branch_name
    item.updated_at = datetime.utcnow()

    # Keep linked Red Book Budget & synced Project synchronized when budget/source/head changes
    if any(k in payload for k in ("annualBudgetNpr", "q1FinancialTarget", "q2FinancialTarget", "q3FinancialTarget", "q4FinancialTarget", "sourceOfFund", "subHeadNo")):
        if item.budget_id:
            try:
                linked_b = db.query(Budget).filter(Budget.id == uuid.UUID(str(item.budget_id))).first()
                if linked_b:
                    linked_b.allocated_amount = item.annual_budget_npr
                    if item.source_of_fund:
                        linked_b.source_of_fund = item.source_of_fund
                    if item.sub_head_no:
                        linked_b.sub_head_no = item.sub_head_no
            except Exception as exc:
                logger.warning("Failed to sync action plan %s to budget %s: %s", item.id, item.budget_id, exc)
        try:
            ap_to_proj = get_action_plan_to_project_map(db, ctx)
            linked_p = ap_to_proj.get(str(item.id))
            if linked_p:
                amt = _safe_float(item.annual_budget_npr)
                linked_p.budget = amt
                linked_p.office_cost = amt
                linked_p.palika_grant = amt
                if _safe_float(linked_p.community_contribution) <= 0:
                    linked_p.total_agreement_amount = amt
                if item.source_of_fund:
                    linked_p.funding_source = item.source_of_fund
                    linked_p.budget_source = item.source_of_fund
                if item.sub_head_no:
                    linked_p.budget_sub_head = item.sub_head_no
        except Exception as exc:
            logger.warning("Failed to sync action plan %s to linked project: %s", item.id, exc)

    db.commit()
    db.refresh(item)
    return item.to_dict()


@router.delete("/{plan_id}")
def delete_action_plan(
    plan_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    item = (
        ctx.filter_query(db.query(ActionPlanItem), ActionPlanItem)
        .filter(ActionPlanItem.id == plan_id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="कार्ययोजना फेला परेन")
    db.delete(item)
    db.commit()
    return {"success": True}


@router.post("/{plan_id}/push-to-procurement")
def push_action_plan_to_procurement(
    plan_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    item = (
        ctx.filter_query(db.query(ActionPlanItem), ActionPlanItem)
        .filter(ActionPlanItem.id == plan_id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="कार्ययोजना फेला परेन")
    if item.pushed_procurement_id:
        return {"alreadyPushed": True, "procurementId": item.pushed_procurement_id, "actionPlan": item.to_dict()}

    proc_id = uuid.uuid4()
    proc_no = f"PROC-{item.sub_head_no or str(proc_id)[:6].upper()}"
    new_proc = Procurement(
        id=proc_id,
        tenant_id=ctx.write_tenant_id,
        procurement_no=proc_no,
        title=item.program_title,
        description=f"{item.branch_name} | नतिजा लक्ष्य: {item.annual_physical_target} {item.measurable_unit}",
        method=item.procurement_method or "open_tendering",
        status="published",
        fiscal_year=item.fiscal_year,
        sector=item.sector or "विविध",
        ward_no=item.ward_number or 0,
        estimated_amount=item.annual_budget_npr or 0,
        advertised_date_bs=item.tender_publish_date_bs,
        contract_date_bs=item.contract_target_date_bs,
        completion_date_bs=item.completion_target_date_bs,
    )
    db.add(new_proc)
    item.pushed_procurement_id = str(proc_id)
    item.status = "procurement_initiated"
    item.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(item)
    return {"alreadyPushed": False, "procurementId": str(proc_id), "procurementNo": proc_no, "actionPlan": item.to_dict()}


# ══════════════════════════════════════════════════════════════════════════════
# BRANCH MONTHLY REPORTS (7-DAY CAO SLA) & QUARTERLY ROLLUP
# ══════════════════════════════════════════════════════════════════════════════

def _get_user_progress_access(db: Session, ctx: TenantContext, current_user: Any) -> Dict[str, Any]:
    """Determines whether current user is CAO/Admin or Information Officer (सूचना अधिकारी)
    and resolves which branch/ward names belong to them."""
    user_id = str(getattr(current_user, "id", "") or "")
    user_email = str(getattr(current_user, "email", "") or "").strip().lower()
    role_obj = getattr(current_user, "role", "")
    role_val = (role_obj.value if hasattr(role_obj, "value") else str(role_obj or "")).strip().lower()
    is_cao_or_admin = role_val in ("super_admin", "admin", "cao", "it_admin", "planning_officer")
    is_info_officer = False
    own_branches: set = set()

    if getattr(current_user, "ward_number", None):
        wn = int(current_user.ward_number)
        ward_br = (
            ctx.filter_query(db.query(Branch), Branch)
            .filter(Branch.type == "ward", Branch.ward_number == wn)
            .first()
        )
        if ward_br and ward_br.name:
            own_branches.add(ward_br.name.strip())

    try:
        from models.employee import Employee
        emp_q = ctx.filter_query(db.query(Employee), Employee)
        emp = None
        if user_id:
            emp = emp_q.filter(Employee.user_id == user_id).first()
        if not emp and user_email:
            emp = emp_q.filter(Employee.email.ilike(user_email)).first()
        if emp:
            if getattr(emp, "is_information_officer", False):
                is_info_officer = True
            if getattr(emp, "department", None):
                own_branches.add(str(emp.department).strip())
            if getattr(emp, "branch_code", None):
                br = (
                    ctx.filter_query(db.query(Branch), Branch)
                    .filter(Branch.code == emp.branch_code)
                    .first()
                )
                if br and br.name:
                    own_branches.add(br.name.strip())
    except Exception:
        pass

    try:
        from models.setting import SystemSetting
        io_row = (
            ctx.filter_query(db.query(SystemSetting), SystemSetting)
            .filter(SystemSetting.key == "information_officer_email")
            .first()
        )
        if io_row and io_row.value and user_email and io_row.value.strip().lower() == user_email:
            is_info_officer = True
    except Exception:
        pass

    return {
        "userId": user_id,
        "role": role_val,
        "isCaoOrAdmin": is_cao_or_admin,
        "isInfoOfficer": is_info_officer,
        "isOversightViewer": is_cao_or_admin or is_info_officer,
        "ownBranches": sorted(own_branches),
    }


def _can_view_report_row(
    row: Any,
    access: Dict[str, Any],
    status_attr: str = "review_status",
    published_quarters: Optional[set] = None,
) -> bool:
    """Enforces:
    1) Unsubmitted drafts are private to creator / own branch.
    2) Submitted / approved / revision_requested reports are visible to CAO, Admin & Information Officer.
    3) Other users only see their own / own branch reports, or quarterly reports already publicly published via RTI.
    """
    status_val = str(getattr(row, status_attr, "draft") or "draft").lower()
    sub_uid = str(getattr(row, "submitted_by_user_id", "") or "")
    bname = str(getattr(row, "branch_name", "") or "").strip()
    is_owner_or_own_branch = (
        (access["userId"] and sub_uid == access["userId"])
        or (bname in access["ownBranches"])
    )

    if access["isOversightViewer"]:
        # CAO & Information Officer see all submitted/approved/revision_requested reports + their own drafts
        if status_val in ("submitted", "approved", "revision_requested"):
            return True
        return is_owner_or_own_branch

    if is_owner_or_own_branch:
        return True

    # Other users may view once publicly published under RTI Section 5 Proactive Disclosure
    if published_quarters is not None and getattr(row, "quarter", None) in published_quarters:
        if status_val in ("submitted", "approved") and getattr(row, "include_in_proactive_disclosure", True):
            return True
    return False


@router.get("/monthly-reports")
def list_monthly_reports(
    fiscalYear: Optional[str] = Query(None),
    branchName: Optional[str] = Query(None),
    quarter: Optional[str] = Query(None),
    monthNepali: Optional[str] = Query(None),
    caoReviewStatus: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: Any = Depends(require_staff_access),
):
    access = _get_user_progress_access(db, ctx, current_user)
    q = ctx.filter_query(db.query(BranchMonthlyProgressReport), BranchMonthlyProgressReport)
    if fiscalYear and fiscalYear != "all":
        q = q.filter(BranchMonthlyProgressReport.fiscal_year == fiscalYear)
    if branchName and branchName != "all":
        resolved_br = resolve_official_branch(db, ctx, raw_name=branchName, fallback_default=False)
        if resolved_br and resolved_br.name != branchName:
            q = q.filter(
                or_(
                    BranchMonthlyProgressReport.branch_name == branchName,
                    BranchMonthlyProgressReport.branch_name == resolved_br.name,
                )
            )
        else:
            q = q.filter(BranchMonthlyProgressReport.branch_name == branchName)
    if quarter and quarter != "all":
        q = q.filter(BranchMonthlyProgressReport.quarter == quarter.upper())
    if monthNepali and monthNepali != "all":
        q = q.filter(BranchMonthlyProgressReport.month_nepali == monthNepali)
    if caoReviewStatus and caoReviewStatus != "all":
        q = q.filter(BranchMonthlyProgressReport.cao_review_status == caoReviewStatus)

    all_rows = q.order_by(BranchMonthlyProgressReport.created_at.desc()).all()
    rows = [
        r for r in all_rows
        if _can_view_report_row(r, access, status_attr="cao_review_status")
    ]
    on_time = sum(1 for r in rows if r.is_on_time is True)
    overdue = sum(1 for r in rows if r.is_on_time is False)
    pending_cao = sum(1 for r in rows if r.cao_review_status == "submitted")
    approved = sum(1 for r in rows if r.cao_review_status == "approved")

    return {
        "items": [r.to_dict() for r in rows],
        "accessProfile": access,
        "slaSummary": {
            "totalReports": len(rows),
            "onTimeCount": on_time,
            "overdueCount": overdue,
            "pendingCaoReviewCount": pending_cao,
            "approvedCount": approved,
        },
    }


@router.post("/monthly-reports", status_code=201)
def create_monthly_report(
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: Any = Depends(require_staff_access),
):
    fy = str(payload.get("fiscalYear") or _active_fy(db, ctx))
    month_np = str(payload.get("monthNepali") or "साउन").strip()
    quarter = str(payload.get("quarter") or _month_to_quarter(month_np)).upper()
    official_rep_br = resolve_official_branch(
        db, ctx, raw_name=payload.get("branchName"), branch_id=payload.get("branchId"), fallback_default=True
    )
    branch_name = (
        official_rep_br.name
        if official_rep_br
        else str(payload.get("branchName") or DEFAULT_MUNICIPAL_BRANCHES[0]).strip()
    )
    action_plan_id = payload.get("actionPlanId")

    if action_plan_id:
        ap = (
            ctx.filter_query(db.query(ActionPlanItem), ActionPlanItem)
            .filter(ActionPlanItem.id == action_plan_id)
            .first()
        )
        if not ap:
            raise HTTPException(status_code=404, detail="लिङ्क गरिएको कार्ययोजना फेला परेन")
        if not payload.get("branchName"):
            branch_name = ap.branch_name

    # Parse SLA due date (default 7 days from creation if not explicitly provided)
    sla_due = datetime.utcnow() + timedelta(days=7)
    if payload.get("slaDueDateAd"):
        try:
            sla_due = datetime.fromisoformat(str(payload["slaDueDateAd"]).replace("Z", ""))
        except ValueError:
            pass

    # Persist program-level updates & unit-specific service indicators
    raw_updates = payload.get("programUpdates") if isinstance(payload.get("programUpdates"), list) else []
    raw_indicators = payload.get("unitIndicators") if isinstance(payload.get("unitIndicators"), dict) else {}
    resolved_unit_type = str(
        payload.get("unitType") or _detect_unit_type(branch_name, official_rep_br)
    ).strip() or "branch"

    clean_updates, synced_exp, synced_avg_prog, synced_qty = _sync_program_updates_to_action_plans(
        db, ctx, raw_updates
    )
    eff_prog = _safe_float(payload.get("physicalProgressPercent"))
    eff_exp = _safe_float(payload.get("monthlyExpenditureNpr"))
    if clean_updates and eff_exp <= 0 and synced_exp > 0:
        eff_exp = synced_exp
    if clean_updates and eff_prog <= 0 and synced_avg_prog > 0:
        eff_prog = synced_avg_prog

    rep = BranchMonthlyProgressReport(
        id=str(uuid.uuid4()),
        tenant_id=ctx.write_tenant_id,
        action_plan_id=action_plan_id,
        branch_name=branch_name,
        fiscal_year=fy,
        month_nepali=month_np,
        quarter=quarter,
        physical_achieved_qty=_safe_float(payload.get("physicalAchievedQty")) or synced_qty,
        physical_progress_percent=min(100.0, max(0.0, eff_prog)),
        monthly_expenditure_npr=eff_exp,
        cumulative_expenditure_npr=_safe_float(payload.get("cumulativeExpenditureNpr")) or eff_exp,
        challenges_faced=payload.get("challengesFaced"),
        corrective_actions=payload.get("correctiveActions"),
        next_month_plan=payload.get("nextMonthPlan"),
        unit_type=resolved_unit_type,
        program_updates_json=clean_updates,
        unit_indicators_json=raw_indicators,
        submitted_by_user_id=str(getattr(current_user, "id", "")),
        submitted_by_name=str(getattr(current_user, "full_name", None) or getattr(current_user, "email", "")),
        sla_due_date_ad=sla_due,
        cao_review_status="draft",
    )

    if payload.get("submitImmediately"):
        now = datetime.utcnow()
        rep.submitted_at = now
        rep.is_on_time = now <= sla_due if sla_due else True
        rep.cao_review_status = "submitted"

    db.add(rep)
    db.commit()
    db.refresh(rep)
    return rep.to_dict()


@router.put("/monthly-reports/{report_id}")
def update_monthly_report(
    report_id: str,
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: Any = Depends(require_staff_access),
):
    rep = (
        ctx.filter_query(db.query(BranchMonthlyProgressReport), BranchMonthlyProgressReport)
        .filter(BranchMonthlyProgressReport.id == report_id)
        .first()
    )
    if not rep:
        raise HTTPException(status_code=404, detail="मासिक प्रतिवेदन फेला परेन")

    access = _get_user_progress_access(db, ctx, current_user)
    is_owner = (access["userId"] and str(rep.submitted_by_user_id or "") == access["userId"]) or (
        rep.branch_name in access["ownBranches"]
    )
    if not access["isOversightViewer"] and not is_owner:
        raise HTTPException(status_code=403, detail="तपाईंलाई अन्य शाखाको मासिक प्रतिवेदन सम्पादन गर्न अनुमति छैन।")
    if rep.cao_review_status == "approved" and not access["isCaoOrAdmin"]:
        raise HTTPException(status_code=403, detail="CAO बाट स्वीकृत भइसकेको प्रतिवेदन सम्पादन गर्न सकिँदैन।")

    if "monthNepali" in payload and payload["monthNepali"]:
        rep.month_nepali = str(payload["monthNepali"]).strip()
        rep.quarter = str(payload.get("quarter") or _month_to_quarter(rep.month_nepali)).upper()
    if "actionPlanId" in payload:
        rep.action_plan_id = payload.get("actionPlanId") or None
    if "challengesFaced" in payload:
        rep.challenges_faced = payload.get("challengesFaced")
    if "correctiveActions" in payload:
        rep.corrective_actions = payload.get("correctiveActions")
    if "nextMonthPlan" in payload:
        rep.next_month_plan = payload.get("nextMonthPlan")
    if "unitType" in payload and payload["unitType"]:
        rep.unit_type = str(payload["unitType"]).strip()
    if "unitIndicators" in payload and isinstance(payload["unitIndicators"], dict):
        rep.unit_indicators_json = payload["unitIndicators"]

    synced_exp = 0.0
    synced_avg_prog = 0.0
    synced_qty = 0
    if "programUpdates" in payload and isinstance(payload["programUpdates"], list):
        clean_updates, synced_exp, synced_avg_prog, synced_qty = _sync_program_updates_to_action_plans(
            db, ctx, payload["programUpdates"]
        )
        rep.program_updates_json = clean_updates

    if "physicalAchievedQty" in payload:
        rep.physical_achieved_qty = _safe_float(payload.get("physicalAchievedQty")) or synced_qty
    if "physicalProgressPercent" in payload:
        rep.physical_progress_percent = min(
            100.0, max(0.0, _safe_float(payload.get("physicalProgressPercent")) or synced_avg_prog)
        )
    if "monthlyExpenditureNpr" in payload:
        rep.monthly_expenditure_npr = _safe_float(payload.get("monthlyExpenditureNpr")) or synced_exp
    if "cumulativeExpenditureNpr" in payload:
        rep.cumulative_expenditure_npr = _safe_float(payload.get("cumulativeExpenditureNpr")) or _safe_float(
            rep.monthly_expenditure_npr
        )

    now = datetime.utcnow()
    if payload.get("submitImmediately"):
        rep.submitted_at = rep.submitted_at or now
        rep.is_on_time = (rep.submitted_at <= rep.sla_due_date_ad) if rep.sla_due_date_ad else True
        if rep.cao_review_status != "approved":
            rep.cao_review_status = "submitted"
    rep.updated_at = now

    db.commit()
    db.refresh(rep)
    return rep.to_dict()


@router.delete("/monthly-reports/{report_id}")
def delete_monthly_report(
    report_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: Any = Depends(require_staff_access),
):
    rep = (
        ctx.filter_query(db.query(BranchMonthlyProgressReport), BranchMonthlyProgressReport)
        .filter(BranchMonthlyProgressReport.id == report_id)
        .first()
    )
    if not rep:
        raise HTTPException(status_code=404, detail="मासिक प्रतिवेदन फेला परेन")
    access = _get_user_progress_access(db, ctx, current_user)
    is_owner = (access["userId"] and str(rep.submitted_by_user_id or "") == access["userId"]) or (
        rep.branch_name in access["ownBranches"]
    )
    if not access["isCaoOrAdmin"] and not is_owner:
        raise HTTPException(status_code=403, detail="हटाउन अनुमति छैन।")
    if rep.cao_review_status == "approved" and not access["isCaoOrAdmin"]:
        raise HTTPException(status_code=403, detail="स्वीकृत भइसकेको प्रतिवेदन हटाउन सकिँदैन।")
    db.delete(rep)
    db.commit()
    return {"success": True, "id": report_id}


@router.post("/monthly-reports/{report_id}/submit")
def submit_monthly_report_to_cao(
    report_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: Any = Depends(require_staff_access),
):
    rep = (
        ctx.filter_query(db.query(BranchMonthlyProgressReport), BranchMonthlyProgressReport)
        .filter(BranchMonthlyProgressReport.id == report_id)
        .first()
    )
    if not rep:
        raise HTTPException(status_code=404, detail="मासिक प्रतिवेदन फेला परेन")

    now = datetime.utcnow()
    rep.submitted_at = now
    rep.is_on_time = (now <= rep.sla_due_date_ad) if rep.sla_due_date_ad else True
    rep.cao_review_status = "submitted"
    rep.submitted_by_user_id = str(getattr(current_user, "id", ""))
    rep.submitted_by_name = str(getattr(current_user, "full_name", None) or getattr(current_user, "email", ""))
    rep.updated_at = now
    db.commit()
    db.refresh(rep)
    return rep.to_dict()


@router.post("/monthly-reports/{report_id}/cao-review")
def review_monthly_report_by_cao(
    report_id: str,
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    admin_user: Any = Depends(require_admin_access),
):
    rep = (
        ctx.filter_query(db.query(BranchMonthlyProgressReport), BranchMonthlyProgressReport)
        .filter(BranchMonthlyProgressReport.id == report_id)
        .first()
    )
    if not rep:
        raise HTTPException(status_code=404, detail="मासिक प्रतिवेदन फेला परेन")

    decision = str(payload.get("decision") or "approved").lower()
    if decision not in ("approved", "revision_requested"):
        raise HTTPException(status_code=400, detail="अमान्य CAO निर्णय (approved वा revision_requested मात्र)")

    now = datetime.utcnow()
    rep.cao_review_status = decision
    rep.cao_remarks = payload.get("caoRemarks") or ""
    rep.reviewed_by_name = str(getattr(admin_user, "full_name", None) or getattr(admin_user, "email", "CAO"))
    rep.reviewed_at = now
    rep.updated_at = now

    if decision == "approved" and rep.action_plan_id:
        ap = (
            ctx.filter_query(db.query(ActionPlanItem), ActionPlanItem)
            .filter(ActionPlanItem.id == rep.action_plan_id)
            .first()
        )
        if ap:
            ap.status = "completed" if _safe_float(rep.physical_progress_percent) >= 100 else "in_progress"
            ap.updated_at = now

    db.commit()
    db.refresh(rep)
    return rep.to_dict()


@router.get("/quarterly-rollup")
def get_quarterly_rollup(
    fiscalYear: Optional[str] = Query(None),
    quarter: Optional[str] = Query("all"),
    branchName: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    fy = fiscalYear if (fiscalYear and fiscalYear != "all") else _active_fy(db, ctx)
    q_filter = (quarter or "all").upper()

    plan_q = ctx.filter_query(db.query(ActionPlanItem), ActionPlanItem).filter(ActionPlanItem.fiscal_year == fy)
    rep_q = ctx.filter_query(db.query(BranchMonthlyProgressReport), BranchMonthlyProgressReport).filter(
        BranchMonthlyProgressReport.fiscal_year == fy
    )
    if branchName and branchName != "all":
        resolved_br = resolve_official_branch(db, ctx, raw_name=branchName, fallback_default=False)
        if resolved_br and resolved_br.name != branchName:
            plan_q = plan_q.filter(
                or_(ActionPlanItem.branch_name == branchName, ActionPlanItem.branch_name == resolved_br.name)
            )
            rep_q = rep_q.filter(
                or_(
                    BranchMonthlyProgressReport.branch_name == branchName,
                    BranchMonthlyProgressReport.branch_name == resolved_br.name,
                )
            )
        else:
            plan_q = plan_q.filter(ActionPlanItem.branch_name == branchName)
            rep_q = rep_q.filter(BranchMonthlyProgressReport.branch_name == branchName)
    if q_filter in ("Q1", "Q2", "Q3", "Q4"):
        rep_q = rep_q.filter(BranchMonthlyProgressReport.quarter == q_filter)

    plans = plan_q.all()
    reports = rep_q.all()
    qrep_q = ctx.filter_query(db.query(BranchQuarterlyProgressReport), BranchQuarterlyProgressReport).filter(
        BranchQuarterlyProgressReport.fiscal_year == fy
    )
    if branchName and branchName != "all":
        resolved_br = resolve_official_branch(db, ctx, raw_name=branchName, fallback_default=False)
        if resolved_br and resolved_br.name != branchName:
            qrep_q = qrep_q.filter(
                or_(
                    BranchQuarterlyProgressReport.branch_name == branchName,
                    BranchQuarterlyProgressReport.branch_name == resolved_br.name,
                )
            )
        else:
            qrep_q = qrep_q.filter(BranchQuarterlyProgressReport.branch_name == branchName)
    if q_filter in ("Q1", "Q2", "Q3", "Q4"):
        qrep_q = qrep_q.filter(BranchQuarterlyProgressReport.quarter == q_filter)
    q_reports = qrep_q.all()

    by_branch: Dict[str, Dict[str, Any]] = {}

    def _ensure_branch(bname: str) -> Dict[str, Any]:
        return by_branch.setdefault(
            bname,
            {
                "branchName": bname,
                "planCount": 0,
                "annualBudgetNpr": 0.0,
                "quarterlyTargetNpr": 0.0,
                "reportedExpenditureNpr": 0.0,
                "avgPhysicalProgressPercent": 0.0,
                "monthlyReportsCount": 0,
                "approvedReportsCount": 0,
                "onTimeReportsCount": 0,
                "freezeRiskPlansCount": 0,
                "completedPlansCount": 0,
                "ongoingPlansCount": 0,
                "notStartedPlansCount": 0,
                "stalledPlansCount": 0,
                "_planExpenditureNpr": 0.0,
                "_quarterlyReportExpNpr": 0.0,
                "_planProgressValues": [],
                "_progressValues": [],
            },
        )

    for p in plans:
        if getattr(p, "is_heading", False):
            continue
        row = _ensure_branch(p.branch_name)
        row["planCount"] += 1
        row["annualBudgetNpr"] += _safe_float(p.annual_budget_npr)
        if q_filter == "Q1":
            row["quarterlyTargetNpr"] += _safe_float(p.q1_financial_target)
        elif q_filter == "Q2":
            row["quarterlyTargetNpr"] += _safe_float(p.q2_financial_target)
        elif q_filter == "Q3":
            row["quarterlyTargetNpr"] += _safe_float(p.q3_financial_target)
        elif q_filter == "Q4":
            row["quarterlyTargetNpr"] += _safe_float(p.q4_financial_target)
        else:
            row["quarterlyTargetNpr"] += _safe_float(p.annual_budget_npr)
        if p.freeze_risk_flag:
            row["freezeRiskPlansCount"] += 1

        st = (getattr(p, "implementation_stage", None) or "").strip().lower()
        if not st:
            raw_s = str(p.status or "planned").lower()
            st = "completed" if raw_s == "completed" else ("ongoing" if raw_s in ("in_progress", "ongoing") else "not_started")
        if st == "completed":
            row["completedPlansCount"] += 1
        elif st == "stalled":
            row["stalledPlansCount"] += 1
        elif st in ("ongoing", "in_progress", "procurement_contract", "estimate_design"):
            row["ongoingPlansCount"] += 1
        else:
            row["notStartedPlansCount"] += 1

        plan_exp = _safe_float(getattr(p, "actual_expenditure_npr", 0))
        plan_prog = _safe_float(getattr(p, "physical_progress_percent", 0))
        row["_planExpenditureNpr"] += plan_exp
        if plan_prog > 0 or st == "completed":
            row["_planProgressValues"].append(100.0 if st == "completed" and plan_prog <= 0 else plan_prog)

    for r in reports:
        row = _ensure_branch(r.branch_name)
        row["monthlyReportsCount"] += 1
        row["reportedExpenditureNpr"] += _safe_float(r.monthly_expenditure_npr)
        row["_progressValues"].append(_safe_float(r.physical_progress_percent))
        if r.cao_review_status == "approved":
            row["approvedReportsCount"] += 1
        if r.is_on_time:
            row["onTimeReportsCount"] += 1

    for qr in q_reports:
        row = _ensure_branch(qr.branch_name)
        row["_quarterlyReportExpNpr"] += _safe_float(qr.expenditure_npr)
        if _safe_float(qr.physical_progress_percent) > 0:
            row["_progressValues"].append(_safe_float(qr.physical_progress_percent))

    branch_rows = []
    for r in by_branch.values():
        pvals = r.pop("_progressValues")
        plan_pvals = r.pop("_planProgressValues")
        plan_exp = r.pop("_planExpenditureNpr")
        qr_exp = r.pop("_quarterlyReportExpNpr")

        # Prefer live program-level expenditure or quarterly report expenditure if monthly report sum is 0
        r["reportedExpenditureNpr"] = round(max(r["reportedExpenditureNpr"], plan_exp, qr_exp), 2)
        combined_pvals = plan_pvals if plan_pvals else pvals
        r["avgPhysicalProgressPercent"] = round(sum(combined_pvals) / len(combined_pvals), 1) if combined_pvals else 0.0
        r["financialProgressPercent"] = (
            round((r["reportedExpenditureNpr"] / r["quarterlyTargetNpr"]) * 100.0, 1)
            if r["quarterlyTargetNpr"] > 0
            else 0.0
        )
        branch_rows.append(r)

    profile = ctx.filter_query(db.query(MunicipalityProfile), MunicipalityProfile).first()
    return {
        "fiscalYear": fy,
        "quarter": q_filter,
        "municipalityName": (profile.name_np if profile and profile.name_np else None)
        or (ctx.tenant.name_np if ctx.tenant and ctx.tenant.name_np else "स्थानीय तह"),
        "totals": {
            "totalPlans": sum(b["planCount"] for b in branch_rows),
            "annualBudgetNpr": round(sum(b["annualBudgetNpr"] for b in branch_rows), 2),
            "quarterlyTargetNpr": round(sum(b["quarterlyTargetNpr"] for b in branch_rows), 2),
            "reportedExpenditureNpr": round(sum(b["reportedExpenditureNpr"] for b in branch_rows), 2),
            "monthlyReportsCount": sum(b["monthlyReportsCount"] for b in branch_rows),
            "approvedReportsCount": sum(b["approvedReportsCount"] for b in branch_rows),
            "onTimeReportsCount": sum(b["onTimeReportsCount"] for b in branch_rows),
        },
        "branches": sorted(branch_rows, key=lambda x: -x["annualBudgetNpr"]),
    }


@router.get("/quarterly-executive-reports")
def list_quarterly_executive_reports(
    fiscalYear: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    q = ctx.filter_query(db.query(QuarterlyExecutiveReport), QuarterlyExecutiveReport)
    if fiscalYear and fiscalYear != "all":
        q = q.filter(QuarterlyExecutiveReport.fiscal_year == fiscalYear)
    rows = q.order_by(QuarterlyExecutiveReport.created_at.desc()).all()
    return {"items": [r.to_dict() for r in rows]}


@router.post("/quarterly-executive-reports", status_code=201)
def save_quarterly_executive_report(
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _admin: Any = Depends(require_admin_access),
):
    fy = str(payload.get("fiscalYear") or _active_fy(db, ctx))
    quarter = str(payload.get("quarter") or "Q1").upper()
    branch_scope = str(payload.get("branchScope") or "समग्र पालिका")
    rollup = get_quarterly_rollup(fiscalYear=fy, quarter=quarter, branchName=None if branch_scope == "समग्र पालिका" else branch_scope, db=db, ctx=ctx, _user=_admin)

    exec_rep = QuarterlyExecutiveReport(
        id=str(uuid.uuid4()),
        tenant_id=ctx.write_tenant_id,
        fiscal_year=fy,
        quarter=quarter,
        branch_scope=branch_scope,
        summary_json=rollup,
        executive_decision=payload.get("executiveDecision") or "",
        submitted_to_ministry_status=str(payload.get("submittedToMinistryStatus") or "published"),
        published_at=datetime.utcnow(),
    )
    db.add(exec_rep)
    db.commit()
    db.refresh(exec_rep)
    return exec_rep.to_dict()


# ---------------------------------------------------------------------------
# Smart Multi-Format Red Book / SuTRA Excel Parser & Dual Sync Importer
# ---------------------------------------------------------------------------

class _HtmlTableExtractor(HTMLParser):
    """Lightweight stdlib HTML table parser for HTML-exported .xls files."""

    def __init__(self) -> None:
        super().__init__()
        self.rows: List[List[str]] = []
        self.banner_lines: List[str] = []
        self._in_tr = False
        self._in_cell = False
        self._in_banner = False
        self._current_row: List[str] = []
        self._cell_parts: List[str] = []
        self._banner_parts: List[str] = []

    def handle_starttag(self, tag: str, attrs: List[Tuple[str, Optional[str]]]) -> None:
        t = tag.lower()
        if t == "tr":
            self._in_tr = True
            self._current_row = []
        elif t in ("td", "th") and self._in_tr:
            self._in_cell = True
            self._cell_parts = []
        elif t in ("div", "h1", "h2", "h3", "p") and not self._in_tr:
            self._in_banner = True
            self._banner_parts = []

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t in ("td", "th") and self._in_cell:
            self._in_cell = False
            txt = re.sub(r"\s+", " ", "".join(self._cell_parts)).strip()
            self._current_row.append(txt)
        elif t == "tr" and self._in_tr:
            self._in_tr = False
            if any(c.strip() for c in self._current_row):
                self.rows.append(self._current_row)
        elif t in ("div", "h1", "h2", "h3", "p") and self._in_banner:
            self._in_banner = False
            btxt = re.sub(r"\s+", " ", "".join(self._banner_parts)).strip()
            if btxt and len(btxt) >= 3:
                self.banner_lines.append(btxt)

    def handle_data(self, data: str) -> None:
        if self._in_cell:
            self._cell_parts.append(data)
        elif self._in_banner:
            self._banner_parts.append(data)


def _read_uploaded_spreadsheet_rows(raw_bytes: bytes, filename: str) -> Tuple[str, List[List[str]], List[str]]:
    """Extracts 2D string rows from HTML-.xls, BIFF .xls, .xlsx/.xlsm, or .csv files."""
    lower_name = (filename or "").lower()
    head_text = raw_bytes[:4096].decode("utf-8", errors="ignore").lower()
    if "<html" in head_text or "<table" in head_text or lower_name.endswith((".htm", ".html")):
        extractor = _HtmlTableExtractor()
        extractor.feed(raw_bytes.decode("utf-8", errors="replace"))
        return ("html-xls", extractor.rows, extractor.banner_lines[:8])

    if lower_name.endswith(".csv"):
        text = raw_bytes.decode("utf-8-sig", errors="replace")
        rows = [[str(c or "").strip() for c in r] for r in csv.reader(io.StringIO(text)) if any(str(c or "").strip() for c in r)]
        return ("csv", rows, [])

    # Binary Excel (.xlsx or BIFF .xls)
    if raw_bytes[:2] == b"PK" or lower_name.endswith((".xlsx", ".xlsm")):
        import openpyxl

        wb = openpyxl.load_workbook(io.BytesIO(raw_bytes), data_only=True, read_only=True)
        ws = wb.active
        rows = []
        for r in ws.iter_rows(values_only=True):
            str_row = [str(c).strip() if c is not None else "" for c in r]
            if any(str_row):
                rows.append(str_row)
        wb.close()
        return ("xlsx", rows, [])

    import xlrd

    wb = xlrd.open_workbook(file_contents=raw_bytes)
    sh = wb.sheet_by_index(0)
    rows = []
    for r_idx in range(sh.nrows):
        str_row = []
        for c_idx in range(sh.ncols):
            v = sh.cell_value(r_idx, c_idx)
            if isinstance(v, float) and v.is_integer():
                str_row.append(str(int(v)))
            else:
                str_row.append(str(v).strip() if v is not None else "")
        if any(str_row):
            rows.append(str_row)
    return ("xls", rows, [])


_WARD_NUM_RE = re.compile(r"वडा\s*(?:नं\.?|नम्बर|no\.?)?\s*\.?\s*([०-९0-9]{1,2})", re.IGNORECASE)
_FY_BANNER_RE = re.compile(r"([०-९0-9]{4})\s*/\s*([०-९0-9]{2,3})")
_ENG_TO_NEP = str.maketrans("0123456789", "०१२३४५६७८९")


def _normalize_nepali_fy(raw_fy: str) -> str:
    """Normalizes '२०८३/८४' or '2083/84' into canonical '२०८३/०८४'."""
    if not raw_fy:
        return ""
    m = _FY_BANNER_RE.search(str(raw_fy).strip())
    if not m:
        return str(raw_fy).strip()
    y1 = m.group(1).translate(_NEP_TO_ENG)
    y2 = m.group(2).translate(_NEP_TO_ENG)
    if len(y2) == 2:
        y2 = f"0{y2}"
    return f"{y1}/{y2}".translate(_ENG_TO_NEP)


def _extract_ward_number_from_text(*texts: str) -> int:
    for t in texts:
        if not t:
            continue
        m = _WARD_NUM_RE.search(str(t))
        if m:
            try:
                w = int(m.group(1).translate(_NEP_TO_ENG))
                if 1 <= w <= 35:
                    return w
            except ValueError:
                pass
    return 0


def _infer_sector_from_sub_sector(sub_sector: str, title: str, cost_center: str = "") -> str:
    combined = f"{sub_sector} {title} {cost_center}".lower()
    if any(k in combined for k in ("स्वास्थ्य", "अस्पताल", "पोषण", "खोप", "आयुर्वेद", "शिक्षा", "विद्यालय", "खेलकुद", "खानेपानी", "सरसफाइ", "महिला", "बालबालिका", "दलित", "अपाङ्ग", "ज्येष्ठ", "आदीवासी", "समावेशी", "सम्पदा", "सामाजिक")):
        return "सामाजिक विकास"
    if any(k in combined for k in ("सडक", "यातयात", "यातायात", "भवन", "आवास", "पुल", "सिंचाइ", "सिँचाइ", "विद्युत", "पूर्वाधार", "कालोपत्रे", "स्तरीकरण")):
        return "पूर्वाधार विकास"
    if any(k in combined for k in ("कृषि", "पशु", "पशुपन्छी", "सहकारी", "पर्यटन", "उद्यम", "लघु", "रोजगार", "वजार", "बजार", "आर्थिक")):
        return "आर्थिक विकास"
    if any(k in combined for k in ("वन", "वातावरण", "विपद्", "विपद", "फोहोर", "पहिरो", "नदी नियन्त्रण", "mrf")):
        return "वन, वातावरण तथा विपद् व्यवस्थापन"
    return "सुशासन तथा संस्थागत विकास"


def _infer_branch_from_text(sector: str, sub_sector: str, title: str, cost_center: str = "") -> str:
    combined = f"{cost_center} {sector} {sub_sector} {title}".lower()
    if any(k in combined for k in ("स्वास्थ्य", "अस्पताल", "पोषण", "खोप", "आयुर्वेद", "मानसिक", "health", "clinic", "hospital")):
        return "स्वास्थ्य शाखा"
    if any(k in combined for k in ("शिक्षा", "विद्यालय", "छात्रवृत्ति", "खेलकुद", "युवा", "education", "school")):
        return "शिक्षा, युवा तथा खेलकुद शाखा"
    if any(k in combined for k in ("कृषि", "पशु", "पशुपन्छी", "सिंचाइ", "मत्स्य", "भेटेरिनरी", "गर्भाधारण", "agri", "livestock", "vet")):
        return "कृषि तथा पशुपन्छी विकास शाखा"
    if any(k in combined for k in ("महिला", "बालबालिका", "दलित", "अपाङ्ग", "ज्येष्ठ", "आदीवासी", "जनजाती", "समावेशी", "social", "women")):
        return "महिला, बालबालिका तथा सामाजिक समावेशीकरण शाखा"
    if any(k in combined for k in ("सडक", "यातयात", "यातायात", "पुल", "भवन", "आवास", "सहरी", "खानेपानी", "सम्पदा पूर्वाधार", "पूर्वाधार", "ढल", "बाँध", "स्तरोन्नति", "कालोपत्रे", "road", "bridge", "building")):
        return "पूर्वाधार विकास तथा इन्जिनियरिङ शाखा"
    if any(k in combined for k in ("विपद्", "विपद", "वन", "वातावरण", "पहिरो", "सरसफाइ", "फोहोर", "mrf", "disaster", "environment", "forest")):
        return "विपद् तथा वातावरण व्यवस्थापन शाखा"
    if any(k in combined for k in ("सूचना", "सुचना प्रविधि", "प्रविधि", "सफ्टवेयर", "डिजिटल", "e-gov", "digital", "it ", "computer")):
        return "सूचना प्रविधि (IT) तथा ई-गभर्नेन्स शाखा"
    if any(k in combined for k in ("राजस्व", "राजश्व", "कर ", "आन्तरिक आय", "लेखा", "लेखापरीक्षण", "revenue", "tax", "audit")):
        return "राजस्व तथा आर्थिक प्रशासन शाखा"
    return "सामान्य प्रशासन तथा सुशासन शाखा"


def _detect_budget_column_mapping(rows: List[List[str]]) -> Tuple[int, int, List[str], Dict[str, Optional[int]], bool]:
    """
    Finds header row(s) — supporting single-row and 2-row merged SuTRA headers
    (e.g. Allocation -> पहिलो त्रैमासिक..चौथो त्रैमासिक..जम्मा) — and returns
    `(header_idx, data_start_idx, combined_headers, mapping, looks_non_budget)`.
    """
    budget_header_keywords = (
        "कार्यक्रम", "आयोजना", "क्रियाकलाप", "योजना", "बजेट", "रकम", "विनियोजित",
        "उपशीर्षक", "खर्च शीर्षक", "शीर्षक", "उप क्षेत्र", "क्षेत्र", "उपक्षेत्र", "स्रोत",
        "शाखा", "वडा", "एकाइ", "लक्ष्य", "allocation", "target", "unit",
        "program", "project", "title", "budget", "amount", "sector", "subhead", "branch", "ward",
    )
    sub_header_keywords = ("पहिलो त्रैमासिक", "दोस्रो त्रैमासिक", "तेस्रो त्रैमासिक", "चौथो त्रैमासिक", "जम्मा", "q1", "q2", "q3", "q4", "total")
    attendance_markers = ("हाजिरी", "महिना", "सा.बि.", "काज", "बि(का.)", "बैशाख", "अनुपस्थित")

    joined_sample = " ".join(" ".join(r) for r in rows[:25]).lower()
    has_attendance_markers = sum(1 for m in attendance_markers if m in joined_sample) >= 2

    best_idx = 0
    best_score = -1
    for i, row in enumerate(rows[:25]):
        row_text = " ".join(c.lower() for c in row if c)
        score = sum(1 for kw in budget_header_keywords if kw in row_text)
        if score > best_score:
            best_score = score
            best_idx = i

    if best_score < 2:
        empty_map: Dict[str, Optional[int]] = {
            "subHeadCol": None, "sectorCol": None, "subSectorCol": None,
            "branchCol": None, "programCol": None, "wardCol": None,
            "budgetCol": None, "unitCol": None, "targetCol": None,
            "sourceCol": None, "q1Col": None, "q2Col": None, "q3Col": None, "q4Col": None,
        }
        return (best_idx, best_idx + 1, rows[best_idx] if rows else [], empty_map, has_attendance_markers)

    top_row = rows[best_idx]
    data_start_idx = best_idx + 1
    max_cols = len(top_row)

    # Check if next row holds sub-headers (e.g. SuTRA Q1..Q4 + जम्मा under Allocation)
    combined_raw: List[str] = list(top_row)
    if best_idx + 1 < len(rows):
        next_row = rows[best_idx + 1]
        next_text = " ".join(c.lower() for c in next_row if c)
        if sum(1 for kw in sub_header_keywords if kw in next_text) >= 2:
            data_start_idx = best_idx + 2
            max_cols = max(len(top_row), len(next_row))
            combined_raw = []
            for idx in range(max_cols):
                top_v = top_row[idx].strip() if idx < len(top_row) else ""
                sub_v = next_row[idx].strip() if idx < len(next_row) else ""
                if top_v and sub_v and top_v.lower() != sub_v.lower():
                    combined_raw.append(f"{top_v} ({sub_v})")
                else:
                    combined_raw.append(sub_v or top_v or f"Column {idx + 1}")

    headers = [c.strip().lower() for c in combined_raw]
    used_indices = set()

    def _find_col(patterns: Tuple[str, ...]) -> Optional[int]:
        for p in patterns:
            for idx, h in enumerate(headers):
                if idx in used_indices:
                    continue
                if p in h:
                    used_indices.add(idx)
                    return idx
        return None

    sub_head_col = _find_col(("खर्च शीर्षक", "उपशीर्षक", "उप-शीर्षक", "बजेट कोड", "खर्च संकेत", "कोड", "subhead", "sub_head", "code"))
    q1_col = _find_col(("पहिलो त्रैमासिक", "q1", "प्रथम त्रैमासिक"))
    q2_col = _find_col(("दोस्रो त्रैमासिक", "q2"))
    q3_col = _find_col(("तेस्रो त्रैमासिक", "q3"))
    q4_col = _find_col(("चौथो त्रैमासिक", "q4"))
    budget_col = _find_col(("जम्मा", "total", "विनियोजित बजेट", "विनियोजित", "वार्षिक बजेट", "बजेट रकम", "रकम", "अनुमानित बजेट", "allocated", "allocation", "budget", "amount"))
    program_col = _find_col(("कार्यक्रम/आयोजना", "कार्यक्रमको नाम", "कार्यक्रम", "आयोजनाको नाम", "आयोजना", "क्रियाकलाप", "योजना", "program", "project", "activity", "title", "विवरण", "शीर्षक"))
    sub_sector_col = _find_col(("उप क्षेत्र", "उपक्षेत्र", "उप-क्षेत्र", "subsector", "sub_sector"))
    sector_col = _find_col(("क्षेत्र", "sector"))
    source_col = _find_col(("स्रोत", "श्रोत", "source"))
    branch_col = _find_col(("शाखा", "इकाइ", "branch", "department"))
    ward_col = _find_col(("वडा", "ward"))
    unit_col = _find_col(("मापन एकाइ", "एकाइ", "इकाई", "unit"))
    target_col = _find_col(("वार्षिक लक्ष्य", "परिमाण", "लक्ष्य", "target", "qty"))

    mapping: Dict[str, Optional[int]] = {
        "subHeadCol": sub_head_col,
        "sectorCol": sector_col,
        "subSectorCol": sub_sector_col,
        "branchCol": branch_col,
        "programCol": program_col,
        "wardCol": ward_col,
        "budgetCol": budget_col,
        "unitCol": unit_col,
        "targetCol": target_col,
        "sourceCol": source_col,
        "q1Col": q1_col,
        "q2Col": q2_col,
        "q3Col": q3_col,
        "q4Col": q4_col,
    }
    return (best_idx, data_start_idx, combined_raw, mapping, False)


def parse_red_book_spreadsheet_bytes(
    raw: bytes,
    filename: str,
    amount_unit: str = "npr",
    custom_column_map: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Reusable core parser for SuTRA/Red Book .xlsx, BIFF .xls, HTML-.xls, and .csv files."""
    fmt, rows, banners = _read_uploaded_spreadsheet_rows(raw, filename)
    if not rows:
        return {
            "fileName": filename,
            "detectedFormat": fmt,
            "detectedFiscalYear": "",
            "totalRawRows": 0,
            "looksLikeNonBudget": True,
            "warnings": ["फाइलभित्र कुनै तालिका डेटा भेटिएन।"],
            "headerRowIndex": 0,
            "columns": [],
            "suggestedMapping": {},
            "parsedItems": [],
            "detectedBannerText": " | ".join(banners),
        }

    header_idx, data_start_idx, combined_headers, mapping, looks_non_budget = _detect_budget_column_mapping(rows)
    if custom_column_map:
        for k, v in custom_column_map.items():
            if k in mapping:
                mapping[k] = int(v) if v is not None and str(v).strip() != "" else None
        if mapping.get("programCol") is not None and mapping.get("budgetCol") is not None:
            looks_non_budget = False

    # Scan top rows for FY banner like "FY : २०८३/८४"
    detected_fy = ""
    for pre_row in rows[: header_idx + 1]:
        joined_pre = " ".join(c for c in pre_row if c)
        if "fy" in joined_pre.lower() or "आ.व" in joined_pre or _FY_BANNER_RE.search(joined_pre):
            cand = _normalize_nepali_fy(joined_pre)
            if "/" in cand and len(cand) >= 7:
                detected_fy = cand
                break

    col_count = max(len(combined_headers), max((len(r) for r in rows[: min(len(rows), data_start_idx + 10)]), default=0))
    columns = [
        {
            "index": i,
            "name": combined_headers[i] if i < len(combined_headers) and combined_headers[i] else f"Column {i + 1}",
        }
        for i in range(col_count)
    ]

    multiplier = 1.0
    if amount_unit == "thousand":
        multiplier = 1000.0
    elif amount_unit == "lakh":
        multiplier = 100000.0

    warnings: List[str] = []
    if looks_non_budget or mapping.get("programCol") is None or mapping.get("budgetCol") is None:
        warnings.append(
            "यो फाइलमा Red Book / बजेट र कार्यक्रमका स्तम्भहरू ('कार्यक्रम/आयोजना', 'विनियोजित बजेट/रकम') स्वचालित भेटिएनन्। "
            + ("यो फाइल हाजिरी वा अन्य प्रतिवेदन जस्तो देखिन्छ। " if looks_non_budget else "")
            + "कृपया सही आ.व. २०८३/०८४ बजेट Excel फाइल छान्नुहोस् वा तलको Column Mapper बाट स्तम्भ छान्नुहोस्।"
        )
        return {
            "fileName": filename,
            "detectedFormat": fmt,
            "detectedFiscalYear": detected_fy,
            "totalRawRows": len(rows),
            "looksLikeNonBudget": True,
            "detectedBannerText": " | ".join(banners) or (" ".join(rows[0][:6]) if rows else ""),
            "warnings": warnings,
            "headerRowIndex": header_idx,
            "columns": columns,
            "suggestedMapping": mapping,
            "parsedItems": [],
        }

    parsed_items: List[Dict[str, Any]] = []
    active_sector = ""
    active_sub_sector = ""
    active_cost_center = ""

    prog_idx = mapping["programCol"]
    bud_idx = mapping["budgetCol"]
    sub_idx = mapping.get("subHeadCol")
    sec_idx = mapping.get("sectorCol")
    ssec_idx = mapping.get("subSectorCol")
    br_idx = mapping.get("branchCol")
    ward_idx = mapping.get("wardCol")
    unit_idx = mapping.get("unitCol")
    tgt_idx = mapping.get("targetCol")
    src_idx = mapping.get("sourceCol")
    q1_idx = mapping.get("q1Col")
    q2_idx = mapping.get("q2Col")
    q3_idx = mapping.get("q3Col")
    q4_idx = mapping.get("q4Col")

    def _cell(r: List[str], idx: Optional[int]) -> str:
        if idx is None or idx < 0 or idx >= len(r):
            return ""
        return str(r[idx] or "").strip()

    for r in rows[data_start_idx:]:
        col0 = _cell(r, 0)
        prog_text = _cell(r, prog_idx)
        raw_amt = _safe_float(_cell(r, bud_idx))

        # Skip Grand Total / Sub-total rows at end or mid-sheet
        low_c0 = col0.lower()
        low_p = prog_text.lower()
        if any(s in low_c0 for s in ("grand total", "कुल जम्मा")) or any(
            s in low_p for s in ("कुल जम्मा", "जम्मा", "grand total", "sub total", "उप-जम्मा")
        ) and (raw_amt > 0 or not prog_text):
            continue

        # Detect SuTRA Cost Center / Office group row (e.g., '८०३२७५०४२०४ ... वडा नं.४') or Sector banner row
        row_joined = " ".join(c for c in r if c).strip()
        if not prog_text and row_joined and raw_amt <= 0:
            if "उपक्षेत्र" in row_joined or "उप-क्षेत्र" in row_joined:
                active_sub_sector = re.sub(r"^.*?(उपक्षेत्र|उप-क्षेत्र)\s*[:\-–]?\s*", "", row_joined).strip()
            elif "क्षेत्र" in row_joined:
                active_sector = re.sub(r"^.*?क्षेत्र\s*[:\-–]?\s*", "", row_joined).strip()
            else:
                active_cost_center = col0 or row_joined
            continue

        if not prog_text:
            continue

        if raw_amt <= 0 and any(k in low_p for k in ("क्षेत्र:", "उपक्षेत्र:")):
            if "उपक्षेत्र" in low_p:
                active_sub_sector = prog_text.split(":", 1)[-1].strip()
            else:
                active_sector = prog_text.split(":", 1)[-1].strip()
            continue

        sub_sector_val = _cell(r, ssec_idx) or active_sub_sector
        sector_val = _cell(r, sec_idx) or active_sector or _infer_sector_from_sub_sector(sub_sector_val, prog_text, active_cost_center)
        branch_val = _cell(r, br_idx) or _infer_branch_from_text(sector_val, sub_sector_val, prog_text, active_cost_center)
        ward_val = _safe_int(_cell(r, ward_idx)) or _extract_ward_number_from_text(prog_text, active_cost_center)
        raw_unit = _cell(r, unit_idx)
        unit_val = "इकाई" if (not raw_unit or raw_unit.upper() == "N/A") else raw_unit
        target_val = _safe_float(_cell(r, tgt_idx)) or 1.0
        source_val = _cell(r, src_idx)

        q1_fin = round(_safe_float(_cell(r, q1_idx)) * multiplier, 2) if q1_idx is not None else 0.0
        q2_fin = round(_safe_float(_cell(r, q2_idx)) * multiplier, 2) if q2_idx is not None else 0.0
        q3_fin = round(_safe_float(_cell(r, q3_idx)) * multiplier, 2) if q3_idx is not None else 0.0
        q4_fin = round(_safe_float(_cell(r, q4_idx)) * multiplier, 2) if q4_idx is not None else 0.0

        annual_npr = round(raw_amt * multiplier, 2)
        if annual_npr <= 0 and (q1_fin + q2_fin + q3_fin + q4_fin) > 0:
            annual_npr = round(q1_fin + q2_fin + q3_fin + q4_fin, 2)

        if annual_npr <= 0 and not _cell(r, sub_idx):
            continue

        # Determine dominant quarterFocus and actual freeze risk from Q1..Q4 if available
        has_explicit_q = (q1_idx is not None or q4_idx is not None) and (q1_fin + q2_fin + q3_fin + q4_fin) > 0
        if has_explicit_q:
            q_pairs = [("Q1", q1_fin), ("Q2", q2_fin), ("Q3", q3_fin), ("Q4", q4_fin)]
            q_focus = max(q_pairs, key=lambda x: x[1])[0]
            if (q1_fin + q2_fin) <= 0 and annual_npr > 0 and q_focus not in ("Q3", "Q4"):
                q_focus = "Q4" if q4_fin >= q3_fin else "Q3"
        else:
            q_focus = "Q2"

        freeze_risk_preview = _compute_freeze_risk(
            None if has_explicit_q else "२०८३-०८-२५",
            q_focus,
            q4_fin,
            annual_npr,
        )

        method_guess = "direct"
        if annual_npr >= 2000000:
            method_guess = "ncb"
        elif annual_npr >= 500000:
            method_guess = "users_committee" if any(k in low_p for k in ("सडक", "मर्मत", "भवन", "निर्माण", "खानेपानी", "गुम्बा", "पार्क")) else "sq"

        parsed_items.append({
            "serialNo": col0,
            "subHeadNo": _cell(r, sub_idx),
            "sector": sector_val,
            "subSector": sub_sector_val,
            "branchName": branch_val,
            "programTitle": prog_text,
            "costCenter": active_cost_center,
            "sourceOfFund": source_val,
            "wardNumber": ward_val,
            "measurableUnit": unit_val,
            "annualPhysicalTarget": target_val,
            "annualBudgetNpr": annual_npr,
            "q1FinancialTarget": q1_fin if has_explicit_q else None,
            "q2FinancialTarget": q2_fin if has_explicit_q else None,
            "q3FinancialTarget": q3_fin if has_explicit_q else None,
            "q4FinancialTarget": q4_fin if has_explicit_q else None,
            "procurementMethod": method_guess,
            "quarterFocus": q_focus,
            "freezeRiskFlag": freeze_risk_preview,
        })

    if not parsed_items:
        warnings.append("स्तम्भ म्याप भए पनि वैध बजेट/कार्यक्रम हरफहरू फेला परेनन्। कृपया रकम एकाइ र स्तम्भ जाँच गर्नुहोस्।")

    return {
        "fileName": filename,
        "detectedFormat": fmt,
        "detectedFiscalYear": detected_fy,
        "totalRawRows": len(rows),
        "looksLikeNonBudget": False,
        "detectedBannerText": " | ".join(banners),
        "warnings": warnings,
        "headerRowIndex": header_idx,
        "columns": columns,
        "suggestedMapping": mapping,
        "parsedItems": parsed_items[:2000],
    }


def commit_red_book_rows_to_db(
    db: Session,
    tenant_id: str,
    allowed_tenant_ids: Optional[List[str]],
    fiscal_year: str,
    rows: List[Dict[str, Any]],
    quarter_split_mode: str = "balanced",
    sync_red_book: bool = True,
    default_contract_bs: str = "२०८३-०८-२५",
    sync_works_to_projects: bool = True,
) -> Dict[str, Any]:
    """Delegates to the unified Single Budget SSOT Cascade Pipeline (`core/budget_cascade.py`)."""
    ctx = TenantContext(tenant_id=tenant_id, aliases=allowed_tenant_ids or [tenant_id])
    return run_budget_book_cascade(
        db=db,
        ctx=ctx,
        fiscal_year=fiscal_year,
        rows=rows,
        quarter_split_mode=quarter_split_mode,
        sync_red_book=sync_red_book,
        sync_works_to_projects=sync_works_to_projects,
        default_contract_bs=default_contract_bs,
    )


@router.post("/parse-budget-excel")
async def parse_red_book_excel(
    file: UploadFile = File(...),
    amountUnit: str = Form("npr"),
    columnMapJson: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    """
    Parses .xls (BIFF or HTML table), .xlsx, or .csv Red Book/SuTRA budget exports,
    detects 2-row merged headers, Q1..Q4 splits, cost centers & suggests branch mappings
    strictly against the tenant's official `/app/admin?tab=branches` directory.
    """
    raw = await file.read()
    if len(raw) > 6 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="फाइल साइज ६ MB भन्दा कम हुनुपर्छ।")
    fname = file.filename or "upload.xls"
    if not fname.lower().endswith((".xls", ".xlsx", ".xlsm", ".csv", ".htm", ".html")):
        raise HTTPException(status_code=400, detail="कृपया .xls, .xlsx वा .csv फाइल मात्र छान्नुहोस्।")

    custom_map = None
    if columnMapJson:
        try:
            parsed_map = json.loads(columnMapJson)
            if isinstance(parsed_map, dict):
                custom_map = parsed_map
        except Exception as exc:
            logger.warning("Ignoring invalid columnMapJson in red-book import: %s", exc)

    try:
        parsed = parse_red_book_spreadsheet_bytes(raw, fname, amount_unit=amountUnit, custom_column_map=custom_map)
        official_branches = get_official_branches(db, ctx, include_inactive=False)
        if official_branches and parsed.get("parsedItems"):
            for row in parsed["parsedItems"]:
                br = resolve_official_branch(
                    db,
                    ctx,
                    raw_name=row.get("branchName"),
                    sector=row.get("sector"),
                    sub_sector=row.get("subSector"),
                    title=row.get("programTitle"),
                    cost_center=row.get("costCenter"),
                    branches=official_branches,
                    fallback_default=True,
                )
                if br:
                    row["branchName"] = br.name
                    row["branchId"] = br.id
        return parsed
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"फाइल पढ्न सकिएन: {exc}")


@router.post("/import-budget-rows", status_code=201)
def import_parsed_red_book_action_plans(
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    """Commits verified/edited rows from the Red Book Excel Preview into PostgreSQL."""
    fy = str(payload.get("fiscalYear") or _active_fy(db, ctx)).strip()
    split_mode = str(payload.get("quarterSplitMode") or "balanced").lower()
    sync_red_book = bool(payload.get("syncRedBook", True))
    sync_works_to_projects = bool(payload.get("syncWorksToProjects", True))
    default_contract_bs = payload.get("defaultContractDateBs") or "२०८३-०८-२५"
    rows = payload.get("rows") or []
    if not isinstance(rows, list) or not rows:
        raise HTTPException(status_code=400, detail="इम्पोर्ट गर्न कम्तीमा एक कार्यक्रम हरफ आवश्यक छ।")

    return run_budget_book_cascade(
        db=db,
        ctx=ctx,
        fiscal_year=fy,
        rows=rows,
        quarter_split_mode=split_mode,
        sync_red_book=sync_red_book,
        sync_works_to_projects=sync_works_to_projects,
        default_contract_bs=default_contract_bs,
    )


# ---------------------------------------------------------------------------
# 4-Quarter Branch Progress Reports (Q1-Q4) & RTI Act 2064 Section 5
# Proactive Disclosure (स्वतः प्रकाशन) Compilation & Publication System
# ---------------------------------------------------------------------------

def _normalize_quarter(raw_quarter: Optional[str]) -> str:
    q = str(raw_quarter or "Q1").strip().upper()
    if q not in NEPAL_FISCAL_QUARTERS:
        raise HTTPException(
            status_code=400,
            detail="अमान्य त्रैमासिक अवधि। कृपया Q1, Q2, Q3 वा Q4 चयन गर्नुहोस्।",
        )
    return q


def _to_nepali_digits(val: Any) -> str:
    return str(val).translate(str.maketrans("0123456789", "०१२३४५६७८९"))


def _fmt_npr_np(amount: float) -> str:
    v = float(amount or 0)
    if v >= 10_000_000:
        return f"रु. {_to_nepali_digits(f'{v / 10_000_000:.2f}')} करोड"
    if v >= 100_000:
        return f"रु. {_to_nepali_digits(f'{v / 100_000:.2f}')} लाख"
    return f"रु. {_to_nepali_digits(f'{int(round(v)):,}')}"


def _detect_unit_type(branch_name: str, resolved_br: Optional[Branch] = None) -> str:
    if resolved_br and getattr(resolved_br, "type", None) == "ward":
        return "ward"
    name = (branch_name or "").strip()
    low = name.lower()
    if "वडा" in name or "ward" in low:
        return "ward"
    if any(tok in name for tok in ("स्वास्थ्य", "अस्पताल", "आयुर्वेद", "चिकित्स")) or "health" in low:
        return "health"
    if any(tok in name for tok in ("पशु", "भेटेरिनरी", "मत्स्य")) or any(tok in low for tok in ("livestock", "vet")):
        return "livestock"
    if any(tok in name for tok in ("कृषि", "बागवानी", "खाद्य")) or "agri" in low:
        return "agriculture"
    if any(tok in name for tok in ("शिक्षा", "युवा", "खेलकुद", "विद्यालय")) or "educat" in low:
        return "education"
    if any(tok in name for tok in ("पूर्वाधार", "प्राविधिक", "खानेपानी", "सिँचाइ", "सिचाई", "भवन", "सडक", "विपद्", "वातावरण")) or any(tok in low for tok in ("infra", "engineer", "disaster")):
        return "infrastructure"
    if any(tok in name for tok in ("सामाजिक", "महिला", "बालबालिका", "रोजगार", "सहकारी", "पर्यटन", "पञ्जीकरण")) or any(tok in low for tok in ("social", "women", "employment", "tourism")):
        return "social"
    return "branch"


def _extract_ward_num(branch_name: str, resolved_br: Optional[Branch] = None) -> int:
    if resolved_br and getattr(resolved_br, "ward_number", None):
        return int(resolved_br.ward_number)
    norm = (branch_name or "").translate(_NEP_TO_ENG)
    m = re.search(r"(?:वडा(?:\s*नं\.?)?|ward(?:\s*no\.?)?)\s*[-:.]?\s*(\d+)", norm, flags=re.IGNORECASE)
    return int(m.group(1)) if m else 0


def _stage_to_status(stage: str, progress: float) -> str:
    st = (stage or "not_started").strip().lower()
    if st == "completed" or progress >= 100:
        return "completed"
    if st in ("estimate_design", "procurement_contract", "ongoing", "in_progress", "stalled"):
        return "in_progress"
    return "planned"


def _sync_program_updates_to_action_plans(
    db: Session,
    ctx: TenantContext,
    raw_updates: List[Dict[str, Any]],
) -> Tuple[List[Dict[str, Any]], float, float, int]:
    """Validates program update rows and syncs live stage/expenditure/progress back onto ActionPlanItem."""
    if not raw_updates:
        return [], 0.0, 0.0, 0

    plan_ids = [str(row.get("actionPlanId") or "").strip() for row in raw_updates if row.get("actionPlanId")]
    plan_map: Dict[str, ActionPlanItem] = {}
    if plan_ids:
        matched = (
            ctx.filter_query(db.query(ActionPlanItem), ActionPlanItem)
            .filter(ActionPlanItem.id.in_(plan_ids))
            .all()
        )
        plan_map = {str(p.id): p for p in matched}

    clean_rows: List[Dict[str, Any]] = []
    total_exp = 0.0
    prog_vals: List[float] = []
    completed_or_active_qty = 0
    now = datetime.utcnow()

    for row in raw_updates:
        ap_id = str(row.get("actionPlanId") or "").strip()
        stage = str(row.get("implementationStage") or "not_started").strip()
        exp = max(0.0, _safe_float(row.get("expenditureNpr")))
        prog = min(100.0, max(0.0, _safe_float(row.get("physicalProgressPercent"))))
        if stage == "completed" and prog < 100.0:
            prog = 100.0
        note = str(row.get("remarks") or "").strip()

        ap = plan_map.get(ap_id)
        if ap:
            ap.implementation_stage = stage
            ap.actual_expenditure_npr = round(exp, 2)
            ap.physical_progress_percent = round(prog, 1)
            if note:
                ap.last_progress_note = note
            ap.status = _stage_to_status(stage, prog)
            ap.updated_at = now

        total_exp += exp
        prog_vals.append(prog)
        if stage == "completed" or prog >= 100:
            completed_or_active_qty += 1

        clean_rows.append({
            "actionPlanId": ap_id,
            "subHeadNo": str(row.get("subHeadNo") or (ap.sub_head_no if ap else "") or ""),
            "programTitle": str(row.get("programTitle") or (ap.program_title if ap else "") or ""),
            "sector": str(row.get("sector") or (ap.sector if ap else "") or ""),
            "wardNumber": int(row.get("wardNumber") or (ap.ward_number if ap else 0) or 0),
            "annualBudgetNpr": _safe_float(row.get("annualBudgetNpr") or (ap.annual_budget_npr if ap else 0)),
            "quarterTargetNpr": _safe_float(row.get("quarterTargetNpr") or 0),
            "implementationStage": stage,
            "expenditureNpr": round(exp, 2),
            "physicalProgressPercent": round(prog, 1),
            "remarks": note,
        })

    avg_prog = round(sum(prog_vals) / len(prog_vals), 1) if prog_vals else 0.0
    return clean_rows, round(total_exp, 2), avg_prog, completed_or_active_qty


def _build_unit_indicator_prefill(
    db: Session,
    ctx: TenantContext,
    unit_type: str,
    ward_number: int,
) -> Dict[str, Any]:
    """Queries live municipal records to prefill practical unit-specific service indicators."""
    if unit_type == "ward":
        rec_count = 0
        vital_count = 0
        revenue_total = 0.0
        ss_count = 0
        try:
            from models.e_service import IssuedCertificate
            q = ctx.filter_query(db.query(IssuedCertificate), IssuedCertificate)
            if ward_number > 0 and hasattr(IssuedCertificate, "ward_number"):
                q = q.filter(IssuedCertificate.ward_number == ward_number)
            rec_count = q.count()
        except Exception:
            pass
        try:
            from models.vital_registration import VitalRegistration
            vq = ctx.filter_query(db.query(VitalRegistration), VitalRegistration)
            if ward_number > 0 and hasattr(VitalRegistration, "ward_number"):
                vq = vq.filter(VitalRegistration.ward_number == ward_number)
            vital_count = vq.count()
        except Exception:
            pass
        try:
            from models.social_security import SocialSecurityBeneficiary
            sq = ctx.filter_query(db.query(SocialSecurityBeneficiary), SocialSecurityBeneficiary)
            if ward_number > 0 and hasattr(SocialSecurityBeneficiary, "ward_number"):
                sq = sq.filter(SocialSecurityBeneficiary.ward_number == ward_number)
            ss_count = sq.count()
        except Exception:
            pass
        try:
            from models.revenue import RevenueRecord
            rq = ctx.filter_query(db.query(RevenueRecord), RevenueRecord)
            if ward_number > 0 and hasattr(RevenueRecord, "ward_number"):
                rq = rq.filter(RevenueRecord.ward_number == ward_number)
            revenue_total = sum(_safe_float(getattr(r, "amount", 0)) for r in rq.limit(500).all())
        except Exception:
            pass
        return {
            "recommendationsCount": rec_count,
            "vitalRegistrationsCount": vital_count,
            "socialSecurityRenewalsCount": ss_count,
            "wardRevenueNpr": round(revenue_total, 2),
            "disputesResolvedCount": 0,
            "wardMeetingsCount": 0,
        }

    if unit_type == "health":
        opd_count = 0
        try:
            from models.health import PatientRecord
            pq = ctx.filter_query(db.query(PatientRecord), PatientRecord)
            opd_count = pq.count()
        except Exception:
            pass
        return {
            "opdPatientsCount": opd_count,
            "safeDeliveriesCount": 0,
            "ancCheckupsCount": 0,
            "immunizationCoveragePercent": 95,
            "essentialMedicinesPercent": 98,
            "healthAwarenessCampsCount": 0,
        }

    if unit_type == "livestock":
        vet_count = 0
        try:
            from models.livestock import LivestockProgram
            vet_count = ctx.filter_query(db.query(LivestockProgram), LivestockProgram).count()
        except Exception:
            pass
        return {
            "animalTreatmentCount": 0,
            "artificialInseminationCount": 0,
            "vaccinationDosesCount": 0,
            "livestockInsuranceFarmsCount": vet_count,
            "shedImprovementGrantsCount": 0,
            "beneficiaryFarmersCount": 0,
        }

    if unit_type == "agriculture":
        agri_count = 0
        try:
            from models.agriculture import AgricultureProgram
            agri_count = ctx.filter_query(db.query(AgricultureProgram), AgricultureProgram).count()
        except Exception:
            pass
        return {
            "seedSaplingDistributedQty": 0,
            "irrigationTunnelSupportCount": 0,
            "soilCropClinicCount": 0,
            "farmersTrainingDemoCount": agri_count,
            "agriGroupGrantsCount": 0,
            "beneficiaryFarmersCount": 0,
        }

    if unit_type == "education":
        schools_count = 0
        try:
            from models.education import School
            schools_count = ctx.filter_query(db.query(School), School).filter(School.deleted_at.is_(None)).count()
        except Exception:
            pass
        return {
            "schoolMonitoringsCount": schools_count,
            "teacherTrainingsCount": 0,
            "scholarshipStudentsCount": 0,
            "iemisUpdatedSchoolsCount": schools_count,
            "sportsYouthEventsCount": 0,
            "beneficiaryStudentsCount": 0,
        }

    if unit_type == "infrastructure":
        proj_count = 0
        try:
            from models.project import Project
            proj_count = ctx.filter_query(db.query(Project), Project).filter(Project.deleted_at.is_(None)).count()
        except Exception:
            pass
        return {
            "estimatesPreparedCount": 0,
            "contractsAgreementsCount": proj_count,
            "roadUpgradedKm": 0,
            "waterBuildingProgressCount": 0,
            "qualityFieldInspectionsCount": 0,
            "beneficiaryHouseholdsCount": 0,
        }

    if unit_type == "social":
        return {
            "skillEmpowermentTrainingsCount": 0,
            "targetedSupportBeneficiaries": 0,
            "counselingProtectionCases": 0,
            "idCardsSocialSecurityCount": 0,
            "cooperativesGroupsMobilized": 0,
            "directBeneficiariesCount": 0,
        }

    return {
        "contractsSignedCount": 0,
        "usersCommitteesFormedCount": 0,
        "fieldMonitoringsCount": 0,
        "publicHearingsCount": 0,
        "trainingsCampsCount": 0,
        "beneficiariesServedCount": 0,
    }


def _build_branch_program_items(
    db: Session,
    ctx: TenantContext,
    fiscal_year: str,
    branch_name: str,
    quarter: Optional[str] = None,
) -> Tuple[Optional[Branch], str, int, List[Dict[str, Any]]]:
    q_code = _normalize_quarter(quarter) if quarter else "Q1"
    resolved = resolve_official_branch(db, ctx, raw_name=branch_name, fallback_default=False)
    canon_name = resolved.name if resolved else branch_name.strip()
    unit_type = _detect_unit_type(canon_name, resolved)
    ward_num = _extract_ward_num(canon_name, resolved)
    names_to_match = list({branch_name.strip(), canon_name})

    base_q = ctx.filter_query(db.query(ActionPlanItem), ActionPlanItem).filter(
        ActionPlanItem.fiscal_year == fiscal_year
    )
    if unit_type == "ward" and ward_num > 0:
        plans = (
            base_q.filter(
                or_(
                    ActionPlanItem.branch_name.in_(names_to_match),
                    ActionPlanItem.ward_number == ward_num,
                )
            )
            .order_by(ActionPlanItem.sort_order.asc(), ActionPlanItem.created_at.asc())
            .all()
        )
    else:
        plans = (
            base_q.filter(ActionPlanItem.branch_name.in_(names_to_match))
            .order_by(ActionPlanItem.sort_order.asc(), ActionPlanItem.created_at.asc())
            .all()
        )

    ap_to_proj = get_action_plan_to_project_map(db, ctx)
    program_items: List[Dict[str, Any]] = []
    for p in plans:
        if getattr(p, "is_heading", False):
            continue
        if q_code == "Q1":
            q_target = _safe_float(p.q1_financial_target)
        elif q_code == "Q2":
            q_target = _safe_float(p.q2_financial_target)
        elif q_code == "Q3":
            q_target = _safe_float(p.q3_financial_target)
        else:
            q_target = _safe_float(p.q4_financial_target)

        linked_proj = ap_to_proj.get(str(p.id))
        exp = _safe_float(getattr(p, "actual_expenditure_npr", 0))
        prog = _safe_float(getattr(p, "physical_progress_percent", 0))
        stage = getattr(p, "implementation_stage", None) or ""
        if linked_proj:
            if exp <= 0 and getattr(linked_proj, "paid_amount", None):
                exp = _safe_float(linked_proj.paid_amount)
            if prog <= 0 and getattr(linked_proj, "progress_percentage", None):
                prog = _safe_float(linked_proj.progress_percentage)

        if not stage:
            st_raw = str(p.status or "planned").lower()
            if st_raw == "completed" or prog >= 100:
                stage = "completed"
            elif st_raw in ("in_progress", "ongoing") or prog > 0:
                stage = "ongoing"
            elif p.pushed_procurement_id:
                stage = "procurement_contract"
            else:
                stage = "not_started"

        program_items.append({
            "actionPlanId": str(p.id),
            "subHeadNo": p.sub_head_no or "",
            "programTitle": p.program_title or "",
            "sector": p.sector or "",
            "wardNumber": int(p.ward_number or 0),
            "measurableUnit": p.measurable_unit or "वटा",
            "annualPhysicalTarget": _safe_float(p.annual_physical_target),
            "annualBudgetNpr": round(_safe_float(p.annual_budget_npr), 2),
            "quarterTargetNpr": round(q_target, 2),
            "implementationStage": stage,
            "expenditureNpr": round(exp, 2),
            "physicalProgressPercent": round(prog, 1),
            "remarks": getattr(p, "last_progress_note", None) or p.remarks or "",
        })

    return resolved, unit_type, ward_num, program_items


@router.get("/branch-programs/prefill")
def prefill_branch_programs(
    fiscalYear: Optional[str] = Query(None),
    branchName: str = Query(...),
    quarter: Optional[str] = Query(None),
    monthNepali: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    fy = fiscalYear if (fiscalYear and fiscalYear != "all") else _active_fy(db, ctx)
    q_code = _normalize_quarter(quarter or (_month_to_quarter(monthNepali) if monthNepali else "Q1"))
    resolved, unit_type, ward_num, program_items = _build_branch_program_items(
        db, ctx, fy, branchName, q_code
    )
    unit_indicators = _build_unit_indicator_prefill(db, ctx, unit_type, ward_num)

    total_annual = sum(x["annualBudgetNpr"] for x in program_items)
    total_q_target = sum(x["quarterTargetNpr"] for x in program_items)
    total_exp = sum(x["expenditureNpr"] for x in program_items)
    prog_list = [x["physicalProgressPercent"] for x in program_items]
    avg_prog = round(sum(prog_list) / len(prog_list), 1) if prog_list else 0.0

    stage_counts = {
        "completed": sum(1 for x in program_items if x["implementationStage"] == "completed"),
        "ongoing": sum(1 for x in program_items if x["implementationStage"] == "ongoing"),
        "procurement_contract": sum(1 for x in program_items if x["implementationStage"] == "procurement_contract"),
        "estimate_design": sum(1 for x in program_items if x["implementationStage"] == "estimate_design"),
        "not_started": sum(1 for x in program_items if x["implementationStage"] == "not_started"),
        "stalled": sum(1 for x in program_items if x["implementationStage"] == "stalled"),
    }

    return {
        "fiscalYear": fy,
        "quarter": q_code,
        "branchName": resolved.name if resolved else branchName.strip(),
        "branchHeadName": (getattr(resolved, "head_employee_name", None) or "") if resolved else "",
        "unitType": unit_type,
        "wardNumber": ward_num,
        "programItems": program_items,
        "unitIndicators": unit_indicators,
        "totals": {
            "programCount": len(program_items),
            "annualBudgetNpr": round(total_annual, 2),
            "quarterTargetNpr": round(total_q_target, 2),
            "expenditureNpr": round(total_exp, 2),
            "avgPhysicalProgressPercent": avg_prog,
            "stageCounts": stage_counts,
        },
    }


def _build_branch_quarter_prefill(
    db: Session,
    ctx: TenantContext,
    fiscal_year: str,
    quarter: str,
    branch_name: str,
) -> Dict[str, Any]:
    q_code = _normalize_quarter(quarter)
    q_meta = NEPAL_FISCAL_QUARTERS[q_code]
    resolved, unit_type, ward_num, program_items = _build_branch_program_items(
        db, ctx, fiscal_year, branch_name, q_code
    )
    canon_name = resolved.name if resolved else branch_name.strip()

    names_to_match = list({branch_name.strip(), canon_name})
    plans = (
        ctx.filter_query(db.query(ActionPlanItem), ActionPlanItem)
        .filter(
            ActionPlanItem.fiscal_year == fiscal_year,
            ActionPlanItem.branch_name.in_(names_to_match),
        )
        .all()
    )
    monthly_reps = (
        ctx.filter_query(db.query(BranchMonthlyProgressReport), BranchMonthlyProgressReport)
        .filter(
            BranchMonthlyProgressReport.fiscal_year == fiscal_year,
            BranchMonthlyProgressReport.quarter == q_code,
            BranchMonthlyProgressReport.branch_name.in_(names_to_match),
        )
        .all()
    )

    alloc = sum(x["quarterTargetNpr"] for x in program_items)
    if alloc <= 0 and program_items:
        alloc = sum(x["annualBudgetNpr"] for x in program_items)

    completed_cnt = sum(1 for x in program_items if x["implementationStage"] == "completed")
    ongoing_cnt = sum(
        1 for x in program_items
        if x["implementationStage"] in ("ongoing", "procurement_contract", "estimate_design")
    )
    plan_titles = [x["programTitle"] for x in program_items if x["programTitle"]][:6]
    proc_titles = [
        p.program_title.strip()
        for p in plans
        if not getattr(p, "is_heading", False)
        and (p.pushed_procurement_id or str(p.procurement_inclusion or "").lower() == "included")
        and p.program_title
    ][:5]

    exp_from_monthly = sum(_safe_float(r.monthly_expenditure_npr) for r in monthly_reps)
    exp_from_programs = sum(x["expenditureNpr"] for x in program_items)
    exp = exp_from_programs if exp_from_programs > 0 else exp_from_monthly

    prog_vals = [x["physicalProgressPercent"] for x in program_items if x["physicalProgressPercent"] > 0]
    if not prog_vals:
        prog_vals = [_safe_float(r.physical_progress_percent) for r in monthly_reps if _safe_float(r.physical_progress_percent) > 0]
    avg_prog = round(sum(prog_vals) / len(prog_vals), 1) if prog_vals else 0.0

    challenges = [r.challenges_faced.strip() for r in monthly_reps if (r.challenges_faced or "").strip()]
    next_plans = [r.next_month_plan.strip() for r in monthly_reps if (r.next_month_plan or "").strip()]

    major_summary = ""
    if plan_titles:
        major_summary = (
            f"{q_meta['titleNp']} ({q_meta['monthsNp']}) अवधिमा सञ्चालन भएका मुख्य कार्यक्रम/क्रियाकलापहरू: "
            + "। ".join(plan_titles[:5])
            + "।"
        )

    proc_summary = ""
    if proc_titles:
        proc_summary = "खरिद तथा सम्झौता प्रक्रियामा रहेका प्रमुख कार्यक्रमहरू: " + ", ".join(proc_titles) + "।"

    unit_indicators = _build_unit_indicator_prefill(db, ctx, unit_type, ward_num)

    return {
        "fiscalYear": fiscal_year,
        "quarter": q_code,
        "periodLabelNp": q_meta["labelNp"],
        "branchId": resolved.id if resolved else None,
        "branchName": canon_name,
        "branchHeadName": (getattr(resolved, "head_employee_name", None) or "") if resolved else "",
        "unitType": unit_type,
        "wardNumber": ward_num,
        "allocatedBudgetNpr": round(alloc, 2),
        "expenditureNpr": round(exp, 2),
        "physicalProgressPercent": avg_prog,
        "completedProgramsCount": completed_cnt,
        "ongoingProgramsCount": ongoing_cnt or len(program_items),
        "monthlyReportsCount": len(monthly_reps),
        "majorActivitiesSummary": major_summary,
        "procurementContractsSummary": proc_summary,
        "challengesFaced": " | ".join(dict.fromkeys(challenges))[:800],
        "nextQuarterPlan": " | ".join(dict.fromkeys(next_plans))[:800],
        "programItems": program_items,
        "unitIndicators": unit_indicators,
    }


@router.get("/quarterly-branch-reports/prefill")
def prefill_branch_quarterly_report(
    fiscalYear: Optional[str] = Query(None),
    quarter: str = Query("Q1"),
    branchName: str = Query(...),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    fy = fiscalYear if (fiscalYear and fiscalYear != "all") else _active_fy(db, ctx)
    return _build_branch_quarter_prefill(db, ctx, fy, quarter, branchName)


@router.get("/quarterly-branch-reports")
def list_branch_quarterly_reports(
    fiscalYear: Optional[str] = Query(None),
    quarter: Optional[str] = Query(None),
    branchName: Optional[str] = Query(None),
    reviewStatus: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: Any = Depends(require_staff_access),
):
    fy = fiscalYear if (fiscalYear and fiscalYear != "all") else _active_fy(db, ctx)
    access = _get_user_progress_access(db, ctx, current_user)

    published_quarters = {
        r.quarter
        for r in ctx.filter_query(db.query(ProactiveDisclosureReport), ProactiveDisclosureReport)
        .filter(
            ProactiveDisclosureReport.fiscal_year == fy,
            ProactiveDisclosureReport.publish_status == "published",
        )
        .all()
    }

    base_q = ctx.filter_query(db.query(BranchQuarterlyProgressReport), BranchQuarterlyProgressReport).filter(
        BranchQuarterlyProgressReport.fiscal_year == fy
    )
    raw_fy_rows = base_q.order_by(BranchQuarterlyProgressReport.updated_at.desc()).all()
    all_fy_rows = [
        r for r in raw_fy_rows
        if _can_view_report_row(r, access, status_attr="review_status", published_quarters=published_quarters)
    ]

    filtered = all_fy_rows
    if quarter and quarter != "all":
        q_code = _normalize_quarter(quarter)
        filtered = [r for r in filtered if r.quarter == q_code]
    if branchName and branchName != "all":
        resolved_br = resolve_official_branch(db, ctx, raw_name=branchName, fallback_default=False)
        match_names = {branchName}
        if resolved_br:
            match_names.add(resolved_br.name)
        filtered = [r for r in filtered if r.branch_name in match_names]
    if reviewStatus and reviewStatus != "all":
        filtered = [r for r in filtered if (r.review_status or "draft") == reviewStatus]

    official_branches = get_official_branches(db, ctx, include_inactive=False)
    official_names = [b.name for b in official_branches] if official_branches else list(DEFAULT_MUNICIPAL_BRANCHES)
    total_branches = len(official_names)

    # Quarter-by-quarter completion tracker for Q1..Q4
    quarter_tracker = []
    for q_code in ("Q1", "Q2", "Q3", "Q4"):
        q_meta = NEPAL_FISCAL_QUARTERS[q_code]
        q_rows = [r for r in all_fy_rows if r.quarter == q_code]
        submitted_branches = {r.branch_name for r in q_rows if r.review_status in ("submitted", "approved")}
        approved_branches = {r.branch_name for r in q_rows if r.review_status == "approved"}
        draft_branches = {r.branch_name for r in q_rows if r.review_status in ("draft", "revision_requested")}
        missing_branches = [b for b in official_names if b not in submitted_branches and b not in draft_branches]
        quarter_tracker.append(
            {
                **q_meta,
                "totalBranches": total_branches,
                "totalReports": len(q_rows),
                "submittedCount": len(submitted_branches),
                "approvedCount": len(approved_branches),
                "draftCount": len(draft_branches),
                "missingBranches": missing_branches,
                "totalExpenditureNpr": round(sum(_safe_float(r.expenditure_npr) for r in q_rows), 2),
                "totalBeneficiaries": sum(int(r.beneficiaries_count or 0) for r in q_rows),
            }
        )

    return {
        "fiscalYear": fy,
        "quartersMeta": list(NEPAL_FISCAL_QUARTERS.values()),
        "officialBranches": official_names,
        "quarterTracker": quarter_tracker,
        "accessProfile": access,
        "publishedQuarters": sorted(published_quarters),
        "items": [r.to_dict() for r in filtered],
        "summary": {
            "totalReports": len(filtered),
            "approvedCount": sum(1 for r in filtered if r.review_status == "approved"),
            "submittedCount": sum(1 for r in filtered if r.review_status == "submitted"),
            "draftCount": sum(1 for r in filtered if r.review_status == "draft"),
            "revisionRequestedCount": sum(1 for r in filtered if r.review_status == "revision_requested"),
        },
    }


@router.post("/quarterly-branch-reports", status_code=201)
def create_or_upsert_branch_quarterly_report(
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: Any = Depends(require_staff_access),
):
    fy = str(payload.get("fiscalYear") or _active_fy(db, ctx)).strip()
    q_code = _normalize_quarter(payload.get("quarter"))
    q_meta = NEPAL_FISCAL_QUARTERS[q_code]

    official_br = resolve_official_branch(
        db,
        ctx,
        raw_name=payload.get("branchName"),
        branch_id=payload.get("branchId"),
        fallback_default=True,
    )
    branch_name = (
        official_br.name
        if official_br
        else str(payload.get("branchName") or DEFAULT_MUNICIPAL_BRANCHES[0]).strip()
    )
    branch_id = official_br.id if official_br else payload.get("branchId")

    # Upsert: one official quarterly report per (tenant, fiscal_year, quarter, branch_name)
    existing = (
        ctx.filter_query(db.query(BranchQuarterlyProgressReport), BranchQuarterlyProgressReport)
        .filter(
            BranchQuarterlyProgressReport.fiscal_year == fy,
            BranchQuarterlyProgressReport.quarter == q_code,
            BranchQuarterlyProgressReport.branch_name == branch_name,
        )
        .first()
    )

    now = datetime.utcnow()
    submit_now = bool(payload.get("submitImmediately", False))
    user_id = str(getattr(current_user, "id", "") or "")
    user_name = str(getattr(current_user, "full_name", None) or getattr(current_user, "email", "शाखा प्रतिनिधि"))

    if existing:
        rep = existing
    else:
        rep = BranchQuarterlyProgressReport(
            id=str(uuid.uuid4()),
            tenant_id=ctx.write_tenant_id,
            branch_id=branch_id,
            branch_name=branch_name,
            fiscal_year=fy,
            quarter=q_code,
            created_at=now,
        )
        db.add(rep)

    raw_updates = payload.get("programUpdates") if isinstance(payload.get("programUpdates"), list) else []
    raw_indicators = payload.get("unitIndicators") if isinstance(payload.get("unitIndicators"), dict) else {}
    resolved_unit_type = str(
        payload.get("unitType") or _detect_unit_type(branch_name, official_br)
    ).strip() or "branch"
    clean_updates, synced_exp, synced_avg_prog, synced_completed = _sync_program_updates_to_action_plans(
        db, ctx, raw_updates
    )

    rep.branch_id = branch_id
    rep.period_label_np = q_meta["labelNp"]
    rep.major_activities_summary = str(payload.get("majorActivitiesSummary") or "").strip()
    rep.services_delivered_summary = str(payload.get("servicesDeliveredSummary") or "").strip()
    rep.beneficiaries_count = _safe_int(payload.get("beneficiariesCount"))
    rep.allocated_budget_npr = _safe_float(payload.get("allocatedBudgetNpr"))
    rep.expenditure_npr = _safe_float(payload.get("expenditureNpr")) or synced_exp
    rep.physical_progress_percent = min(100.0, max(0.0, _safe_float(payload.get("physicalProgressPercent")) or synced_avg_prog))
    rep.completed_programs_count = _safe_int(payload.get("completedProgramsCount")) or synced_completed
    rep.ongoing_programs_count = _safe_int(payload.get("ongoingProgramsCount"))
    rep.procurement_contracts_summary = str(payload.get("procurementContractsSummary") or "").strip()
    rep.decisions_and_policies_summary = str(payload.get("decisionsAndPoliciesSummary") or "").strip()
    rep.challenges_faced = str(payload.get("challengesFaced") or "").strip()
    rep.next_quarter_plan = str(payload.get("nextQuarterPlan") or "").strip()
    rep.branch_head_name = str(
        payload.get("branchHeadName")
        or (getattr(official_br, "head_employee_name", None) if official_br else "")
        or ""
    ).strip()
    rep.include_in_proactive_disclosure = bool(payload.get("includeInProactiveDisclosure", True))
    rep.unit_type = resolved_unit_type
    rep.program_updates_json = clean_updates
    rep.unit_indicators_json = raw_indicators
    rep.submitted_by_user_id = user_id
    rep.submitted_by_name = user_name
    rep.updated_at = now

    if submit_now:
        rep.submitted_at = now
        if rep.review_status != "approved":
            rep.review_status = "submitted"
    elif not existing:
        rep.review_status = "draft"

    db.commit()
    db.refresh(rep)
    return rep.to_dict()


@router.put("/quarterly-branch-reports/{report_id}")
def update_branch_quarterly_report(
    report_id: str,
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: Any = Depends(require_staff_access),
):
    rep = (
        ctx.filter_query(db.query(BranchQuarterlyProgressReport), BranchQuarterlyProgressReport)
        .filter(BranchQuarterlyProgressReport.id == report_id)
        .first()
    )
    if not rep:
        raise HTTPException(status_code=404, detail="त्रैमासिक शाखा प्रगति प्रतिवेदन फेला परेन")

    access = _get_user_progress_access(db, ctx, current_user)
    is_owner = (access["userId"] and str(rep.submitted_by_user_id or "") == access["userId"]) or (
        rep.branch_name in access["ownBranches"]
    )
    if not access["isOversightViewer"] and not is_owner:
        raise HTTPException(status_code=403, detail="तपाईंलाई अन्य शाखाको त्रैमासिक प्रतिवेदन सम्पादन गर्न अनुमति छैन।")
    if rep.review_status == "approved" and not access["isCaoOrAdmin"]:
        raise HTTPException(status_code=403, detail="CAO बाट स्वीकृत भइसकेको प्रतिवेदन सम्पादन गर्न सकिँदैन।")

    field_map = {
        "majorActivitiesSummary": ("major_activities_summary", str),
        "servicesDeliveredSummary": ("services_delivered_summary", str),
        "beneficiariesCount": ("beneficiaries_count", _safe_int),
        "allocatedBudgetNpr": ("allocated_budget_npr", _safe_float),
        "expenditureNpr": ("expenditure_npr", _safe_float),
        "physicalProgressPercent": ("physical_progress_percent", lambda v: min(100.0, max(0.0, _safe_float(v)))),
        "completedProgramsCount": ("completed_programs_count", _safe_int),
        "ongoingProgramsCount": ("ongoing_programs_count", _safe_int),
        "procurementContractsSummary": ("procurement_contracts_summary", str),
        "decisionsAndPoliciesSummary": ("decisions_and_policies_summary", str),
        "challengesFaced": ("challenges_faced", str),
        "nextQuarterPlan": ("next_quarter_plan", str),
        "branchHeadName": ("branch_head_name", str),
        "includeInProactiveDisclosure": ("include_in_proactive_disclosure", bool),
    }
    for json_key, (col_name, caster) in field_map.items():
        if json_key in payload:
            val = payload[json_key]
            setattr(rep, col_name, caster(val or "") if caster is str else caster(val))

    if "unitType" in payload and payload["unitType"]:
        rep.unit_type = str(payload["unitType"]).strip()
    if "unitIndicators" in payload and isinstance(payload["unitIndicators"], dict):
        rep.unit_indicators_json = payload["unitIndicators"]
    if "programUpdates" in payload and isinstance(payload["programUpdates"], list):
        clean_updates, synced_exp, synced_avg_prog, synced_completed = _sync_program_updates_to_action_plans(
            db, ctx, payload["programUpdates"]
        )
        rep.program_updates_json = clean_updates
        if _safe_float(rep.expenditure_npr) <= 0 and synced_exp > 0:
            rep.expenditure_npr = synced_exp
        if _safe_float(rep.physical_progress_percent) <= 0 and synced_avg_prog > 0:
            rep.physical_progress_percent = synced_avg_prog
        if int(rep.completed_programs_count or 0) <= 0 and synced_completed > 0:
            rep.completed_programs_count = synced_completed

    if payload.get("submitImmediately"):
        rep.submitted_at = datetime.utcnow()
        if rep.review_status != "approved":
            rep.review_status = "submitted"

    rep.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(rep)
    return rep.to_dict()


@router.delete("/quarterly-branch-reports/{report_id}")
def delete_branch_quarterly_report(
    report_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: Any = Depends(require_staff_access),
):
    rep = (
        ctx.filter_query(db.query(BranchQuarterlyProgressReport), BranchQuarterlyProgressReport)
        .filter(BranchQuarterlyProgressReport.id == report_id)
        .first()
    )
    if not rep:
        raise HTTPException(status_code=404, detail="त्रैमासिक शाखा प्रगति प्रतिवेदन फेला परेन")
    access = _get_user_progress_access(db, ctx, current_user)
    is_owner = (access["userId"] and str(rep.submitted_by_user_id or "") == access["userId"]) or (
        rep.branch_name in access["ownBranches"]
    )
    if not access["isCaoOrAdmin"] and not is_owner:
        raise HTTPException(status_code=403, detail="हटाउन अनुमति छैन।")
    if rep.review_status == "approved" and not access["isCaoOrAdmin"]:
        raise HTTPException(status_code=403, detail="स्वीकृत भइसकेको प्रतिवेदन हटाउन सकिँदैन।")
    db.delete(rep)
    db.commit()
    return {"success": True, "id": report_id}


@router.post("/quarterly-branch-reports/{report_id}/submit")
def submit_branch_quarterly_report(
    report_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: Any = Depends(require_staff_access),
):
    rep = (
        ctx.filter_query(db.query(BranchQuarterlyProgressReport), BranchQuarterlyProgressReport)
        .filter(BranchQuarterlyProgressReport.id == report_id)
        .first()
    )
    if not rep:
        raise HTTPException(status_code=404, detail="त्रैमासिक शाखा प्रगति प्रतिवेदन फेला परेन")

    now = datetime.utcnow()
    rep.submitted_at = now
    rep.submitted_by_user_id = str(getattr(current_user, "id", "") or "")
    rep.submitted_by_name = str(getattr(current_user, "full_name", None) or getattr(current_user, "email", "शाखा प्रतिनिधि"))
    rep.review_status = "submitted"
    rep.updated_at = now
    db.commit()
    db.refresh(rep)
    return rep.to_dict()


@router.post("/quarterly-branch-reports/{report_id}/review")
def review_branch_quarterly_report(
    report_id: str,
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    admin_user: Any = Depends(require_admin_access),
):
    rep = (
        ctx.filter_query(db.query(BranchQuarterlyProgressReport), BranchQuarterlyProgressReport)
        .filter(BranchQuarterlyProgressReport.id == report_id)
        .first()
    )
    if not rep:
        raise HTTPException(status_code=404, detail="त्रैमासिक शाखा प्रगति प्रतिवेदन फेला परेन")

    decision = str(payload.get("decision") or "approved").lower()
    if decision not in ("approved", "revision_requested"):
        raise HTTPException(status_code=400, detail="अमान्य निर्णय (approved वा revision_requested मात्र)")

    now = datetime.utcnow()
    rep.review_status = decision
    rep.review_remarks = str(payload.get("reviewRemarks") or "").strip()
    rep.reviewed_by_name = str(getattr(admin_user, "full_name", None) or getattr(admin_user, "email", "CAO"))
    rep.reviewed_at = now
    rep.updated_at = now
    db.commit()
    db.refresh(rep)
    return rep.to_dict()


def _collect_live_proactive_disclosure_data(
    db: Session,
    ctx: TenantContext,
    fiscal_year: str,
    quarter: str,
    include_submitted: bool = True,
) -> Dict[str, Any]:
    """
    Compiles all branch quarterly reports + live municipal operational stats into a structured
    RTI Act 2064 (Section 5) 20-point Proactive Disclosure payload.
    """
    q_code = _normalize_quarter(quarter)
    q_meta = NEPAL_FISCAL_QUARTERS[q_code]
    ident = get_tenant_identity(db, ctx)
    palika_name = ident.get("name_np") or "स्थानीय तह"
    ward_count = int(ident.get("total_wards") or 0)
    settings_map = ident.get("settings") or {}

    official_branches = get_official_branches(db, ctx, include_inactive=False)
    official_names = [b.name for b in official_branches] if official_branches else list(DEFAULT_MUNICIPAL_BRANCHES)

    # 1. Collect branch quarterly reports
    statuses = ["approved", "submitted"] if include_submitted else ["approved"]
    q_reports = (
        ctx.filter_query(db.query(BranchQuarterlyProgressReport), BranchQuarterlyProgressReport)
        .filter(
            BranchQuarterlyProgressReport.fiscal_year == fiscal_year,
            BranchQuarterlyProgressReport.quarter == q_code,
            BranchQuarterlyProgressReport.review_status.in_(statuses),
        )
        .order_by(BranchQuarterlyProgressReport.branch_name.asc())
        .all()
    )
    q_reports = [r for r in q_reports if r.include_in_proactive_disclosure is not False]
    q_report_by_branch = {r.branch_name: r for r in q_reports}

    # 2. Action Plan + Monthly Progress rollup for this quarter
    plans = (
        ctx.filter_query(db.query(ActionPlanItem), ActionPlanItem)
        .filter(ActionPlanItem.fiscal_year == fiscal_year)
        .all()
    )
    monthly_reps = (
        ctx.filter_query(db.query(BranchMonthlyProgressReport), BranchMonthlyProgressReport)
        .filter(
            BranchMonthlyProgressReport.fiscal_year == fiscal_year,
            BranchMonthlyProgressReport.quarter == q_code,
        )
        .all()
    )

    plan_by_branch: Dict[str, Dict[str, Any]] = {}
    for p in plans:
        if getattr(p, "is_heading", False):
            continue
        b = plan_by_branch.setdefault(
            p.branch_name,
            {"planCount": 0, "annualBudgetNpr": 0.0, "quarterlyTargetNpr": 0.0, "procurementCount": 0},
        )
        b["planCount"] += 1
        b["annualBudgetNpr"] += _safe_float(p.annual_budget_npr)
        if q_code == "Q1":
            b["quarterlyTargetNpr"] += _safe_float(p.q1_financial_target)
        elif q_code == "Q2":
            b["quarterlyTargetNpr"] += _safe_float(p.q2_financial_target)
        elif q_code == "Q3":
            b["quarterlyTargetNpr"] += _safe_float(p.q3_financial_target)
        else:
            b["quarterlyTargetNpr"] += _safe_float(p.q4_financial_target)
        if p.pushed_procurement_id or str(p.procurement_inclusion or "").lower() == "included":
            b["procurementCount"] += 1

    monthly_by_branch: Dict[str, Dict[str, Any]] = {}
    for mr in monthly_reps:
        m = monthly_by_branch.setdefault(mr.branch_name, {"exp": 0.0, "prog": [], "count": 0})
        m["exp"] += _safe_float(mr.monthly_expenditure_npr)
        if _safe_float(mr.physical_progress_percent) > 0:
            m["prog"].append(_safe_float(mr.physical_progress_percent))
        m["count"] += 1

    # Merge branch entries from quarterly reports + active action plan/monthly data
    all_branch_names = list(dict.fromkeys([r.branch_name for r in q_reports] + list(plan_by_branch.keys())))
    compiled_branches: List[Dict[str, Any]] = []
    for bname in all_branch_names:
        qr = q_report_by_branch.get(bname)
        pb = plan_by_branch.get(bname, {})
        mb = monthly_by_branch.get(bname, {})
        if qr:
            alloc = float(qr.allocated_budget_npr or 0) or float(pb.get("quarterlyTargetNpr") or pb.get("annualBudgetNpr") or 0)
            exp = float(qr.expenditure_npr or 0) or float(mb.get("exp") or 0)
            phys = float(qr.physical_progress_percent or 0)
            compiled_branches.append(
                {
                    "reportId": qr.id,
                    "branchName": qr.branch_name,
                    "branchHeadName": qr.branch_head_name or "",
                    "reviewStatus": qr.review_status or "submitted",
                    "hasQuarterlySubmission": True,
                    "majorActivitiesSummary": qr.major_activities_summary or "",
                    "servicesDeliveredSummary": qr.services_delivered_summary or "",
                    "beneficiariesCount": int(qr.beneficiaries_count or 0),
                    "allocatedBudgetNpr": round(alloc, 2),
                    "expenditureNpr": round(exp, 2),
                    "financialProgressPercent": round((exp / alloc) * 100.0, 1) if alloc > 0 else 0.0,
                    "physicalProgressPercent": round(phys, 1),
                    "completedProgramsCount": int(qr.completed_programs_count or 0),
                    "ongoingProgramsCount": int(qr.ongoing_programs_count or pb.get("planCount") or 0),
                    "procurementContractsSummary": qr.procurement_contracts_summary or "",
                    "decisionsAndPoliciesSummary": qr.decisions_and_policies_summary or "",
                    "challengesFaced": qr.challenges_faced or "",
                    "nextQuarterPlan": qr.next_quarter_plan or "",
                }
            )
        else:
            alloc = float(pb.get("quarterlyTargetNpr") or pb.get("annualBudgetNpr") or 0)
            exp = float(mb.get("exp") or 0)
            pvals = mb.get("prog") or []
            phys = round(sum(pvals) / len(pvals), 1) if pvals else 0.0
            compiled_branches.append(
                {
                    "reportId": None,
                    "branchName": bname,
                    "branchHeadName": "",
                    "reviewStatus": "auto_rollup",
                    "hasQuarterlySubmission": False,
                    "majorActivitiesSummary": f"वार्षिक कार्ययोजना अन्तर्गत {_to_nepali_digits(pb.get('planCount', 0))} कार्यक्रम सञ्चालनमा।",
                    "servicesDeliveredSummary": "",
                    "beneficiariesCount": 0,
                    "allocatedBudgetNpr": round(alloc, 2),
                    "expenditureNpr": round(exp, 2),
                    "financialProgressPercent": round((exp / alloc) * 100.0, 1) if alloc > 0 else 0.0,
                    "physicalProgressPercent": phys,
                    "completedProgramsCount": 0,
                    "ongoingProgramsCount": int(pb.get("planCount") or 0),
                    "procurementContractsSummary": "",
                    "decisionsAndPoliciesSummary": "",
                    "challengesFaced": "",
                    "nextQuarterPlan": "",
                }
            )

    # 3. Live operational stats across municipal modules (safe queries)
    employees_count = 0
    try:
        from models.employee import Employee
        employees_count = ctx.filter_query(db.query(Employee), Employee).count()
    except Exception as exc:
        logger.warning("Failed to count employees for proactive disclosure stats: %s", exc)

    projects_count = 0
    try:
        from models.project import Project
        projects_count = ctx.filter_query(db.query(Project), Project).count()
    except Exception as exc:
        logger.warning("Failed to count projects for proactive disclosure stats: %s", exc)

    procurements_count = 0
    try:
        procurements_count = ctx.filter_query(db.query(Procurement), Procurement).count()
    except Exception as exc:
        logger.warning("Failed to count procurements for proactive disclosure stats: %s", exc)

    complaints_total = 0
    complaints_resolved = 0
    try:
        from models.complaint import Complaint
        c_rows = ctx.filter_query(db.query(Complaint), Complaint).all()
        complaints_total = len(c_rows)
        complaints_resolved = sum(1 for c in c_rows if str(getattr(c, "status", "") or "").lower() in ("resolved", "closed", "completed"))
    except Exception as exc:
        logger.warning("Failed to aggregate complaints for proactive disclosure stats: %s", exc)

    rti_requests_total = 0
    rti_requests_resolved = 0
    try:
        from models.rti import RtiRequest
        rti_rows = ctx.filter_query(db.query(RtiRequest), RtiRequest).all()
        rti_requests_total = len(rti_rows)
        rti_requests_resolved = sum(1 for r in rti_rows if str(getattr(r, "status", "") or "").lower() in ("provided", "resolved", "completed", "closed"))
    except Exception as exc:
        logger.warning("Failed to aggregate RTI requests for proactive disclosure stats: %s", exc)

    badapatra_count = 0
    try:
        from api.routers.badapatra import _load_data as _load_badapatra_data
        b_data = _load_badapatra_data() or {}
        badapatra_count = len(b_data.get("services", [])) if isinstance(b_data, dict) else 0
    except Exception as exc:
        logger.warning("Failed to count badapatra services for proactive disclosure stats: %s", exc)

    notices_count = 0
    try:
        notices_count = (
            ctx.filter_query(db.query(PublicNoticeNews), PublicNoticeNews)
            .filter(PublicNoticeNews.publish_status == "published")
            .count()
        )
    except Exception as exc:
        logger.warning("Failed to count published notices for proactive disclosure stats: %s", exc)

    total_annual_budget = sum(_safe_float(p.annual_budget_npr) for p in plans if not getattr(p, "is_heading", False))
    total_q_target = sum(float(b["allocatedBudgetNpr"]) for b in compiled_branches)
    total_q_exp = sum(float(b["expenditureNpr"]) for b in compiled_branches)
    fin_pct = round((total_q_exp / total_q_target) * 100.0, 1) if total_q_target > 0 else 0.0
    phys_vals = [float(b["physicalProgressPercent"]) for b in compiled_branches if float(b["physicalProgressPercent"]) > 0]
    avg_phys = round(sum(phys_vals) / len(phys_vals), 1) if phys_vals else 0.0
    total_beneficiaries = sum(int(b["beneficiariesCount"] or 0) for b in compiled_branches)
    submitted_branch_cnt = sum(1 for b in compiled_branches if b["hasQuarterlySubmission"])

    financial_summary = {
        "totalAnnualBudgetNpr": round(total_annual_budget, 2),
        "quarterlyTargetNpr": round(total_q_target, 2),
        "quarterlyExpenditureNpr": round(total_q_exp, 2),
        "financialProgressPercent": fin_pct,
        "avgPhysicalProgressPercent": avg_phys,
        "totalPlans": sum(1 for p in plans if not getattr(p, "is_heading", False)),
        "totalProjects": projects_count,
        "totalProcurements": procurements_count,
        "totalBeneficiaries": total_beneficiaries,
        "reportingBranchesCount": submitted_branch_cnt,
        "totalBranchesCount": len(official_names),
    }

    service_governance = {
        "totalWards": ward_count,
        "totalBranches": len(official_names),
        "totalEmployees": employees_count,
        "citizenCharterServices": badapatra_count,
        "complaintsTotal": complaints_total,
        "complaintsResolved": complaints_resolved,
        "rtiRequestsTotal": rti_requests_total,
        "rtiRequestsResolved": rti_requests_resolved,
        "publishedNoticesCount": notices_count,
    }

    info_officer_name = str(
        settings_map.get("information_officer_name")
        or settings_map.get("information_officer")
        or "सूचना अधिकारी"
    ).strip()
    info_officer_desig = str(settings_map.get("information_officer_designation") or "सूचना अधिकारी / अधिकृत").strip()
    info_officer_phone = str(settings_map.get("information_officer_phone") or ident.get("phone") or "").strip()
    info_officer_email = str(settings_map.get("information_officer_email") or ident.get("email") or "").strip()
    cao_name = str(settings_map.get("cao_name") or "प्रमुख प्रशासकीय अधिकृत").strip()

    # Auto-generate 20 statutory RTI Act 2064 Section 5 disclosure points
    branch_works_highlights = " | ".join(
        f"{b['branchName']}: {b['majorActivitiesSummary'][:120]}"
        for b in compiled_branches
        if b["hasQuarterlySubmission"] and b["majorActivitiesSummary"]
    )[:700]
    branch_decisions_highlights = " | ".join(
        f"{b['branchName']}: {b['decisionsAndPoliciesSummary'][:100]}"
        for b in compiled_branches
        if b["hasQuarterlySubmission"] and b["decisionsAndPoliciesSummary"]
    )[:500]
    branch_proc_highlights = " | ".join(
        f"{b['branchName']}: {b['procurementContractsSummary'][:100]}"
        for b in compiled_branches
        if b["hasQuarterlySubmission"] and b["procurementContractsSummary"]
    )[:500]

    disclosure_items = [
        {
            "no": 1,
            "title": "निकायको स्वरूप र प्रकृति",
            "summary": f"{palika_name} — स्थानीय सरकार सञ्चालन ऐन, २०७४ बमोजिम गठित {_to_nepali_digits(ward_count)} वडा र {_to_nepali_digits(len(official_names))} विषयगत शाखासहितको स्थानीय तह।",
            "status": "प्रकाशित",
        },
        {
            "no": 2,
            "title": "काम, कर्तव्य र अधिकार",
            "summary": "नेपालको संविधानको अनुसूची ८ र ९ तथा स्थानीय सरकार सञ्चालन ऐन, २०७४ बमोजिम एकल तथा साझा अधिकार क्षेत्रभित्रका सेवा प्रवाह, विकास निर्माण र सुशासन सम्बन्धी कार्य।",
            "status": "प्रकाशित",
        },
        {
            "no": 3,
            "title": "कर्मचारी संख्या र कार्य विवरण",
            "summary": f"हाल डिजिटल अभिलेखमा {_to_nepali_digits(employees_count)} जना कर्मचारी तथा {_to_nepali_digits(len(official_names))} विषयगत शाखा क्रियाशील छन्।",
            "status": "प्रकाशित",
        },
        {
            "no": 4,
            "title": "प्रदान गरिने सेवाको प्रकार",
            "summary": f"नागरिक बडापत्रमार्फत {_to_nepali_digits(badapatra_count)} प्रकारका सार्वजनिक सेवा, सिफारिस, घटना दर्ता, कर/राजस्व तथा सामाजिक सुरक्षा सेवा प्रवाह भइरहेको छ।",
            "status": "प्रकाशित",
        },
        {
            "no": 5,
            "title": "सेवा प्रदान गर्ने शाखा र जिम्मेवार अधिकारी",
            "summary": f"सबै {_to_nepali_digits(len(official_names))} विषयगत शाखा तथा {_to_nepali_digits(ward_count)} वटै वडा कार्यालयबाट सम्बन्धित शाखा प्रमुख र वडा सचिवमार्फत सेवा प्रवाह गरिन्छ।",
            "status": "प्रकाशित",
        },
        {
            "no": 6,
            "title": "सेवा प्राप्त गर्न लाग्ने दस्तुर र अवधि",
            "summary": "पालिकाको डिजिटल नागरिक बडापत्र र वार्षिक आर्थिक ऐन बमोजिम तोकिएको न्यूनतम दस्तुर (निःशुल्क सेवाहरू सहित) र निर्धारित समयसीमाभित्र सेवा उपलब्ध गराइन्छ।",
            "status": "प्रकाशित",
        },
        {
            "no": 7,
            "title": "निर्णय गर्ने प्रक्रिया र अधिकारी",
            "summary": "गाउँ/नगरसभा, कार्यपालिका बैठक, प्रमुख प्रशासकीय अधिकृत तथा शाखागत टिप्पणी आदेश प्रणाली (ई-अफिस) मार्फत विधिसम्मत निर्णय गरिन्छ।",
            "status": "प्रकाशित",
        },
        {
            "no": 8,
            "title": "निर्णय उपर उजुरी सुन्ने अधिकारी",
            "summary": "सेवा प्रवाह वा निर्णय उपर गुनासो/उजुरी प्रमुख प्रशासकीय अधिकृत, न्यायिक समिति तथा प्रमुख/अध्यक्ष समक्ष पेश गर्न सकिने व्यवस्था छ।",
            "status": "प्रकाशित",
        },
        {
            "no": 9,
            "title": f"{q_meta['titleNp']} ({q_meta['monthsNp']}) मा सम्पादित कामको विवरण",
            "summary": branch_works_highlights
            or f"यस त्रैमासमा {_to_nepali_digits(submitted_branch_cnt)} शाखाबाट प्रगति प्रतिवेदन प्राप्त भई औसत {_to_nepali_digits(avg_phys)}% भौतिक प्रगति हासिल भएको छ।",
            "status": "प्रकाशित",
        },
        {
            "no": 10,
            "title": "सूचना अधिकारी र प्रमुखको नाम र पद",
            "summary": f"सूचना अधिकारी: {info_officer_name} ({info_officer_desig})"
            + (f", फोन: {info_officer_phone}" if info_officer_phone else "")
            + (f", इमेल: {info_officer_email}" if info_officer_email else "")
            + f" | कार्यालय प्रमुख: {cao_name}।",
            "status": "प्रकाशित",
        },
        {
            "no": 11,
            "title": "ऐन, नियम, विनियम वा निर्देशिकाको सूची",
            "summary": "स्थानीय राजपत्र, आर्थिक ऐन, विनियोजन ऐन, कार्यविधि तथा निर्देशिकाहरू पालिकाको डिजिटल पोर्टल र कानून अभिलेखमा सार्वजनिक गरिएको छ।",
            "status": "प्रकाशित",
        },
        {
            "no": 12,
            "title": "आम्दानी, खर्च तथा आर्थिक कारोबारको अद्यावधिक विवरण",
            "summary": f"आ.व. {fiscal_year} को वार्षिक बजेट {_fmt_npr_np(total_annual_budget)} मध्ये {q_meta['titleNp']} लक्ष्य {_fmt_npr_np(total_q_target)} र प्रतिवेदित खर्च {_fmt_npr_np(total_q_exp)} ({_to_nepali_digits(fin_pct)}%) रहेको छ।",
            "status": "प्रकाशित",
        },
        {
            "no": 13,
            "title": "विकास आयोजना तथा कार्यक्रम प्रगति विवरण",
            "summary": f"कुल {_to_nepali_digits(financial_summary['totalPlans'])} वार्षिक कार्ययोजना र {_to_nepali_digits(projects_count)} विकास आयोजना सञ्चालनमा रही औसत {_to_nepali_digits(avg_phys)}% भौतिक प्रगति रहेको छ।",
            "status": "प्रकाशित",
        },
        {
            "no": 14,
            "title": "सार्वजनिक खरिद, बोलपत्र तथा ठेक्का सम्झौता विवरण",
            "summary": branch_proc_highlights
            or f"वार्षिक खरिद योजना (PPR २०६४ नियम ८(१) र e-GP) बमोजिम {_to_nepali_digits(procurements_count)} खरिद प्रक्रिया प्रणालीमा दर्ता भई सार्वजनिक गरिएको छ।",
            "status": "प्रकाशित",
        },
        {
            "no": 15,
            "title": "प्रत्यक्ष सेवाग्राही तथा लाभग्राही विवरण",
            "summary": f"यस त्रैमासिक अवधिमा शाखागत प्रतिवेदनअनुसार {_to_nepali_digits(total_beneficiaries)} जना नागरिक प्रत्यक्ष सेवा/कार्यक्रमबाट लाभान्वित भएका छन्।",
            "status": "प्रकाशित",
        },
        {
            "no": 16,
            "title": "नागरिक बडापत्र तथा गुनासो व्यवस्थापन स्थिति",
            "summary": f"कुल {_to_nepali_digits(complaints_total)} दर्ता गुनासोमध्ये {_to_nepali_digits(complaints_resolved)} गुनासो फछ्र्यौट भइसकेको छ।",
            "status": "प्रकाशित",
        },
        {
            "no": 17,
            "title": "अघिल्लो अवधिमा माग गरिएका र प्रवाह गरिएका सूचनाको विवरण",
            "summary": f"सूचनाको हक अन्तर्गत कुल {_to_nepali_digits(rti_requests_total)} निवेदन दर्ता भई {_to_nepali_digits(rti_requests_resolved)} वटा सूचना उपलब्ध गराइएको छ।",
            "status": "प्रकाशित",
        },
        {
            "no": 18,
            "title": "सार्वजनिक सूचना, परिपत्र तथा अभिलेख सूची",
            "summary": f"डिजिटल सूचना पाटीमार्फत हालसम्म {_to_nepali_digits(notices_count)} वटा आधिकारिक सार्वजनिक सूचना तथा गतिविधि प्रकाशित गरिएको छ।",
            "status": "प्रकाशित",
        },
        {
            "no": 19,
            "title": "कार्यपालिका तथा शाखागत प्रमुख निर्णयहरू",
            "summary": branch_decisions_highlights
            or "कार्यपालिका बैठकका प्रमुख नीतिगत निर्णय तथा शाखागत निर्देशनहरू सार्वजनिक पोर्टलमार्फत नियमित प्रकाशन गरिएको छ।",
            "status": "प्रकाशित",
        },
        {
            "no": 20,
            "title": "अन्य सार्वजनिक महत्वका विवरण र खुला तथ्याङ्क",
            "summary": "ओपन डेटा पोर्टलमार्फत बजेट, आयोजना, सेवा प्रवाह र त्रैमासिक प्रगति विवरण नागरिकले निःशुल्क हेर्न र डाउनलोड गर्न सक्ने व्यवस्था छ।",
            "status": "प्रकाशित",
        },
    ]

    exec_summary = (
        f"{palika_name} को आ.व. {fiscal_year} को {q_meta['titleNp']} ({q_meta['monthsNp']}) अवधिमा "
        f"{_to_nepali_digits(submitted_branch_cnt)}/{_to_nepali_digits(len(official_names))} विषयगत शाखाहरूबाट प्राप्त "
        f"प्रगति प्रतिवेदन, बजेट खर्च ({_fmt_npr_np(total_q_exp)}), औसत भौतिक प्रगति ({_to_nepali_digits(avg_phys)}%) तथा "
        f"सेवा प्रवाह विवरण समेटी नेपालको सूचनाको हकसम्बन्धी ऐन, २०६४ को दफा ५ बमोजिम यो स्वतः प्रकाशन तयार गरिएको छ।"
    )

    return {
        "fiscalYear": fiscal_year,
        "quarter": q_code,
        "periodLabelNp": q_meta["labelNp"],
        "title": f"आ.व. {fiscal_year} — {q_meta['titleNp']} स्वतः प्रकाशन ({q_meta['monthsNp']})",
        "legalBasis": DEFAULT_RTI_LEGAL_BASIS_NP,
        "executiveSummary": exec_summary,
        "informationOfficerName": info_officer_name,
        "informationOfficerDesignation": info_officer_desig,
        "informationOfficerPhone": info_officer_phone,
        "informationOfficerEmail": info_officer_email,
        "caoName": cao_name,
        "disclosureItems": disclosure_items,
        "branchReports": compiled_branches,
        "financialSummary": financial_summary,
        "serviceGovernance": service_governance,
    }


@router.get("/proactive-disclosures")
def list_proactive_disclosures(
    fiscalYear: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: Any = Depends(require_staff_access),
):
    access = _get_user_progress_access(db, ctx, current_user)
    fy = fiscalYear if (fiscalYear and fiscalYear != "all") else _active_fy(db, ctx)
    rows_q = (
        ctx.filter_query(db.query(ProactiveDisclosureReport), ProactiveDisclosureReport)
        .filter(ProactiveDisclosureReport.fiscal_year == fy)
    )
    if not access["isOversightViewer"]:
        rows_q = rows_q.filter(ProactiveDisclosureReport.publish_status == "published")
    rows = rows_q.order_by(ProactiveDisclosureReport.updated_at.desc()).all()
    by_q = {r.quarter: r for r in rows}

    # Count submitted/approved branch quarterly reports per quarter (only oversight sees unpublished counts)
    branch_reps = (
        ctx.filter_query(db.query(BranchQuarterlyProgressReport), BranchQuarterlyProgressReport)
        .filter(BranchQuarterlyProgressReport.fiscal_year == fy)
        .all()
        if access["isOversightViewer"]
        else []
    )
    official_branches = get_official_branches(db, ctx, include_inactive=False)
    total_branches = len(official_branches) if official_branches else len(DEFAULT_MUNICIPAL_BRANCHES)

    quarter_cards = []
    for q_code in ("Q1", "Q2", "Q3", "Q4"):
        q_meta = NEPAL_FISCAL_QUARTERS[q_code]
        disc = by_q.get(q_code)
        q_breps = [b for b in branch_reps if b.quarter == q_code]
        approved_cnt = sum(1 for b in q_breps if b.review_status == "approved")
        submitted_cnt = sum(1 for b in q_breps if b.review_status in ("submitted", "approved"))
        quarter_cards.append(
            {
                **q_meta,
                "disclosureId": disc.id if disc else None,
                "publishStatus": disc.publish_status if disc else "not_compiled",
                "publishedDateBs": disc.published_date_bs if disc else "",
                "publishedAt": disc.published_at.isoformat() if (disc and disc.published_at) else None,
                "branchReportsSubmitted": submitted_cnt,
                "branchReportsApproved": approved_cnt,
                "totalBranches": total_branches,
                "viewCount": int(disc.view_count or 0) if disc else 0,
            }
        )

    return {
        "fiscalYear": fy,
        "quartersMeta": list(NEPAL_FISCAL_QUARTERS.values()),
        "quarterCards": quarter_cards,
        "accessProfile": access,
        "items": [r.to_dict() for r in rows],
    }


@router.post("/proactive-disclosures/compile", status_code=201)
def compile_proactive_disclosure(
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: Any = Depends(require_staff_access),
):
    access = _get_user_progress_access(db, ctx, current_user)
    if not access["isOversightViewer"]:
        raise HTTPException(
            status_code=403,
            detail="स्वतः प्रकाशन संकलन गर्ने अनुमति CAO, प्रशासक वा सूचना अधिकारीलाई मात्र छ।",
        )
    fy = str(payload.get("fiscalYear") or _active_fy(db, ctx)).strip()
    q_code = _normalize_quarter(payload.get("quarter"))
    include_submitted = bool(payload.get("includeSubmitted", True))
    preserve_custom_edits = bool(payload.get("preserveCustomEdits", False))

    snapshot = _collect_live_proactive_disclosure_data(
        db=db,
        ctx=ctx,
        fiscal_year=fy,
        quarter=q_code,
        include_submitted=include_submitted,
    )

    existing = (
        ctx.filter_query(db.query(ProactiveDisclosureReport), ProactiveDisclosureReport)
        .filter(
            ProactiveDisclosureReport.fiscal_year == fy,
            ProactiveDisclosureReport.quarter == q_code,
        )
        .first()
    )

    now = datetime.utcnow()
    if existing:
        disc = existing
    else:
        disc = ProactiveDisclosureReport(
            id=str(uuid.uuid4()),
            tenant_id=ctx.write_tenant_id,
            fiscal_year=fy,
            quarter=q_code,
            publish_status="draft",
            created_at=now,
        )
        db.add(disc)

    disc.period_label_np = snapshot["periodLabelNp"]
    if not (existing and preserve_custom_edits and disc.title):
        disc.title = snapshot["title"]
    if not (existing and preserve_custom_edits and disc.legal_basis):
        disc.legal_basis = snapshot["legalBasis"]
    if not (existing and preserve_custom_edits and disc.executive_summary):
        disc.executive_summary = snapshot["executiveSummary"]
    if not (existing and preserve_custom_edits and disc.information_officer_name):
        disc.information_officer_name = snapshot["informationOfficerName"]
        disc.information_officer_designation = snapshot["informationOfficerDesignation"]
        disc.information_officer_phone = snapshot["informationOfficerPhone"]
        disc.information_officer_email = snapshot["informationOfficerEmail"]
    if not (existing and preserve_custom_edits and disc.cao_name):
        disc.cao_name = snapshot["caoName"]
    if not (existing and preserve_custom_edits and disc.disclosure_items_json):
        disc.disclosure_items_json = snapshot["disclosureItems"]

    # Always refresh branch reports, financial & service governance snapshots
    disc.branch_reports_json = snapshot["branchReports"]
    disc.financial_summary_json = snapshot["financialSummary"]
    disc.service_governance_json = snapshot["serviceGovernance"]
    disc.updated_at = now

    db.commit()
    db.refresh(disc)
    return disc.to_dict()


@router.put("/proactive-disclosures/{disclosure_id}")
def update_proactive_disclosure(
    disclosure_id: str,
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: Any = Depends(require_staff_access),
):
    access = _get_user_progress_access(db, ctx, current_user)
    if not access["isOversightViewer"]:
        raise HTTPException(
            status_code=403,
            detail="स्वतः प्रकाशन सम्पादन गर्ने अनुमति CAO, प्रशासक वा सूचना अधिकारीलाई मात्र छ।",
        )
    disc = (
        ctx.filter_query(db.query(ProactiveDisclosureReport), ProactiveDisclosureReport)
        .filter(ProactiveDisclosureReport.id == disclosure_id)
        .first()
    )
    if not disc:
        raise HTTPException(status_code=404, detail="स्वतः प्रकाशन प्रतिवेदन फेला परेन")

    for json_key, col_name in (
        ("title", "title"),
        ("legalBasis", "legal_basis"),
        ("executiveSummary", "executive_summary"),
        ("informationOfficerName", "information_officer_name"),
        ("informationOfficerDesignation", "information_officer_designation"),
        ("informationOfficerPhone", "information_officer_phone"),
        ("informationOfficerEmail", "information_officer_email"),
        ("caoName", "cao_name"),
        ("publishedDateBs", "published_date_bs"),
    ):
        if json_key in payload and payload[json_key] is not None:
            setattr(disc, col_name, str(payload[json_key]).strip())

    if isinstance(payload.get("disclosureItems"), list):
        disc.disclosure_items_json = payload["disclosureItems"]

    disc.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(disc)
    return disc.to_dict()


@router.post("/proactive-disclosures/{disclosure_id}/publish")
def publish_proactive_disclosure(
    disclosure_id: str,
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    admin_user: Any = Depends(require_staff_access),
):
    access = _get_user_progress_access(db, ctx, admin_user)
    if not access["isOversightViewer"]:
        raise HTTPException(
            status_code=403,
            detail="स्वतः प्रकाशन सार्वजनिक गर्ने अनुमति CAO, प्रशासक वा सूचना अधिकारीलाई मात्र छ।",
        )
    disc = (
        ctx.filter_query(db.query(ProactiveDisclosureReport), ProactiveDisclosureReport)
        .filter(ProactiveDisclosureReport.id == disclosure_id)
        .first()
    )
    if not disc:
        raise HTTPException(status_code=404, detail="स्वतः प्रकाशन प्रतिवेदन फेला परेन")

    now = datetime.utcnow()
    pub_date_bs = str(payload.get("publishedDateBs") or disc.published_date_bs or "").strip()
    publisher = str(getattr(admin_user, "full_name", None) or getattr(admin_user, "email", "प्रशासक"))

    disc.publish_status = "published"
    disc.published_at = now
    disc.published_by_name = publisher
    if pub_date_bs:
        disc.published_date_bs = pub_date_bs
    disc.updated_at = now

    # Optionally publish an announcement into Public Notices CMS so citizens see it immediately
    also_notice = bool(payload.get("alsoPublishNotice", True))
    if also_notice:
        notice_body_lines = [
            disc.legal_basis or DEFAULT_RTI_LEGAL_BASIS_NP,
            "",
            disc.executive_summary or "",
            "",
            f"त्रैमासिक अवधि: {disc.period_label_np} (आ.व. {disc.fiscal_year})",
            f"सूचना अधिकारी: {disc.information_officer_name or 'सूचना अधिकारी'}",
            "पूर्ण शाखागत प्रगति विवरण तथा २० बुँदे स्वतः प्रकाशन सार्वजनिक पोर्टलको 'खुला तथ्याङ्क तथा पारदर्शिता → स्वतः प्रकाशन' खण्डमा हेर्न र डाउनलोड गर्न सकिन्छ।",
        ]
        existing_notice = None
        if disc.public_notice_id:
            existing_notice = (
                ctx.filter_query(db.query(PublicNoticeNews), PublicNoticeNews)
                .filter(PublicNoticeNews.id == disc.public_notice_id)
                .first()
            )
        if existing_notice:
            existing_notice.title = f"स्वतः प्रकाशन (RTI दफा ५): {disc.title}"
            existing_notice.summary = (disc.executive_summary or "")[:400]
            existing_notice.body_content = "\n".join(notice_body_lines)
            existing_notice.published_date_bs = pub_date_bs or existing_notice.published_date_bs
            existing_notice.publish_status = "published"
            existing_notice.updated_at = now
        else:
            notice = PublicNoticeNews(
                id=str(uuid.uuid4()),
                tenant_id=ctx.write_tenant_id,
                category="notice",
                reference_no=f"RTI-S5-{disc.fiscal_year.replace('/', '-')}-{disc.quarter}",
                title=f"स्वतः प्रकाशन (RTI दफा ५): {disc.title}",
                summary=(disc.executive_summary or "")[:400],
                body_content="\n".join(notice_body_lines),
                ward_no=0,
                branch_name="सूचना तथा पारदर्शिता इकाइ",
                published_date_bs=pub_date_bs,
                is_breaking_ticker=bool(payload.get("showInTicker", False)),
                is_pinned=True,
                publish_status="published",
                published_by=publisher,
                published_at=now,
            )
            db.add(notice)
            disc.public_notice_id = notice.id

    db.commit()
    db.refresh(disc)
    return disc.to_dict()


@router.post("/proactive-disclosures/{disclosure_id}/unpublish")
def unpublish_proactive_disclosure(
    disclosure_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    admin_user: Any = Depends(require_staff_access),
):
    access = _get_user_progress_access(db, ctx, admin_user)
    if not access["isOversightViewer"]:
        raise HTTPException(
            status_code=403,
            detail="स्वतः प्रकाशन स्थगन गर्ने अनुमति CAO, प्रशासक वा सूचना अधिकारीलाई मात्र छ।",
        )
    disc = (
        ctx.filter_query(db.query(ProactiveDisclosureReport), ProactiveDisclosureReport)
        .filter(ProactiveDisclosureReport.id == disclosure_id)
        .first()
    )
    if not disc:
        raise HTTPException(status_code=404, detail="स्वतः प्रकाशन प्रतिवेदन फेला परेन")
    disc.publish_status = "draft"
    disc.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(disc)
    return disc.to_dict()


@router.get("/public/proactive-disclosures")
def list_public_proactive_disclosures(
    fiscalYear: Optional[str] = Query(None),
    quarter: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Public unauthenticated endpoint exposing published RTI Act 2064 Section 5 Proactive Disclosures."""
    ident = get_tenant_identity(db, ctx)
    active_fy = _active_fy(db, ctx)

    all_published = (
        ctx.filter_query(db.query(ProactiveDisclosureReport), ProactiveDisclosureReport)
        .filter(ProactiveDisclosureReport.publish_status == "published")
        .order_by(ProactiveDisclosureReport.published_at.desc(), ProactiveDisclosureReport.created_at.desc())
        .all()
    )
    available_fys = list(dict.fromkeys([r.fiscal_year for r in all_published if r.fiscal_year]))
    if active_fy and active_fy not in available_fys:
        available_fys.insert(0, active_fy)

    target_fy = fiscalYear if (fiscalYear and fiscalYear != "all") else (available_fys[0] if available_fys else active_fy)
    filtered = [r for r in all_published if (not target_fy or r.fiscal_year == target_fy)]
    if quarter and quarter != "all":
        q_code = _normalize_quarter(quarter)
        filtered = [r for r in filtered if r.quarter == q_code]

    # Order Q1 -> Q4 for clean presentation
    order_map = {"Q1": 1, "Q2": 2, "Q3": 3, "Q4": 4}
    filtered.sort(key=lambda r: order_map.get(r.quarter, 9))

    settings_map = ident.get("settings") or {}
    return {
        "fiscalYear": target_fy,
        "activeFiscalYear": active_fy,
        "availableFiscalYears": available_fys,
        "quartersMeta": list(NEPAL_FISCAL_QUARTERS.values()),
        "municipality": {
            "nameNp": ident.get("name_np") or "स्थानीय तह",
            "nameEn": ident.get("name_en") or "",
            "province": ident.get("province") or "",
            "district": ident.get("district") or "",
            "address": settings_map.get("address") or ident.get("district") or "",
            "phone": ident.get("phone") or "",
            "email": ident.get("email") or "",
            "totalWards": int(ident.get("total_wards") or 0),
            "informationOfficerName": settings_map.get("information_officer_name")
            or settings_map.get("information_officer")
            or "सूचना अधिकारी",
            "informationOfficerDesignation": settings_map.get("information_officer_designation")
            or "अधिकृत / सूचना अधिकारी",
        },
        "items": [r.to_dict() for r in filtered],
    }


@router.get("/public/proactive-disclosures/{disclosure_id}")
def get_public_proactive_disclosure_detail(
    disclosure_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    disc = (
        ctx.filter_query(db.query(ProactiveDisclosureReport), ProactiveDisclosureReport)
        .filter(
            ProactiveDisclosureReport.id == disclosure_id,
            ProactiveDisclosureReport.publish_status == "published",
        )
        .first()
    )
    if not disc:
        raise HTTPException(status_code=404, detail="प्रकाशित स्वतः प्रकाशन प्रतिवेदन फेला परेन")
    disc.view_count = int(disc.view_count or 0) + 1
    db.commit()
    db.refresh(disc)
    return disc.to_dict()
