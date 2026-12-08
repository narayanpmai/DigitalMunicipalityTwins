import pytest

from api.routers.auth import get_current_user
from core.security import create_access_token
from main import app
from models.user import UserRole
from tests.conftest import make_test_user


PROTECTED_INTERNAL_WRITES = [
    "/api/v1/budgets/",
    "/api/v1/projects/",
    "/api/v1/darta-chalani/darta",
    "/api/v1/circulars/",
    "/api/v1/citizen-360/applications",
    "/api/v1/judicial/cases",
    "/api/v1/citizens",
    "/api/v1/social-security/beneficiaries",
    "/api/v1/tourism/destinations",
    "/api/v1/social-inclusion/",
    "/api/v1/settings/bulk",
    "/api/v1/tenants/register",
]

PROTECTED_INTERNAL_READS = [
    "/api/v1/darta-chalani/darta",
    "/api/v1/circulars/",
    "/api/v1/citizen-360/households",
    "/api/v1/citizen-360/citizens",
    "/api/v1/citizen-360/applications",
    "/api/v1/dalit/data/",
    "/api/v1/disability/data/",
    "/api/v1/judicial/cases",
    "/api/v1/senior-citizen/data/",
    "/api/v1/vital-events",
    "/api/v1/women-children/data/",
]


@pytest.mark.parametrize("url", PROTECTED_INTERNAL_WRITES)
def test_unauthenticated_write_rejected(client, url):
    res = client.post(url, json={"name": "test"}, headers={"X-Tenant-Id": "panchpokhari"})
    assert res.status_code == 401, (url, res.status_code, res.text)


@pytest.mark.parametrize("url", PROTECTED_INTERNAL_WRITES)
def test_public_citizen_cannot_mutate_internal_endpoints(client, url):
    citizen = make_test_user(UserRole.PUBLIC_CITIZEN, tenant_id="panchpokhari", user_id="pub-citizen-1")
    app.dependency_overrides[get_current_user] = lambda: citizen
    res = client.post(url, json={"name": "test"}, headers={"X-Tenant-Id": "panchpokhari"})
    assert res.status_code == 403, (url, res.status_code, res.text)


@pytest.mark.parametrize("url", PROTECTED_INTERNAL_READS)
def test_unauthenticated_and_public_citizen_blocked_from_internal_reads(client, url):
    anon_res = client.get(url, headers={"X-Tenant-Id": "panchpokhari"})
    assert anon_res.status_code == 401, (url, anon_res.status_code, anon_res.text)

    citizen = make_test_user(UserRole.PUBLIC_CITIZEN, tenant_id="panchpokhari", user_id="pub-citizen-1")
    app.dependency_overrides[get_current_user] = lambda: citizen
    cit_res = client.get(url, headers={"X-Tenant-Id": "panchpokhari"})
    assert cit_res.status_code == 403, (url, cit_res.status_code, cit_res.text)


def test_local_admin_blocked_from_other_tenant_settings_and_tenant_registration(client):
    local_admin = make_test_user(UserRole.ADMIN, tenant_id="panchpokhari", user_id="p5-admin-1")
    app.dependency_overrides[get_current_user] = lambda: local_admin

    res_settings = client.post(
        "/api/v1/settings/bulk?tenant_id=gaushala",
        json={"slogan": "unauthorized-overwrite"},
    )
    assert res_settings.status_code == 403

    res_register = client.post("/api/v1/tenants/register", json={"nameNp": "Test", "nameEn": "Test"})
    assert res_register.status_code == 403


def test_public_portal_gets_remain_accessible(client):
    public_urls = [
        "/api/v1/badapatra/services",
        "/api/v1/tourism/destinations",
        "/api/v1/open-data",
        "/api/v1/dashboard/stats",
        "/api/v1/darta-chalani/stats",
        "/api/v1/citizen-360/stats",
        "/api/v1/vital-events/stats",
        "/api/v1/vital-events/ssis-report",
        "/api/v1/agriculture",
        "/api/v1/health/facilities",
    ]
    for url in public_urls:
        res = client.get(url, headers={"X-Tenant-Id": "panchpokhari"})
        assert res.status_code == 200, (url, res.status_code, res.text)
