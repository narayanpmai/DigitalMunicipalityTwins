"""Tests for LGOA 2074 Progress Reports: zero hardcoded fallbacks, RBAC, tenant isolation & 5-year showcase."""
import uuid

from api.routers.auth import get_current_user
from main import app
from models.user import UserRole
from tests.conftest import make_test_user


def test_reports_write_requires_staff_access(client):
    anon = client.post(
        "/api/v1/reports/thematic-records",
        headers={"X-Tenant-Id": "helambu"},
        json={"moduleKey": 37, "assetName": "Unauthorized Test"},
    )
    assert anon.status_code == 401

    citizen = make_test_user(UserRole.PUBLIC_CITIZEN, tenant_id="helambu", user_id="pub-rep-1")
    app.dependency_overrides[get_current_user] = lambda: citizen
    forbidden = client.post(
        "/api/v1/reports/thematic-records",
        headers={"X-Tenant-Id": "helambu"},
        json={"moduleKey": 37, "assetName": "Forbidden Test"},
    )
    assert forbidden.status_code == 403


def test_reports_kpis_no_hardcoded_panchpokhari_defaults(client):
    res = client.get("/api/v1/reports/kpis", headers={"X-Tenant-Id": "unknown-lgoa-tenant-xyz"})
    assert res.status_code == 200
    data = res.json()

    # Must NEVER leak hardcoded Panchpokhari metrics on an empty/unknown tenant
    assert data["totalPopulation"] == 0
    assert data["totalHouseholds"] == 0
    assert data["areaSqKm"] == 0.0
    assert data["roadLengthKm"] == 0.0
    assert data["completedProjectsCount"] == 0
    assert data["ongoingProjectsCount"] == 0
    assert data["assetConditionSummary"]["totalAssets"] == 0
    assert data["assetConditionSummary"]["goodConditionCount"] == 0
    assert data["assetConditionSummary"]["goodConditionPercent"] == 0.0
    assert data["assetConditionSummary"]["bySector"] == []
    assert data["wardRankings"] == []

    ba = client.get("/api/v1/reports/before-after", headers={"X-Tenant-Id": "unknown-lgoa-tenant-xyz"})
    assert ba.status_code == 200
    assert ba.json() == []


