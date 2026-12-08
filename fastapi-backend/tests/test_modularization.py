"""Verification tests for modularized recruitment package, /health endpoint, and fee helpers."""

from types import SimpleNamespace

from api.routers.auth import get_current_user
from api.routers.recruitment import calculate_application_fee
from main import app
from models.user import UserRole
from tests.conftest import make_test_user


EXPECTED_RECRUITMENT_ROUTES = {
    ("GET", "/api/v1/recruitment/summary"),
    ("GET", "/api/v1/recruitment/export-excel"),
    ("GET", "/api/v1/recruitment/admit-card"),
    ("POST", "/api/v1/recruitment/upload-document"),
    ("GET", "/api/v1/recruitment/vacancies"),
    ("POST", "/api/v1/recruitment/vacancies"),
    ("GET", "/api/v1/recruitment/vacancies/{vacancy_id}"),
    ("PUT", "/api/v1/recruitment/vacancies/{vacancy_id}"),
    ("DELETE", "/api/v1/recruitment/vacancies/{vacancy_id}"),
    ("POST", "/api/v1/recruitment/apply-draft"),
    ("POST", "/api/v1/recruitment/apply"),
    ("POST", "/api/v1/recruitment/payment/initiate"),
    ("POST", "/api/v1/recruitment/payment/verify"),
    ("POST", "/api/v1/recruitment/admin/payments/{transaction_uuid}/confirm"),
    ("POST", "/api/v1/recruitment/payment/retry"),
    ("GET", "/api/v1/recruitment/payment/status/{application_no}"),
    ("GET", "/api/v1/recruitment/receipt/{application_no}"),
    ("GET", "/api/v1/recruitment/admin/payments"),
    ("GET", "/api/v1/recruitment/admin/reconciliation"),
    ("POST", "/api/v1/recruitment/admin/refund"),
    ("GET", "/api/v1/recruitment/admin/audit-logs"),
    ("GET", "/api/v1/recruitment/applications"),
    ("PUT", "/api/v1/recruitment/applications/{application_id}/verify"),
    ("POST", "/api/v1/recruitment/applications/{application_id}/confirm-payment"),
    ("POST", "/api/v1/recruitment/applications/{application_id}/resubmit-document"),
    ("PUT", "/api/v1/recruitment/applications/{application_id}"),
    ("DELETE", "/api/v1/recruitment/applications/{application_id}"),
    ("POST", "/api/v1/recruitment/applications/{application_id}/onboard-to-hrms"),
}


def _collect_route_methods(routes, prefix=""):
    found = set()
    for route in routes:
        orig_router = getattr(route, "original_router", None)
        if orig_router is not None:
            inc_ctx = getattr(route, "include_context", None)
            inc_prefix = getattr(inc_ctx, "prefix", "") or ""
            sub_prefix = inc_prefix if inc_prefix.startswith("/") else (prefix + inc_prefix)
            found |= _collect_route_methods(orig_router.routes, sub_prefix)
            continue
        path = getattr(route, "path", None)
        methods = getattr(route, "methods", None) or set()
        if path:
            full_path = path if path.startswith(prefix) else (prefix + path)
            for m in methods:
                if m not in ("HEAD", "OPTIONS"):
                    found.add((m, full_path))
    return found


def test_modular_recruitment_routes_registered():
    registered = _collect_route_methods(app.routes)
    missing = EXPECTED_RECRUITMENT_ROUTES - registered
    assert not missing, f"Missing recruitment routes after modularization: {missing}"


def test_modular_recruitment_http_dispatch_and_rbac(client):
    summary_res = client.get("/api/v1/recruitment/summary", headers={"X-Tenant-Id": "panchpokhari"})
    assert summary_res.status_code == 200
    assert "total_vacancies" in summary_res.json()

    vac_res = client.get("/api/v1/recruitment/vacancies", headers={"X-Tenant-Id": "panchpokhari"})
    assert vac_res.status_code == 200
    assert isinstance(vac_res.json(), list)

    anon_post = client.post("/api/v1/recruitment/vacancies", json={"title": "test"}, headers={"X-Tenant-Id": "panchpokhari"})
    assert anon_post.status_code == 401

    citizen = make_test_user(UserRole.PUBLIC_CITIZEN, tenant_id="panchpokhari", user_id="pub-rec-1")
    app.dependency_overrides[get_current_user] = lambda: citizen
    cit_post = client.post("/api/v1/recruitment/vacancies", json={"title": "test"}, headers={"X-Tenant-Id": "panchpokhari"})
    assert cit_post.status_code == 403


def test_recruitment_fee_helper_calculation():
    vac = SimpleNamespace(application_fee=500.0, inclusive_group_fee=200.0)
    assert calculate_application_fee(vac, "खुला") == 500.0
    assert calculate_application_fee(vac, "खुला, महिला") == 700.0
    assert calculate_application_fee(vac, "महिला, जनजाति") == 900.0
    assert calculate_application_fee(None, "खुला", fallback_amount=400.0) == 400.0


def test_health_endpoint_reports_connected_db(client):
    for url in ("/health", "/api/v1/health"):
        res = client.get(url)
        assert res.status_code == 200
        body = res.json()
        assert body["status"] == "ok"
        assert body["database"] == "connected"
