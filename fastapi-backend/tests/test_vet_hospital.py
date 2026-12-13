"""Veterinary Hospital Management RBAC, tenant isolation, OPD queue, EHR & billing tests."""
from datetime import date, timedelta
import uuid

import pytest

from api.routers.auth import get_current_user
from core.database import SessionLocal
from main import app
from models.agriculture import AgricultureVetMedicine
from models.user import UserRole
from models.vet_hospital import (
    VetBillingInvoice,
    VetClinicalRecord,
    VetOpdVisit,
    VetOwnerAnimal,
)
from tests.conftest import make_test_user

PROTECTED_VET_READS = [
    "/api/v1/vet-hospital/animals",
    "/api/v1/vet-hospital/opd-visits",
    "/api/v1/vet-hospital/ehr-records",
    "/api/v1/vet-hospital/pharmacy/catalog",
    "/api/v1/vet-hospital/bills",
    "/api/v1/agriculture/vet-distributions",
    "/api/v1/agriculture/vet-ai-records",
    "/api/v1/agriculture/vet-vaccinations",
    "/api/v1/agriculture/vet-diagnoses",
]


@pytest.mark.parametrize("url", PROTECTED_VET_READS)
def test_vet_hospital_reads_require_staff(client, url):
    anon = client.get(url, headers={"X-Tenant-Id": "panchpokhari"})
    assert anon.status_code == 401, (url, anon.status_code)

    citizen = make_test_user(UserRole.PUBLIC_CITIZEN, tenant_id="panchpokhari", user_id="pub-vet-1")
    app.dependency_overrides[get_current_user] = lambda: citizen
    res = client.get(url, headers={"X-Tenant-Id": "panchpokhari"})
    assert res.status_code == 403, (url, res.status_code)


def test_vet_public_summary_accessible_without_pii(client):
    res = client.get("/api/v1/vet-hospital/public-summary", headers={"X-Tenant-Id": "panchpokhari"})
    assert res.status_code == 200
    data = res.json()
    for key in ("registeredAnimals", "opdTodayCount", "ehrTotalRecords", "totalBillsCount", "medicinesCount"):
        assert key in data


