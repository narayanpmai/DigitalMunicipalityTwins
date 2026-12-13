"""Regression tests for P0 Critical Bugfixes (Projects sub-endpoints, Building Permit objections, Tourism CRUD, Revenue Forecast, GIS facility lookup, Citizen 360 filters)."""
import uuid

from api.routers.auth import get_current_user
from core.database import SessionLocal
from main import app
from models.project import Project
from models.tourism import TourPackage, LocalProduct, Reservation
from models.user import UserRole
from tests.conftest import make_test_user


def test_projects_sub_endpoints_lifecycle_and_rbac(client):
    tenant = "helambu"
    headers = {"X-Tenant-Id": tenant}

    # Unauthenticated mutation must fail
    assert client.post("/api/v1/projects/non-existent/monitoring", headers=headers, json={}).status_code == 401

    staff = make_test_user(UserRole.CAO, tenant_id=tenant, user_id="cao-p0-proj")
    app.dependency_overrides[get_current_user] = lambda: staff

    db = SessionLocal()
    created_id = None
    try:
        r_create = client.post(
            "/api/v1/projects",
            headers=headers,
            json={
                "name": f"P0 Test Road {uuid.uuid4().hex[:6]}",
                "wardNumber": 2,
                "sector": "पूर्वाधार",
                "budget": 1000000,
                "totalAgreementAmount": 1000000,
                "fiscalYear": "२०८२/०८३",
            },
        )
        assert r_create.status_code == 201
        created_id = r_create.json()["id"]

        # Monitoring
        r_mon = client.post(
            f"/api/v1/projects/{created_id}/monitoring",
            headers=headers,
            json={"progressObserved": 45, "inspectorName": "इ. राम", "recommendation": "approved_for_installment"},
        )
        assert r_mon.status_code == 200
        assert len(r_mon.json()["monitoringRecords"]) == 1
        assert r_mon.json()["progressPercentage"] == 45.0

        # BOQ
        r_boq = client.post(
            f"/api/v1/projects/{created_id}/boq",
            headers=headers,
            json={"boqItems": [{"itemDescription": "Excavation", "totalAmount": 350000}], "syncEstimate": True},
        )
        assert r_boq.status_code == 200
        assert len(r_boq.json()["boqItems"]) == 1
        assert r_boq.json()["technicalEstimateAmount"] == 350000.0

        # Measurement Book
        r_mb = client.post(
            f"/api/v1/projects/{created_id}/measurement-book",
            headers=headers,
            json={"mbNo": "MB-01", "cumulativePhysicalPercent": 60},
        )
        assert r_mb.status_code == 200
        assert len(r_mb.json()["measurementBook"]) == 1
        assert r_mb.json()["progressPercentage"] == 60.0

        # Installments
        r_inst = client.post(
            f"/api/v1/projects/{created_id}/installments",
            headers=headers,
            json={"amount": 400000, "installmentPhase": "first", "deductions": {}},
        )
        assert r_inst.status_code == 200
        assert r_inst.json()["paidAmount"] == 400000.0
        assert r_inst.json()["financialProgress"] == 40.0

        # Social Audit
        r_sa = client.post(
            f"/api/v1/projects/{created_id}/social-audit",
            headers=headers,
            json={"attendeesCount": 85, "isSatisfied": True},
        )
        assert r_sa.status_code == 200
        assert r_sa.json()["socialAudit"]["attendeesCount"] == 85

        # Documents add + delete
        r_doc = client.post(
            f"/api/v1/projects/{created_id}/documents",
            headers=headers,
            json={"docType": "agreement", "title": "Agreement PDF", "url": "/uploads/test.pdf"},
        )
        assert r_doc.status_code == 200
        doc_id = r_doc.json()["documents"][0]["id"]
        r_del_doc = client.delete(f"/api/v1/projects/{created_id}/documents/{doc_id}", headers=headers)
        assert r_del_doc.status_code == 200
        assert len(r_del_doc.json()["documents"]) == 0

        # Photos add + delete
        r_ph = client.post(
            f"/api/v1/projects/{created_id}/photos",
            headers=headers,
            json={"caption": "Site start", "url": "/uploads/site.jpg"},
        )
        assert r_ph.status_code == 200
        photo_id = r_ph.json()["photos"][0]["id"]
        r_del_ph = client.delete(f"/api/v1/projects/{created_id}/photos/{photo_id}", headers=headers)
        assert r_del_ph.status_code == 200
        assert len(r_del_ph.json()["photos"]) == 0

        # Approval workflow
        r_apr = client.post(
            f"/api/v1/projects/{created_id}/approval",
            headers=headers,
            json={"decision": "approve", "remarks": "Verified"},
        )
        assert r_apr.status_code == 200
        assert r_apr.json()["approvalStage"] == "ward_recommended"

        # Budget virement
        r_vir = client.post(
            f"/api/v1/projects/{created_id}/transfer-budget",
            headers=headers,
            json={"type": "add", "amount": 200000, "remarks": "Supplementary"},
        )
        assert r_vir.status_code == 200
        assert r_vir.json()["budget"] == 1200000.0

        # Committee bank + members
        r_cb = client.post(
            f"/api/v1/projects/{created_id}/committee-bank",
            headers=headers,
            json={"bankName": "RBB", "accountNo": "123456"},
        )
        assert r_cb.status_code == 200
        assert r_cb.json()["committeeBankDetails"]["bankName"] == "RBB"

        r_cm = client.post(
            f"/api/v1/projects/{created_id}/committee-members",
            headers=headers,
            json=[{"name": "Sita", "role": "Chair"}],
        )
        assert r_cm.status_code == 200
        assert len(r_cm.json()["committeeMembers"]) == 1

        # Farfarak
        r_far = client.post(
            f"/api/v1/projects/{created_id}/farfarak",
            headers=headers,
            json={"isFarfarakDone": True, "completionCertNo": "COMP-01"},
        )
        assert r_far.status_code == 200
        assert r_far.json()["status"] == "completed"
        assert r_far.json()["approvalStage"] == "completed"

        # Cross-tenant isolation check
        other_staff = make_test_user(UserRole.CAO, tenant_id="melamchi", user_id="cao-p0-mel")
        app.dependency_overrides[get_current_user] = lambda: other_staff
        r_cross = client.post(
            f"/api/v1/projects/{created_id}/monitoring",
            headers={"X-Tenant-Id": "melamchi"},
            json={"progressObserved": 99},
        )
        assert r_cross.status_code == 404
    finally:
        if created_id:
            db.query(Project).filter(Project.id == created_id).delete()
            db.commit()
        db.close()


