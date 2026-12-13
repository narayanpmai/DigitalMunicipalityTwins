"""Tests for GoN Sync Hub (SuTRA, Rajaswa SuTRA, PAMS, IEMIS, DHIS2), SSRF protection, RBAC & stub cleanup."""
import uuid

from api.routers.auth import get_current_user
from core.database import SessionLocal
from main import app
from models.budget import Budget
from models.gon_sync import GonConnectorConfig, GonSyncLog
from models.user import UserRole
from tests.conftest import make_test_user


def test_gon_sync_rbac_and_ssrf_protection(client):
    assert client.get("/api/v1/gon-sync/catalog", headers={"X-Tenant-Id": "helambu"}).status_code == 401

    citizen = make_test_user(UserRole.PUBLIC_CITIZEN, tenant_id="helambu", user_id="pub-gon-1")
    app.dependency_overrides[get_current_user] = lambda: citizen
    assert client.get("/api/v1/gon-sync/catalog", headers={"X-Tenant-Id": "helambu"}).status_code == 403

    # Regular staff can view catalog, cannot overwrite admin API credentials
    staff = make_test_user(UserRole.DATA_ENTRY, tenant_id="helambu", user_id="staff-gon-1")
    app.dependency_overrides[get_current_user] = lambda: staff
    assert client.get("/api/v1/gon-sync/catalog", headers={"X-Tenant-Id": "helambu"}).status_code == 200
    assert (
        client.put(
            "/api/v1/gon-sync/connectors/sutra",
            headers={"X-Tenant-Id": "helambu"},
            json={"apiBaseUrl": "https://sutra.fcgo.gov.np/api"},
        ).status_code
        == 403
    )

    # Admin blocked from configuring private/loopback SSRF URLs
    admin = make_test_user(UserRole.ADMIN, tenant_id="helambu", user_id="admin-gon-1")
    app.dependency_overrides[get_current_user] = lambda: admin
    for bad_url in ["http://127.0.0.1:8000/internal", "http://169.254.169.254/latest/meta-data"]:
        res = client.put(
            "/api/v1/gon-sync/connectors/sutra",
            headers={"X-Tenant-Id": "helambu"},
            json={"apiBaseUrl": bad_url},
        )
        assert res.status_code == 400


def test_gon_connector_masks_secret_token_and_sutra_preview_commit(client):
    tenant = "helambu"
    admin = make_test_user(UserRole.ADMIN, tenant_id=tenant, user_id="admin-gon-2")
    app.dependency_overrides[get_current_user] = lambda: admin

    tag = uuid.uuid4().hex[:6].upper()
    db = SessionLocal()
    try:
        # 1. Configure SuTRA API connector with secret token — never expose raw token
        cfg_res = client.put(
            "/api/v1/gon-sync/connectors/sutra",
            headers={"X-Tenant-Id": tenant},
            json={
                "apiBaseUrl": "https://sutra.fcgo.gov.np/api",
                "orgUnitOrPalikaCode": f"PAL-{tag}",
                "authType": "bearer",
                "apiToken": "super-secret-sutra-token-9876",
            },
        )
        assert cfg_res.status_code == 200
        cfg_body = cfg_res.json()
        assert cfg_body["hasApiToken"] is True
        assert "super-secret" not in str(cfg_body)
        assert cfg_body["apiTokenMasked"].endswith("9876")

        # 2. Preview SuTRA Excel import (1 valid insert + 1 invalid negative amount)
        prev = client.post(
            "/api/v1/gon-sync/import/preview",
            headers={"X-Tenant-Id": tenant},
            json={
                "systemCode": "sutra",
                "fiscalYear": "२०८१/०८२",
                "rows": [
                    {
                        "subHeadNo": f"31151-{tag}",
                        "title": f"GoN Test Road {tag}",
                        "expenseType": "capital",
                        "wardNumber": 2,
                        "allocatedAmount": 1200000,
                        "spentAmount": 600000,
                    },
                    {
                        "subHeadNo": "bad-row",
                        "title": "Invalid Negative Budget",
                        "allocatedAmount": -500,
                    },
                ],
            },
        )
        assert prev.status_code == 200
        ps = prev.json()["summary"]
        assert ps["insert"] == 1
        assert ps["error"] == 1

        # Confirm preview did NOT mutate Budget
        assert db.query(Budget).filter(Budget.sub_head_no == f"31151-{tag}").count() == 0

        # 3. Commit valid row
        com = client.post(
            "/api/v1/gon-sync/import/commit",
            headers={"X-Tenant-Id": tenant},
            json={
                "systemCode": "sutra",
                "fiscalYear": "२०८१/०८२",
                "fileName": f"sutra_{tag}.xlsx",
                "rows": [
                    {
                        "subHeadNo": f"31151-{tag}",
                        "title": f"GoN Test Road {tag}",
                        "expenseType": "capital",
                        "wardNumber": 2,
                        "allocatedAmount": 1200000,
                        "spentAmount": 600000,
                    }
                ],
            },
        )
        assert com.status_code == 200
        assert com.json()["inserted"] == 1

        # 4. Second preview of same row recognizes 'update'
        prev2 = client.post(
            "/api/v1/gon-sync/import/preview",
            headers={"X-Tenant-Id": tenant},
            json={
                "systemCode": "sutra",
                "fiscalYear": "२०८१/०८२",
                "rows": [
                    {
                        "subHeadNo": f"31151-{tag}",
                        "title": f"GoN Test Road {tag}",
                        "allocatedAmount": 1500000,
                        "spentAmount": 900000,
                    }
                ],
            },
        )
        assert prev2.json()["summary"]["update"] == 1

        # 5. Export returns the committed row + logs exist
        exp = client.get("/api/v1/gon-sync/export/sutra", headers={"X-Tenant-Id": tenant})
        assert exp.status_code == 200
        assert any(r["subHeadNo"] == f"31151-{tag}" for r in exp.json()["rows"])

        logs = client.get("/api/v1/gon-sync/logs", headers={"X-Tenant-Id": tenant})
        assert logs.status_code == 200
        assert any(l["fileName"] == f"sutra_{tag}.xlsx" for l in logs.json()["items"])
    finally:
        db.query(Budget).filter(Budget.sub_head_no == f"31151-{tag}").delete(synchronize_session=False)
        db.query(GonSyncLog).filter(GonSyncLog.file_name == f"sutra_{tag}.xlsx").delete(synchronize_session=False)
        db.query(GonConnectorConfig).filter(GonConnectorConfig.org_unit_or_palika_code == f"PAL-{tag}").delete(synchronize_session=False)
        db.commit()
        db.close()


