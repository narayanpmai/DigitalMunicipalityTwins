"""Tests for Red Book Action Plans, Procurement Plan (Freeze Risk), 7-Day Branch Monthly SLA & Quarterly Rollup."""
from datetime import datetime, timedelta
import uuid

from api.routers.auth import get_current_user
from core.database import SessionLocal
from main import app
from models.action_plan import (
    ActionPlanItem,
    BranchMonthlyProgressReport,
    QuarterlyExecutiveReport,
)
from models.budget import Budget
from models.procurement import Procurement
from models.user import UserRole
from tests.conftest import make_test_user


def test_action_plans_rbac_and_cao_review_restriction(client):
    assert client.get("/api/v1/action-plans", headers={"X-Tenant-Id": "helambu"}).status_code == 401

    citizen = make_test_user(UserRole.PUBLIC_CITIZEN, tenant_id="helambu", user_id="pub-ap-1")
    app.dependency_overrides[get_current_user] = lambda: citizen
    assert client.get("/api/v1/action-plans", headers={"X-Tenant-Id": "helambu"}).status_code == 403

    # Regular branch staff can submit monthly reports, cannot run CAO review
    branch_staff = make_test_user(UserRole.DATA_ENTRY, tenant_id="helambu", user_id="staff-ap-1")
    app.dependency_overrides[get_current_user] = lambda: branch_staff
    assert client.get("/api/v1/action-plans", headers={"X-Tenant-Id": "helambu"}).status_code == 200
    assert (
        client.post(
            "/api/v1/action-plans/monthly-reports/nonexistent/cao-review",
            headers={"X-Tenant-Id": "helambu"},
            json={"decision": "approved"},
        ).status_code
        == 403
    )


