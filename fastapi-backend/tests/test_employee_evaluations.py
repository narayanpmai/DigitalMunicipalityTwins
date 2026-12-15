"""Tests for HRMS Staff Performance Evaluation (7-Day SLA, Quarterly Rollup, Attendance/Uniform/Conduct & CAO Scoring)."""
from datetime import datetime, timedelta
import uuid

from api.routers.auth import get_current_user
from core.database import SessionLocal
from main import app
from models.action_plan import ActionPlanItem, BranchMonthlyProgressReport
from models.employee import Employee
from models.employee_evaluation import StaffPerformanceEvaluation
from models.employee_task import EmployeeTask
from models.user import UserRole
from tests.conftest import make_test_user


def test_evaluation_rbac_and_cao_restriction(client):
    tenant = "helambu"
    assert client.get("/api/v1/employee-evaluations", headers={"X-Tenant-Id": tenant}).status_code == 401

    citizen = make_test_user(UserRole.PUBLIC_CITIZEN, tenant_id=tenant, user_id="pub-eval-1")
    app.dependency_overrides[get_current_user] = lambda: citizen
    assert client.get("/api/v1/employee-evaluations", headers={"X-Tenant-Id": tenant}).status_code == 403

    staff = make_test_user(UserRole.DATA_ENTRY, tenant_id=tenant, user_id="staff-eval-1")
    app.dependency_overrides[get_current_user] = lambda: staff
    assert client.get("/api/v1/employee-evaluations", headers={"X-Tenant-Id": tenant}).status_code == 200
    assert (
        client.post(
            "/api/v1/employee-evaluations/generate-quarterly",
            headers={"X-Tenant-Id": tenant},
            json={"fiscalYear": "२०८१/०८२", "quarter": "Q1"},
        ).status_code
        == 403
    )

    planner = make_test_user(UserRole.PLANNING_OFFICER, tenant_id=tenant, user_id="plan-eval-1")
    app.dependency_overrides[get_current_user] = lambda: planner
    assert (
        client.post(
            "/api/v1/employee-evaluations/nonexistent/cao-review",
            headers={"X-Tenant-Id": tenant},
            json={"caoExecutionScore": 8, "decision": "approved"},
        ).status_code
        == 403
    )


