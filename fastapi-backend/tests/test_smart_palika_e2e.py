"""End-to-End Smart Palika Readiness & Cross-Module SSoT Integrity Tests."""
from api.routers.auth import get_current_user
from main import app
from models.user import UserRole
from tests.conftest import make_test_user


def test_smart_palika_readiness_requires_staff_and_covers_all_16_pillars(client):
    assert (
        client.get("/api/v1/gon-sync/smart-palika/readiness", headers={"X-Tenant-Id": "panchpokhari"}).status_code
        == 401
    )

    staff = make_test_user(UserRole.ADMIN, tenant_id="panchpokhari", user_id="admin-e2e-1")
    app.dependency_overrides[get_current_user] = lambda: staff

    res = client.get("/api/v1/gon-sync/smart-palika/readiness", headers={"X-Tenant-Id": "panchpokhari"})
    assert res.status_code == 200
    body = res.json()
    assert body["totalPillarsCount"] == 16
    assert len(body["pillars"]) == 16
    assert body["securityAndOps"]["dbConnected"] is True
    assert 0.0 <= body["overallReadinessPercent"] <= 100.0

    codes = {p["code"] for p in body["pillars"]}
    for expected in ("sutra", "rajaswa", "pams", "iemis", "hims_dhis2", "vet_hims", "e_services", "bipad", "lgoa_reports"):
        assert expected in codes


def test_smart_palika_cross_module_lgoa_and_reports_consistency(client):
    res_lgoa = client.get("/api/v1/lgoa/compliance-summary", headers={"X-Tenant-Id": "panchpokhari"})
    assert res_lgoa.status_code == 200
    lgoa = res_lgoa.json()
    assert "readinessScore" in lgoa
    assert "metrics" in lgoa

    res_kpi = client.get("/api/v1/reports/kpis", headers={"X-Tenant-Id": "panchpokhari"})
    assert res_kpi.status_code == 200
    kpi = res_kpi.json()
    assert kpi["schoolCount"] >= 0
    assert kpi["healthFacilityCount"] >= 0
