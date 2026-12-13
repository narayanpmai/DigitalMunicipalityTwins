"""Veterinary Hospital Management ORM Models.

Covers:
1. Animal & Owner Registration (`vet_hospital_animals`)
2. Daily OPD & Queue Ticket Management (`vet_hospital_opd_visits`)
3. Longitudinal Veterinary Electronic Health Record (`vet_hospital_ehr_records`)
4. Veterinary Pharmacy Catalog Pricing (`vet_hospital_pharmacy_pricing`)
5. Treatment, Lab & Pharmacy Billing Invoices (`vet_hospital_bills`)
"""
from datetime import date, datetime
import uuid

from sqlalchemy import Boolean, Column, Date, DateTime, Integer, Numeric, String, Text
from sqlalchemy.dialects.postgresql import JSONB

from core.database import Base


def _iso(dt: datetime | None) -> str | None:
    return dt.isoformat() if dt else None


def _date_iso(d: date | None) -> str | None:
    return d.isoformat() if d else None


class VetOwnerAnimal(Base):
    __tablename__ = "vet_hospital_animals"
    __table_args__ = {"extend_existing": True}

    tenant_id = Column(String, nullable=True, index=True)
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    registration_no = Column(String(64), nullable=False)
    tag_number = Column(String(64), nullable=True)
    animal_name = Column(String(120), nullable=True)
    species = Column(String(80), nullable=False)
    breed = Column(String(120), nullable=True)
    age_display = Column(String(80), nullable=True)
    age_months = Column(Integer, default=0)
    gender = Column(String(40), nullable=True)
    color_markings = Column(String(120), nullable=True)
    weight_kg = Column(Numeric(8, 2), default=0)

    owner_name = Column(String(140), nullable=False)
    owner_phone = Column(String(30), nullable=True)
    owner_citizenship_no = Column(String(64), nullable=True)
    owner_ward = Column(Integer, default=1)
    owner_tole = Column(String(120), nullable=True)
    owner_address = Column(String(255), nullable=True)
    notes = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)

    created_at = Column(DateTime, default=datetime.utcnow, name="createdAt")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, name="updatedAt")
    deleted_at = Column(DateTime, nullable=True)

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "tenantId": self.tenant_id,
            "registrationNo": self.registration_no,
            "tagNumber": self.tag_number or "",
            "animalName": self.animal_name or "",
            "species": self.species,
            "breed": self.breed or "",
            "ageDisplay": self.age_display or "",
            "ageMonths": int(self.age_months or 0),
            "gender": self.gender or "",
            "colorMarkings": self.color_markings or "",
            "weightKg": float(self.weight_kg or 0),
            "ownerName": self.owner_name,
            "ownerPhone": self.owner_phone or "",
            "ownerCitizenshipNo": self.owner_citizenship_no or "",
            "ownerWard": int(self.owner_ward or 1),
            "ownerTole": self.owner_tole or "",
            "ownerAddress": self.owner_address or "",
            "notes": self.notes or "",
            "isActive": bool(self.is_active if self.is_active is not None else True),
            "createdAt": _iso(self.created_at),
            "updatedAt": _iso(self.updated_at),
        }


class VetOpdVisit(Base):
    __tablename__ = "vet_hospital_opd_visits"
    __table_args__ = {"extend_existing": True}

    tenant_id = Column(String, nullable=True, index=True)
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    opd_no = Column(String(64), nullable=False)
    token_number = Column(Integer, default=1, nullable=False)
    visit_date = Column(Date, default=date.today, nullable=False)
    visit_date_bs = Column(String(40), nullable=True)

    animal_id = Column(String, nullable=True, index=True)
    owner_name = Column(String(140), nullable=False)
    owner_phone = Column(String(30), nullable=True)
    owner_ward = Column(Integer, default=1)
    animal_species = Column(String(80), nullable=False)
    animal_breed = Column(String(120), nullable=True)
    animal_name_or_tag = Column(String(120), nullable=True)

    chief_complaint = Column(Text, nullable=False)
    temperature_c = Column(String(20), nullable=True)
    pulse_bpm = Column(String(20), nullable=True)
    respiration_rpm = Column(String(20), nullable=True)
    weight_kg = Column(Numeric(8, 2), default=0)
    assigned_vet = Column(String(140), nullable=True)
    consultation_fee = Column(Numeric(10, 2), default=0)
    priority = Column(String(20), default="normal")
    status = Column(String(30), default="waiting")

    created_at = Column(DateTime, default=datetime.utcnow, name="createdAt")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, name="updatedAt")
    deleted_at = Column(DateTime, nullable=True)

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "tenantId": self.tenant_id,
            "opdNo": self.opd_no,
            "tokenNumber": int(self.token_number or 1),
            "visitDate": _date_iso(self.visit_date) or "",
            "visitDateBs": self.visit_date_bs or "",
            "animalId": self.animal_id or "",
            "ownerName": self.owner_name,
            "ownerPhone": self.owner_phone or "",
            "ownerWard": int(self.owner_ward or 1),
            "animalSpecies": self.animal_species,
            "animalBreed": self.animal_breed or "",
            "animalNameOrTag": self.animal_name_or_tag or "",
            "chiefComplaint": self.chief_complaint,
            "temperatureC": self.temperature_c or "",
            "pulseBpm": self.pulse_bpm or "",
            "respirationRpm": self.respiration_rpm or "",
            "weightKg": float(self.weight_kg or 0),
            "assignedVet": self.assigned_vet or "",
            "consultationFee": float(self.consultation_fee or 0),
            "priority": self.priority or "normal",
            "status": self.status or "waiting",
            "createdAt": _iso(self.created_at),
            "updatedAt": _iso(self.updated_at),
        }