def test_full_evaluation_sla_attendance_uniform_conduct_and_cao_scoring(client):
    tenant = "helambu"
    tag = uuid.uuid4().hex[:6].upper()
    fy = "२०८१/०८२"
    quarter = "Q1"
    branch_name = "स्वास्थ्य शाखा"

    db = SessionLocal()
    emp_id = f"emp-eval-{tag}"
    plan_id = f"ap-eval-{tag}"
    rep_id = f"rep-eval-{tag}"
    task_id = f"task-eval-{tag}"
    created_eval_ids = []

    try:
        db.add(
            Employee(
                id=emp_id,
                tenant_id=tenant,
                employee_id=f"EMP-{tag}",
                full_name=f"डा. परीक्षण शर्मा {tag}",
                department=branch_name,
                designation="स्वास्थ्य संयोजक",
                is_department_head=True,
                service_status="कार्यरत (Active)",
            )
        )
        db.add(
            ActionPlanItem(
                id=plan_id,
                tenant_id=tenant,
                fiscal_year=fy,
                branch_name=branch_name,
                program_title=f"Health Program {tag}",
                annual_budget_npr=100000,
                q1_financial_target=50000,
                quarter_focus="Q1",
                freeze_risk_flag=False,
            )
        )
        now = datetime.utcnow()
        db.add(
            BranchMonthlyProgressReport(
                id=rep_id,
                tenant_id=tenant,
                action_plan_id=plan_id,
                branch_name=branch_name,
                fiscal_year=fy,
                month_nepali="साउन",
                quarter=quarter,
                physical_progress_percent=100,
                monthly_expenditure_npr=50000,
                sla_due_date_ad=now + timedelta(days=5),
                submitted_at=now,
                is_on_time=True,
                cao_review_status="approved",
            )
        )
        db.add(
            EmployeeTask(
                id=task_id,
                tenant_id=tenant,
                title=f"Health Task {tag}",
                department=branch_name,
                assignee_id=emp_id,
                status="Completed",
            )
        )
        db.commit()

        # 1. Generate quarterly evaluation as Planning Officer / Admin
        planner = make_test_user(UserRole.PLANNING_OFFICER, tenant_id=tenant, user_id="plan-eval-2")
        app.dependency_overrides[get_current_user] = lambda: planner

        gen_res = client.post(
            "/api/v1/employee-evaluations/generate-quarterly",
            headers={"X-Tenant-Id": tenant},
            json={"fiscalYear": fy, "quarter": quarter, "employeeId": emp_id},
        )
        assert gen_res.status_code == 201
        gen_data = gen_res.json()
        assert len(gen_data["items"]) == 1
        ev = gen_data["items"][0]
        created_eval_ids.append(ev["id"])

        assert ev["isDepartmentHead"] is True
        assert ev["branchMaxScore"] == 30.0
        assert ev["taskMaxScore"] == 10.0
        assert ev["autoBranchScore"] == 30.0
        assert ev["autoTaskScore"] == 10.0
        assert ev["metricsSnapshot"]["onTimeReportsCount"] >= 1
        assert ev["metricsSnapshot"]["completedTasks"] == 1

        # 2. Score Regular Attendance, Uniform/Dress Code & Conduct
        upd_res = client.put(
            f"/api/v1/employee-evaluations/{ev['id']}",
            headers={"X-Tenant-Id": tenant},
            json={
                "autoComputeFromAttendanceDays": True,
                "workingDays": 60,
                "presentDays": 60,
                "lateDays": 0,
                "leaveDays": 0,
                "absentDays": 0,
                "uniformCompliantDays": 60,
                "conductScore": 9.5,
                "isAlwaysInUniform": True,
                "isPunctual": True,
                "citizenFriendlyBehavior": True,
                "conductRemarks": "नियमित पोशाक, समयपालना र उत्कृष्ट आचरण।",
                "selfAppraisalNotes": "सबै मासिक प्रतिवेदन ७ दिनभित्र पेश गरिएको।",
            },
        )
        assert upd_res.status_code == 200
        ev2 = upd_res.json()
        assert ev2["attendanceScore"] == 10.0
        assert ev2["dressCodeScore"] == 10.0
        assert ev2["conductScore"] == 9.5
        assert ev2["conductTotalScore"] == 29.5
        assert ev2["status"] == "conduct_scored"

        # 3. CAO scoring and final approval (only CAO/Admin/SuperAdmin)
        cao = make_test_user(UserRole.CAO, tenant_id=tenant, user_id="cao-eval-1")
        app.dependency_overrides[get_current_user] = lambda: cao

        cao_res = client.post(
            f"/api/v1/employee-evaluations/{ev['id']}/cao-review",
            headers={"X-Tenant-Id": tenant},
            json={
                "caoExecutionScore": 9.0,
                "caoDisciplineScore": 9.5,
                "caoSpecialScore": 8.5,
                "caoRemarks": "शाखाको कार्यसम्पादन तथा अनुशासन उत्कृष्ट रहेको।",
                "decision": "approved",
            },
        )
        assert cao_res.status_code == 200
        ev3 = cao_res.json()
        assert ev3["caoTotalScore"] == 27.0
        assert ev3["totalScore"] == 96.5
        assert ev3["grade"] == "क+ (अति उत्कृष्ट)"
        assert ev3["status"] == "cao_approved"

    finally:
        for eid in created_eval_ids:
            db.query(StaffPerformanceEvaluation).filter(StaffPerformanceEvaluation.id == eid).delete()
        db.query(EmployeeTask).filter(EmployeeTask.id == task_id).delete()
        db.query(BranchMonthlyProgressReport).filter(BranchMonthlyProgressReport.id == rep_id).delete()
        db.query(ActionPlanItem).filter(ActionPlanItem.id == plan_id).delete()
        db.query(Employee).filter(Employee.id == emp_id).delete()
        db.commit()
        db.close()
