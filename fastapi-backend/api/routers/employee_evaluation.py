"""HRMS Staff Performance Evaluation Router (7-Day SLA + Quarterly Progress + Attendance/Uniform/Conduct + CAO Scoring)."""
from datetime import datetime
from typing import Any, Dict, List, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from core.database import get_db
from core.fiscal_year import get_tenant_active_fiscal_year
from core.permissions import (
    require_admin_access,
    require_staff_access,
    require_tenant_roles,
)
from core.tenant import TenantContext, get_tenant_context
from models.action_plan import ActionPlanItem, BranchMonthlyProgressReport
from models.branch import Branch
from models.employee import Employee
from models.employee_evaluation import StaffPerformanceEvaluation
from models.employee_task import EmployeeTask
from models.fiscal_year import FiscalYear
from models.municipality import MunicipalityProfile
from models.user import User, UserRole

router = APIRouter(
    prefix="/api/v1/employee-evaluations",
    tags=["Staff Performance Evaluation"],
)

CAO_SCORING_ROLES = (UserRole.CAO, UserRole.SUPER_ADMIN, UserRole.ADMIN)

BRANCH_FAMILY_GROUPS: List[List[str]] = [
    ["सामान्य प्रशासन", "प्रशासन तथा आन्तरिक", "प्रशासन तथा सुशासन", "ADM", "ADMIN"],
    ["पूर्वाधार", "इन्जिनियरिङ", "INF"],
    ["स्वास्थ्य", "HLT", "HEALTH"],
    ["शिक्षा", "युवा तथा खेलकुद", "EDU"],
    ["कृषि", "पशुपन्छी", "AGR"],
    ["सामाजिक", "महिला", "बालबालिका", "समावेशीकरण", "SOC", "WC"],
    ["राजस्व", "आर्थिक प्रशासन", "लेखा", "REV", "FIN"],
    ["विपद्", "वातावरण", "ENV", "DIS"],
    ["सूचना प्रविधि", "IT", "ई-गभर्नेन्स"],
]


def _clamp(val: Any, low: float = 0.0, high: float = 10.0) -> float:
    try:
        num = float(val if val is not None else 0.0)
    except (TypeError, ValueError):
        num = 0.0
    return round(max(low, min(high, num)), 2)


def _safe_float(val: Any) -> float:
    try:
        return float(val or 0.0)
    except (TypeError, ValueError):
        return 0.0


def _safe_int(val: Any) -> int:
    try:
        return int(round(float(val or 0)))
    except (TypeError, ValueError):
        return 0


def _active_fy(db: Session, ctx: TenantContext) -> str:
    return get_tenant_active_fiscal_year(db, ctx)


def _compute_grade(total_score: float, has_any_score: bool = True) -> str:
    if not has_any_score and total_score <= 0:
        return "मूल्याङ्कन बाँकी"
    if total_score >= 90:
        return "क+ (अति उत्कृष्ट)"
    if total_score >= 80:
        return "क (उत्कृष्ट)"
    if total_score >= 65:
        return "ख (राम्रो)"
    if total_score >= 50:
        return "ग (सन्तोषजनक)"
    return "घ (सुधार आवश्यक)"


def _recalculate_totals(ev: StaffPerformanceEvaluation) -> None:
    auto_b = _safe_float(ev.auto_branch_score)
    auto_t = _safe_float(ev.auto_task_score)
    att = _clamp(ev.attendance_score, 0.0, 10.0)
    dress = _clamp(ev.dress_code_score, 0.0, 10.0)
    cond = _clamp(ev.conduct_score, 0.0, 10.0)

    c_exec = _clamp(ev.cao_execution_score, 0.0, 10.0)
    c_disc = _clamp(ev.cao_discipline_score, 0.0, 10.0)
    c_spec = _clamp(ev.cao_special_score, 0.0, 10.0)
    c_tot = round(c_exec + c_disc + c_spec, 2)

    ev.attendance_score = att
    ev.dress_code_score = dress
    ev.conduct_score = cond
    ev.cao_execution_score = c_exec
    ev.cao_discipline_score = c_disc
    ev.cao_special_score = c_spec
    ev.cao_total_score = c_tot

    total = round(min(100.0, auto_b + auto_t + att + dress + cond + c_tot), 2)
    ev.total_score = total
    has_any = total > 0 or ev.status in ("conduct_scored", "cao_approved")
    ev.grade = _compute_grade(total, has_any_score=has_any)