class VetClinicalRecord(Base):
    __tablename__ = "vet_hospital_ehr_records"
    __table_args__ = {"extend_existing": True}

    tenant_id = Column(String, nullable=True, index=True)
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    record_no = Column(String(64), nullable=False)
    animal_id = Column(String, nullable=False, index=True)
    opd_visit_id = Column(String, nullable=True)
    visit_date_bs = Column(String(40), nullable=True)

    chief_complaints = Column(Text, nullable=True)
    clinical_findings = Column(Text, nullable=True)
    past_illness_history = Column(Text, nullable=True)
    diagnosis = Column(String(255), nullable=False)
    differential_diagnosis = Column(String(255), nullable=True)
    treatment_given = Column(Text, nullable=False)
    lab_tests_ordered = Column(Text, nullable=True)
    lab_results = Column(Text, nullable=True)
    prescriptions_json = Column(JSONB, nullable=True)
    vaccination_note = Column(Text, nullable=True)
    follow_up_date_bs = Column(String(40), nullable=True)
    attending_vet = Column(String(140), nullable=True)
    outcome = Column(String(40), default="under_treatment")

    created_at = Column(DateTime, default=datetime.utcnow, name="createdAt")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, name="updatedAt")
    deleted_at = Column(DateTime, nullable=True)

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "tenantId": self.tenant_id,
            "recordNo": self.record_no,
            "animalId": self.animal_id,
            "opdVisitId": self.opd_visit_id or "",
            "visitDateBs": self.visit_date_bs or "",
            "chiefComplaints": self.chief_complaints or "",
            "clinicalFindings": self.clinical_findings or "",
            "pastIllnessHistory": self.past_illness_history or "",
            "diagnosis": self.diagnosis,
            "differentialDiagnosis": self.differential_diagnosis or "",
            "treatmentGiven": self.treatment_given,
            "labTestsOrdered": self.lab_tests_ordered or "",
            "labResults": self.lab_results or "",
            "prescriptions": self.prescriptions_json if isinstance(self.prescriptions_json, list) else [],
            "vaccinationNote": self.vaccination_note or "",
            "followUpDateBs": self.follow_up_date_bs or "",
            "attendingVet": self.attending_vet or "",
            "outcome": self.outcome or "under_treatment",
            "createdAt": _iso(self.created_at),
            "updatedAt": _iso(self.updated_at),
        }


class VetPharmacyCatalog(Base):
    __tablename__ = "vet_hospital_pharmacy_pricing"
    __table_args__ = {"extend_existing": True}

    tenant_id = Column(String, nullable=True, index=True)
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    medicine_id = Column(String, nullable=False, index=True)
    unit_price_npr = Column(Numeric(10, 2), default=0)
    tax_percent = Column(Numeric(5, 2), default=0)
    reorder_level = Column(Integer, default=10)
    manufacturer = Column(String(140), nullable=True)
    category = Column(String(80), default="essential")
    is_free_municipal = Column(Boolean, default=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, name="updatedAt")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "medicineId": self.medicine_id,
            "unitPriceNpr": float(self.unit_price_npr or 0),
            "taxPercent": float(self.tax_percent or 0),
            "reorderLevel": int(self.reorder_level or 10),
            "manufacturer": self.manufacturer or "",
            "category": self.category or "essential",
            "isFreeMunicipal": bool(self.is_free_municipal),
            "updatedAt": _iso(self.updated_at),
        }


class VetBillingInvoice(Base):
    __tablename__ = "vet_hospital_bills"
    __table_args__ = {"extend_existing": True}

    tenant_id = Column(String, nullable=True, index=True)
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    bill_no = Column(String(64), nullable=False)
    animal_id = Column(String, nullable=True, index=True)
    opd_visit_id = Column(String, nullable=True)
    owner_name = Column(String(140), nullable=False)
    owner_phone = Column(String(30), nullable=True)
    owner_ward = Column(Integer, default=1)
    bill_date_bs = Column(String(40), nullable=True)

    consultation_fee = Column(Numeric(10, 2), default=0)
    lab_fee = Column(Numeric(10, 2), default=0)
    procedure_fee = Column(Numeric(10, 2), default=0)
    medicine_subtotal = Column(Numeric(10, 2), default=0)
    discount_amount = Column(Numeric(10, 2), default=0)
    total_amount = Column(Numeric(12, 2), default=0)

    payment_method = Column(String(40), default="cash")
    payment_status = Column(String(30), default="paid")
    items_json = Column(JSONB, nullable=True)
    cashier_name = Column(String(140), nullable=True)
    remarks = Column(Text, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, name="createdAt")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, name="updatedAt")
    deleted_at = Column(DateTime, nullable=True)

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "tenantId": self.tenant_id,
            "billNo": self.bill_no,
            "animalId": self.animal_id or "",
            "opdVisitId": self.opd_visit_id or "",
            "ownerName": self.owner_name,
            "ownerPhone": self.owner_phone or "",
            "ownerWard": int(self.owner_ward or 1),
            "billDateBs": self.bill_date_bs or "",
            "consultationFee": float(self.consultation_fee or 0),
            "labFee": float(self.lab_fee or 0),
            "procedureFee": float(self.procedure_fee or 0),
            "medicineSubtotal": float(self.medicine_subtotal or 0),
            "discountAmount": float(self.discount_amount or 0),
            "totalAmount": float(self.total_amount or 0),
            "paymentMethod": self.payment_method or "cash",
            "paymentStatus": self.payment_status or "paid",
            "items": self.items_json if isinstance(self.items_json, list) else [],
            "cashierName": self.cashier_name or "",
            "remarks": self.remarks or "",
            "createdAt": _iso(self.created_at),
            "updatedAt": _iso(self.updated_at),
        }