def test_reports_lgoa_crud_legacy_mapping_and_5year_generation(client):
    tenant = "helambu"
    staff = make_test_user(UserRole.ADMIN, tenant_id=tenant, user_id="admin-rep-1")
    app.dependency_overrides[get_current_user] = lambda: staff

    tag = uuid.uuid4().hex[:6].upper()
    created_ids = []

    try:
        # 1. Create a Judicial Committee (LGOA Sec. 47, moduleKey=37) Best Practice record
        r1 = client.post(
            "/api/v1/reports/thematic-records",
            headers={"X-Tenant-Id": tenant},
            json={
                "moduleKey": 37,
                "periodType": "5_year",
                "fiscalYear": "२०८१/०८२",
                "assetName": f"वडा मेलमिलाप केन्द्र विस्तार {tag}",
                "wardNumber": 2,
                "constructionCost": 500000,
                "expenditureAmount": 480000,
                "physicalProgressPercent": 100,
                "beneficiaryHouseholds": 420,
                "beneficiaryPopulation": 1850,
                "condition": "excellent",
                "beforePhotoUrl": "https://example.com/before.jpg",
                "afterPhotoUrl": "https://example.com/after.jpg",
                "contractorOrCommittee": "न्यायिक समिति",
                "thematicData": {
                    "casesRegistered": 64,
                    "casesResolvedByMediation": 58,
                    "isBestPractice": "yes",
                    "achievedMilestone": "८८% विवाद स्थानीय स्तरमै मिलापत्र",
                },
            },
        )
        assert r1.status_code == 201, r1.text
        d1 = r1.json()
        created_ids.append(d1["id"])
        assert d1["beforePhotoUrl"] == "https://example.com/before.jpg"
        assert d1["afterPhotoUrl"] == "https://example.com/after.jpg"
        assert d1["contractorOrCommittee"] == "न्यायिक समिति"
        assert d1["periodType"] == "5_year"

        # 2. Create a legacy key=20 record (Suspension Bridge -> canonical 8 Roads & Bridges)
        r2 = client.post(
            "/api/v1/reports/thematic-records",
            headers={"X-Tenant-Id": tenant},
            json={
                "moduleKey": 20,
                "periodType": "1_year",
                "fiscalYear": "२०८१/०८२",
                "assetName": f"नमुना झोलुङ्गे पुल {tag}",
                "wardNumber": 1,
                "constructionCost": 2500000,
                "expenditureAmount": 2400000,
                "physicalProgressPercent": 100,
                "condition": "good",
            },
        )
        assert r2.status_code == 201, r2.text
        created_ids.append(r2.json()["id"])

        # 3. Legacy filter: querying moduleKey=8 returns moduleKey=20 records as well
        roads = client.get(
            "/api/v1/reports/thematic-records?moduleKey=8",
            headers={"X-Tenant-Id": tenant},
        )
        assert roads.status_code == 200
        road_names = [it["assetName"] for it in roads.json()["items"]]
        assert f"नमुना झोलुङ्गे पुल {tag}" in road_names

        # 4. Best practice & LGOA domain filters
        bp = client.get(
            "/api/v1/reports/thematic-records?bestPracticeOnly=true&lgoaDomain=governance",
            headers={"X-Tenant-Id": tenant},
        )
        assert bp.status_code == 200
        bp_names = [it["assetName"] for it in bp.json()["items"]]
        assert f"वडा मेलमिलाप केन्द्र विस्तार {tag}" in bp_names

        # 5. Report generator aggregates live records & highlights without hardcoded metrics
        gen = client.get(
            "/api/v1/reports/generate?type=5_year",
            headers={"X-Tenant-Id": tenant},
        )
        assert gen.status_code == 200
        gen_data = gen.json()
        assert "हेलम्बु" in gen_data["metadata"]["municipalityName"]
        assert gen_data["metadata"]["reportType"] == "5_year"
        assert any(s["moduleKey"] == 37 for s in gen_data["sectorSummaries"])
        assert any(b["id"] == d1["id"] for b in gen_data["bestPractices"])
        assert any(h["id"] == d1["id"] for h in gen_data["fiveYearHighlights"])

        # 6. Current FY 1-year report strictly filters to requested fiscalYear
        r_old_fy = client.post(
            "/api/v1/reports/thematic-records",
            headers={"X-Tenant-Id": tenant},
            json={
                "moduleKey": 5,
                "periodType": "1_year",
                "fiscalYear": "२०७९/०८०",
                "assetName": f"पुरानो आ.व. सिँचाइ {tag}",
                "wardNumber": 3,
                "constructionCost": 300000,
                "expenditureAmount": 280000,
                "physicalProgressPercent": 100,
                "condition": "good",
            },
        )
        assert r_old_fy.status_code == 201
        created_ids.append(r_old_fy.json()["id"])

        gen_1yr = client.get(
            "/api/v1/reports/generate?type=1_year&fiscalYear=२०८१/०८२",
            headers={"X-Tenant-Id": tenant},
        )
        assert gen_1yr.status_code == 200
        g1 = gen_1yr.json()
        assert g1["metadata"]["isCurrentFiscalYearOnly"] is True
        assert g1["metadata"]["fiscalYear"] == "२०८१/०८२"
        g1_names = [r["assetName"] for r in g1["records"]]
        assert f"नमुना झोलुङ्गे पुल {tag}" in g1_names
        assert f"पुरानो आ.व. सिँचाइ {tag}" not in g1_names

        # 7. Inline Quick Update preserves thematicData keys while updating progress & milestone
        q_res = client.patch(
            f"/api/v1/reports/thematic-records/{d1['id']}/quick-update",
            headers={"X-Tenant-Id": tenant},
            json={
                "physicalProgressPercent": 96,
                "expenditureAmount": 495000,
                "achievedMilestone": "अद्यावधिक ९६% उपलब्धि",
            },
        )
        assert q_res.status_code == 200, q_res.text
        q_data = q_res.json()
        assert q_data["physicalProgressPercent"] == 96.0
        assert q_data["expenditureAmount"] == 495000.0
        assert q_data["thematicData"]["casesRegistered"] == 64
        assert q_data["thematicData"]["achievedMilestone"] == "अद्यावधिक ९६% उपलब्धि"

        # 8. Editable PowerPoint (.pptx) presentation export (also tested with empty-record Current FY projects)
        pptx_res = client.get(
            "/api/v1/reports/export-pptx?type=1_year&fiscalYear=२०८१/०८२",
            headers={"X-Tenant-Id": tenant},
        )
        assert pptx_res.status_code == 200
        assert "presentationml.presentation" in pptx_res.headers.get("content-type", "")
        assert pptx_res.content[:2] == b"PK"

        # Test Current FY synthesis with Panchpokhari live active FY (where current_fy_projects exists)
        live_1yr = client.get(
            "/api/v1/reports/generate?type=1_year",
            headers={"X-Tenant-Id": "panchpokhari"},
        )
        assert live_1yr.status_code == 200, live_1yr.text
        assert live_1yr.json()["metadata"]["isCurrentFiscalYearOnly"] is True
    finally:
        for rid in created_ids:
            client.delete(f"/api/v1/reports/thematic-records/{rid}", headers={"X-Tenant-Id": tenant})