def _resolve_branch_matchers(
    db: Session,
    ctx: TenantContext,
    employee: Employee,
    all_branches: Optional[List[Branch]] = None,
) -> Dict[str, Any]:
    dept = (employee.department or "").strip()
    bcode = (employee.branch_code or "").strip()
    branches = all_branches if all_branches is not None else ctx.filter_query(db.query(Branch), Branch).all()

    matched_names = set()
    matched_ids = set()
    if dept:
        matched_names.add(dept)

    for b in branches:
        if (bcode and (b.code or "").strip().upper() == bcode.upper()) or (dept and b.name.strip() == dept):
            matched_ids.add(b.id)
            matched_names.add(b.name.strip())

    # Family keyword fallback so slight branch naming differences still link
    family_keywords: List[str] = []
    haystack = f"{dept} {bcode}".lower()
    for grp in BRANCH_FAMILY_GROUPS:
        if any(kw.lower() in haystack for kw in grp):
            family_keywords.extend(grp)

    return {
        "matchedNames": sorted(matched_names),
        "matchedIds": sorted(matched_ids),
        "familyKeywords": family_keywords,
    }


def _name_matches_branch(candidate_name: Optional[str], matchers: Dict[str, Any]) -> bool:
    name = (candidate_name or "").strip()
    if not name:
        return False
    if name in matchers["matchedNames"]:
        return True
    name_low = name.lower()
    return any(kw.lower() in name_low for kw in matchers["familyKeywords"])


