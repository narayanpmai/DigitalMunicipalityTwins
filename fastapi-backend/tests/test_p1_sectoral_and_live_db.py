"""Regression tests for P1: Live PostgreSQL sectoral modules, waste tenant isolation, calendar CRUD, disaster relief CRUD, and household matrix summary."""
import uuid

from api.routers.auth import get_current_user
from core.database import SessionLocal
from main import app
from models.calendar import EventCalendar
from models.sectoral_module import SectoralModuleRecord
from models.user import UserRole
from tests.conftest import make_test_user


def test_sectoral_modules_rbac_crud_and_tenant_isolation(client):
    h_helambu = {"X-Tenant-Id": "helambu"}
    h_melamchi = {"X-Tenant-Id": "melamchi"}

    # Unauthenticated write blocked
    assert client.post("/api/v1/sectoral-modules/roads/road", headers=h_helambu, json={"roadName": "X"}).status_code == 401
    # Invalid module key blocked
    staff_h = make_test_user(UserRole.CAO, tenant_id="helambu", user_id="cao-p1-h")
    app.dependency_overrides[get_current_user] = lambda: staff_h
    assert client.get("/api/v1/sectoral-modules/invalid_mod/x", headers=h_helambu).status_code == 400

    # Citizen cannot write
    citizen = make_test_user(UserRole.PUBLIC_CITIZEN, tenant_id="helambu", user_id="cit-p1-h")
    app.dependency_overrides[get_current_user] = lambda: citizen
    assert client.post("/api/v1/sectoral-modules/wash/scheme", headers=h_helambu, json={"name": "S"}).status_code == 403

    app.dependency_overrides[get_current_user] = lambda: staff_h
    db = SessionLocal()
    created_ids = []
    try:
        samples = [
            ("roads", "road", {"roadName": "Helambu Highway", "ward": 2, "lengthKm": 12.5}),
            ("wash", "scheme", {"name": "Tarkeghyang Water", "ward": 1, "householdCount": 140}),
            ("environment", "mining_site", {"siteName": "Melamchi River Plot", "ward": 3}),
            ("social_audit", "audit", {"projectName": "School Building Audit", "ward": 4}),
            ("cflg_sports", "facility", {"name": "Youth Ground", "ward": 2}),
            ("market_inspection", "inspection", {"shopName": "Chisapani Mart", "ward": 5}),
            ("legal_repository", "document", {"title": "Helambu Education Act 2083", "category": "act"}),
            ("meetings", "meeting", {"session": "15th Executive Meeting", "type": "executive", "decisions": []}),
        ]
        for mod, rtype, body in samples:
            r_post = client.post(f"/api/v1/sectoral-modules/{mod}/{rtype}", headers=h_helambu, json=body)
            assert r_post.status_code == 201, f"{mod}/{rtype} failed: {r_post.text}"
            rec_id = r_post.json()["id"]
            created_ids.append(rec_id)

            # Visible in helambu
            r_list = client.get(f"/api/v1/sectoral-modules/{mod}/{rtype}", headers=h_helambu)
            assert r_list.status_code == 200
            assert any(item["id"] == rec_id for item in r_list.json())

            # Invisible in melamchi (strict multi-tenant isolation)
            r_other = client.get(f"/api/v1/sectoral-modules/{mod}/{rtype}", headers=h_melamchi)
            assert r_other.status_code == 200
            assert all(item["id"] != rec_id for item in r_other.json())

            # Update in helambu
            r_put = client.put(f"/api/v1/sectoral-modules/{mod}/{rtype}/{rec_id}", headers=h_helambu, json={"status": "verified"})
            assert r_put.status_code == 200
            assert r_put.json()["status"] == "verified"

            # Cross-tenant delete blocked (404)
            staff_m = make_test_user(UserRole.CAO, tenant_id="melamchi", user_id="cao-p1-m")
            app.dependency_overrides[get_current_user] = lambda: staff_m
            assert client.delete(f"/api/v1/sectoral-modules/{mod}/{rtype}/{rec_id}", headers=h_melamchi).status_code == 404

            # Soft-delete in helambu succeeds
            app.dependency_overrides[get_current_user] = lambda: staff_h
            assert client.delete(f"/api/v1/sectoral-modules/{mod}/{rtype}/{rec_id}", headers=h_helambu).status_code == 200
            r_after = client.get(f"/api/v1/sectoral-modules/{mod}/{rtype}", headers=h_helambu)
            assert all(item["id"] != rec_id for item in r_after.json())
    finally:
        if created_ids:
            db.query(SectoralModuleRecord).filter(SectoralModuleRecord.id.in_(created_ids)).delete(synchronize_session=False)
            db.commit()
        db.close()


