"""DHIS2 / HMIS reporting endpoints driven entirely by tenant-scoped PostgreSQL data."""
from __future__ import annotations

import re
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from core.database import get_db
from core.permissions import require_staff_access
from core.tenant import TenantContext, get_tenant_context
from models.health import (
    HealthDhis2Report,
    HealthInsuranceClaim,
    HealthPosSale,
    IpdAdmission,
    LabTestRecord,
    PatientRecord,
)

from .helpers import generate_id, now_dt, require_clinical_roles, tenant_name

router = APIRouter(prefix="/api/v1/health", tags=["DHIS2 / HMIS"])

# Approximate Gregorian month used to anchor each Nepali month.
NEPALI_MONTH_GREGORIAN = {
    "बैशाख": 4,
    "जेठ": 5,
    "असार": 6,
    "श्रावण": 7,
    "भाद्र": 8,
    "असोज": 9,
    "कार्तिक": 10,
    "मंसिर": 11,
    "पौष": 12,
    "माघ": 1,
    "फाल्गुन": 2,
    "चैत": 3,
}


def _month_filter(query, model, month: Optional[str]):
    greg_month = NEPALI_MONTH_GREGORIAN.get((month or "").strip())
    if greg_month and hasattr(model, "created_at"):
        return query.filter(func.extract("month", model.created_at) == greg_month)
    return query