def compute_employee_live_metrics(
    db: Session,
    ctx: TenantContext,
    employee: Employee,
    fiscal_year: str,
    quarter: str,
    all_branches: Optional[List[Branch]] = None,
    all_plans: Optional[List[ActionPlanItem]] = None,
    all_reports: Optional[List[BranchMonthlyProgressReport]] = None,
    all_tasks: Optional[List[EmployeeTask]] = None,
) -> Dict[str, Any]:
    q_norm = (quarter or "Q1").upper()
    matchers = _resolve_branch_matchers(db, ctx, employee, all_branches=all_branches)

    plans_pool = (
        all_plans
        if all_plans is not None
        else ctx.filter_query(db.query(ActionPlanItem), ActionPlanItem)
        .filter(ActionPlanItem.fiscal_year == fiscal_year)
        .all()
    )
    reports_pool = (
        all_reports
        if all_reports is not None
        else ctx.filter_query(db.query(BranchMonthlyProgressReport), BranchMonthlyProgressReport)
        .filter(BranchMonthlyProgressReport.fiscal_year == fiscal_year)
        .all()
    )
    tasks_pool = (
        all_tasks
        if all_tasks is not None
        else ctx.filter_query(db.query(EmployeeTask), EmployeeTask).all()
    )

    branch_plans = [
        p for p in plans_pool
        if (p.branch_id and p.branch_id in matchers["matchedIds"]) or _name_matches_branch(p.branch_name, matchers)
    ]
    branch_reports = [
        r for r in reports_pool
        if _name_matches_branch(r.branch_name, matchers)
        and (q_norm in ("ALL", "ANNUAL") or (r.quarter or "").upper() == q_norm)
    ]

    plan_count = len(branch_plans)
    freeze_risk_cnt = sum(1 for p in branch_plans if p.freeze_risk_flag)
    quarterly_target_npr = 0.0
    for p in branch_plans:
        if q_norm == "Q1":
            quarterly_target_npr += _safe_float(p.q1_financial_target)
        elif q_norm == "Q2":
            quarterly_target_npr += _safe_float(p.q2_financial_target)
        elif q_norm == "Q3":
            quarterly_target_npr += _safe_float(p.q3_financial_target)
        elif q_norm == "Q4":
            quarterly_target_npr += _safe_float(p.q4_financial_target)
        else:
            quarterly_target_npr += _safe_float(p.annual_budget_npr)

    rep_count = len(branch_reports)
    on_time_cnt = sum(1 for r in branch_reports if r.is_on_time is True)
    overdue_cnt = sum(1 for r in branch_reports if r.is_on_time is False)
    approved_cnt = sum(1 for r in branch_reports if r.cao_review_status == "approved")
    revision_cnt = sum(1 for r in branch_reports if r.cao_review_status == "revision_requested")
    reported_exp = sum(_safe_float(r.monthly_expenditure_npr) for r in branch_reports)
    avg_phys = (
        round(sum(_safe_float(r.physical_progress_percent) for r in branch_reports) / rep_count, 1)
        if rep_count > 0
        else 0.0
    )
    fin_pct = round((reported_exp / quarterly_target_npr) * 100.0, 1) if quarterly_target_npr > 0 else 0.0

    emp_uid = str(employee.user_id or "").strip()
    personal_reps = [r for r in branch_reports if emp_uid and str(r.submitted_by_user_id or "") == emp_uid]
    personal_on_time = sum(1 for r in personal_reps if r.is_on_time is True)

    emp_tasks = []
    for t in tasks_pool:
        collabs = t.collaborator_ids if isinstance(t.collaborator_ids, list) else []
        if t.assignee_id == employee.id or employee.id in collabs:
            emp_tasks.append(t)

    total_tasks = len(emp_tasks)
    completed_tasks = sum(1 for t in emp_tasks if (t.status or "").lower() in ("completed", "done"))
    in_progress_tasks = sum(1 for t in emp_tasks if (t.status or "").lower() == "in progress")
    todo_tasks = max(0, total_tasks - completed_tasks - in_progress_tasks)

    is_head = bool(employee.is_department_head)
    has_branch_data = rep_count > 0 or plan_count > 0

    if is_head:
        branch_max = 30.0
        task_max = 10.0
        sla_part = (on_time_cnt / rep_count) * 10.0 if rep_count > 0 else 0.0
        approval_part = (approved_cnt / rep_count) * 5.0 if rep_count > 0 else 0.0
        sla_score = round(sla_part + approval_part, 2)

        progress_combined = ((min(avg_phys, 100.0) + min(fin_pct, 100.0)) / 2.0) / 100.0 * 10.0 if has_branch_data else 0.0
        if plan_count > 0:
            freeze_part = ((plan_count - freeze_risk_cnt) / plan_count) * 5.0
        elif rep_count > 0:
            freeze_part = 5.0
        else:
            freeze_part = 0.0
        progress_score = round(progress_combined + freeze_part, 2)
        auto_branch_score = round(min(branch_max, sla_score + progress_score), 2)
        auto_task_score = round((completed_tasks / total_tasks) * task_max, 2) if total_tasks > 0 else 0.0
    else:
        branch_max = 20.0
        task_max = 20.0
        sla_part = (on_time_cnt / rep_count) * 7.0 if rep_count > 0 else 0.0
        approval_or_personal = (
            (personal_on_time / len(personal_reps)) * 3.0
            if len(personal_reps) > 0
            else ((approved_cnt / rep_count) * 3.0 if rep_count > 0 else 0.0)
        )
        sla_score = round(sla_part + approval_or_personal, 2)

        progress_score = (
            round(((min(avg_phys, 100.0) + min(fin_pct, 100.0)) / 2.0) / 100.0 * 10.0, 2)
            if has_branch_data
            else 0.0
        )
        auto_branch_score = round(min(branch_max, sla_score + progress_score), 2)
        auto_task_score = round((completed_tasks / total_tasks) * task_max, 2) if total_tasks > 0 else 0.0

    return {
        "branchMaxScore": branch_max,
        "taskMaxScore": task_max,
        "slaOnTimeScore": sla_score,
        "branchProgressScore": progress_score,
        "autoBranchScore": auto_branch_score,
        "autoTaskScore": auto_task_score,
        "snapshot": {
            "branchMatchedNames": matchers["matchedNames"],
            "hasBranchReportData": has_branch_data,
            "planCount": plan_count,
            "freezeRiskPlansCount": freeze_risk_cnt,
            "quarterlyTargetNpr": round(quarterly_target_npr, 2),
            "reportedExpenditureNpr": round(reported_exp, 2),
            "financialProgressPercent": fin_pct,
            "avgPhysicalProgressPercent": avg_phys,
            "monthlyReportsCount": rep_count,
            "onTimeReportsCount": on_time_cnt,
            "overdueReportsCount": overdue_cnt,
            "approvedReportsCount": approved_cnt,
            "revisionRequestedCount": revision_cnt,
            "personalSubmittedReportsCount": len(personal_reps),
            "personalOnTimeReportsCount": personal_on_time,
            "totalTasks": total_tasks,
            "completedTasks": completed_tasks,
            "inProgressTasks": in_progress_tasks,
            "todoTasks": todo_tasks,
            "syncedAt": datetime.utcnow().isoformat(),
        },
    }