def test_red_book_link_freeze_risk_procurement_push_sla_and_quarterly_rollup(client):
    tenant = "helambu"
    admin = make_test_user(UserRole.CAO, tenant_id=tenant, user_id="cao-ap-1")
    app.dependency_overrides[get_current_user] = lambda: admin

    tag = uuid.uuid4().hex[:6].upper()
    db = SessionLocal()
    created_budget_ids = []
    created_plan_ids = []
    created_report_ids = []
    created_proc_ids = []
    try:
        # 1. Seed 1 Red Book Budget row
        bid = uuid.uuid4()
        db.add(
            Budget(
                id=bid,
                tenant_id=tenant,
                title=f"Health Clinic Equipment {tag}",
                sub_head_no=f"RB-{tag}",
                expense_type="capital",
                fiscal_year="२०८१/०८२",
                sector="स्वास्थ्य",
                ward_number=1,
                allocated_amount=1000000,
                released_amount=1000000,
                spent_amount=0,
                status="approved",
            )
        )
        db.commit()
        created_budget_ids.append(bid)

        # 2. Verify unlinked-budgets finds it, and promote from-budget (Q2 contract -> freezeRiskFlag=False)
        unlinked = client.get("/api/v1/action-plans/unlinked-budgets?fiscalYear=२०८१/०८२", headers={"X-Tenant-Id": tenant})
        assert unlinked.status_code == 200
        assert any(it["id"] == str(bid) for it in unlinked.json()["items"])

        from_b = client.post(
            "/api/v1/action-plans/from-budget",
            headers={"X-Tenant-Id": tenant},
            json={
                "budgetIds": [str(bid)],
                "branchName": "स्वास्थ्य शाखा",
                "fiscalYear": "२०८१/०८२",
                "quarterFocus": "Q2",
                "contractTargetDateBs": "२०८१-०८-२०",
                "procurementMethod": "sq",
                "measurableUnit": "थान",
                "annualPhysicalTarget": 10,
            },
        )
        assert from_b.status_code == 201
        assert from_b.json()["createdCount"] == 1
        p1 = from_b.json()["items"][0]
        created_plan_ids.append(p1["id"])
        assert p1["freezeRiskFlag"] is False

        # 3. Create Q4 delayed plan -> triggers freezeRiskFlag=True
        p_late = client.post(
            "/api/v1/action-plans",
            headers={"X-Tenant-Id": tenant},
            json={
                "branchName": "पूर्वाधार विकास तथा इन्जिनियरिङ शाखा",
                "fiscalYear": "२०८१/०८२",
                "programTitle": f"Late Asar Plan {tag}",
                "measurableUnit": "कि.मि.",
                "annualPhysicalTarget": 2,
                "annualBudgetNpr": 2000000,
                "quarterFocus": "Q4",
                "contractTargetDateBs": "२०८२-०२-१०",
            },
        )
        assert p_late.status_code == 201
        assert p_late.json()["freezeRiskFlag"] is True
        created_plan_ids.append(p_late.json()["id"])

        # 4. Push timely plan to Procurement module
        push = client.post(f"/api/v1/action-plans/{p1['id']}/push-to-procurement", headers={"X-Tenant-Id": tenant})
        assert push.status_code == 200
        assert push.json()["alreadyPushed"] is False
        created_proc_ids.append(uuid.UUID(push.json()["procurementId"]))

        # 5. Branch Monthly Report: 1 On-Time (future SLA) + 1 Overdue (past SLA), CAO Approval & Quarterly Rollup
        future_sla = (datetime.utcnow() + timedelta(days=5)).isoformat()
        past_sla = (datetime.utcnow() - timedelta(days=2)).isoformat()

        r_on_time = client.post(
            "/api/v1/action-plans/monthly-reports",
            headers={"X-Tenant-Id": tenant},
            json={
                "actionPlanId": p1["id"],
                "branchName": "स्वास्थ्य शाखा",
                "fiscalYear": "२०८१/०८२",
                "monthNepali": "मंसिर",
                "physicalAchievedQty": 5,
                "physicalProgressPercent": 50,
                "monthlyExpenditureNpr": 400000,
                "slaDueDateAd": future_sla,
                "submitImmediately": True,
            },
        )
        assert r_on_time.status_code == 201
        assert r_on_time.json()["quarter"] == "Q2"
        assert r_on_time.json()["isOnTime"] is True
        created_report_ids.append(r_on_time.json()["id"])

        r_late = client.post(
            "/api/v1/action-plans/monthly-reports",
            headers={"X-Tenant-Id": tenant},
            json={
                "branchName": "स्वास्थ्य शाखा",
                "fiscalYear": "२०८१/०८२",
                "monthNepali": "पुष",
                "physicalAchievedQty": 2,
                "physicalProgressPercent": 20,
                "monthlyExpenditureNpr": 100000,
                "slaDueDateAd": past_sla,
                "submitImmediately": True,
            },
        )
        assert r_late.status_code == 201
        assert r_late.json()["isOnTime"] is False
        created_report_ids.append(r_late.json()["id"])

        # CAO approves first report
        rev = client.post(
            f"/api/v1/action-plans/monthly-reports/{r_on_time.json()['id']}/cao-review",
            headers={"X-Tenant-Id": tenant},
            json={"decision": "approved", "caoRemarks": "राम्रो प्रगति"},
        )
        assert rev.status_code == 200
        assert rev.json()["caoReviewStatus"] == "approved"

        # Quarterly Rollup for Q2 aggregates both reports & branch budget
        roll = client.get("/api/v1/action-plans/quarterly-rollup?fiscalYear=२०८१/०८२&quarter=Q2", headers={"X-Tenant-Id": tenant})
        assert roll.status_code == 200
        hb = [b for b in roll.json()["branches"] if b["branchName"] == "स्वास्थ्य शाखा"]
        assert len(hb) == 1
        assert hb[0]["reportedExpenditureNpr"] >= 500000.0
        assert hb[0]["onTimeReportsCount"] >= 1
        assert hb[0]["approvedReportsCount"] >= 1
    finally:
        for pid in created_proc_ids:
            db.query(Procurement).filter(Procurement.id == pid).delete(synchronize_session=False)
        for rid in created_report_ids:
            db.query(BranchMonthlyProgressReport).filter(BranchMonthlyProgressReport.id == rid).delete(synchronize_session=False)
        for apid in created_plan_ids:
            db.query(ActionPlanItem).filter(ActionPlanItem.id == apid).delete(synchronize_session=False)
        for b_id in created_budget_ids:
            db.query(Budget).filter(Budget.id == b_id).delete(synchronize_session=False)
        db.query(QuarterlyExecutiveReport).filter(QuarterlyExecutiveReport.tenant_id == tenant).delete(synchronize_session=False)
        db.commit()
        db.close()
