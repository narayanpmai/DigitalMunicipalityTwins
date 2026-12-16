"""
Unified Single Budget Book (Red Book / SuTRA Excel) Cascade & Procurement Works -> Projects Sync Service.

Design Principles:
- 100% Dynamic Multi-Tenant (zero hardcoded municipality names or demo budgets).
- Single Budget SSOT Pipeline triggered by Red Book Excel upload or bulk budget import:
    1. Upserts `budget_sources` (Budget Sources Master) for all distinct funding sources.
    2. Upserts `budgets` (Original Red Book heads, sub-heads, sources, wards, amounts).
    3. Upserts `action_plan_items` with official tenant branches (`core/branch_ssot.py`),
       12-month schedules (`schedule_months`), and quarterly targets (Q1..Q4).
    4. Auto-classifies Annual Procurement Plan per Nepal PPR 2064 Rule 8(1) (> NPR 10 lakh)
       + e-GP directive (`works` / `goods` / `services` / `program_review` / `non_procurement`).
    5. Optionally syncs/updates physical construction (`works` + `included`) items into
       `projects` (`/app/projects`) idempotently using `contract_details.sourceActionPlanId`
       (no schema ALTER TABLE needed).
    6. Refreshes active `FiscalYear.approved_budget_npr` & `MunicipalityProfile.annual_budget`
       from live `budgets` so Executive Dashboard, Progress Reports, Budget Tracker, and Public
       Projects immediately reflect the new budget.
- Budget Virement Cascade (`cascade_budget_virement`):
    When a project undergoes budget virement (transfer/addition), automatically updates
    linked `ActionPlanItem` (and Q1..Q4 targets) and linked `Budget` row.
"""
from __future__ import annotations

from datetime import datetime
import logging
import re
from typing import Any, Dict, List, Optional, Sequence, Tuple
import uuid

logger = logging.getLogger(__name__)

from sqlalchemy.orm import Session

from core.branch_ssot import get_official_branches, resolve_official_branch
from core.fiscal_year import get_tenant_active_fiscal_year, normalize_nepali_fy as _ssot_normalize_fy
from core.tenant import TenantContext
from models.action_plan import ActionPlanItem
from models.budget import Budget, BudgetSource
from models.fiscal_year import FiscalYear
from models.municipality import MunicipalityProfile
from models.project import Project

_NEP_TO_ENG = str.maketrans("०१२३४५६७८९", "0123456789")
_ENG_TO_NEP = str.maketrans("0123456789", "०१२३४५६७८९")
_FY_RE = re.compile(r"([०-९0-9]{4})\s*/\s*([०-९0-9]{2,3})")
_FY_EXACT_RE = re.compile(r"^\s*([०-९0-9]{4})\s*/\s*([०-९0-9]{2,3})\s*$")

PPR_RULE_8_MANDATORY_THRESHOLD_NPR = 1_000_000.0
PPR_NCB_THRESHOLD_NPR = 2_000_000.0
PPR_SQ_THRESHOLD_NPR = 500_000.0

PROCUREMENT_METHOD_MAP: Dict[str, str] = {
    "users_committee": "उपभोक्ता समिति",
    "ncb": "बोलपत्र (NCB / e-GP)",
    "sq": "सिलबन्दी दरभाउपत्र (SQ)",
    "direct": "सोझै खरिद / अमानत",
    "consulting": "परामर्श सेवा (EOI/RFP)",
}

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


def safe_float(val: Any) -> float:
    try:
        if val is None or val == "":
            return 0.0
        cleaned = str(val).translate(_NEP_TO_ENG).replace(",", "").replace("रु.", "").replace("रु", "").strip()
        if not cleaned or cleaned in ("-", "--", "N/A"):
            return 0.0
        return float(cleaned)
    except (TypeError, ValueError):
        return 0.0


def safe_int(val: Any) -> int:
    return int(round(safe_float(val)))


def normalize_nepali_fy(raw_fy: str) -> str:
    """Normalizes '२०८३/८४' or '2083/84' into canonical '२०८३/०८४'."""
    return _ssot_normalize_fy(raw_fy)


def resolve_active_fy(db: Session, ctx: TenantContext) -> str:
    return get_tenant_active_fiscal_year(db, ctx)


def map_procurement_method_to_labels(method: Optional[str]) -> Tuple[str, str]:
    """Maps ActionPlanItem.procurement_method -> (marfat, execution_method)."""
    key = str(method or "users_committee").strip().lower()
    label = PROCUREMENT_METHOD_MAP.get(key, "उपभोक्ता समिति")
    return label, label


def extract_location_hint(program_title: str, ward_number: int = 0) -> str:
    if ward_number and ward_number > 0:
        return f"वडा नं. {ward_number}"
    m = _WARD_IN_TITLE_RE.search(program_title or "")
    if m:
        return f"वडा नं. {m.group(1)}"
    return ""