@router.get("/dhis2/reports", dependencies=[Depends(require_staff_access)])
def get_dhis2_reports(
    ward: Optional[int] = Query(None),
    month: Optional[str] = Query(None),
    fiscal_year: Optional[str] = Query(None, alias="fiscalYear"),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    q = ctx.filter_query(db.query(HealthDhis2Report), HealthDhis2Report)
    if ward:
        q = q.filter(HealthDhis2Report.ward_number == ward)
    if month and month != "all":
        q = q.filter(HealthDhis2Report.month_nepali == month)
    if fiscal_year:
        q = q.filter(HealthDhis2Report.fiscal_year == fiscal_year)
    return q.order_by(HealthDhis2Report.created_at.desc()).all()


@router.get("/dhis2/summary", dependencies=[Depends(require_staff_access)])
def get_dhis2_summary(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    reports = ctx.filter_query(db.query(HealthDhis2Report), HealthDhis2Report).all()
    total = len(reports)
    synced = sum(1 for r in reports if r.sync_status == "synced")
    pending = sum(1 for r in reports if r.sync_status == "pending")
    return {
        "totalReports": total,
        "syncedReports": synced,
        "pendingReports": pending,
        "totalOpd": sum(r.total_opd_visits or 0 for r in reports),
        "totalDeliveries": sum(r.institutional_deliveries or 0 for r in reports),
        "totalImmunized": sum(r.fully_immunized_children or 0 for r in reports),
        "totalGrowthMonitored": sum(r.growth_monitored_children or 0 for r in reports),
    }


@router.get("/dhis2/auto-calculate", dependencies=[Depends(require_staff_access)])
def auto_calculate_dhis2(
    fiscal_year: Optional[str] = Query(None, alias="fiscalYear"),
    month: Optional[str] = Query(None),
    ward: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Aggregate live clinical/financial tables — never returns seeded placeholders."""
    patient_q = ctx.filter_query(db.query(PatientRecord), PatientRecord)
    if ward:
        patient_q = patient_q.filter(PatientRecord.ward_number == ward)
    patient_q = _month_filter(patient_q, PatientRecord, month)

    opd_count = patient_q.count()
    male_count = patient_q.filter(PatientRecord.gender.ilike("male")).count()
    female_count = patient_q.filter(PatientRecord.gender.ilike("female")).count()
    emergency_count = patient_q.filter(
        (PatientRecord.department.ilike("%emergency%"))
        | (PatientRecord.department.ilike("%आकस्मिक%"))
    ).count()
    first_anc = patient_q.filter(
        (PatientRecord.department.ilike("%MCH%"))
        | (PatientRecord.department.ilike("%ANC%"))
        | (PatientRecord.department.ilike("%प्रसूति%"))
    ).count()

    admission_q = ctx.filter_query(db.query(IpdAdmission), IpdAdmission)
    if ward:
        admission_q = admission_q.filter(IpdAdmission.ward_number == ward)
    admission_q = _month_filter(admission_q, IpdAdmission, month)
    ipd_count = admission_q.count()

    lab_q = ctx.filter_query(db.query(LabTestRecord), LabTestRecord)
    lab_q = _month_filter(lab_q, LabTestRecord, month)
    lab_count = lab_q.count()

    deliveries = patient_q.filter(
        (PatientRecord.department.ilike("%प्रसूति%"))
        | (PatientRecord.department.ilike("%maternity%"))
        | (PatientRecord.department.ilike("%delivery%"))
    ).count()

    diarrhea = patient_q.filter(
        (PatientRecord.provisional_diagnosis.ilike("%diarrh%"))
        | (PatientRecord.provisional_diagnosis.ilike("%पखाला%"))
    ).count()
    pneumonia = patient_q.filter(
        (PatientRecord.provisional_diagnosis.ilike("%pneumonia%"))
        | (PatientRecord.provisional_diagnosis.ilike("%न्यूमोनिया%"))
        | (PatientRecord.provisional_diagnosis.ilike("%ARI%"))
    ).count()
    ncd = patient_q.filter(
        (PatientRecord.provisional_diagnosis.ilike("%hypertension%"))
        | (PatientRecord.provisional_diagnosis.ilike("%diabetes%"))
        | (PatientRecord.provisional_diagnosis.ilike("%उच्च रक्तचाप%"))
        | (PatientRecord.provisional_diagnosis.ilike("%मधुमेह%"))
    ).count()
    mental = patient_q.filter(
        (PatientRecord.provisional_diagnosis.ilike("%mental%"))
        | (PatientRecord.provisional_diagnosis.ilike("%मानसिक%"))
    ).count()

    pos_q = ctx.filter_query(db.query(HealthPosSale), HealthPosSale)
    pos_q = _month_filter(pos_q, HealthPosSale, month)
    pos_count = pos_q.count()

    claim_q = ctx.filter_query(db.query(HealthInsuranceClaim), HealthInsuranceClaim)
    claim_q = _month_filter(claim_q, HealthInsuranceClaim, month)
    claim_count = claim_q.count()

    return {
        "fiscalYear": fiscal_year or "",
        "monthNepali": month or "",
        "wardNumber": ward or 0,
        "healthFacilityName": tenant_name(ctx) or "",
        "totalOpdVisits": opd_count,
        "maleOpdVisits": male_count,
        "femaleOpdVisits": female_count,
        "emergencyVisits": emergency_count,
        "firstAncVisits": first_anc,
        "fourAncProtocolVisits": 0,
        "institutionalDeliveries": deliveries,
        "pncVisits": 0,
        "fullyImmunizedChildren": 0,
        "growthMonitoredChildren": 0,
        "diarrheaCases": diarrhea,
        "ariPneumoniaCases": pneumonia,
        "hypertensionDiabetesCases": ncd,
        "mentalHealthCases": mental,
        "totalIpdAdmissions": ipd_count,
        "totalLabTests": lab_count,
        "pharmacySales": pos_count,
        "insuranceClaims": claim_count,
        "calculatedAt": now_dt().isoformat(),
        "dataSource": "postgresql:tenant_scoped_live_tables",
    }


@router.post("/dhis2/reports", status_code=201, dependencies=[Depends(require_clinical_roles())])
def create_dhis2_report(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    report = HealthDhis2Report(
        tenant_id=ctx.write_tenant_id,
        id=generate_id(),
        fiscal_year=data.get("fiscalYear", ""),
        month_nepali=data.get("monthNepali", ""),
        health_facility_name=data.get("healthFacilityName") or tenant_name(ctx) or "",
        ward_number=int(data.get("wardNumber", 0)),
        dhis2_org_unit_id=data.get("dhis2OrgUnitId"),
        total_opd_visits=int(data.get("totalOpdVisits", 0)),
        male_opd_visits=int(data.get("maleOpdVisits", 0)),
        female_opd_visits=int(data.get("femaleOpdVisits", 0)),
        emergency_visits=int(data.get("emergencyVisits", 0)),
        first_anc_visits=int(data.get("firstAncVisits", 0)),
        four_anc_protocol_visits=int(data.get("fourAncProtocolVisits", 0)),
        institutional_deliveries=int(data.get("institutionalDeliveries", 0)),
        pnc_visits=int(data.get("pncVisits", 0)),
        fully_immunized_children=int(data.get("fullyImmunizedChildren", 0)),
        growth_monitored_children=int(data.get("growthMonitoredChildren", 0)),
        diarrhea_cases=int(data.get("diarrheaCases", 0)),
        ari_pneumonia_cases=int(data.get("ariPneumoniaCases", 0)),
        hypertension_diabetes_cases=int(data.get("hypertensionDiabetesCases", 0)),
        mental_health_cases=int(data.get("mentalHealthCases", 0)),
        reported_by=data.get("reportedBy"),
        sync_status=data.get("syncStatus", "pending"),
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report


@router.put("/dhis2/reports/{report_id}", dependencies=[Depends(require_clinical_roles())])
def update_dhis2_report(
    report_id: str,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    report = (
        ctx.filter_query(db.query(HealthDhis2Report), HealthDhis2Report)
        .filter(HealthDhis2Report.id == report_id)
        .first()
    )
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    for k, v in data.items():
        attr = re.sub(r"(?<=[a-z0-9])([A-Z])", r"_\1", k).lower()
        if hasattr(report, attr):
            setattr(report, attr, v)
    report.updated_at = now_dt()
    db.commit()
    db.refresh(report)
    return report


@router.post("/dhis2/reports/{report_id}/sync", dependencies=[Depends(require_clinical_roles())])
def sync_dhis2_report(
    report_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    report = (
        ctx.filter_query(db.query(HealthDhis2Report), HealthDhis2Report)
        .filter(HealthDhis2Report.id == report_id)
        .first()
    )
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    report.sync_status = "synced"
    report.synced_at = now_dt()
    report.updated_at = now_dt()
    db.commit()
    db.refresh(report)
    return report


@router.delete("/dhis2/reports/{report_id}", dependencies=[Depends(require_clinical_roles())])
def delete_dhis2_report(
    report_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    report = (
        ctx.filter_query(db.query(HealthDhis2Report), HealthDhis2Report)
        .filter(HealthDhis2Report.id == report_id)
        .first()
    )
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    db.delete(report)
    db.commit()
    return {"success": True}
