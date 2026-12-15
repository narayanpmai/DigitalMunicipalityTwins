"""
Comprehensive tests for:
1. Goal 1: Annual Procurement Plan (`works` + `included`) -> `/app/projects` Idempotent Sync,
   auto-mapping of all fields (`marfat`, `execution_method`, `budget`, `palika_grant`,
   `total_agreement_amount`, `agreement_status`, `contract_details.sourceActionPlanId`), and duplicate prevention.
2. Goal 2: Single Budget Book (Red Book Excel) Cascade Pipeline (`core/budget_cascade.py`)
   via both `/api/v1/action-plans/import-budget-rows` and `/api/v1/budgets/bulk-import`,
   updating `budget_sources`, `budgets`, `action_plan_items`, Annual Procurement Plan,
   `projects`, live dashboard stats, and Budget Virement cascade.
3. Multi-tenant isolation (non-hardcoded tenant such as `helambu`).
"""
import uuid

from api.routers.auth import get_current_user
from core.database import SessionLocal
from main import app
from models.action_plan import ActionPlanItem
from models.budget import Budget, BudgetSource
from models.project import Project
from models.user import UserRole
from tests.conftest import make_test_user


def test_works_candidates_and_idempotent_sync_with_full_field_mapping(client):
    tenant = "helambu"
    admin = make_test_user(UserRole.CAO, tenant_id=tenant, user_id="cao-works-sync")
    app.dependency_overrides[get_current_user] = lambda: admin

    tag = uuid.uuid4().hex[:6].upper()
    fy = f"२०८३/०८४-{tag}"
    db = SessionLocal()
    created_budget_ids = []
    created_plan_ids = []
    created_project_ids = []

    try:
        # Seed 1 Red Book budget to link
        bid = uuid.uuid4()
        db.add(
            Budget(
                id=bid,
                tenant_id=tenant,
                title=f"सडक कालोपत्रे आयोजना {tag}",
                sub_head_no="31151",
                fiscal_year=fy,
                sector="पूर्वाधार विकास",
                ward_number=3,
                allocated_amount=3500000,
                source_of_fund="संघीय समपूरक अनुदान",
                expense_type="पुँजीगत खर्च",
                type="capital",
                status="सक्रिय",
            )
        )
        db.commit()
        created_budget_ids.append(bid)

        # Create 4 works/included plans (one per procurement_method) + 1 under-10L works/pending_review + 1 goods/included
        specs = [
            ("users_committee", "उपभोक्ता समिति", 1200000.0, "PKG-UC-01", "works", "included"),
            ("ncb", "बोलपत्र (NCB / e-GP)", 3500000.0, "PKG-NCB-02", "works", "included"),
            ("sq", "सिलबन्दी दरभाउपत्र (SQ)", 1500000.0, "PKG-SQ-03", "works", "included"),
            ("direct", "सोझै खरिद / अमानत", 1100000.0, "PKG-DIR-04", "works", "included"),
            ("users_committee", "उपभोक्ता समिति", 450000.0, None, "works", "pending_review"),
            ("ncb", "बोलपत्र (NCB / e-GP)", 2500000.0, "PKG-GDS-05", "goods", "included"),
        ]
        method_to_plan_id = {}
        for idx, (meth, _expected_lbl, amt, pkg, cat, inc) in enumerate(specs, start=1):
            ap_id = str(uuid.uuid4())
            db.add(
                ActionPlanItem(
                    id=ap_id,
                    tenant_id=tenant,
                    fiscal_year=fy,
                    branch_name="पूर्वाधार विकास शाखा",
                    budget_id=str(bid) if idx == 2 else None,
                    sub_head_no="31151" if cat == "works" else "22311",
                    program_title=f"निर्माण कार्य {meth} {inc} {tag}",
                    sector="पूर्वाधार विकास",
                    sub_sector="सडक तथा यातायात",
                    source_of_fund="संघीय समपूरक अनुदान",
                    ward_number=idx,
                    implementation_location=f"वडा नं. {idx} मुख्य खण्ड",
                    annual_budget_npr=amt,
                    procurement_category=cat,
                    procurement_inclusion=inc,
                    procurement_method=meth,
                    package_no=pkg,
                    pushed_procurement_id=f"proc-{tag}-{idx}",
                    contract_target_date_bs="२०८३-०७-१५",
                    completion_target_date_bs="२०८४-०२-३०",
                    is_heading=False,
                )
            )
            created_plan_ids.append(ap_id)
            if cat == "works" and inc == "included":
                method_to_plan_id[meth] = ap_id
        db.commit()

        # 1a. Default scope (all_works) returns all 5 active works (4 included + 1 under-10-lakh pending_review)
        r_cand_all = client.get(
            f"/api/v1/action-plans/procurement/works-candidates?fiscal_year={fy}",
            headers={"X-Tenant-Id": tenant},
        )
        assert r_cand_all.status_code == 200
        all_body = r_cand_all.json()
        assert all_body["totalCandidates"] == 5
        assert all_body["includedWorksCount"] == 4
        assert all_body["pendingReviewWorksCount"] == 1

        # 1b. Scope `included_only` returns ONLY the 4 works/included rows
        r_cand = client.get(
            f"/api/v1/action-plans/procurement/works-candidates?fiscal_year={fy}&include_scope=included_only",
            headers={"X-Tenant-Id": tenant},
        )
        assert r_cand.status_code == 200
        body = r_cand.json()
        assert body["totalCandidates"] == 4
        assert body["alreadySyncedCount"] == 0
        assert body["pendingSyncCount"] == 4
        assert all(it["alreadySyncedToProject"] is False for it in body["items"])

        # 2. Sync only 1 selected plan (ncb) first
        r_sync1 = client.post(
            "/api/v1/action-plans/procurement/sync-to-projects",
            headers={"X-Tenant-Id": tenant},
            json={"fiscalYear": fy, "planIds": [method_to_plan_id["ncb"]]},
        )
        assert r_sync1.status_code == 200
        s1 = r_sync1.json()
        assert s1["createdCount"] == 1
        assert s1["skippedCount"] == 0
        ncb_proj_id = s1["syncedProjects"][0]["projectId"]
        created_project_ids.append(ncb_proj_id)

        # Verify exact auto-mapping on created project
        r_proj = client.get(f"/api/v1/projects/{ncb_proj_id}", headers={"X-Tenant-Id": tenant})
        assert r_proj.status_code == 200
        pj = r_proj.json()
        assert pj["name"] == f"निर्माण कार्य ncb included {tag}"
        assert pj["budget"] == 3500000.0
        assert pj["palikaGrant"] == 3500000.0
        assert pj["totalAgreementAmount"] == 3500000.0
        assert pj["fiscalYear"] == fy
        assert pj["wardNumber"] == 2
        assert pj["location"] == "वडा नं. 2 मुख्य खण्ड"
        assert pj["fundingSource"] == "संघीय समपूरक अनुदान"
        assert pj["budgetSource"] == "संघीय समपूरक अनुदान"
        assert pj["budgetSubHead"] == "31151"
        assert pj["budgetId"] == str(bid)
        assert pj["procurementNo"] == "PKG-NCB-02"
        assert pj["procurementId"] == f"proc-{tag}-2"
        assert pj["marfat"] == "बोलपत्र (NCB / e-GP)"
        assert pj["executionMethod"] == "बोलपत्र (NCB / e-GP)"
        assert pj["agreementDateBs"] == "२०८३-०७-१५"
        assert pj["completionDateBs"] == "२०८४-०२-३०"
        assert pj["agreementStatus"] == "सम्झौता हुन बाँकी"
        assert pj["sourceActionPlanId"] == method_to_plan_id["ncb"]

        # Verify contractor details update persists cleanly (while preserving sourceActionPlanId)
        r_upd_contr = client.put(
            f"/api/v1/projects/{ncb_proj_id}",
            headers={"X-Tenant-Id": tenant},
            json={
                "contractorName": "जुगल कन्स्ट्रक्सन प्रा.लि.",
                "contractorPan": "601234567",
                "contractDetails": {"loaDateBs": "२०८३-०७-२०", "performanceBondAmount": 175000},
            },
        )
        assert r_upd_contr.status_code == 200
        upd_j = r_upd_contr.json()
        assert upd_j["contractorName"] == "जुगल कन्स्ट्रक्सन प्रा.लि."
        assert upd_j["contractorPan"] == "601234567"
        assert upd_j["sourceActionPlanId"] == method_to_plan_id["ncb"]

        # 3. Sync ALL remaining in `all_works` -> must create 4 new (3 included + 1 pending_review) and skip 1 already synced
        r_sync_all = client.post(
            "/api/v1/action-plans/procurement/sync-to-projects",
            headers={"X-Tenant-Id": tenant},
            json={"fiscalYear": fy, "syncAll": True, "includeScope": "all_works"},
        )
        assert r_sync_all.status_code == 200
        sa = r_sync_all.json()
        assert sa["createdCount"] == 4
        assert sa["skippedCount"] == 1
        for rec in sa["syncedProjects"]:
            if rec["action"] == "created":
                created_project_ids.append(rec["projectId"])

        # Verify method-to-marfat mapping across all 5 synced works
        expected_map = {
            "users_committee": "उपभोक्ता समिति",
            "ncb": "बोलपत्र (NCB / e-GP)",
            "sq": "सिलबन्दी दरभाउपत्र (SQ)",
            "direct": "सोझै खरिद / अमानत",
        }
        r_cand_after = client.get(
            f"/api/v1/action-plans/procurement/works-candidates?fiscal_year={fy}&include_scope=all_works",
            headers={"X-Tenant-Id": tenant},
        )
        assert r_cand_after.status_code == 200
        after_body = r_cand_after.json()
        assert after_body["alreadySyncedCount"] == 5
        assert after_body["pendingSyncCount"] == 0
        for item in after_body["items"]:
            assert item["alreadySyncedToProject"] is True
            assert item["linkedProjectId"] is not None
            assert item["linkedProjectCode"] is not None
            p_detail = client.get(f"/api/v1/projects/{item['linkedProjectId']}", headers={"X-Tenant-Id": tenant}).json()
            assert p_detail["marfat"] == expected_map[item["procurementMethod"]]
            assert p_detail["executionMethod"] == expected_map[item["procurementMethod"]]

        # 4. Re-running syncAll must be 100% idempotent (0 created, 5 skipped)
        r_sync_again = client.post(
            "/api/v1/action-plans/procurement/sync-to-projects",
            headers={"X-Tenant-Id": tenant},
            json={"fiscalYear": fy, "syncAll": True, "includeScope": "all_works"},
        )
        assert r_sync_again.status_code == 200
        assert r_sync_again.json()["createdCount"] == 0
        assert r_sync_again.json()["skippedCount"] == 5
    finally:
        if created_project_ids:
            db.query(Project).filter(Project.id.in_(created_project_ids)).delete(synchronize_session=False)
        if created_plan_ids:
            db.query(ActionPlanItem).filter(ActionPlanItem.id.in_(created_plan_ids)).delete(synchronize_session=False)
        if created_budget_ids:
            db.query(Budget).filter(Budget.id.in_(created_budget_ids)).delete(synchronize_session=False)
        db.commit()
        db.close()


