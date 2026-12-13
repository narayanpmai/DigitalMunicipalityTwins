"""Red Book Action Plan, Procurement Plan & Branch Monthly (7-Day SLA) / Quarterly Reporting Router."""
from datetime import datetime, timedelta
from html.parser import HTMLParser
import csv
import io
import json
import re
from typing import Any, Dict, List, Optional, Tuple
import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from sqlalchemy.orm import Session

from core.database import get_db
from core.permissions import require_admin_access, require_staff_access
from core.tenant import TenantContext, get_tenant_context
from models.action_plan import (
    ActionPlanItem,
    BranchMonthlyProgressReport,
    QuarterlyExecutiveReport,
)
from models.budget import Budget
from models.fiscal_year import FiscalYear
from models.municipality import MunicipalityProfile
from models.procurement import Procurement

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
    "कार्तिक": "Q2",
    "मंसिर": "Q2",
    "मार्गशीर्ष": "Q2",
    "पुष": "Q2",
    "पौष": "Q2",
    "माघ": "Q3",
    "फागुन": "Q3",
    "फाल्गुन": "Q3",
    "चैत": "Q3",
    "चैत्र": "Q3",
}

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
    curr = (
        ctx.filter_query(db.query(FiscalYear), FiscalYear)
        .filter(FiscalYear.is_current.is_(True))
        .first()
    )
    return curr.year_np if (curr and curr.year_np) else "२०८१/०८२"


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
        item.sub_head_no = data.get("subHeadNo")
    if "programTitle" in data:
        item.program_title = str(data.get("programTitle") or "").strip() or "वार्षिक कार्यक्रम"
    if "sector" in data:
        item.sector = str(data.get("sector") or "विविध")
    if "wardNumber" in data:
        item.ward_number = _safe_int(data.get("wardNumber"))

    if "measurableUnit" in data:
        item.measurable_unit = str(data.get("measurableUnit") or "वटा")
    if "annualPhysicalTarget" in data:
        item.annual_physical_target = _safe_float(data.get("annualPhysicalTarget"))
    if "annualBudgetNpr" in data:
        item.annual_budget_npr = _safe_float(data.get("annualBudgetNpr"))

    for qk in ("q1PhysicalTarget", "q2PhysicalTarget", "q3PhysicalTarget", "q4PhysicalTarget"):
        if qk in data:
            setattr(item, qk.replace("PhysicalTarget", "_physical_target"), _safe_float(data[qk]))
    for qk in ("q1FinancialTarget", "q2FinancialTarget", "q3FinancialTarget", "q4FinancialTarget"):
        if qk in data:
            setattr(item, qk.replace("FinancialTarget", "_financial_target"), _safe_float(data[qk]))

    if "procurementMethod" in data:
        item.procurement_method = str(data.get("procurementMethod") or "users_committee")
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
    quarterFocus: Optional[str] = Query(None),
    freezeRiskOnly: bool = False,
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    q = ctx.filter_query(db.query(ActionPlanItem), ActionPlanItem)
    if fiscalYear and fiscalYear != "all":
        q = q.filter(ActionPlanItem.fiscal_year == fiscalYear)
    if branchName and branchName != "all":
        q = q.filter(ActionPlanItem.branch_name == branchName)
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
        )

    rows = q.order_by(ActionPlanItem.created_at.desc()).all()
    q1_q2_count = sum(1 for r in rows if not r.freeze_risk_flag and r.quarter_focus in ("Q1", "Q2"))
    freeze_cnt = sum(1 for r in rows if r.freeze_risk_flag)
    total_budget = sum(_safe_float(r.annual_budget_npr) for r in rows)

    return {
        "items": [r.to_dict() for r in rows],
        "branches": DEFAULT_MUNICIPAL_BRANCHES,
        "summary": {
            "totalPlans": len(rows),
            "totalBudgetNpr": round(total_budget, 2),
            "q1Q2TimelyCount": q1_q2_count,
            "freezeRiskCount": freeze_cnt,
            "pushedToProcurementCount": sum(1 for r in rows if r.pushed_procurement_id),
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
    branch_name = str(payload.get("branchName") or DEFAULT_MUNICIPAL_BRANCHES[0])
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
            branch_name=branch_name,
            budget_id=str(b.id),
            sub_head_no=b.sub_head_no,
            program_title=b.title,
            sector=b.sector or "विविध",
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
    inserted = 0
    for r in rows[:500]:
        if not isinstance(r, dict):
            continue
        title = str(r.get("programTitle") or "").strip()
        if not title:
            continue
        item = ActionPlanItem(id=str(uuid.uuid4()), tenant_id=ctx.write_tenant_id)
        _apply_action_plan_payload(item, r, fy)
        db.add(item)
        inserted += 1
    db.commit()
    return {"success": True, "inserted": inserted}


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
    item.updated_at = datetime.utcnow()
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

@router.get("/monthly-reports")
def list_monthly_reports(
    fiscalYear: Optional[str] = Query(None),
    branchName: Optional[str] = Query(None),
    quarter: Optional[str] = Query(None),
    monthNepali: Optional[str] = Query(None),
    caoReviewStatus: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    q = ctx.filter_query(db.query(BranchMonthlyProgressReport), BranchMonthlyProgressReport)
    if fiscalYear and fiscalYear != "all":
        q = q.filter(BranchMonthlyProgressReport.fiscal_year == fiscalYear)
    if branchName and branchName != "all":
        q = q.filter(BranchMonthlyProgressReport.branch_name == branchName)
    if quarter and quarter != "all":
        q = q.filter(BranchMonthlyProgressReport.quarter == quarter.upper())
    if monthNepali and monthNepali != "all":
        q = q.filter(BranchMonthlyProgressReport.month_nepali == monthNepali)
    if caoReviewStatus and caoReviewStatus != "all":
        q = q.filter(BranchMonthlyProgressReport.cao_review_status == caoReviewStatus)

    rows = q.order_by(BranchMonthlyProgressReport.created_at.desc()).all()
    on_time = sum(1 for r in rows if r.is_on_time is True)
    overdue = sum(1 for r in rows if r.is_on_time is False)
    pending_cao = sum(1 for r in rows if r.cao_review_status == "submitted")
    approved = sum(1 for r in rows if r.cao_review_status == "approved")

    return {
        "items": [r.to_dict() for r in rows],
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
    branch_name = str(payload.get("branchName") or DEFAULT_MUNICIPAL_BRANCHES[0]).strip()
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

    rep = BranchMonthlyProgressReport(
        id=str(uuid.uuid4()),
        tenant_id=ctx.write_tenant_id,
        action_plan_id=action_plan_id,
        branch_name=branch_name,
        fiscal_year=fy,
        month_nepali=month_np,
        quarter=quarter,
        physical_achieved_qty=_safe_float(payload.get("physicalAchievedQty")),
        physical_progress_percent=_safe_float(payload.get("physicalProgressPercent")),
        monthly_expenditure_npr=_safe_float(payload.get("monthlyExpenditureNpr")),
        cumulative_expenditure_npr=_safe_float(payload.get("cumulativeExpenditureNpr")),
        challenges_faced=payload.get("challengesFaced"),
        corrective_actions=payload.get("correctiveActions"),
        next_month_plan=payload.get("nextMonthPlan"),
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
        plan_q = plan_q.filter(ActionPlanItem.branch_name == branchName)
        rep_q = rep_q.filter(BranchMonthlyProgressReport.branch_name == branchName)
    if q_filter in ("Q1", "Q2", "Q3", "Q4"):
        rep_q = rep_q.filter(BranchMonthlyProgressReport.quarter == q_filter)

    plans = plan_q.all()
    reports = rep_q.all()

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
                "_progressValues": [],
            },
        )

    for p in plans:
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

    for r in reports:
        row = _ensure_branch(r.branch_name)
        row["monthlyReportsCount"] += 1
        row["reportedExpenditureNpr"] += _safe_float(r.monthly_expenditure_npr)
        row["_progressValues"].append(_safe_float(r.physical_progress_percent))
        if r.cao_review_status == "approved":
            row["approvedReportsCount"] += 1
        if r.is_on_time:
            row["onTimeReportsCount"] += 1

    branch_rows = []
    for r in by_branch.values():
        pvals = r.pop("_progressValues")
        r["avgPhysicalProgressPercent"] = round(sum(pvals) / len(pvals), 1) if pvals else 0.0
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
) -> Dict[str, Any]:
    """Idempotently upserts Red Book Budget + ActionPlanItem rows into PostgreSQL."""
    fy = _normalize_nepali_fy(fiscal_year) if _FY_BANNER_RE.search(fiscal_year or "") else str(fiscal_year).strip()
    weights = (0.25, 0.25, 0.25, 0.25) if quarter_split_mode == "equal" else (0.15, 0.35, 0.35, 0.15)

    def _scope_q(q, model):
        if allowed_tenant_ids:
            col = getattr(model, "tenant_id")
            if tenant_id == "panchpokhari" or "panchpokhari" in [x.lower() for x in allowed_tenant_ids]:
                return q.filter((col.in_(allowed_tenant_ids)) | (col.is_(None)))
            return q.filter(col.in_(allowed_tenant_ids))
        return q.filter(getattr(model, "tenant_id") == tenant_id)

    existing_plans = _scope_q(db.query(ActionPlanItem), ActionPlanItem).filter(ActionPlanItem.fiscal_year == fy).all()
    plan_by_key: Dict[Tuple[str, str, str], ActionPlanItem] = {
        ((p.sub_head_no or "").strip(), (p.program_title or "").strip().lower(), (p.remarks or "").strip().lower()): p
        for p in existing_plans
    }

    existing_budgets = _scope_q(db.query(Budget).filter(Budget.deleted_at.is_(None)), Budget).filter(Budget.fiscal_year == fy).all()
    budget_by_key: Dict[Tuple[str, str, str, str], Budget] = {
        ((b.sub_head_no or "").strip(), (b.title or "").strip().lower(), (b.source_of_fund or "").strip().lower(), (b.description or "").strip().lower()): b
        for b in existing_budgets
    }

    created_count = 0
    updated_count = 0
    budgets_created = 0
    budgets_updated = 0
    freeze_risk_count = 0

    for row in rows[:2000]:
        title = str(row.get("programTitle") or "").strip()
        if not title:
            continue
        serial_no = str(row.get("serialNo") or "").strip()
        sub_head = str(row.get("subHeadNo") or "").strip()
        sector = str(row.get("sector") or "पूर्वाधार विकास").strip()
        sub_sector = str(row.get("subSector") or "").strip()
        cost_center = str(row.get("costCenter") or "").strip()
        source_fund = str(row.get("sourceOfFund") or "आन्तरीक स्रोत").strip()
        branch_name = str(row.get("branchName") or DEFAULT_MUNICIPAL_BRANCHES[0]).strip()
        ward_num = _safe_int(row.get("wardNumber") or 0)
        unit = str(row.get("measurableUnit") or "इकाई").strip()
        phys_tgt = _safe_float(row.get("annualPhysicalTarget") or 1) or 1.0
        amt = _safe_float(row.get("annualBudgetNpr") or 0)
        proc_method = str(row.get("procurementMethod") or "users_committee").strip()
        q_focus = str(row.get("quarterFocus") or "Q2").upper()
        contract_bs = row.get("contractTargetDateBs") or (
            "२०८३-१०-१५" if q_focus == "Q3" else ("२०८४-०१-१५" if q_focus == "Q4" else default_contract_bs)
        )
        remarks_key = " | ".join(p for p in (f"क्र.सं. {serial_no}" if serial_no else "", cost_center, source_fund) if p)
        budget_desc = " | ".join(p for p in (f"क्र.सं. {serial_no}" if serial_no else "", f"उपक्षेत्र: {sub_sector}" if sub_sector else "", cost_center) if p)

        # Use exact Excel Q1..Q4 financial targets when provided
        ex_q1 = row.get("q1FinancialTarget")
        ex_q2 = row.get("q2FinancialTarget")
        ex_q3 = row.get("q3FinancialTarget")
        ex_q4 = row.get("q4FinancialTarget")
        has_ex_q = ex_q1 is not None and ex_q2 is not None and ex_q3 is not None and ex_q4 is not None
        if has_ex_q and (_safe_float(ex_q1) + _safe_float(ex_q2) + _safe_float(ex_q3) + _safe_float(ex_q4)) > 0:
            q1f, q2f, q3f, q4f = _safe_float(ex_q1), _safe_float(ex_q2), _safe_float(ex_q3), _safe_float(ex_q4)
            denom = (q1f + q2f + q3f + q4f) or amt or 1.0
            q1p, q2p, q3p, q4p = (round(phys_tgt * (q / denom), 2) for q in (q1f, q2f, q3f, q4f))
        else:
            q1p, q2p, q3p, q4p = (round(phys_tgt * w, 2) for w in weights)
            q1f, q2f, q3f, q4f = (round(amt * w, 2) for w in weights)

        freeze_flag = _compute_freeze_risk(contract_bs, q_focus, q4f, amt)
        if freeze_flag:
            freeze_risk_count += 1

        linked_budget_id: Optional[str] = None
        b_key = (sub_head, title.lower(), source_fund.lower(), budget_desc.lower())
        if sync_red_book:
            b_obj = budget_by_key.get(b_key)
            is_capital = sub_head.translate(_NEP_TO_ENG).startswith("3") or "पुँजीगत" in source_fund or amt >= 500000
            if b_obj is None:
                b_obj = Budget(
                    id=uuid.uuid4(),
                    tenant_id=tenant_id,
                    title=title,
                    sub_head_no=sub_head or None,
                    fiscal_year=fy,
                    sector=sector,
                    ward_number=ward_num or None,
                    allocated_amount=amt,
                    released_amount=0,
                    spent_amount=0,
                    source_of_fund=source_fund,
                    description=budget_desc or None,
                    expense_type="पुँजीगत खर्च" if is_capital else "चालु खर्च",
                    type="capital" if is_capital else "recurrent",
                    status="सक्रिय",
                    approval_state="स्विकृत भएको",
                )
                db.add(b_obj)
                budget_by_key[b_key] = b_obj
                budgets_created += 1
            else:
                b_obj.sector = sector
                b_obj.allocated_amount = amt
                if ward_num:
                    b_obj.ward_number = ward_num
                budgets_updated += 1
            linked_budget_id = str(b_obj.id)

        ap_key = (sub_head, title.lower(), remarks_key.lower())
        ap = plan_by_key.get(ap_key)
        if ap is None:
            ap = ActionPlanItem(
                id=str(uuid.uuid4()),
                tenant_id=tenant_id,
                fiscal_year=fy,
                branch_name=branch_name,
                budget_id=linked_budget_id,
                sub_head_no=sub_head or None,
                program_title=title,
                sector=sector,
                ward_number=ward_num,
                measurable_unit=unit,
                annual_physical_target=phys_tgt,
                annual_budget_npr=amt,
                q1_physical_target=q1p,
                q2_physical_target=q2p,
                q3_physical_target=q3p,
                q4_physical_target=q4p,
                q1_financial_target=q1f,
                q2_financial_target=q2f,
                q3_financial_target=q3f,
                q4_financial_target=q4f,
                procurement_method=proc_method,
                contract_target_date_bs=contract_bs,
                quarter_focus=q_focus,
                freeze_risk_flag=freeze_flag,
                status="approved",
                remarks=remarks_key or None,
            )
            db.add(ap)
            plan_by_key[ap_key] = ap
            created_count += 1
        else:
            ap.branch_name = branch_name
            ap.sector = sector
            ap.ward_number = ward_num
            ap.measurable_unit = unit
            ap.annual_physical_target = phys_tgt
            ap.annual_budget_npr = amt
            ap.q1_physical_target, ap.q2_physical_target, ap.q3_physical_target, ap.q4_physical_target = q1p, q2p, q3p, q4p
            ap.q1_financial_target, ap.q2_financial_target, ap.q3_financial_target, ap.q4_financial_target = q1f, q2f, q3f, q4f
            ap.procurement_method = proc_method
            ap.contract_target_date_bs = contract_bs
            ap.quarter_focus = q_focus
            ap.freeze_risk_flag = freeze_flag
            if linked_budget_id and not ap.budget_id:
                ap.budget_id = linked_budget_id
            updated_count += 1

    db.commit()
    return {
        "fiscalYear": fy,
        "createdCount": created_count,
        "updatedCount": updated_count,
        "budgetsCreated": budgets_created,
        "budgetsUpdated": budgets_updated,
        "freezeRiskCount": freeze_risk_count,
    }


@router.post("/parse-budget-excel")
async def parse_red_book_excel(
    file: UploadFile = File(...),
    amountUnit: str = Form("npr"),
    columnMapJson: Optional[str] = Form(None),
    _user: Any = Depends(require_staff_access),
):
    """
    Parses .xls (BIFF or HTML table), .xlsx, or .csv Red Book/SuTRA budget exports,
    detects 2-row merged headers, Q1..Q4 splits, cost centers & suggests branch mappings.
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
        except Exception:
            pass

    try:
        return parse_red_book_spreadsheet_bytes(raw, fname, amount_unit=amountUnit, custom_column_map=custom_map)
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
    default_contract_bs = payload.get("defaultContractDateBs") or "२०८३-०८-२५"
    rows = payload.get("rows") or []
    if not isinstance(rows, list) or not rows:
        raise HTTPException(status_code=400, detail="इम्पोर्ट गर्न कम्तीमा एक कार्यक्रम हरफ आवश्यक छ।")

    return commit_red_book_rows_to_db(
        db=db,
        tenant_id=ctx.write_tenant_id,
        allowed_tenant_ids=ctx.allowed_tenant_ids,
        fiscal_year=fy,
        rows=rows,
        quarter_split_mode=split_mode,
        sync_red_book=sync_red_book,
        default_contract_bs=default_contract_bs,
    )
