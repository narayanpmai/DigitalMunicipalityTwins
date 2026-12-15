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


def test_parse_budget_excel_rejects_attendance_and_imports_sectoral_red_book_idempotently(client):
    tenant = "helambu"
    admin = make_test_user(UserRole.CAO, tenant_id=tenant, user_id="cao-ap-excel")
    app.dependency_overrides[get_current_user] = lambda: admin

    tag = uuid.uuid4().hex[:6].upper()
    fy_test = f"२०८३/०८४-{tag}"
    db = SessionLocal()
    try:
        # 1. HTML-.xls resembling an annual attendance grid must be flagged as non-budget
        att_html = (
            "<html><body><table>"
            "<tr><th>महिना</th><th>१</th><th>२</th><th>३</th></tr>"
            "<tr><td>बैशाख</td><td>उ</td><td>काज</td><td>सा.बि.</td></tr>"
            "</table></body></html>"
        ).encode("utf-8")
        r_att = client.post(
            "/api/v1/action-plans/parse-budget-excel",
            headers={"X-Tenant-Id": tenant},
            files={"file": ("AttendanceReport (1).xls", att_html, "application/vnd.ms-excel")},
            data={"amountUnit": "npr"},
        )
        assert r_att.status_code == 200
        assert r_att.json()["detectedFormat"] == "html-xls"
        assert r_att.json()["looksLikeNonBudget"] is True
        assert r_att.json()["parsedItems"] == []

        # 2. HTML-.xls sectoral Red Book budget export parses Nepali numerals & infers branches
        rb_html = (
            "<html><body><table>"
            "<tr><th>उपशीर्षक</th><th>कार्यक्रमको नाम</th><th>वडा</th><th>विनियोजित बजेट</th></tr>"
            "<tr><td colspan='4'>क्षेत्र: पूर्वाधार विकास</td></tr>"
            f"<tr><td>31151</td><td>कालोपत्रे सडक स्तरोन्नति {tag}</td><td>२</td><td>२५,००,०००</td></tr>"
            "<tr><td colspan='4'>क्षेत्र: सामाजिक विकास</td></tr>"
            f"<tr><td>22522</td><td>स्वास्थ्य चौकी उपकरण खरिद {tag}</td><td>१</td><td>६,००,०००</td></tr>"
            "<tr><td></td><td>कुल जम्मा</td><td></td><td>३१,००,०००</td></tr>"
            "</table></body></html>"
        ).encode("utf-8")
        r_rb = client.post(
            "/api/v1/action-plans/parse-budget-excel",
            headers={"X-Tenant-Id": tenant},
            files={"file": ("RedBook_2083_84.xls", rb_html, "application/vnd.ms-excel")},
            data={"amountUnit": "npr"},
        )
        assert r_rb.status_code == 200
        parsed = r_rb.json()["parsedItems"]
        assert len(parsed) == 2
        assert parsed[0]["annualBudgetNpr"] == 2500000.0
        assert "पूर्वाधार विकास" in parsed[0]["branchName"]
        assert parsed[1]["branchName"] == "स्वास्थ्य शाखा"

        # 3. Commit parsed rows into Red Book + Action Plans twice (idempotent check)
        imp1 = client.post(
            "/api/v1/action-plans/import-budget-rows",
            headers={"X-Tenant-Id": tenant},
            json={"fiscalYear": fy_test, "syncRedBook": True, "rows": parsed},
        )
        assert imp1.status_code == 201
        assert imp1.json()["createdCount"] == 2
        assert imp1.json()["budgetsCreated"] == 2

        imp2 = client.post(
            "/api/v1/action-plans/import-budget-rows",
            headers={"X-Tenant-Id": tenant},
            json={"fiscalYear": fy_test, "syncRedBook": True, "rows": parsed},
        )
        assert imp2.status_code == 201
        assert imp2.json()["createdCount"] == 0
        assert imp2.json()["updatedCount"] == 2

        # 4. Two-row SuTRA header format (like Budget.xlsx) parses Q1..Q4, FY, and preserves multi-source rows
        sutra_html = (
            "<html><body><table>"
            "<tr><td colspan='12'>FY : २०८३/८४</td></tr>"
            "<tr><th>क्र.सं.</th><th>कार्यक्रम/आयोजना/क्रियाकलापको नाम</th><th>उप क्षेत्र</th><th>खर्च शीर्षक</th><th>स्रोत</th><th>Target</th><th>Unit</th><th colspan='5'>Allocation</th></tr>"
            "<tr><th></th><th></th><th></th><th></th><th></th><th></th><th></th><th>पहिलो त्रैमासिक</th><th>दोस्रो त्रैमासिक</th><th>तेस्रो त्रैमासिक</th><th>चौथो त्रैमासिक</th><th>जम्मा</th></tr>"
            "<tr><td colspan='12'>८०३२७५०४१०४ पाँचपोखरि थाङपाल गाउँपालिका - पशु</td></tr>"
            f"<tr><td>१</td><td>कृत्रिम गर्भाधारण {tag}</td><td>पशुपन्छी विकास</td><td>२२५२२</td><td>नेपाल सरकार</td><td>१०</td><td>N/A</td><td>०.००</td><td>०.००</td><td>०.००</td><td>१०,००,०००.००</td><td>१०,००,०००.००</td></tr>"
            f"<tr><td>२</td><td>कृत्रिम गर्भाधारण {tag}</td><td>पशुपन्छी विकास</td><td>२२५२२</td><td>आन्तरिक श्रोत</td><td>१०</td><td>N/A</td><td>२,००,०००.००</td><td>०.००</td><td>०.००</td><td>०.००</td><td>२,००,०००.००</td></tr>"
            "<tr><td>Grand Total</td><td></td><td></td><td></td><td></td><td></td><td></td><td>२,००,०००.००</td><td>०.००</td><td>०.००</td><td>१०,००,०००.००</td><td>१२,००,०००.००</td></tr>"
            "</table></body></html>"
        ).encode("utf-8")
        r_sutra = client.post(
            "/api/v1/action-plans/parse-budget-excel",
            headers={"X-Tenant-Id": tenant},
            files={"file": ("Budget_Sutra.xls", sutra_html, "application/vnd.ms-excel")},
            data={"amountUnit": "npr"},
        )
        assert r_sutra.status_code == 200
        s_json = r_sutra.json()
        assert s_json["detectedFiscalYear"] == "२०८३/०८४"
        assert len(s_json["parsedItems"]) == 2
        assert any(k in s_json["parsedItems"][0]["branchName"] for k in ("पशु", "कृषि"))
        assert s_json["parsedItems"][0]["freezeRiskFlag"] is True
        assert s_json["parsedItems"][1]["freezeRiskFlag"] is False

        imp_s = client.post(
            "/api/v1/action-plans/import-budget-rows",
            headers={"X-Tenant-Id": tenant},
            json={"fiscalYear": fy_test, "syncRedBook": True, "rows": s_json["parsedItems"]},
        )
        assert imp_s.status_code == 201
        assert imp_s.json()["createdCount"] == 2
        assert imp_s.json()["budgetsCreated"] == 2
    finally:
        from models.project import Project
        db.query(Project).filter(Project.fiscal_year == fy_test).delete(synchronize_session=False)
        db.query(ActionPlanItem).filter(ActionPlanItem.fiscal_year == fy_test).delete(synchronize_session=False)
        db.query(Budget).filter(Budget.fiscal_year == fy_test).delete(synchronize_session=False)
        db.commit()
        db.close()