def _apply_live_metrics_to_eval(ev: StaffPerformanceEvaluation, metrics: Dict[str, Any]) -> None:
    ev.branch_max_score = metrics["branchMaxScore"]
    ev.task_max_score = metrics["taskMaxScore"]
    ev.sla_on_time_score = metrics["slaOnTimeScore"]
    ev.branch_progress_score = metrics["branchProgressScore"]
    ev.auto_branch_score = metrics["autoBranchScore"]
    ev.auto_task_score = metrics["autoTaskScore"]
    ev.metrics_snapshot = metrics["snapshot"]


@router.get("")
@router.get("/")
def list_evaluations(
    fiscalYear: Optional[str] = Query(None),
    quarter: Optional[str] = Query(None),
    branchName: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    employeeId: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    q = ctx.filter_query(db.query(StaffPerformanceEvaluation), StaffPerformanceEvaluation)
    if fiscalYear and fiscalYear != "all":
        q = q.filter(StaffPerformanceEvaluation.fiscal_year == fiscalYear)
    if quarter and quarter != "all":
        q = q.filter(StaffPerformanceEvaluation.quarter == quarter.upper())
    if branchName and branchName != "all":
        q = q.filter(StaffPerformanceEvaluation.branch_name == branchName)
    if status and status != "all":
        q = q.filter(StaffPerformanceEvaluation.status == status)
    if employeeId:
        q = q.filter(StaffPerformanceEvaluation.employee_id == employeeId)

    rows = q.order_by(
        StaffPerformanceEvaluation.updated_at.desc(),
        StaffPerformanceEvaluation.employee_name.asc(),
    ).all()

    total_cnt = len(rows)
    avg_score = round(sum(_safe_float(r.total_score) for r in rows) / total_cnt, 1) if total_cnt else 0.0
    avg_conduct = (
        round(
            sum(
                _safe_float(r.attendance_score)
                + _safe_float(r.dress_code_score)
                + _safe_float(r.conduct_score)
                for r in rows
            )
            / total_cnt,
            1,
        )
        if total_cnt
        else 0.0
    )
    avg_cao = round(sum(_safe_float(r.cao_total_score) for r in rows) / total_cnt, 1) if total_cnt else 0.0
    approved_cnt = sum(1 for r in rows if r.status == "cao_approved")
    top_performers = sum(1 for r in rows if _safe_float(r.total_score) >= 80.0)
    always_uniform_cnt = sum(1 for r in rows if r.is_always_in_uniform)

    profile = ctx.filter_query(db.query(MunicipalityProfile), MunicipalityProfile).first()
    return {
        "items": [r.to_dict() for r in rows],
        "municipalityName": (profile.name_np if profile and profile.name_np else None)
        or (ctx.tenant.name_np if ctx.tenant and ctx.tenant.name_np else "स्थानीय तह"),
        "summary": {
            "totalEvaluations": total_cnt,
            "approvedCount": approved_cnt,
            "pendingCaoCount": sum(1 for r in rows if r.status != "cao_approved"),
            "averageScore": avg_score,
            "averageConductScore": avg_conduct,
            "averageCaoScore": avg_cao,
            "topPerformersCount": top_performers,
            "alwaysUniformCount": always_uniform_cnt,
        },
    }


@router.get("/employee/{employee_id}/live-metrics")
def get_employee_live_metrics(
    employee_id: str,
    fiscalYear: Optional[str] = Query(None),
    quarter: Optional[str] = Query("Q1"),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    emp = (
        ctx.filter_query(db.query(Employee), Employee)
        .filter(Employee.id == employee_id)
        .first()
    )
    if not emp:
        raise HTTPException(status_code=404, detail="कर्मचारी फेला परेन")

    fy = fiscalYear if (fiscalYear and fiscalYear != "all") else _active_fy(db, ctx)
    q_norm = (quarter or "Q1").upper()
    metrics = compute_employee_live_metrics(db, ctx, emp, fy, q_norm)

    existing_eval = (
        ctx.filter_query(db.query(StaffPerformanceEvaluation), StaffPerformanceEvaluation)
        .filter(
            StaffPerformanceEvaluation.employee_id == emp.id,
            StaffPerformanceEvaluation.fiscal_year == fy,
            StaffPerformanceEvaluation.quarter == q_norm,
        )
        .first()
    )

    return {
        "employeeId": emp.id,
        "employeeCode": emp.employee_id,
        "employeeName": emp.full_name,
        "designation": emp.designation,
        "branchName": emp.department,
        "isDepartmentHead": bool(emp.is_department_head),
        "fiscalYear": fy,
        "quarter": q_norm,
        "liveMetrics": metrics,
        "evaluation": existing_eval.to_dict() if existing_eval else None,
    }


@router.post("/generate-quarterly", status_code=201)
def generate_or_sync_quarterly_evaluations(
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _admin: Any = Depends(require_admin_access),
):
    fy = str(payload.get("fiscalYear") or _active_fy(db, ctx)).strip()
    q_norm = str(payload.get("quarter") or "Q1").strip().upper()
    period_type = "annual" if q_norm in ("ALL", "ANNUAL") else "quarterly"
    branch_filter = str(payload.get("branchName") or "").strip()
    target_emp_id = str(payload.get("employeeId") or "").strip()

    emp_q = ctx.filter_query(db.query(Employee), Employee)
    if target_emp_id:
        emp_q = emp_q.filter(Employee.id == target_emp_id)
    elif branch_filter and branch_filter != "all":
        emp_q = emp_q.filter(Employee.department == branch_filter)
    employees = emp_q.order_by(Employee.display_order.asc().nullslast(), Employee.full_name.asc()).all()

    # Pre-fetch tenant pools once so batch sync is fast
    all_branches = ctx.filter_query(db.query(Branch), Branch).all()
    all_plans = (
        ctx.filter_query(db.query(ActionPlanItem), ActionPlanItem)
        .filter(ActionPlanItem.fiscal_year == fy)
        .all()
    )
    all_reports = (
        ctx.filter_query(db.query(BranchMonthlyProgressReport), BranchMonthlyProgressReport)
        .filter(BranchMonthlyProgressReport.fiscal_year == fy)
        .all()
    )
    all_tasks = ctx.filter_query(db.query(EmployeeTask), EmployeeTask).all()

    existing_rows = (
        ctx.filter_query(db.query(StaffPerformanceEvaluation), StaffPerformanceEvaluation)
        .filter(
            StaffPerformanceEvaluation.fiscal_year == fy,
            StaffPerformanceEvaluation.quarter == q_norm,
        )
        .all()
    )
    existing_by_emp = {r.employee_id: r for r in existing_rows}

    created_count = 0
    synced_count = 0
    results: List[Dict[str, Any]] = []

    for emp in employees:
        # Skip transferred-out employees unless explicitly requested
        if not target_emp_id and "सरुवा" in str(emp.service_status or ""):
            continue

        metrics = compute_employee_live_metrics(
            db,
            ctx,
            emp,
            fy,
            q_norm,
            all_branches=all_branches,
            all_plans=all_plans,
            all_reports=all_reports,
            all_tasks=all_tasks,
        )

        ev = existing_by_emp.get(emp.id)
        if not ev:
            ev = StaffPerformanceEvaluation(
                id=str(uuid.uuid4()),
                tenant_id=ctx.write_tenant_id,
                employee_id=emp.id,
                employee_code=emp.employee_id,
                employee_name=emp.full_name,
                designation=emp.designation,
                branch_name=emp.department or "सामान्य प्रशासन शाखा",
                branch_code=emp.branch_code,
                is_department_head=bool(emp.is_department_head),
                fiscal_year=fy,
                period_type=period_type,
                quarter=q_norm,
                status="draft",
            )
            _apply_live_metrics_to_eval(ev, metrics)
            _recalculate_totals(ev)
            db.add(ev)
            created_count += 1
        else:
            ev.employee_code = emp.employee_id
            ev.employee_name = emp.full_name
            ev.designation = emp.designation
            ev.branch_name = emp.department or ev.branch_name
            ev.branch_code = emp.branch_code
            ev.is_department_head = bool(emp.is_department_head)
            _apply_live_metrics_to_eval(ev, metrics)
            _recalculate_totals(ev)
            ev.updated_at = datetime.utcnow()
            synced_count += 1

        results.append(ev.to_dict())

    db.commit()
    return {
        "fiscalYear": fy,
        "quarter": q_norm,
        "createdCount": created_count,
        "syncedCount": synced_count,
        "items": results,
    }


@router.put("/{eval_id}")
def update_conduct_and_appraisal(
    eval_id: str,
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: Any = Depends(require_admin_access),
):
    ev = (
        ctx.filter_query(db.query(StaffPerformanceEvaluation), StaffPerformanceEvaluation)
        .filter(StaffPerformanceEvaluation.id == eval_id)
        .first()
    )
    if not ev:
        raise HTTPException(status_code=404, detail="मूल्याङ्कन अभिलेख फेला परेन")

    # Optional refresh of live SLA + task metrics if requested
    if payload.get("refreshAutoMetrics"):
        emp = ctx.filter_query(db.query(Employee), Employee).filter(Employee.id == ev.employee_id).first()
        if emp:
            metrics = compute_employee_live_metrics(db, ctx, emp, ev.fiscal_year, ev.quarter)
            _apply_live_metrics_to_eval(ev, metrics)

    # Attendance counters
    for py_field, json_key in (
        ("working_days", "workingDays"),
        ("present_days", "presentDays"),
        ("late_days", "lateDays"),
        ("leave_days", "leaveDays"),
        ("absent_days", "absentDays"),
        ("uniform_compliant_days", "uniformCompliantDays"),
    ):
        if json_key in payload:
            setattr(ev, py_field, max(0, _safe_int(payload[json_key])))

    # Compute attendance / dress scores automatically from day counts if requested
    if payload.get("autoComputeFromAttendanceDays") and (ev.working_days or 0) > 0:
        eff_present = max(0.0, float(ev.present_days or 0) - float(ev.late_days or 0) * 0.25)
        ev.attendance_score = _clamp((eff_present / float(ev.working_days)) * 10.0, 0.0, 10.0)
        if (ev.present_days or 0) > 0:
            ev.dress_code_score = _clamp(
                (float(ev.uniform_compliant_days or 0) / float(ev.present_days)) * 10.0,
                0.0,
                10.0,
            )
    else:
        if "attendanceScore" in payload:
            ev.attendance_score = _clamp(payload["attendanceScore"], 0.0, 10.0)
        if "dressCodeScore" in payload:
            ev.dress_code_score = _clamp(payload["dressCodeScore"], 0.0, 10.0)

    if "conductScore" in payload:
        ev.conduct_score = _clamp(payload["conductScore"], 0.0, 10.0)

    if "isAlwaysInUniform" in payload:
        ev.is_always_in_uniform = bool(payload["isAlwaysInUniform"])
    if "isPunctual" in payload:
        ev.is_punctual = bool(payload["isPunctual"])
    if "citizenFriendlyBehavior" in payload:
        ev.citizen_friendly_behavior = bool(payload["citizenFriendlyBehavior"])
    if "conductRemarks" in payload:
        ev.conduct_remarks = payload.get("conductRemarks")

    if "selfAppraisalNotes" in payload:
        ev.self_appraisal_notes = payload.get("selfAppraisalNotes")
        if payload.get("selfAppraisalNotes") and not ev.self_submitted_at:
            ev.self_submitted_at = datetime.utcnow()
    if "torHighlights" in payload:
        ev.tor_highlights = payload.get("torHighlights")

    ev.conduct_evaluated_by = str(getattr(current_user, "full_name", None) or getattr(current_user, "email", "Admin"))
    ev.conduct_evaluated_at = datetime.utcnow()
    if ev.status in ("draft", "revision_requested"):
        ev.status = "conduct_scored"

    _recalculate_totals(ev)
    ev.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(ev)
    return ev.to_dict()


@router.post("/{eval_id}/self-appraisal")
def submit_self_appraisal(
    eval_id: str,
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    ev = (
        ctx.filter_query(db.query(StaffPerformanceEvaluation), StaffPerformanceEvaluation)
        .filter(StaffPerformanceEvaluation.id == eval_id)
        .first()
    )
    if not ev:
        raise HTTPException(status_code=404, detail="मूल्याङ्कन अभिलेख फेला परेन")

    emp = ctx.filter_query(db.query(Employee), Employee).filter(Employee.id == ev.employee_id).first()
    role_val = current_user.role.value if hasattr(current_user.role, "value") else str(current_user.role or "").lower()
    is_admin = role_val in ("super_admin", "admin", "cao", "it_admin")
    if not is_admin and (not emp or str(emp.user_id or "") != str(current_user.id)):
        raise HTTPException(status_code=403, detail="आफ्नो मात्र स्व-मूल्याङ्कन पेश गर्न मिल्छ।")

    ev.self_appraisal_notes = payload.get("selfAppraisalNotes") or ""
    ev.tor_highlights = payload.get("torHighlights") or ""
    ev.self_submitted_at = datetime.utcnow()
    ev.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(ev)
    return ev.to_dict()


@router.post("/{eval_id}/cao-review")
def cao_score_and_review(
    eval_id: str,
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    cao_user: User = Depends(require_tenant_roles(*CAO_SCORING_ROLES)),
):
    """Chief Administrative Officer (प्रमुख प्रशासकीय अधिकृत) scores 0-30 marks and approves/returns evaluation."""
    ev = (
        ctx.filter_query(db.query(StaffPerformanceEvaluation), StaffPerformanceEvaluation)
        .filter(StaffPerformanceEvaluation.id == eval_id)
        .first()
    )
    if not ev:
        raise HTTPException(status_code=404, detail="मूल्याङ्कन अभिलेख फेला परेन")

    if "caoExecutionScore" in payload:
        ev.cao_execution_score = _clamp(payload["caoExecutionScore"], 0.0, 10.0)
    if "caoDisciplineScore" in payload:
        ev.cao_discipline_score = _clamp(payload["caoDisciplineScore"], 0.0, 10.0)
    if "caoSpecialScore" in payload:
        ev.cao_special_score = _clamp(payload["caoSpecialScore"], 0.0, 10.0)
    if "caoRemarks" in payload:
        ev.cao_remarks = payload.get("caoRemarks") or ""

    decision = str(payload.get("decision") or "approved").lower()
    if decision not in ("approved", "revision_requested", "draft_saved"):
        raise HTTPException(status_code=400, detail="अमान्य CAO निर्णय (approved, revision_requested वा draft_saved मात्र)")

    now = datetime.utcnow()
    ev.cao_reviewer_user_id = str(getattr(cao_user, "id", ""))
    ev.cao_reviewer_name = str(getattr(cao_user, "full_name", None) or getattr(cao_user, "email", "प्रमुख प्रशासकीय अधिकृत"))
    ev.cao_reviewed_at = now

    if decision == "approved":
        ev.status = "cao_approved"
    elif decision == "revision_requested":
        ev.status = "revision_requested"

    _recalculate_totals(ev)
    ev.updated_at = now
    db.commit()
    db.refresh(ev)
    return ev.to_dict()


@router.delete("/{eval_id}")
def delete_evaluation(
    eval_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _admin: User = Depends(require_tenant_roles(*CAO_SCORING_ROLES)),
):
    ev = (
        ctx.filter_query(db.query(StaffPerformanceEvaluation), StaffPerformanceEvaluation)
        .filter(StaffPerformanceEvaluation.id == eval_id)
        .first()
    )
    if not ev:
        raise HTTPException(status_code=404, detail="मूल्याङ्कन अभिलेख फेला परेन")
    db.delete(ev)
    db.commit()
    return {"message": "मूल्याङ्कन अभिलेख हटाइयो", "id": eval_id}