def test_waste_management_no_cross_tenant_leakage(client):
    h_helambu = {"X-Tenant-Id": "helambu"}
    for ep in ("disposal-sites", "wallets", "rates", "vehicles", "schedules", "workers", "alerts"):
        res = client.get(f"/api/v1/waste-management/{ep}", headers=h_helambu)
        assert res.status_code == 200
        assert res.json() == [], f"Unexpected leakage on {ep} for helambu: {res.json()}"


def test_calendar_and_disaster_relief_live_crud_and_household_matrix(client):
    h_helambu = {"X-Tenant-Id": "helambu"}
    staff = make_test_user(UserRole.CAO, tenant_id="helambu", user_id="cao-p1-cal")
    app.dependency_overrides[get_current_user] = lambda: staff

    # Calendar CRUD (no mock fallback)
    ev_id = None
    db = SessionLocal()
    try:
        r_c = client.post(
            "/api/v1/calendar/events",
            headers=h_helambu,
            json={"title": f"Assembly {uuid.uuid4().hex[:5]}", "date": 15, "month": "मंसिर", "event_type": "meeting"},
        )
        assert r_c.status_code == 201
        ev_id = r_c.json()["id"]
        assert any(e["id"] == ev_id for e in client.get("/api/v1/calendar/events?month=मंसिर", headers=h_helambu).json())
        assert client.delete(f"/api/v1/calendar/events/{ev_id}", headers=h_helambu).status_code == 200
        ev_id = None
    finally:
        if ev_id:
            db.query(EventCalendar).filter(EventCalendar.id == ev_id).delete()
            db.commit()
        db.close()

    # Disaster inventory, funds, settlements live DB CRUD
    r_inv = client.post("/api/v1/disaster/inventory", headers=h_helambu, json={"itemName": "Tarpaulin", "quantity": 50, "wardNumber": 1})
    assert r_inv.status_code == 201
    assert client.delete(f"/api/v1/disaster/inventory/{r_inv.json()['id']}", headers=h_helambu).status_code == 200

    r_fnd = client.post("/api/v1/disaster/funds", headers=h_helambu, json={"disasterTitle": "Landslide", "beneficiaryName": "Dawa", "amountNPR": 20000, "wardNumber": 2})
    assert r_fnd.status_code == 201
    assert client.delete(f"/api/v1/disaster/funds/{r_fnd.json()['id']}", headers=h_helambu).status_code == 200

    r_set = client.post("/api/v1/disaster/settlements", headers=h_helambu, json={"settlementName": "Upper Tole", "wardNumber": 3, "atRiskHouseholds": 12})
    assert r_set.status_code == 201
    assert client.delete(f"/api/v1/disaster/settlements/{r_set.json()['id']}", headers=h_helambu).status_code == 200

    # Live Household Matrix Summary (public, aggregate, zero PII)
    r_mat = client.get("/api/v1/demographics/households/matrix-summary", headers={"X-Tenant-Id": "panchpokhari"})
    assert r_mat.status_code == 200
    m = r_mat.json()
    assert m["totalHouseholds"] >= 5000
    assert isinstance(m["wardSummary"], list) and len(m["wardSummary"]) > 0