def test_single_budget_book_cascade_and_virement_propagation(client):
    tenant = "helambu"
    admin = make_test_user(UserRole.CAO, tenant_id=tenant, user_id="cao-cascade")
    app.dependency_overrides[get_current_user] = lambda: admin

    tag = uuid.uuid4().hex[:6].upper()
    fy = f"२०८३/०८४-CS-{tag}"
    unique_source = f"संघीय विशेष अनुदान {tag}"
    db = SessionLocal()
    try:
        rows = [
            {
                "serialNo": "1",
                "subHeadNo": "31151",
                "programTitle": f"मुख्य सडक कालोपत्रे आयोजना {tag}",
                "sector": "पूर्वाधार विकास",
                "subSector": "सडक",
                "wardNumber": 2,
                "sourceOfFund": unique_source,
                "annualBudgetNpr": 3000000,
                "q1FinancialTarget": 500000,
                "q2FinancialTarget": 1500000,
                "q3FinancialTarget": 1000000,
                "q4FinancialTarget": 0,
            },
            {
                "serialNo": "2",
                "subHeadNo": "31155",
                "programTitle": f"खानेपानी मुहान संरक्षण {tag}",
                "sector": "सामाजिक विकास",
                "subSector": "खानेपानी",
                "wardNumber": 4,
                "sourceOfFund": unique_source,
                "annualBudgetNpr": 1500000,
                "q1FinancialTarget": 300000,
                "q2FinancialTarget": 700000,
                "q3FinancialTarget": 500000,
                "q4FinancialTarget": 0,
            },
            {
                "serialNo": "3",
                "subHeadNo": "22311",
                "programTitle": f"अस्पताल औषधि खरिद {tag}",
                "sector": "सामाजिक विकास",
                "subSector": "स्वास्थ्य",
                "wardNumber": 1,
                "sourceOfFund": unique_source,
                "annualBudgetNpr": 1200000,
            },
            {
                "serialNo": "4",
                "subHeadNo": "21111",
                "programTitle": f"कर्मचारी तलब भत्ता {tag}",
                "sector": "सुशासन तथा संस्थागत विकास",
                "wardNumber": 0,
                "sourceOfFund": unique_source,
                "annualBudgetNpr": 800000,
            },
        ]

        # 1. Single upload via /api/v1/action-plans/import-budget-rows triggers full cascade
        res = client.post(
            "/api/v1/action-plans/import-budget-rows",
            headers={"X-Tenant-Id": tenant},
            json={
                "fiscalYear": fy,
                "syncRedBook": True,
                "syncWorksToProjects": True,
                "rows": rows,
            },
        )
        assert res.status_code == 201
        data = res.json()
        cs = data["cascadeSummary"]
        assert cs["budgetsCreated"] == 4
        assert cs["budgetSourcesCreated"] == 1
        assert cs["actionPlansCreated"] == 4
        assert cs["procurementWorksCount"] == 2
        assert cs["procurementGoodsCount"] == 1
        assert cs["procurementExcludedCount"] == 1
        assert cs["projectsCreated"] == 2  # Only the 2 works/included rows synced to /app/projects
        assert cs["totalAllocatedBudgetNpr"] == 6500000.0

        # 2. Verify live reflection across Budget Sources, Budgets, Dashboard Stats, Projects
        r_sources = client.get("/api/v1/budgets/sources", headers={"X-Tenant-Id": tenant})
        assert r_sources.status_code == 200
        assert any(s["name"] == unique_source for s in r_sources.json())

        r_dash = client.get(f"/api/v1/dashboard/stats?fiscalYear={fy}", headers={"X-Tenant-Id": tenant})
        assert r_dash.status_code == 200
        dash = r_dash.json()
        assert dash["totalAllocatedBudget"] == 6500000.0
        assert dash["totalProjects"] == 2
        assert dash["totalActionPlans"] == 4
        assert dash["includedProcurementPlans"] == 3

        r_projs = client.get(f"/api/v1/projects?fiscalYear={fy}", headers={"X-Tenant-Id": tenant})
        assert r_projs.status_code == 200
        projs = r_projs.json()["data"]
        assert len(projs) == 2

        proj_road = next(p for p in projs if "मुख्य सडक" in p["name"])
        proj_water = next(p for p in projs if "खानेपानी" in p["name"])

        # 3. Perform Budget Virement (transfer NPR 500,000 from Road -> Water)
        r_vir = client.post(
            f"/api/v1/projects/{proj_road['id']}/transfer-budget",
            headers={"X-Tenant-Id": tenant},
            json={
                "type": "transfer",
                "targetProjectId": proj_water["id"],
                "amount": 500000,
                "remarks": "कार्यपालिका निर्णय बमोजिम रकमान्तर",
            },
        )
        assert r_vir.status_code == 200
        vir_data = r_vir.json()
        assert vir_data["budget"] == 2500000.0
        assert vir_data["virementCascade"]["source"]["updatedActionPlanId"] is not None
        assert vir_data["virementCascade"]["source"]["updatedBudgetId"] is not None
        assert vir_data["virementCascade"]["target"]["updatedActionPlanId"] is not None
        assert vir_data["virementCascade"]["target"]["updatedBudgetId"] is not None

        # Verify Action Plans & Budgets automatically updated!
        r_plans = client.get(f"/api/v1/action-plans?fiscalYear={fy}", headers={"X-Tenant-Id": tenant})
        ap_road = next(a for a in r_plans.json()["items"] if "मुख्य सडक" in a["programTitle"])
        ap_water = next(a for a in r_plans.json()["items"] if "खानेपानी" in a["programTitle"])
        assert ap_road["annualBudgetNpr"] == 2500000.0
        assert ap_water["annualBudgetNpr"] == 2000000.0

        r_bud = client.get(f"/api/v1/budgets?fiscalYear={fy}", headers={"X-Tenant-Id": tenant})
        b_road = next(b for b in r_bud.json() if "मुख्य सडक" in b["title"])
        b_water = next(b for b in r_bud.json() if "खानेपानी" in b["title"])
        assert b_road["allocatedAmount"] == 2500000.0
        assert b_water["allocatedAmount"] == 2000000.0

        # 4. Verify /api/v1/budgets/bulk-import ALSO invokes the unified cascade pipeline cleanly
        bulk_res = client.post(
            f"/api/v1/budgets/bulk-import?fiscalYear={fy}",
            headers={"X-Tenant-Id": tenant},
            json=[
                {
                    "subHeadNo": "31159",
                    "title": f"नयाँ झोलुङ्गे पुल निर्माण {tag}",
                    "sector": "पूर्वाधार विकास",
                    "wardNumber": 5,
                    "sourceOfFund": unique_source,
                    "allocatedAmount": 2200000,
                    "expenseType": "पुँजीगत खर्च",
                }
            ],
        )
        assert bulk_res.status_code == 200
        b_json = bulk_res.json()
        assert b_json["success"] is True
        assert b_json["cascadeSummary"]["budgetsCreated"] == 1
        assert b_json["cascadeSummary"]["actionPlansCreated"] == 1
        assert b_json["cascadeSummary"]["projectsCreated"] == 1
    finally:
        db.query(Project).filter(Project.fiscal_year == fy).delete(synchronize_session=False)
        db.query(ActionPlanItem).filter(ActionPlanItem.fiscal_year == fy).delete(synchronize_session=False)
        db.query(Budget).filter(Budget.fiscal_year == fy).delete(synchronize_session=False)
        db.query(BudgetSource).filter(BudgetSource.name == unique_source).delete(synchronize_session=False)
        db.commit()
        db.close()
