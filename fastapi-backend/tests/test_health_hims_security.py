"""Health / HIMS RBAC, tenant isolation and pharmacy integrity tests.

Covers the security hardening of the Health module:
* every clinical / financial / PII read needs an authenticated staff user,
* only facilities / institutions / ambulances stay public,
* writes are stamped with the caller's tenant and never leak across tenants,
* POS billing always dispenses the earliest-expiring batch first (FEFO).
"""
import uuid
from datetime import datetime

import pytest

from api.routers.auth import get_current_user
from core.database import SessionLocal
from main import app
from models.health import (
    HealthDepartment,
    HealthFacility,
    HealthPosSale,
    MedicineBatch,
    MedicineStockItem,
    PatientRecord,
)
from models.user import UserRole
from tests.conftest import make_test_user


PROTECTED_HEALTH_READS = [
    "/api/v1/health/patients",
    "/api/v1/health/ipd/admissions",
    "/api/v1/health/lab/tests",
    "/api/v1/health/prescriptions",
    "/api/v1/health/medicines",
    "/api/v1/health/batches",
    "/api/v1/health/suppliers",
    "/api/v1/health/purchases",
    "/api/v1/health/pos/sales",
    "/api/v1/health/pos/returns",
    "/api/v1/health/insurance/claims",
    "/api/v1/health/insurance/summary",
    "/api/v1/health/dhis2/reports",
    "/api/v1/health/dhis2/summary",
    "/api/v1/health/dhis2/auto-calculate",
    "/api/v1/health/stock/transfers",
    "/api/v1/health/institutions/stats",
    "/api/v1/health/blood-stock",
    "/api/v1/health/immunization-schedule",
    "/api/v1/health/hospital/departments",
    "/api/v1/health/hospital/consultation-fees",
    "/api/v1/health/hospital/wards",
    "/api/v1/health/hospital/beds",
    "/api/v1/health/hospital/medicine-categories",
    "/api/v1/health/hospital/medicine-units",
]


@pytest.mark.parametrize("url", PROTECTED_HEALTH_READS)
def test_health_reads_require_authentication(client, url):
    res = client.get(url, headers={"X-Tenant-Id": "panchpokhari"})
    assert res.status_code == 401, (url, res.status_code, res.text)


@pytest.mark.parametrize("url", PROTECTED_HEALTH_READS)
def test_public_citizen_cannot_read_health_records(client, url):
    citizen = make_test_user(UserRole.PUBLIC_CITIZEN, tenant_id="panchpokhari", user_id="pub-health-1")
    app.dependency_overrides[get_current_user] = lambda: citizen
    res = client.get(url, headers={"X-Tenant-Id": "panchpokhari"})
    assert res.status_code == 403, (url, res.status_code, res.text)


def test_facilities_and_ambulances_remain_public(client):
    for url in ("/api/v1/health/facilities", "/api/v1/health/institutions", "/api/v1/health/ambulances"):
        res = client.get(url, headers={"X-Tenant-Id": "panchpokhari"})
        assert res.status_code == 200, (url, res.status_code, res.text)


def test_patient_records_are_tenant_isolated(client):
    db = SessionLocal()
    suffix = uuid.uuid4().hex[:8]
    gaushala_patient = PatientRecord(
        tenant_id="gaushala",
        id=f"test-ga-{suffix}",
        patient_no=f"GA-{suffix}",
        first_name="Isolated",
        last_name="Patient",
        full_name="Isolated Patient",
        age=30,
        gender="female",
        ward_number=1,
    )
    try:
        db.add(gaushala_patient)
        db.commit()

        p5_staff = make_test_user(UserRole.HEALTH_OFFICER, tenant_id="panchpokhari", user_id="p5-health-1")
        app.dependency_overrides[get_current_user] = lambda: p5_staff
        res = client.get(
            f"/api/v1/health/patients?search=GA-{suffix}",
            headers={"X-Tenant-Id": "panchpokhari"},
        )
        assert res.status_code == 200, res.text
        assert all(row["tenant_id"] != "gaushala" for row in res.json())
        assert all(row["patient_no"] != f"GA-{suffix}" for row in res.json())

        # Cross-tenant mutation must look like "not found", never update another tenant.
        put_res = client.put(
            f"/api/v1/health/patients/{gaushala_patient.id}",
            json={"fullName": "Hijacked"},
            headers={"X-Tenant-Id": "panchpokhari"},
        )
        assert put_res.status_code == 404, put_res.text

        # The owning tenant still sees the record.
        ga_staff = make_test_user(UserRole.HEALTH_OFFICER, tenant_id="gaushala", user_id="ga-health-1")
        app.dependency_overrides[get_current_user] = lambda: ga_staff
        own_res = client.get(
            f"/api/v1/health/patients?search=GA-{suffix}",
            headers={"X-Tenant-Id": "gaushala"},
        )
        assert own_res.status_code == 200, own_res.text
        assert any(row["patient_no"] == f"GA-{suffix}" for row in own_res.json())
    finally:
        db.rollback()
        db.query(PatientRecord).filter(PatientRecord.id == gaushala_patient.id).delete()
        db.commit()
        db.close()


def test_health_write_stamps_caller_tenant(client):
    admin = make_test_user(UserRole.ADMIN, tenant_id="panchpokhari", user_id="p5-admin-write")
    app.dependency_overrides[get_current_user] = lambda: admin
    suffix = uuid.uuid4().hex[:8]
    res = client.post(
        "/api/v1/health/hospital/departments",
        json={"name": f"Test Dept {suffix}", "fee": 100},
        headers={"X-Tenant-Id": "panchpokhari"},
    )
    assert res.status_code == 201, res.text
    dept_id = res.json()["id"]
    db = SessionLocal()
    try:
        row = db.query(HealthDepartment).filter(HealthDepartment.id == dept_id).first()
        assert row is not None
        assert row.tenant_id == "panchpokhari"
    finally:
        db.query(HealthDepartment).filter(HealthDepartment.id == dept_id).delete()
        db.commit()
        db.close()


