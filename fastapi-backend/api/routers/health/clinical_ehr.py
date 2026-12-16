"""Clinical EHR endpoints: OPD patients, IPD admissions, laboratory, e-prescriptions."""
from __future__ import annotations

from datetime import datetime
import logging
from typing import Any, Dict, Optional

logger = logging.getLogger(__name__)

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from core.database import get_db
from core.permissions import require_staff_access
from core.tenant import TenantContext, get_tenant_context
from models.health import (
    HealthDischargeSummary,
    HealthPrescription,
    IpdAdmission,
    LabTestRecord,
    PatientRecord,
)

from .helpers import (
    actor_name,
    generate_id,
    now_dt,
    require_clinical_roles,
    require_pharmacy_roles,
    tenant_name,
)

router = APIRouter(prefix="/api/v1/health", tags=["Clinical EHR"])


# ══════════════════════════════════════════════════════════════════════════════
# OPD PATIENT REGISTRATION
# ══════════════════════════════════════════════════════════════════════════════
@router.get("/patients", dependencies=[Depends(require_staff_access)])
def get_patients(
    ward: Optional[int] = Query(None),
    department: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    limit: int = Query(200),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    q = ctx.filter_query(db.query(PatientRecord), PatientRecord)
    if ward:
        q = q.filter(PatientRecord.ward_number == ward)
    if department and department != "all":
        q = q.filter(PatientRecord.department == department)
    if status and status != "all":
        q = q.filter(PatientRecord.ticket_status == status)
    if search:
        q = q.filter(
            (PatientRecord.full_name.ilike(f"%{search}%"))
            | (PatientRecord.patient_no.ilike(f"%{search}%"))
            | (PatientRecord.phone.ilike(f"%{search}%"))
        )
    return q.order_by(PatientRecord.created_at.desc()).limit(limit).all()


@router.get("/patients/{patient_no}/full-history", dependencies=[Depends(require_staff_access)])
def get_patient_full_history(
    patient_no: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    patient = (
        ctx.filter_query(db.query(PatientRecord), PatientRecord)
        .filter(PatientRecord.patient_no == patient_no)
        .first()
    )
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    prescriptions = (
        ctx.filter_query(db.query(HealthPrescription), HealthPrescription)
        .filter(HealthPrescription.patient_no == patient_no)
        .order_by(HealthPrescription.created_at.desc())
        .all()
    )
    lab_tests = (
        ctx.filter_query(db.query(LabTestRecord), LabTestRecord)
        .filter(LabTestRecord.patient_id == patient_no)
        .order_by(LabTestRecord.created_at.desc())
        .all()
    )
    admissions = (
        ctx.filter_query(db.query(IpdAdmission), IpdAdmission)
        .filter(IpdAdmission.patient_id == patient_no)
        .order_by(IpdAdmission.created_at.desc())
        .all()
    )
    return {
        "patient": patient,
        "summary": {
            "totalOpdVisits": len(prescriptions) + 1,
            "totalPrescriptions": len(prescriptions),
            "totalLabTests": len(lab_tests),
            "totalIpdAdmissions": len(admissions),
        },
        "visits": [patient],
        "prescriptions": prescriptions,
        "labTests": lab_tests,
        "admissions": admissions,
        "opdVisits": len(prescriptions) + 1,
    }


@router.post("/patients", status_code=201, dependencies=[Depends(require_clinical_roles())])
def create_patient(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    tenant_key = (ctx.write_tenant_id or "pat").upper()
    seq = ctx.filter_query(db.query(func.count(PatientRecord.id)), PatientRecord).scalar() or 0
    patient_no = data.get("patientNo") or f"{tenant_key}-{datetime.utcnow().strftime('%y%m%d')}-{str(seq + 1).zfill(4)}"
    patient = PatientRecord(
        tenant_id=ctx.write_tenant_id,
        id=generate_id(),
        patient_no=patient_no,
        first_name=data.get("firstName", ""),
        last_name=data.get("lastName", ""),
        full_name=data.get("fullName", ""),
        age=int(data.get("age", 0)),
        gender=data.get("gender", "female"),
        phone=data.get("phone"),
        ward_number=int(data.get("wardNumber", 0)),
        address=data.get("address") or tenant_name(ctx) or "",
        citizenship_or_nin=data.get("citizenshipOrNin"),
        has_health_insurance=bool(data.get("hasHealthInsurance", False)),
        insurance_number=data.get("insuranceNumber"),
        health_facility_name=data.get("healthFacilityName") or tenant_name(ctx),
        department=data.get("department"),
        attending_doctor=data.get("attendingDoctor"),
        ticket_fee=float(data.get("ticketFee", 0)),
        ticket_status=data.get("ticketStatus", "active"),
        blood_pressure=data.get("bloodPressure"),
        pulse_rate=data.get("pulseRate"),
        temperature_f=data.get("temperatureF"),
        spo2_percent=data.get("spo2Percent"),
        weight_kg=data.get("weightKg"),
        chief_complaint=data.get("chiefComplaint"),
        provisional_diagnosis=data.get("provisionalDiagnosis"),
    )
    db.add(patient)
    db.commit()
    db.refresh(patient)
    return patient


@router.put("/patients/{patient_id}", dependencies=[Depends(require_clinical_roles())])
def update_patient(
    patient_id: str,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    patient = (
        ctx.filter_query(db.query(PatientRecord), PatientRecord)
        .filter(PatientRecord.id == patient_id)
        .first()
    )
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    field_map = {
        "firstName": "first_name",
        "lastName": "last_name",
        "fullName": "full_name",
        "wardNumber": "ward_number",
        "hasHealthInsurance": "has_health_insurance",
        "insuranceNumber": "insurance_number",
        "healthFacilityName": "health_facility_name",
        "attendingDoctor": "attending_doctor",
        "ticketFee": "ticket_fee",
        "ticketStatus": "ticket_status",
        "bloodPressure": "blood_pressure",
        "pulseRate": "pulse_rate",
        "temperatureF": "temperature_f",
        "spo2Percent": "spo2_percent",
        "weightKg": "weight_kg",
        "chiefComplaint": "chief_complaint",
        "provisionalDiagnosis": "provisional_diagnosis",
        "citizenshipOrNin": "citizenship_or_nin",
        "department": "department",
        "age": "age",
        "gender": "gender",
        "phone": "phone",
        "address": "address",
    }
    for k, v in data.items():
        attr = field_map.get(k, k)
        if hasattr(patient, attr):
            setattr(patient, attr, v)
    patient.updated_at = now_dt()
    db.commit()
    db.refresh(patient)
    return patient


# ══════════════════════════════════════════════════════════════════════════════
# IPD ADMISSIONS
# ══════════════════════════════════════════════════════════════════════════════
@router.get("/ipd/admissions", dependencies=[Depends(require_staff_access)])
def get_ipd_admissions(
    status: Optional[str] = Query(None),
    ward: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    q = ctx.filter_query(db.query(IpdAdmission), IpdAdmission)
    if status and status != "all":
        q = q.filter(IpdAdmission.status == status)
    if ward:
        q = q.filter(IpdAdmission.ward_number == ward)
    return q.order_by(IpdAdmission.created_at.desc()).all()


@router.post("/ipd/admissions", status_code=201, dependencies=[Depends(require_clinical_roles())])
def admit_patient(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    admission = IpdAdmission(
        tenant_id=ctx.write_tenant_id,
        id=generate_id(),
        admission_no=data.get("admissionNo"),
        patient_id=data.get("patientNo") or data.get("patientId"),
        patient_name=data.get("patientName", ""),
        patient_age=data.get("patientAge"),
        patient_gender=data.get("patientGender"),
        health_facility_name=data.get("healthFacilityName") or tenant_name(ctx),
        ward_number=int(data.get("wardNumber", 0)),
        bed_number=data.get("bedNumber", ""),
        admission_date=data.get("admissionDate", now_dt().strftime("%Y-%m-%d")),
        admitting_doctor=data.get("attendingDoctor") or data.get("admittingDoctor"),
        diagnosis=data.get("diagnosis"),
        status="admitted",
        has_insurance=bool(data.get("hasInsurance", False)),
        insurance_no=data.get("insuranceNo"),
    )
    db.add(admission)

    # Mark the matching bed as occupied when the bed master exists.
    try:
        from models.health import HealthWardBed

        bed = (
            ctx.filter_query(db.query(HealthWardBed), HealthWardBed)
            .filter(HealthWardBed.bed_number == admission.bed_number)
            .first()
        )
        if bed:
            bed.status = "occupied"
    except Exception as exc:
        logger.warning("Failed to mark bed %s occupied on admission %s: %s", admission.bed_number, admission.id, exc)

    db.commit()
    db.refresh(admission)
    return admission


@router.put("/ipd/admissions/{admission_id}/discharge", dependencies=[Depends(require_clinical_roles())])
def discharge_patient(
    admission_id: str,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    admission = (
        ctx.filter_query(db.query(IpdAdmission), IpdAdmission)
        .filter(IpdAdmission.id == admission_id)
        .first()
    )
    if not admission:
        raise HTTPException(status_code=404, detail="Admission not found")
    admission.status = "discharged"
    admission.discharge_date = data.get("dischargeDate", now_dt().strftime("%Y-%m-%d"))
    admission.treatment_summary = data.get("treatmentSummary")
    admission.updated_at = now_dt()

    try:
        from models.health import HealthWardBed

        bed = (
            ctx.filter_query(db.query(HealthWardBed), HealthWardBed)
            .filter(HealthWardBed.bed_number == admission.bed_number)
            .first()
        )
        if bed:
            bed.status = "available"
    except Exception as exc:
        logger.warning("Failed to mark bed %s available on discharge %s: %s", admission.bed_number, admission.id, exc)

    db.commit()
    db.refresh(admission)
    return admission


@router.post("/ipd/discharge-summary", status_code=201, dependencies=[Depends(require_clinical_roles())])
def create_discharge_summary(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    ds = HealthDischargeSummary(
        tenant_id=ctx.write_tenant_id,
        id=generate_id(),
        discharge_no=data.get("dischargeNo"),
        admission_id=data.get("admissionId", ""),
        admission_no=data.get("admissionNo"),
        patient_no=data.get("patientNo", ""),
        patient_name=data.get("patientName", ""),
        bed_number=data.get("bedNumber"),
        admission_date=data.get("admissionDate"),
        provisional_diagnosis=data.get("provisionalDiagnosis") or data.get("diagnosis"),
        final_diagnosis=data.get("finalDiagnosis"),
        treatment_given=data.get("treatmentGiven"),
        condition_at_discharge=data.get("dischargeCondition") or data.get("conditionAtDischarge"),
        follow_up_date=data.get("followUpDate"),
        doctor_advice=data.get("followUpInstructions") or data.get("doctorAdvice"),
        attending_doctor=data.get("attendingDoctor"),
        discharge_date=data.get("dischargeDate", now_dt().strftime("%Y-%m-%d")),
    )
    db.add(ds)
    db.commit()
    db.refresh(ds)
    return ds


@router.get("/ipd/discharge-summary/{admission_id}", dependencies=[Depends(require_staff_access)])
def get_discharge_summary(
    admission_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    return (
        ctx.filter_query(db.query(HealthDischargeSummary), HealthDischargeSummary)
        .filter(HealthDischargeSummary.admission_id == admission_id)
        .first()
    )


# ══════════════════════════════════════════════════════════════════════════════
# LABORATORY TESTS
# ══════════════════════════════════════════════════════════════════════════════
@router.get("/lab/tests", dependencies=[Depends(require_staff_access)])
def get_lab_tests(
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    q = ctx.filter_query(db.query(LabTestRecord), LabTestRecord)
    if status and status != "all":
        q = q.filter(LabTestRecord.status == status)
    if search:
        q = q.filter(
            (LabTestRecord.patient_name.ilike(f"%{search}%"))
            | (LabTestRecord.patient_id.ilike(f"%{search}%"))
        )
    return q.order_by(LabTestRecord.created_at.desc()).limit(200).all()


@router.post("/lab/tests", status_code=201, dependencies=[Depends(require_clinical_roles())])
def create_lab_test(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    lab = LabTestRecord(
        tenant_id=ctx.write_tenant_id,
        id=generate_id(),
        test_order_no=data.get("testOrderNo"),
        patient_id=data.get("patientNo") or data.get("patientId"),
        patient_name=data.get("patientName", ""),
        test_name=data.get("testName", ""),
        test_category=data.get("category") or data.get("testCategory") or "general",
        health_facility_name=data.get("healthFacilityName") or tenant_name(ctx),
        requested_by=data.get("requestedBy"),
        ordered_by=data.get("orderedBy") or actor_name(ctx),
        result_summary=data.get("resultSummary"),
        results=data.get("results"),
        status=data.get("status", "ordered"),
        fee=float(data.get("price", data.get("fee", 0))),
    )
    db.add(lab)
    db.commit()
    db.refresh(lab)
    return lab


@router.put("/lab/tests/{test_id}", dependencies=[Depends(require_clinical_roles())])
def update_lab_test(
    test_id: str,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    lab = (
        ctx.filter_query(db.query(LabTestRecord), LabTestRecord)
        .filter(LabTestRecord.id == test_id)
        .first()
    )
    if not lab:
        raise HTTPException(status_code=404, detail="Lab test not found")
    field_map = {
        "testName": "test_name",
        "testCategory": "test_category",
        "category": "test_category",
        "orderedBy": "ordered_by",
        "requestedBy": "requested_by",
        "resultValue": "result_summary",
        "resultSummary": "result_summary",
        "results": "results",
        "patientNo": "patient_id",
        "patientName": "patient_name",
        "fee": "fee",
        "price": "fee",
        "status": "status",
    }
    for k, v in data.items():
        attr = field_map.get(k, k)
        if hasattr(lab, attr):
            setattr(lab, attr, v)
    if data.get("resultValue") or data.get("results"):
        lab.status = data.get("status", "completed")
        lab.completed_at = now_dt()
    lab.updated_at = now_dt()
    db.commit()
    db.refresh(lab)
    return lab


# ══════════════════════════════════════════════════════════════════════════════
# E-PRESCRIPTIONS & PHARMACY DISPENSING
# ══════════════════════════════════════════════════════════════════════════════
@router.get("/prescriptions", dependencies=[Depends(require_staff_access)])
def get_prescriptions(
    status: Optional[str] = Query(None),
    patient_no: Optional[str] = Query(None, alias="patientNo"),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    q = ctx.filter_query(db.query(HealthPrescription), HealthPrescription)
    if status and status != "all":
        q = q.filter(HealthPrescription.dispense_status == status)
    if patient_no:
        q = q.filter(HealthPrescription.patient_no == patient_no)
    return q.order_by(HealthPrescription.created_at.desc()).limit(200).all()


@router.post("/prescriptions", status_code=201, dependencies=[Depends(require_clinical_roles())])
def create_prescription(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    rx = HealthPrescription(
        tenant_id=ctx.write_tenant_id,
        id=generate_id(),
        rx_number=data.get("rxNumber"),
        patient_id=data.get("patientNo") or data.get("patientId"),
        patient_no=data.get("patientNo") or data.get("patientId"),
        patient_name=data.get("patientName", ""),
        ward_number=int(data.get("wardNumber", 0)),
        doctor_name=data.get("prescribedBy") or data.get("doctorName") or actor_name(ctx),
        department=data.get("department"),
        diagnosis=data.get("diagnosis"),
        medicines=data.get("medicines", []),
        dispense_status="pending",
        is_insured=bool(data.get("isInsured", False)),
        insurance_number=data.get("insuranceNumber"),
        notes=data.get("notes"),
    )
    db.add(rx)
    db.commit()
    db.refresh(rx)
    return rx


@router.post("/prescriptions/{rx_id}/dispense", dependencies=[Depends(require_pharmacy_roles())])
def dispense_prescription(
    rx_id: str,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    rx = (
        ctx.filter_query(db.query(HealthPrescription), HealthPrescription)
        .filter(HealthPrescription.id == rx_id)
        .first()
    )
    if not rx:
        raise HTTPException(status_code=404, detail="Prescription not found")
    rx.dispense_status = "dispensed"
    rx.dispensed_by = data.get("pharmacistName") or actor_name(ctx)
    rx.dispensed_at = now_dt()
    rx.updated_at = now_dt()
    db.commit()
    db.refresh(rx)
    return rx


# Keep the import referenced (role dependency factory).
__all__ = ["router"]
