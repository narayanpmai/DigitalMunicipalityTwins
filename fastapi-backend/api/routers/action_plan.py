"""Red Book Action Plan, Procurement Plan & Branch Monthly (7-Day SLA) / Quarterly Reporting Router."""
from datetime import datetime, timedelta
import re
from typing import Any, Dict, List, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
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


def _safe_float(val: Any) -> float:
    try:
        if val is None or val == "":
            return 0.0
        return float(str(val).replace(",", "").strip())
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