def test_pharmacy_write_rejects_non_pharmacy_role(client):
    ward_user = make_test_user(UserRole.WARD_USER, tenant_id="panchpokhari", user_id="p5-ward-1")
    app.dependency_overrides[get_current_user] = lambda: ward_user
    res = client.post(
        "/api/v1/health/medicines",
        json={"medicineName": "Paracetamol", "stockQuantity": 10},
        headers={"X-Tenant-Id": "panchpokhari"},
    )
    assert res.status_code == 403, res.text


def _insert_batch(db, tenant_id, medicine_name, batch_no, qty, expiry):
    batch = MedicineBatch(
        tenant_id=tenant_id,
        id=f"batch-{uuid.uuid4().hex}",
        medicine_name=medicine_name,
        batch_no=batch_no,
        stock_quantity=qty,
        unit="Pcs",
        purchase_rate=10,
        sales_rate=15,
        health_facility_name="Test Hospital",
        ward_number=1,
        expiry_date=expiry,
        status="active",
    )
    db.add(batch)
    return batch


def test_pos_sale_dispenses_earliest_expiry_first(client):
    db = SessionLocal()
    suffix = uuid.uuid4().hex[:8]
    medicine = f"FEFO-MED-{suffix}"
    early = _insert_batch(db, "panchpokhari", medicine, "B-EARLY", 10, "2026-01-31")
    late = _insert_batch(db, "panchpokhari", medicine, "B-LATE", 10, "2028-12-31")
    stock = MedicineStockItem(
        tenant_id="panchpokhari",
        id=f"stock-{uuid.uuid4().hex}",
        medicine_name=medicine,
        category="essential",
        ward_number=1,
        unit="Pcs",
        stock_quantity=20,
        minimum_required_stock=0,
        expiry_date="2026-01-31",
        status="sufficient",
    )
    db.add(stock)
    db.commit()
    try:
        accountant = make_test_user(UserRole.ACCOUNTANT, tenant_id="panchpokhari", user_id="p5-acc-1")
        app.dependency_overrides[get_current_user] = lambda: accountant
        res = client.post(
            "/api/v1/health/pos/sales",
            json={
                "patientName": "FEFO Test",
                "items": [{"medicineName": medicine, "quantity": 4, "unitPrice": 15}],
                "totalAmount": 60,
            },
            headers={"X-Tenant-Id": "panchpokhari"},
        )
        assert res.status_code == 201, res.text
        db.expire_all()
        early_qty = db.query(MedicineBatch).filter(MedicineBatch.id == early.id).first().stock_quantity
        late_qty = db.query(MedicineBatch).filter(MedicineBatch.id == late.id).first().stock_quantity
        assert early_qty == 6, "earliest-expiring batch must be consumed first"
        assert late_qty == 10, "later batch must stay untouched while early stock remains"

        # Insufficient stock is rejected atomically and leaves FEFO batches unchanged.
        oversell = client.post(
            "/api/v1/health/pos/sales",
            json={"items": [{"medicineName": medicine, "quantity": 999}], "totalAmount": 15000},
            headers={"X-Tenant-Id": "panchpokhari"},
        )
        assert oversell.status_code == 400, oversell.text
        db.expire_all()
        assert db.query(MedicineBatch).filter(MedicineBatch.id == early.id).first().stock_quantity == 6
        assert db.query(MedicineBatch).filter(MedicineBatch.id == late.id).first().stock_quantity == 10
    finally:
        db.rollback()
        db.query(HealthPosSale).filter(
            HealthPosSale.items.isnot(None),
            HealthPosSale.patient_name == "FEFO Test",
        ).delete(synchronize_session=False)
        db.query(MedicineBatch).filter(MedicineBatch.medicine_name == medicine).delete()
        db.query(MedicineStockItem).filter(MedicineStockItem.medicine_name == medicine).delete()
        db.commit()
        db.close()


def test_facility_write_is_tenant_scoped_and_soft_deleted(client):
    admin = make_test_user(UserRole.ADMIN, tenant_id="panchpokhari", user_id="p5-admin-fac")
    app.dependency_overrides[get_current_user] = lambda: admin
    suffix = uuid.uuid4().hex[:8]
    res = client.post(
        "/api/v1/health/facilities",
        json={"name": f"Test Health Post {suffix}", "wardNumber": 2},
        headers={"X-Tenant-Id": "panchpokhari"},
    )
    assert res.status_code == 201, res.text
    facility_id = res.json()["id"]

    other_admin = make_test_user(UserRole.ADMIN, tenant_id="gaushala", user_id="ga-admin-fac")
    app.dependency_overrides[get_current_user] = lambda: other_admin
    cross = client.delete(
        f"/api/v1/health/facilities/{facility_id}",
        headers={"X-Tenant-Id": "gaushala"},
    )
    assert cross.status_code == 404, cross.text

    db = SessionLocal()
    try:
        row = db.query(HealthFacility).filter(HealthFacility.id == facility_id).first()
        assert row is not None
        assert row.tenant_id == "panchpokhari"
        assert row.deleted_at is None
    finally:
        db.query(HealthFacility).filter(HealthFacility.id == facility_id).delete()
        db.commit()
        db.close()