def test_tourism_packages_products_reservations_update_delete(client):
    tenant = "helambu"
    headers = {"X-Tenant-Id": tenant}
    staff = make_test_user(UserRole.ADMIN, tenant_id=tenant, user_id="admin-p0-tour")
    app.dependency_overrides[get_current_user] = lambda: staff

    db = SessionLocal()
    pkg_id = prod_id = res_id = None
    try:
        r_pkg = client.post("/api/v1/tourism/packages", headers=headers, json={"title": "Helambu Trek", "durationDays": 4})
        assert r_pkg.status_code == 201
        pkg_id = r_pkg.json()["id"]
        assert client.put(f"/api/v1/tourism/packages/{pkg_id}", headers=headers, json={"durationDays": 5}).json()["durationDays"] == 5
        assert client.delete(f"/api/v1/tourism/packages/{pkg_id}", headers=headers).status_code == 200
        pkg_id = None

        r_prod = client.post("/api/v1/tourism/local-products", headers=headers, json={"name": "Organic Apple", "price": "250"})
        assert r_prod.status_code == 201
        prod_id = r_prod.json()["id"]
        assert client.put(f"/api/v1/tourism/local-products/{prod_id}", headers=headers, json={"price": "300"}).json()["price"] == "300"
        assert client.delete(f"/api/v1/tourism/local-products/{prod_id}", headers=headers).status_code == 200
        prod_id = None

        r_res = client.post("/api/v1/tourism/reservations", headers=headers, json={"guestName": "Ram", "phone": "9841000000"})
        assert r_res.status_code == 201
        res_id = r_res.json()["id"]
        assert client.delete(f"/api/v1/tourism/reservations/{res_id}", headers=headers).status_code == 200
        res_id = None
    finally:
        if pkg_id:
            db.query(TourPackage).filter(TourPackage.id == pkg_id).delete()
        if prod_id:
            db.query(LocalProduct).filter(LocalProduct.id == prod_id).delete()
        if res_id:
            db.query(Reservation).filter(Reservation.id == res_id).delete()
        db.commit()
        db.close()


def test_revenue_forecast_budgets_gis_facility_and_citizen360(client):
    headers = {"X-Tenant-Id": "panchpokhari"}

    # Revenue forecast endpoint (live DB backed)
    r_rev = client.post(
        "/api/v1/analytics/revenue-forecast",
        headers=headers,
        json={"fiscal_year": "2082/083", "target_growth_rate": 0.10},
    )
    assert r_rev.status_code == 200
    body = r_rev.json()
    assert body["forecast_fiscal_year"] == "2082/083"
    assert isinstance(body["projected_revenue_npr"], (int, float))
    assert isinstance(body["top_growing_sectors"], list) and len(body["top_growing_sectors"]) > 0

    # Budgets plural endpoint returns live list
    r_bud = client.get("/api/v1/budgets", headers=headers)
    assert r_bud.status_code == 200
    assert isinstance(r_bud.json(), list)

    # GIS single facility endpoint (404 for nonexistent, 200 for existing ward office if present)
    assert client.get("/api/v1/gis/facilities/non-existent-facility-xyz", headers=headers).status_code == 404
    facs = client.get("/api/v1/gis/facilities", headers=headers).json()
    if facs:
        fid = facs[0]["id"]
        r_one = client.get(f"/api/v1/gis/facilities/{fid}", headers=headers)
        assert r_one.status_code == 200
        assert r_one.json()["id"] == fid

    # Building permit objection validation + 404 for unknown permit
    assert client.post("/api/v1/building-permits/nonexistent-bp/objections", headers=headers, json={"objectorName": "", "reason": ""}).status_code == 400
    assert client.post("/api/v1/building-permits/nonexistent-bp/objections", headers=headers, json={"objectorName": "Hari", "reason": "Boundary issue"}).status_code == 404

    # Citizen 360 ward & module query params accepted
    staff = make_test_user(UserRole.CAO, tenant_id="panchpokhari", user_id="cao-p0-c360")
    app.dependency_overrides[get_current_user] = lambda: staff
    assert client.get("/api/v1/citizen-360/households?ward=1&limit=10", headers=headers).status_code == 200
    assert client.get("/api/v1/citizen-360/citizens?ward=1&limit=10", headers=headers).status_code == 200
    assert client.get("/api/v1/citizen-360/applications?module=sifaris&limit=10", headers=headers).status_code == 200