def test_vet_hospital_tenant_isolation_and_full_clinical_workflow(client):
    db = SessionLocal()
    tag = uuid.uuid4().hex[:6].upper()
    med_id = uuid.uuid4()
    other_animal_id = str(uuid.uuid4())
    created_animal_id = None
    created_visit_ids = []
    created_ehr_id = None
    created_bill_id = None

    med = AgricultureVetMedicine(
        id=med_id,
        tenant_id="panchpokhari",
        medicine_name=f"Oxytetracycline Test {tag}",
        batch_number=f"VET-{tag}",
        expiry_date=date.today() + timedelta(days=180),
        stock_quantity=20,
        unit="Vial",
    )
    other_animal = VetOwnerAnimal(
        id=other_animal_id,
        tenant_id="gaushala",
        registration_no=f"GA-VET-{tag}",
        species="गाई (Cow)",
        owner_name="Isolated Owner",
        owner_ward=2,
    )
    try:
        db.add(med)
        db.add(other_animal)
        db.commit()

        staff = make_test_user(UserRole.AGRICULTURE_OFFICER, tenant_id="panchpokhari", user_id="vet-staff-1")
        app.dependency_overrides[get_current_user] = lambda: staff

        # 1. Cross-tenant isolation: gaushala animal must not appear for panchpokhari
        res_other = client.get(
            f"/api/v1/vet-hospital/animals/{other_animal_id}/ehr-history",
            headers={"X-Tenant-Id": "panchpokhari"},
        )
        assert res_other.status_code == 404

        # 2. Register animal & owner in panchpokhari
        res_reg = client.post(
            "/api/v1/vet-hospital/animals",
            json={
                "tagNumber": f"NP-TAG-{tag}",
                "animalName": "Gauri",
                "species": "गाई (Cow)",
                "breed": "Jersey Cross",
                "ageDisplay": "4 Years",
                "ageMonths": 48,
                "gender": "पोथी (Female)",
                "weightKg": 320.5,
                "ownerName": "Test Farmer",
                "ownerPhone": "9841000000",
                "ownerWard": 4,
            },
            headers={"X-Tenant-Id": "panchpokhari"},
        )
        assert res_reg.status_code == 201, res_reg.text
        animal = res_reg.json()
        created_animal_id = animal["id"]
        assert animal["registrationNo"].startswith("VET-REG-")

        # 3. Sequential OPD token generation on same date
        test_date = "2099-01-15"
        res_opd1 = client.post(
            "/api/v1/vet-hospital/opd-visits",
            json={
                "animalId": created_animal_id,
                "visitDate": test_date,
                "visitDateBs": "2083-08-25",
                "chiefComplaint": "Fever and loss of appetite",
                "temperatureC": "103.8 F",
                "consultationFee": 50,
            },
            headers={"X-Tenant-Id": "panchpokhari"},
        )
        assert res_opd1.status_code == 201, res_opd1.text
        v1 = res_opd1.json()
        created_visit_ids.append(v1["id"])

        res_opd2 = client.post(
            "/api/v1/vet-hospital/opd-visits",
            json={
                "animalId": created_animal_id,
                "visitDate": test_date,
                "chiefComplaint": "Follow-up dressings",
            },
            headers={"X-Tenant-Id": "panchpokhari"},
        )
        assert res_opd2.status_code == 201
        v2 = res_opd2.json()
        created_visit_ids.append(v2["id"])
        assert v2["tokenNumber"] == v1["tokenNumber"] + 1

        # 4. Create EHR clinical record linked to OPD visit #1 (marks it completed)
        res_ehr = client.post(
            "/api/v1/vet-hospital/ehr-records",
            json={
                "animalId": created_animal_id,
                "opdVisitId": v1["id"],
                "visitDateBs": "2083-08-25",
                "pastIllnessHistory": "Mild foot rot 6 months ago",
                "diagnosis": "Acute Mastitis",
                "treatmentGiven": "IV fluids and Oxytetracycline injection",
                "prescriptions": [
                    {
                        "medicineId": str(med_id),
                        "medicineName": med.medicine_name,
                        "dosage": "10 ml IM",
                        "frequency": "OD",
                        "duration": "3 days",
                        "quantity": 3,
                    }
                ],
                "attendingVet": "Dr. Test Vet",
                "outcome": "under_treatment",
            },
            headers={"X-Tenant-Id": "panchpokhari"},
        )
        assert res_ehr.status_code == 201, res_ehr.text
        created_ehr_id = res_ehr.json()["id"]

        res_hist = client.get(
            f"/api/v1/vet-hospital/animals/{created_animal_id}/ehr-history",
            headers={"X-Tenant-Id": "panchpokhari"},
        )
        assert res_hist.status_code == 200
        hist = res_hist.json()
        assert hist["summary"]["totalClinicalRecords"] == 1
        assert hist["summary"]["totalOpdVisits"] == 2
        v1_after = [v for v in hist["opdVisits"] if v["id"] == v1["id"]][0]
        assert v1_after["status"] == "completed"

        # 5. Pharmacy pricing & atomic billing with stock deduction
        res_price = client.put(
            f"/api/v1/vet-hospital/pharmacy/catalog/{med_id}",
            json={"unitPriceNpr": 150, "taxPercent": 0, "reorderLevel": 5},
            headers={"X-Tenant-Id": "panchpokhari"},
        )
        assert res_price.status_code == 200
        assert res_price.json()["unitPriceNpr"] == 150.0

        # Insufficient stock rejected (request 25 > available 20)
        res_fail_bill = client.post(
            "/api/v1/vet-hospital/bills",
            json={
                "animalId": created_animal_id,
                "consultationFee": 50,
                "items": [
                    {
                        "itemType": "medicine",
                        "medicineId": str(med_id),
                        "description": med.medicine_name,
                        "quantity": 25,
                        "unitPrice": 150,
                    }
                ],
            },
            headers={"X-Tenant-Id": "panchpokhari"},
        )
        assert res_fail_bill.status_code == 400

        # Valid bill: consultation (50) + lab (200) + 4 vials @ 150 (600) - discount (50) = 800
        res_bill = client.post(
            "/api/v1/vet-hospital/bills",
            json={
                "animalId": created_animal_id,
                "opdVisitId": v1["id"],
                "billDateBs": "2083-08-25",
                "consultationFee": 50,
                "labFee": 200,
                "procedureFee": 0,
                "discountAmount": 50,
                "paymentMethod": "cash",
                "items": [
                    {
                        "itemType": "medicine",
                        "medicineId": str(med_id),
                        "description": med.medicine_name,
                        "quantity": 4,
                        "unitPrice": 150,
                    }
                ],
            },
            headers={"X-Tenant-Id": "panchpokhari"},
        )
        assert res_bill.status_code == 201, res_bill.text
        bill = res_bill.json()
        created_bill_id = bill["id"]
        assert bill["medicineSubtotal"] == 600.0
        assert bill["totalAmount"] == 800.0

        db.expire_all()
        updated_med = db.query(AgricultureVetMedicine).filter(AgricultureVetMedicine.id == med_id).first()
        assert updated_med.stock_quantity == 16
    finally:
        if created_bill_id:
            db.query(VetBillingInvoice).filter(VetBillingInvoice.id == created_bill_id).delete()
        if created_ehr_id:
            db.query(VetClinicalRecord).filter(VetClinicalRecord.id == created_ehr_id).delete()
        if created_visit_ids:
            db.query(VetOpdVisit).filter(VetOpdVisit.id.in_(created_visit_ids)).delete()
        if created_animal_id:
            db.query(VetOwnerAnimal).filter(VetOwnerAnimal.id == created_animal_id).delete()
        db.query(VetOwnerAnimal).filter(VetOwnerAnimal.id == other_animal_id).delete()
        db.query(AgricultureVetMedicine).filter(AgricultureVetMedicine.id == med_id).delete()
        db.commit()
        db.close()