def classify_procurement_row(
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
    loc = extract_location_hint(title, ward_number)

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
        method = (
            "ncb"
            if amt > PPR_NCB_THRESHOLD_NPR
            else (
                "sq"
                if (egp_flag or is_equip) and amt > PPR_SQ_THRESHOLD_NPR
                else (
                    "users_committee"
                    if amt > PPR_SQ_THRESHOLD_NPR
                    else ("sq" if egp_flag else "direct")
                )
            )
        )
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
        inclusion = (
            "excluded"
            if amt <= 0
            else ("included" if (amt > PPR_RULE_8_MANDATORY_THRESHOLD_NPR or egp_flag) else "pending_review")
        )
        method = "ncb" if amt > PPR_NCB_THRESHOLD_NPR else ("sq" if (amt > PPR_SQ_THRESHOLD_NPR or egp_flag) else "direct")
        return {
            "category": "goods",
            "inclusion": inclusion,
            "isEgp": egp_flag,
            "method": method,
            "location": loc,
            "note": "मालसामान खरिद — नियम ८(१)/e-GP अनिवार्य"
            if inclusion == "included"
            else "मालसामान खरिद — स्पेसिफिकेसन तथा e-GP आवश्यकता यकिन",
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
        inclusion = (
            "excluded"
            if amt <= 0
            else ("included" if (amt > PPR_RULE_8_MANDATORY_THRESHOLD_NPR or egp_flag) else "pending_review")
        )
        method = "consulting" if amt > PPR_SQ_THRESHOLD_NPR else ("sq" if egp_flag else "direct")
        return {
            "category": "services",
            "inclusion": inclusion,
            "isEgp": egp_flag,
            "method": method,
            "location": loc,
            "note": "सेवा/परामर्श खरिद — नियम ८(१)/e-GP अनिवार्य"
            if inclusion == "included"
            else "सेवा खरिद — सेवाको प्रकृति यकिन गर्ने",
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
    inclusion = (
        "excluded"
        if (amt <= 0 or (has_non_proc and not egp_flag))
        else ("included" if (amt > PPR_RULE_8_MANDATORY_THRESHOLD_NPR or egp_flag) else "pending_review")
    )
    return {
        "category": "works" if amt > PPR_RULE_8_MANDATORY_THRESHOLD_NPR else "program_review",
        "inclusion": inclusion,
        "isEgp": egp_flag,
        "method": "ncb" if amt > PPR_NCB_THRESHOLD_NPR else ("sq" if (amt > PPR_SQ_THRESHOLD_NPR or egp_flag) else "direct"),
        "location": loc,
        "note": "नियम ८(१) / e-GP वर्गीकरण",
    }


def _extract_bs_month_num(date_bs: Optional[str]) -> Optional[int]:
    if not date_bs:
        return None
    normalized = str(date_bs).translate(_NEP_TO_ENG)
    parts = re.split(r"[-/]", normalized.strip())
    if len(parts) >= 2:
        try:
            m = int(parts[1])
            if 1 <= m <= 12:
                return m
        except ValueError:
            pass
    return None


def compute_freeze_risk(
    contract_date_bs: Optional[str],
    quarter_focus: Optional[str],
    q4_fin: float,
    annual_budget: float,
) -> bool:
    if str(quarter_focus or "").upper() in ("Q3", "Q4"):
        return True
    m_num = _extract_bs_month_num(contract_date_bs)
    if m_num is not None and m_num in (10, 11, 12, 1, 2, 3):
        return True
    if annual_budget > 0 and (q4_fin / annual_budget) > 0.5:
        return True
    return False


def quarters_to_months(q1f: float, q2f: float, q3f: float, q4f: float) -> List[int]:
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


def _get_source_action_plan_id(project: Project) -> Optional[str]:
    cd = project.contract_details
    if isinstance(cd, dict):
        val = cd.get("sourceActionPlanId")
        if val:
            return str(val).strip()
    return None


def get_action_plan_to_project_map(db: Session, ctx: TenantContext) -> Dict[str, Project]:
    """Builds a dict mapping `ActionPlanItem.id -> Project` from `projects.contract_details.sourceActionPlanId`."""
    projects = (
        ctx.filter_query(db.query(Project).filter(Project.deleted_at.is_(None)), Project).all()
    )
    mapping: Dict[str, Project] = {}
    for p in projects:
        src_id = _get_source_action_plan_id(p)
        if src_id:
            mapping[src_id] = p
    return mapping


def _generate_unique_project_code(
    tenant_id: str,
    fiscal_year: str,
    ward_number: int,
    existing_codes: set,
) -> str:
    t_prefix = re.sub(r"[^A-Za-z0-9]", "", str(tenant_id or "MUN"))[:4].upper() or "MUN"
    fy_eng = str(fiscal_year or "2083/084").translate(_NEP_TO_ENG)
    fy_year = fy_eng.split("/")[0][-4:] if "/" in fy_eng else fy_eng[:4]
    w_tag = f"W{int(ward_number or 0):02d}"
    for _ in range(20):
        suffix = uuid.uuid4().hex[:4].upper()
        code = f"{t_prefix}-{w_tag}-{fy_year}-{suffix}"
        if code not in existing_codes:
            existing_codes.add(code)
            return code
    code = f"{t_prefix}-{w_tag}-{uuid.uuid4().hex[:6].upper()}"
    existing_codes.add(code)
    return code


def get_works_sync_candidates(
    db: Session,
    ctx: TenantContext,
    fiscal_year: Optional[str] = None,
    include_scope: str = "all_works",
) -> Dict[str, Any]:
    """
    Returns physical construction (`works`) candidates from Action Plans / Annual Procurement Plan
    for `/app/projects` sync along with live sync status (`alreadySyncedToProject`, `linkedProjectId`, `linkedProjectCode`).

    `include_scope`:
      - `all_works` (default): all active works (`included` + `pending_review`, including < 10 lakh UC works)
      - `included_only`: PPR 2064 Rule 8(1) (> 10 lakh) & e-GP mandatory APP works only
      - `pending_only`: under-10-lakh (`pending_review`) works only
    """
    fy = fiscal_year.strip() if fiscal_year else ""
    if not fy:
        fy = resolve_active_fy(db, ctx)

    scope = (include_scope or "all_works").strip().lower()
    if scope not in ("all_works", "included_only", "pending_only"):
        scope = "all_works"

    base_q = (
        ctx.filter_query(db.query(ActionPlanItem), ActionPlanItem)
        .filter(
            ActionPlanItem.is_heading.is_(False),
            ActionPlanItem.procurement_category == "works",
            ActionPlanItem.procurement_inclusion.in_(["included", "pending_review"]),
        )
    )
    if fy and fy.lower() != "all":
        base_q = base_q.filter(ActionPlanItem.fiscal_year == fy)

    all_active_rows = base_q.order_by(ActionPlanItem.sort_order.asc(), ActionPlanItem.created_at.asc()).all()
    included_works_count = sum(1 for r in all_active_rows if (r.procurement_inclusion or "") == "included")
    pending_works_count = sum(1 for r in all_active_rows if (r.procurement_inclusion or "") == "pending_review")

    if scope == "included_only":
        rows = [r for r in all_active_rows if (r.procurement_inclusion or "") == "included"]
    elif scope == "pending_only":
        rows = [r for r in all_active_rows if (r.procurement_inclusion or "") == "pending_review"]
    else:
        rows = all_active_rows

    ap_to_proj = get_action_plan_to_project_map(db, ctx)

    items: List[Dict[str, Any]] = []
    synced_count = 0
    total_budget = 0.0

    for item in rows:
        linked = ap_to_proj.get(str(item.id))
        already_synced = linked is not None
        if already_synced:
            synced_count += 1
        amt = safe_float(item.annual_budget_npr)
        total_budget += amt
        marfat_label, exec_label = map_procurement_method_to_labels(item.procurement_method)

        row_dict = item.to_dict()
        row_dict.update(
            {
                "alreadySyncedToProject": already_synced,
                "linkedProjectId": linked.id if linked else None,
                "linkedProjectCode": linked.project_code if linked else None,
                "mappedMarfat": marfat_label,
                "mappedExecutionMethod": exec_label,
            }
        )
        items.append(row_dict)

    return {
        "fiscalYear": fy,
        "includeScope": scope,
        "totalCandidates": len(items),
        "totalAllActiveWorks": len(all_active_rows),
        "includedWorksCount": included_works_count,
        "pendingReviewWorksCount": pending_works_count,
        "alreadySyncedCount": synced_count,
        "pendingSyncCount": len(items) - synced_count,
        "totalBudgetNpr": round(total_budget, 2),
        "items": items,
    }


def _build_project_from_action_plan(
    item: ActionPlanItem,
    tenant_id: str,
    existing_codes: set,
) -> Project:
    amt = safe_float(item.annual_budget_npr)
    ward_num = safe_int(item.ward_number or 0)
    marfat_label, exec_label = map_procurement_method_to_labels(item.procurement_method)
    source_label = (item.source_of_fund or "").strip() or "आन्तरिक स्रोत"
    location_label = (item.implementation_location or "").strip() or (
        f"वडा नं. {ward_num}" if ward_num > 0 else ""
    )
    sector_label = (
        item.sub_sector
        if (item.sub_sector and (not item.sector or item.sector == "विविध"))
        else (item.sector or item.sub_sector or "पूर्वाधार विकास")
    )
    level_label = "वडास्तरीय" if ward_num > 0 else "गाउँपालिकास्तरीय"
    proj_code = _generate_unique_project_code(tenant_id, item.fiscal_year, ward_num, existing_codes)

    return Project(
        id=str(uuid.uuid4()),
        tenant_id=tenant_id,
        project_code=proj_code,
        name=item.program_title,
        description=item.procurement_decision_note or item.remarks or f"{item.branch_name} अन्तर्गत वार्षिक खरिद योजनाबाट सिङ्क गरिएको निर्माण आयोजना",
        ward_number=ward_num,
        sector=sector_label,
        status="planned",
        budget=amt,
        office_cost=amt,
        palika_grant=amt,
        community_contribution=0,
        total_agreement_amount=amt,
        paid_amount=0,
        financial_progress=0,
        progress_percentage=0,
        funding_source=source_label,
        budget_source=source_label,
        budget_sub_head=item.sub_head_no,
        budget_id=str(item.budget_id) if item.budget_id else None,
        procurement_no=item.package_no,
        procurement_id=item.pushed_procurement_id,
        fiscal_year=item.fiscal_year,
        location=location_label,
        is_public=True,
        level=level_label,
        marfat=marfat_label,
        execution_method=exec_label,
        agreement_date_bs=item.contract_target_date_bs,
        completion_date_bs=item.completion_target_date_bs,
        agreement_status="सम्झौता हुन बाँकी",
        approval_stage="draft",
        remarks=item.remarks or item.procurement_decision_note,
        contract_details={
            "sourceActionPlanId": str(item.id),
            "sourceBranchName": item.branch_name,
            "sourceSubHeadNo": item.sub_head_no,
            "sourcePackageNo": item.package_no,
            "sourceProcurementMethod": item.procurement_method,
            "sourceIsEgp": bool(item.is_egp),
            "syncedAt": datetime.utcnow().isoformat(),
        },
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )


def sync_works_action_plans_to_projects(
    db: Session,
    ctx: TenantContext,
    fiscal_year: Optional[str] = None,
    plan_ids: Optional[Sequence[str]] = None,
    sync_all: bool = False,
    include_scope: str = "all_works",
    update_existing_budget: bool = False,
    commit: bool = True,
) -> Dict[str, Any]:
    """
    Idempotently syncs selected (or all) `works` ActionPlanItems into `projects`.
    Prevents duplicates via `Project.contract_details['sourceActionPlanId']`.
    """
    clean_ids = [str(x).strip() for x in (plan_ids or []) if x and str(x).strip()]
    if not clean_ids and not sync_all:
        return {
            "fiscalYear": fiscal_year or resolve_active_fy(db, ctx),
            "createdCount": 0,
            "updatedCount": 0,
            "skippedCount": 0,
            "totalProcessed": 0,
            "syncedProjects": [],
        }

    scope = (include_scope or "all_works").strip().lower()
    if scope not in ("all_works", "included_only", "pending_only"):
        scope = "all_works"

    q = ctx.filter_query(db.query(ActionPlanItem), ActionPlanItem).filter(
        ActionPlanItem.is_heading.is_(False),
    )
    if clean_ids:
        q = q.filter(ActionPlanItem.id.in_(clean_ids))
    else:
        q = q.filter(ActionPlanItem.procurement_category == "works")
        if scope == "included_only":
            q = q.filter(ActionPlanItem.procurement_inclusion == "included")
        elif scope == "pending_only":
            q = q.filter(ActionPlanItem.procurement_inclusion == "pending_review")
        else:
            q = q.filter(ActionPlanItem.procurement_inclusion.in_(["included", "pending_review"]))
        fy_filter = (fiscal_year or "").strip() or resolve_active_fy(db, ctx)
        if fy_filter and fy_filter.lower() != "all":
            q = q.filter(ActionPlanItem.fiscal_year == fy_filter)

    candidates = q.order_by(ActionPlanItem.sort_order.asc(), ActionPlanItem.created_at.asc()).all()
    ap_to_proj = get_action_plan_to_project_map(db, ctx)
    existing_codes = {
        r[0]
        for r in db.query(Project.project_code).filter(Project.project_code.isnot(None)).all()
        if r[0]
    }

    created_count = 0
    updated_count = 0
    skipped_count = 0
    synced_records: List[Dict[str, Any]] = []

    for item in candidates:
        existing = ap_to_proj.get(str(item.id))
        if existing is not None:
            if update_existing_budget:
                amt = safe_float(item.annual_budget_npr)
                marfat_label, exec_label = map_procurement_method_to_labels(item.procurement_method)
                source_label = (item.source_of_fund or "").strip() or existing.budget_source or "आन्तरिक स्रोत"
                existing.name = item.program_title
                existing.budget = amt
                existing.office_cost = amt
                existing.palika_grant = amt
                if safe_float(existing.community_contribution) <= 0:
                    existing.total_agreement_amount = amt
                existing.funding_source = source_label
                existing.budget_source = source_label
                if item.sub_head_no:
                    existing.budget_sub_head = item.sub_head_no
                if item.budget_id:
                    existing.budget_id = str(item.budget_id)
                if item.package_no:
                    existing.procurement_no = item.package_no
                if item.pushed_procurement_id:
                    existing.procurement_id = item.pushed_procurement_id
                if item.ward_number is not None:
                    existing.ward_number = safe_int(item.ward_number)
                if item.implementation_location:
                    existing.location = item.implementation_location
                if existing.agreement_status == "सम्झौता हुन बाँकी":
                    existing.marfat = marfat_label
                    existing.execution_method = exec_label
                    if item.contract_target_date_bs:
                        existing.agreement_date_bs = item.contract_target_date_bs
                    if item.completion_target_date_bs:
                        existing.completion_date_bs = item.completion_target_date_bs
                existing.updated_at = datetime.utcnow()
                updated_count += 1
                synced_records.append(
                    {
                        "actionPlanId": item.id,
                        "projectId": existing.id,
                        "projectCode": existing.project_code,
                        "name": existing.name,
                        "action": "updated",
                    }
                )
            else:
                skipped_count += 1
                synced_records.append(
                    {
                        "actionPlanId": item.id,
                        "projectId": existing.id,
                        "projectCode": existing.project_code,
                        "name": existing.name,
                        "action": "skipped",
                    }
                )
            continue

        proj = _build_project_from_action_plan(item, ctx.write_tenant_id, existing_codes)
        db.add(proj)
        ap_to_proj[str(item.id)] = proj
        created_count += 1
        synced_records.append(
            {
                "actionPlanId": item.id,
                "projectId": proj.id,
                "projectCode": proj.project_code,
                "name": proj.name,
                "marfat": proj.marfat,
                "executionMethod": proj.execution_method,
                "budget": safe_float(proj.budget),
                "agreementStatus": proj.agreement_status,
                "action": "created",
            }
        )

    if commit:
        db.commit()
    else:
        db.flush()

    return {
        "fiscalYear": fiscal_year or (candidates[0].fiscal_year if candidates else resolve_active_fy(db, ctx)),
        "createdCount": created_count,
        "updatedCount": updated_count,
        "skippedCount": skipped_count,
        "totalProcessed": len(candidates),
        "syncedProjects": synced_records,
    }


def upsert_budget_sources_for_tenant(
    db: Session,
    ctx: TenantContext,
    source_names: Sequence[str],
) -> int:
    """Ensures every distinct non-empty budget source from Red Book exists in `budget_sources` for this tenant."""
    cleaned_unique: List[str] = []
    seen_lower = set()
    for s in source_names:
        c = str(s or "").strip()
        if c and c.lower() not in seen_lower:
            seen_lower.add(c.lower())
            cleaned_unique.append(c)

    if not cleaned_unique:
        return 0

    existing_rows = (
        ctx.filter_query(
            db.query(BudgetSource).filter(BudgetSource.deleted_at.is_(None)),
            BudgetSource,
        ).all()
    )
    existing_names = {str(r.name or "").strip().lower() for r in existing_rows}
    max_sn = max((int(r.sn or 0) for r in existing_rows), default=0)

    created = 0
    for name in cleaned_unique:
        if name.lower() in existing_names:
            continue
        max_sn += 1
        db.add(
            BudgetSource(
                id=uuid.uuid4(),
                tenant_id=ctx.write_tenant_id,
                sn=max_sn,
                name=name,
                status="सक्रिय",
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow(),
            )
        )
        existing_names.add(name.lower())
        created += 1

    return created


def _refresh_fiscal_year_budget_totals(db: Session, ctx: TenantContext, fiscal_year: str) -> float:
    """Updates FiscalYear.approved_budget_npr & MunicipalityProfile.annual_budget from live `budgets` sum."""
    fy_budgets = (
        ctx.filter_query(db.query(Budget).filter(Budget.deleted_at.is_(None)), Budget)
        .filter(Budget.fiscal_year == fiscal_year)
        .all()
    )
    total_alloc = round(sum(safe_float(b.allocated_amount) for b in fy_budgets), 2)
    total_spent = round(sum(safe_float(b.spent_amount) for b in fy_budgets), 2)

    try:
        fy_row = (
            ctx.filter_query(db.query(FiscalYear), FiscalYear)
            .filter(FiscalYear.year_np == fiscal_year)
            .first()
        )
        if fy_row:
            fy_row.approved_budget_npr = total_alloc
            if total_spent > 0:
                fy_row.expenditure_so_far_npr = total_spent
            if fy_row.is_current and total_alloc > 0:
                profile = ctx.filter_query(db.query(MunicipalityProfile), MunicipalityProfile).first()
                if profile and hasattr(profile, "annual_budget"):
                    profile.annual_budget = total_alloc
    except Exception as exc:
        logger.warning("Failed to sync total_allocated_budget for FY %s: %s", fiscal_year, exc)
    return total_alloc


def run_budget_book_cascade(
    db: Session,
    ctx: TenantContext,
    fiscal_year: str,
    rows: List[Dict[str, Any]],
    quarter_split_mode: str = "balanced",
    sync_red_book: bool = True,
    sync_works_to_projects: bool = True,
    default_contract_bs: str = "२०८३-०८-२५",
) -> Dict[str, Any]:
    """
    Canonical Single Budget SSOT Cascade Pipeline:
    Red Book Excel Upload / Bulk Budget Import ->
      1. `budget_sources` (dynamic tenant budget sources)
      2. `budgets` (canonical Red Book budget allocations)
      3. `action_plan_items` (official branch from `core/branch_ssot.py` + 12-month & Q1..Q4 schedule)
      4. Annual Procurement Plan auto-classification (PPR 2064 Rule 8(1) + e-GP)
      5. Physical Construction (`works` + `included`) -> `projects` (`/app/projects`) sync/update
      6. Live `FiscalYear` / `MunicipalityProfile` budget total refresh
    """
    fy = normalize_nepali_fy(fiscal_year) if _FY_EXACT_RE.match(fiscal_year or "") else str(fiscal_year).strip()
    if not fy:
        fy = resolve_active_fy(db, ctx)

    weights = (0.25, 0.25, 0.25, 0.25) if quarter_split_mode == "equal" else (0.15, 0.35, 0.35, 0.15)
    tenant_id = ctx.write_tenant_id

    # Step 1: Ensure all distinct funding sources exist in `budget_sources`
    budget_sources_created = upsert_budget_sources_for_tenant(
        db,
        ctx,
        [str(r.get("sourceOfFund") or r.get("source") or "").strip() for r in rows if isinstance(r, dict)],
    )

    existing_plans = (
        ctx.filter_query(db.query(ActionPlanItem), ActionPlanItem)
        .filter(ActionPlanItem.fiscal_year == fy)
        .all()
    )
    plan_by_key: Dict[Tuple[str, str, str], ActionPlanItem] = {
        ((p.sub_head_no or "").strip(), (p.program_title or "").strip().lower(), (p.remarks or "").strip().lower()): p
        for p in existing_plans
    }
    plan_by_budget_id: Dict[str, ActionPlanItem] = {
        str(p.budget_id): p for p in existing_plans if p.budget_id
    }

    existing_budgets = (
        ctx.filter_query(db.query(Budget).filter(Budget.deleted_at.is_(None)), Budget)
        .filter(Budget.fiscal_year == fy)
        .all()
    )
    budget_by_key: Dict[Tuple[str, str, str, str], Budget] = {
        (
            (b.sub_head_no or "").strip(),
            (b.title or "").strip().lower(),
            (b.source_of_fund or "").strip().lower(),
            (b.description or "").strip().lower(),
        ): b
        for b in existing_budgets
    }
    budget_by_simple_key: Dict[Tuple[str, str], Budget] = {
        ((b.sub_head_no or "").strip(), (b.title or "").strip().lower()): b
        for b in existing_budgets
        if b.sub_head_no
    }

    official_branches = get_official_branches(db, ctx, include_inactive=False)
    default_branch_fallback = official_branches[0].name if official_branches else "सामान्य प्रशासन तथा सुशासन शाखा"

    created_count = 0
    updated_count = 0
    budgets_created = 0
    budgets_updated = 0
    freeze_risk_count = 0
    proc_included_count = 0
    proc_works_count = 0
    proc_goods_count = 0
    proc_services_count = 0
    proc_pending_count = 0
    proc_excluded_count = 0
    touched_works_plan_ids: List[str] = []

    for idx_row, row in enumerate(rows[:2000], start=1):
        if not isinstance(row, dict):
            continue
        title = str(
            row.get("programTitle")
            or row.get("title")
            or row.get("programName")
            or row.get("budgetHead")
            or ""
        ).strip()
        if not title:
            continue

        serial_no = str(row.get("serialNo") or "").strip()
        sort_idx = safe_int(serial_no) if serial_no else idx_row
        sub_head = str(row.get("subHeadNo") or row.get("sub_head_no") or "").strip()
        sector = str(row.get("sector") or "पूर्वाधार विकास").strip()
        sub_sector = str(row.get("subSector") or row.get("sub_sector") or "").strip()
        cost_center = str(row.get("costCenter") or row.get("cost_center") or "").strip()
        source_fund = str(row.get("sourceOfFund") or row.get("source") or "आन्तरिक स्रोत").strip() or "आन्तरिक स्रोत"

        resolved_br = resolve_official_branch(
            db,
            ctx,
            raw_name=row.get("branchName"),
            branch_id=row.get("branchId"),
            sector=sector,
            sub_sector=sub_sector,
            title=title,
            cost_center=cost_center,
            branches=official_branches,
            fallback_default=True,
        )
        branch_name = resolved_br.name if resolved_br else str(row.get("branchName") or default_branch_fallback).strip()
        resolved_branch_id = resolved_br.id if resolved_br else None

        ward_num = safe_int(row.get("wardNumber") or row.get("ward_number") or 0)
        unit = str(row.get("measurableUnit") or "इकाई").strip()
        phys_tgt = safe_float(row.get("annualPhysicalTarget") or 1) or 1.0
        amt = safe_float(
            row.get("annualBudgetNpr")
            if row.get("annualBudgetNpr") is not None
            else (row.get("allocatedAmount") if row.get("allocatedAmount") is not None else row.get("allocated_amount") or row.get("budget") or 0)
        )
        spent_amt = safe_float(row.get("spentAmount") or row.get("spent_amount") or 0)
        rel_amt = safe_float(row.get("releasedAmount") or row.get("released_amount") or 0)
        proc_method_hint = str(row.get("procurementMethod") or "users_committee").strip()
        q_focus = str(row.get("quarterFocus") or "Q2").upper()
        contract_bs = row.get("contractTargetDateBs") or (
            "२०८३-१०-१५" if q_focus == "Q3" else ("२०८४-०१-१५" if q_focus == "Q4" else default_contract_bs)
        )
        remarks_key = " | ".join(p for p in (f"क्र.सं. {serial_no}" if serial_no else "", cost_center, source_fund) if p)
        budget_desc = (
            str(row.get("description") or "").strip()
            or " | ".join(p for p in (f"क्र.सं. {serial_no}" if serial_no else "", f"उपक्षेत्र: {sub_sector}" if sub_sector else "", cost_center) if p)
        )

        # Quarterly financial & physical breakdown
        ex_q1 = row.get("q1FinancialTarget")
        ex_q2 = row.get("q2FinancialTarget")
        ex_q3 = row.get("q3FinancialTarget")
        ex_q4 = row.get("q4FinancialTarget")
        has_ex_q = ex_q1 is not None and ex_q2 is not None and ex_q3 is not None and ex_q4 is not None
        if has_ex_q and (safe_float(ex_q1) + safe_float(ex_q2) + safe_float(ex_q3) + safe_float(ex_q4)) > 0:
            q1f, q2f, q3f, q4f = safe_float(ex_q1), safe_float(ex_q2), safe_float(ex_q3), safe_float(ex_q4)
            denom = (q1f + q2f + q3f + q4f) or amt or 1.0
            q1p, q2p, q3p, q4p = (round(phys_tgt * (q / denom), 2) for q in (q1f, q2f, q3f, q4f))
        else:
            q1p, q2p, q3p, q4p = (round(phys_tgt * w, 2) for w in weights)
            q1f, q2f, q3f, q4f = (round(amt * w, 2) for w in weights)

        freeze_flag = compute_freeze_risk(contract_bs, q_focus, q4f, amt)
        if freeze_flag:
            freeze_risk_count += 1

        # Step 2: Upsert `budgets` table
        linked_budget_id: Optional[str] = None
        if sync_red_book:
            b_key = (sub_head, title.lower(), source_fund.lower(), budget_desc.lower())
            b_obj = budget_by_key.get(b_key)
            if b_obj is None and not serial_no and not cost_center and sub_head:
                b_obj = budget_by_simple_key.get((sub_head, title.lower()))

            exp_type_raw = str(row.get("expenseType") or row.get("expense_type") or "").strip()
            is_capital = (
                "पुँजी" in exp_type_raw
                or "पूँजी" in exp_type_raw
                or "cap" in exp_type_raw.lower()
                or sub_head.translate(_NEP_TO_ENG).startswith("3")
                or "पुँजीगत" in source_fund
                or (not exp_type_raw and amt >= 500000)
            )
            level_label = str(row.get("level") or ("वडा स्तरिय" if ward_num > 0 else "नगर स्तरिय")).strip()

            if b_obj is None:
                b_obj = Budget(
                    id=uuid.uuid4(),
                    tenant_id=tenant_id,
                    title=title,
                    sub_head_no=sub_head or None,
                    level=level_label,
                    fiscal_year=fy,
                    sector=sector,
                    ward_number=ward_num or None,
                    allocated_amount=amt,
                    released_amount=rel_amt,
                    spent_amount=spent_amt,
                    source_of_fund=source_fund,
                    description=budget_desc or None,
                    expense_type="पुँजीगत खर्च" if is_capital else "चालु खर्च",
                    type="capital" if is_capital else "recurrent",
                    status="सक्रिय",
                    approval_state="स्विकृत भएको",
                    approved_at=datetime.utcnow(),
                    created_at=datetime.utcnow(),
                    updated_at=datetime.utcnow(),
                )
                db.add(b_obj)
                budget_by_key[b_key] = b_obj
                if sub_head:
                    budget_by_simple_key[(sub_head, title.lower())] = b_obj
                budgets_created += 1
            else:
                b_obj.sector = sector
                b_obj.allocated_amount = amt
                if rel_amt > 0:
                    b_obj.released_amount = rel_amt
                if spent_amt > 0:
                    b_obj.spent_amount = spent_amt
                b_obj.source_of_fund = source_fund
                b_obj.level = level_label
                b_obj.expense_type = "पुँजीगत खर्च" if is_capital else "चालु खर्च"
                b_obj.type = "capital" if is_capital else "recurrent"
                if ward_num:
                    b_obj.ward_number = ward_num
                b_obj.updated_at = datetime.utcnow()
                budgets_updated += 1
            linked_budget_id = str(b_obj.id)

        # Step 3 & 4: Upsert `action_plan_items` + PPR 2064 Rule 8(1) & e-GP auto-classification
        ap_key = (sub_head, title.lower(), remarks_key.lower())
        derived_months = quarters_to_months(q1f, q2f, q3f, q4f)
        cls_imp = classify_procurement_row(
            sub_head,
            title,
            amt,
            bool(row.get("isEgp", False)),
            ward_num,
        )

        ap = plan_by_key.get(ap_key)
        if ap is None and linked_budget_id and linked_budget_id in plan_by_budget_id:
            ap = plan_by_budget_id[linked_budget_id]

        if ap is None:
            ap = ActionPlanItem(
                id=str(uuid.uuid4()),
                tenant_id=tenant_id,
                fiscal_year=fy,
                branch_id=resolved_branch_id,
                branch_name=branch_name,
                responsible_person=branch_name,
                budget_id=linked_budget_id,
                sub_head_no=sub_head or None,
                activity_code=serial_no or str(sort_idx),
                sort_order=sort_idx,
                program_title=title,
                sector=sector,
                sub_sector=sub_sector or None,
                source_of_fund=source_fund or None,
                cost_center=cost_center or None,
                ward_number=ward_num,
                measurable_unit=unit,
                annual_physical_target=phys_tgt,
                annual_budget_npr=amt,
                schedule_months=derived_months,
                q1_physical_target=q1p,
                q2_physical_target=q2p,
                q3_physical_target=q3p,
                q4_physical_target=q4p,
                q1_financial_target=q1f,
                q2_financial_target=q2f,
                q3_financial_target=q3f,
                q4_financial_target=q4f,
                procurement_category=cls_imp["category"],
                procurement_inclusion=cls_imp["inclusion"],
                is_egp=cls_imp["isEgp"],
                implementation_location=cls_imp["location"] or None,
                procurement_decision_note=cls_imp["note"] or None,
                procurement_method=cls_imp["method"] or proc_method_hint,
                contract_target_date_bs=contract_bs,
                quarter_focus=q_focus,
                freeze_risk_flag=freeze_flag,
                status="approved",
                remarks=remarks_key or None,
            )
            db.add(ap)
            plan_by_key[ap_key] = ap
            if linked_budget_id:
                plan_by_budget_id[linked_budget_id] = ap
            created_count += 1
        else:
            ap.branch_id = resolved_branch_id or ap.branch_id
            ap.branch_name = branch_name
            ap.responsible_person = branch_name
            ap.sector = sector
            ap.sub_sector = sub_sector or ap.sub_sector
            ap.source_of_fund = source_fund or ap.source_of_fund
            ap.cost_center = cost_center or ap.cost_center
            if serial_no:
                ap.activity_code = serial_no
            if sort_idx:
                ap.sort_order = sort_idx
            ap.ward_number = ward_num
            ap.measurable_unit = unit
            ap.annual_physical_target = phys_tgt
            ap.annual_budget_npr = amt
            if not ap.schedule_months:
                ap.schedule_months = derived_months
            ap.q1_physical_target, ap.q2_physical_target, ap.q3_physical_target, ap.q4_physical_target = q1p, q2p, q3p, q4p
            ap.q1_financial_target, ap.q2_financial_target, ap.q3_financial_target, ap.q4_financial_target = q1f, q2f, q3f, q4f
            # Preserve manual procurement decisions if already classified, else auto-classify
            if not ap.procurement_category:
                ap.procurement_category = cls_imp["category"]
            if not ap.procurement_inclusion:
                ap.procurement_inclusion = cls_imp["inclusion"]
            if not ap.implementation_location and cls_imp["location"]:
                ap.implementation_location = cls_imp["location"]
            if not ap.procurement_decision_note and cls_imp["note"]:
                ap.procurement_decision_note = cls_imp["note"]
            ap.procurement_method = cls_imp["method"] or proc_method_hint
            ap.contract_target_date_bs = contract_bs
            ap.quarter_focus = q_focus
            ap.freeze_risk_flag = freeze_flag
            if linked_budget_id and not ap.budget_id:
                ap.budget_id = linked_budget_id
            ap.updated_at = datetime.utcnow()
            updated_count += 1

        eff_cat = ap.procurement_category or cls_imp["category"]
        eff_inc = ap.procurement_inclusion or cls_imp["inclusion"]
        if eff_inc == "included":
            proc_included_count += 1
            if eff_cat == "works":
                proc_works_count += 1
                touched_works_plan_ids.append(ap.id)
            elif eff_cat == "goods":
                proc_goods_count += 1
            elif eff_cat == "services":
                proc_services_count += 1
        elif eff_inc == "pending_review":
            proc_pending_count += 1
        else:
            proc_excluded_count += 1

    db.flush()

    # Step 5: Sync/update physical works (`works` + `included`) into `/app/projects`
    projects_created = 0
    projects_updated = 0
    projects_skipped = 0
    if sync_works_to_projects and touched_works_plan_ids:
        proj_sync = sync_works_action_plans_to_projects(
            db=db,
            ctx=ctx,
            fiscal_year=fy,
            plan_ids=touched_works_plan_ids,
            sync_all=False,
            update_existing_budget=True,
            commit=False,
        )
        projects_created = proj_sync["createdCount"]
        projects_updated = proj_sync["updatedCount"]
        projects_skipped = proj_sync["skippedCount"]

    # Step 6: Refresh live FiscalYear & MunicipalityProfile budget totals
    total_allocated_fy = _refresh_fiscal_year_budget_totals(db, ctx, fy)

    db.commit()

    cascade_summary = {
        "fiscalYear": fy,
        "budgetsCreated": budgets_created,
        "budgetsUpdated": budgets_updated,
        "totalBudgetsAffected": budgets_created + budgets_updated,
        "budgetSourcesCreated": budget_sources_created,
        "actionPlansCreated": created_count,
        "actionPlansUpdated": updated_count,
        "totalActionPlansAffected": created_count + updated_count,
        "procurementIncludedCount": proc_included_count,
        "procurementWorksCount": proc_works_count,
        "procurementGoodsCount": proc_goods_count,
        "procurementServicesCount": proc_services_count,
        "procurementPendingCount": proc_pending_count,
        "procurementExcludedCount": proc_excluded_count,
        "projectsCreated": projects_created,
        "projectsUpdated": projects_updated,
        "projectsSkipped": projects_skipped,
        "totalProjectsAffected": projects_created + projects_updated,
        "totalAllocatedBudgetNpr": total_allocated_fy,
        "freezeRiskCount": freeze_risk_count,
    }

    return {
        "fiscalYear": fy,
        "createdCount": created_count,
        "updatedCount": updated_count,
        "budgetsCreated": budgets_created,
        "budgetsUpdated": budgets_updated,
        "freezeRiskCount": freeze_risk_count,
        "budgetSourcesCreated": budget_sources_created,
        "projectsCreated": projects_created,
        "projectsUpdated": projects_updated,
        "cascadeSummary": cascade_summary,
    }


def _sync_single_project_virement(
    db: Session,
    ctx: TenantContext,
    project: Project,
    new_budget: float,
) -> Dict[str, Any]:
    """Propagates a project's post-virement budget to its linked ActionPlanItem and Budget row."""
    updated_action_plan_id: Optional[str] = None
    updated_budget_id: Optional[str] = None

    # Update project financial totals cleanly
    project.budget = new_budget
    project.office_cost = new_budget
    project.palika_grant = new_budget
    comm_contrib = safe_float(project.community_contribution)
    project.total_agreement_amount = round(new_budget + comm_contrib, 2)
    paid = safe_float(project.paid_amount)
    if project.total_agreement_amount > 0:
        project.financial_progress = round(min(100.0, (paid / float(project.total_agreement_amount)) * 100.0), 2)
    project.updated_at = datetime.utcnow()

    # 1. Propagate to linked ActionPlanItem (by contract_details.sourceActionPlanId OR budget_id)
    src_ap_id = _get_source_action_plan_id(project)
    ap: Optional[ActionPlanItem] = None
    if src_ap_id:
        ap = (
            ctx.filter_query(db.query(ActionPlanItem), ActionPlanItem)
            .filter(ActionPlanItem.id == src_ap_id)
            .first()
        )
    if ap is None and project.budget_id:
        ap = (
            ctx.filter_query(db.query(ActionPlanItem), ActionPlanItem)
            .filter(ActionPlanItem.budget_id == str(project.budget_id))
            .first()
        )
    if ap is not None:
        old_total = safe_float(ap.annual_budget_npr)
        ap.annual_budget_npr = new_budget
        if old_total > 0:
            ratio = new_budget / old_total
            ap.q1_financial_target = round(safe_float(ap.q1_financial_target) * ratio, 2)
            ap.q2_financial_target = round(safe_float(ap.q2_financial_target) * ratio, 2)
            ap.q3_financial_target = round(safe_float(ap.q3_financial_target) * ratio, 2)
            # Adjust Q4 to prevent rounding drift
            ap.q4_financial_target = round(
                max(0.0, new_budget - (float(ap.q1_financial_target) + float(ap.q2_financial_target) + float(ap.q3_financial_target))),
                2,
            )
        else:
            ap.q1_financial_target = round(new_budget * 0.15, 2)
            ap.q2_financial_target = round(new_budget * 0.35, 2)
            ap.q3_financial_target = round(new_budget * 0.35, 2)
            ap.q4_financial_target = round(new_budget - (float(ap.q1_financial_target) + float(ap.q2_financial_target) + float(ap.q3_financial_target)), 2)

        ap.freeze_risk_flag = compute_freeze_risk(
            ap.contract_target_date_bs,
            ap.quarter_focus,
            safe_float(ap.q4_financial_target),
            new_budget,
        )
        ap.updated_at = datetime.utcnow()
        updated_action_plan_id = ap.id

    # 2. Propagate to linked Budget row
    b_id_str = project.budget_id or (ap.budget_id if ap else None)
    if b_id_str:
        try:
            b_uuid = uuid.UUID(str(b_id_str))
            b_obj = (
                ctx.filter_query(db.query(Budget).filter(Budget.deleted_at.is_(None)), Budget)
                .filter(Budget.id == b_uuid)
                .first()
            )
            if b_obj is not None:
                b_obj.allocated_amount = new_budget
                b_obj.updated_at = datetime.utcnow()
                updated_budget_id = str(b_obj.id)
        except Exception as exc:
            logger.warning("Failed to update linked Budget %s on virement: %s", b_id_str, exc)

    return {
        "projectId": project.id,
        "newBudget": new_budget,
        "updatedActionPlanId": updated_action_plan_id,
        "updatedBudgetId": updated_budget_id,
    }


def cascade_budget_virement(
    db: Session,
    ctx: TenantContext,
    source_project: Project,
    new_source_budget: float,
    target_project: Optional[Project] = None,
    new_target_budget: Optional[float] = None,
) -> Dict[str, Any]:
    """Cascades budget virement changes across Project, ActionPlanItem, Budget, and FiscalYear totals."""
    source_res = _sync_single_project_virement(db, ctx, source_project, new_source_budget)
    target_res = None
    if target_project is not None and new_target_budget is not None:
        target_res = _sync_single_project_virement(db, ctx, target_project, new_target_budget)

    affected_fys = {fy for fy in (source_project.fiscal_year, target_project.fiscal_year if target_project else None) if fy}
    for fy in affected_fys:
        _refresh_fiscal_year_budget_totals(db, ctx, fy)

    return {
        "source": source_res,
        "target": target_res,
    }