def test_extra_stubs_replaced_with_live_db(client):
    res = client.get("/api/ai/info")
    assert res.status_code == 200
    assert res.json()["demoMode"] is False
    assert res.json()["provider"] != "mock"


def test_revenue_no_seed_fallback_and_sutra_project_reconciliation(client):
    from models.project import Project
    from models.revenue import Revenue

    # Empty/unknown tenant must return [] on revenue & sources (never static SEED_RECORDS)
    empty_rev = client.get("/api/v1/revenue", headers={"X-Tenant-Id": "unknown-rev-tenant"})
    assert empty_rev.status_code == 200
    assert empty_rev.json() == []

    tenant = "helambu"
    admin = make_test_user(UserRole.ADMIN, tenant_id=tenant, user_id="admin-sutra-rec")
    app.dependency_overrides[get_current_user] = lambda: admin

    tag = uuid.uuid4().hex[:6].upper()
    db = SessionLocal()
    try:
        # Import 1 SuTRA capital budget line + 1 Rajaswa receipt
        b_res = client.post(
            "/api/v1/gon-sync/import/commit",
            headers={"X-Tenant-Id": tenant},
            json={
                "systemCode": "sutra",
                "fiscalYear": "२०८१/०८२",
                "fileName": f"sutra_cap_{tag}.xlsx",
                "rows": [
                    {
                        "subHeadNo": f"CAP-{tag}",
                        "title": f"Capital Sync Plan {tag}",
                        "expenseType": "capital",
                        "wardNumber": 3,
                        "allocatedAmount": 3000000,
                        "spentAmount": 1200000,
                    }
                ],
            },
        )
        assert b_res.status_code == 200
        assert b_res.json()["inserted"] == 1

        r_res = client.post(
            "/api/v1/gon-sync/import/commit",
            headers={"X-Tenant-Id": tenant},
            json={
                "systemCode": "rajaswa_sutra",
                "fiscalYear": "२०८१/०८२",
                "fileName": f"raj_{tag}.xlsx",
                "rows": [
                    {
                        "receiptNo": f"RS-{tag}",
                        "revenueHead": f"11313 Property Tax {tag}",
                        "type": "property_tax",
                        "payerName": "Test Taxpayer",
                        "wardNumber": 3,
                        "amount": 4500,
                    }
                ],
            },
        )
        assert r_res.status_code == 200
        assert r_res.json()["inserted"] == 1

        # Reconciliation sees the unmatched capital budget + revenue source
        rec1 = client.get("/api/v1/gon-sync/sutra/reconciliation?fiscalYear=२०८१/०८२", headers={"X-Tenant-Id": tenant})
        assert rec1.status_code == 200
        d1 = rec1.json()
        assert any(u["subHeadNo"] == f"CAP-{tag}" for u in d1["unmatchedCapitalBudgets"])
        assert any(h["head"] == f"11313 Property Tax {tag}" for h in d1["rajaswaSummary"]["byHead"])

        # Auto-sync capital SuTRA line to Project Lifecycle
        sync_res = client.post(
            "/api/v1/gon-sync/sutra/sync-to-projects",
            headers={"X-Tenant-Id": tenant},
            json={"fiscalYear": "२०८१/०८२"},
        )
        assert sync_res.status_code == 200
        assert sync_res.json()["created"] >= 1

        # Verify project now linked in reconciliation
        rec2 = client.get("/api/v1/gon-sync/sutra/reconciliation?fiscalYear=२०८१/०८२", headers={"X-Tenant-Id": tenant})
        assert rec2.status_code == 200
        d2 = rec2.json()
        assert not any(u["subHeadNo"] == f"CAP-{tag}" for u in d2["unmatchedCapitalBudgets"])
        assert any(m["subHeadNo"] == f"CAP-{tag}" for m in d2["matchedLines"])
    finally:
        db.query(Project).filter(Project.project_code == f"CAP-{tag}").delete(synchronize_session=False)
        db.query(Budget).filter(Budget.sub_head_no == f"CAP-{tag}").delete(synchronize_session=False)
        db.query(Revenue).filter(Revenue.receipt_no == f"RS-{tag}").delete(synchronize_session=False)
        db.query(GonSyncLog).filter(GonSyncLog.file_name.in_([f"sutra_cap_{tag}.xlsx", f"raj_{tag}.xlsx", "Budget->Project Auto-Sync"])).delete(synchronize_session=False)
        db.commit()
        db.close()
