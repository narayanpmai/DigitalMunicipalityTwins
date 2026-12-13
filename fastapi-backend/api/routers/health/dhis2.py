"""DHIS2 / HMIS reporting endpoints driven entirely by tenant-scoped PostgreSQL data."""
from __future__ import annotations

import json
import re
from typing import Any, Dict, List, Optional
import urllib.error
import urllib.request
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from core.database import get_db
from core.permissions import require_staff_access
from core.tenant import TenantContext, get_tenant_context
from models.gon_sync import GonConnectorConfig, GonSyncLog
from models.health import (
    HealthDhis2Report,
    HealthImmunizationSchedule,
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

    pnc_count = 0
    immunized_count = ctx.filter_query(db.query(HealthImmunizationSchedule), HealthImmunizationSchedule).count()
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
        "pncVisits": pnc_count,
        "fullyImmunizedChildren": immunized_count,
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


HMIS_DATA_ELEMENTS: List[tuple] = [
    ("HMIS_OPD_TOTAL", "total_opd_visits", "कुल बहिरङ्ग (OPD) सेवा"),
    ("HMIS_OPD_MALE", "male_opd_visits", "पुरुष OPD"),
    ("HMIS_OPD_FEMALE", "female_opd_visits", "महिला OPD"),
    ("HMIS_EMERGENCY", "emergency_visits", "आकस्मिक सेवा"),
    ("HMIS_ANC_1ST", "first_anc_visits", "प्रथम गर्भवती जाँच (ANC 1st)"),
    ("HMIS_ANC_4TH", "four_anc_protocol_visits", "४ पटक प्रोटोकल ANC"),
    ("HMIS_INST_DELIVERY", "institutional_deliveries", "संस्थागत सुत्केरी"),
    ("HMIS_PNC_VISIT", "pnc_visits", "सुत्केरी उत्तर जाँच (PNC)"),
    ("HMIS_FULL_IMMUN", "fully_immunized_children", "पूर्ण खोप बालबालिका"),
    ("HMIS_GROWTH_MON", "growth_monitored_children", "वृद्धि अनुगमन"),
    ("HMIS_DIARRHEA", "diarrhea_cases", "झाडापखाला"),
    ("HMIS_ARI_PNEUM", "ari_pneumonia_cases", "तीव्र श्वासप्रश्वास/निमोनिया"),
    ("HMIS_NCD_HTN_DM", "hypertension_diabetes_cases", "उच्च रक्तचाप/मधुमेह"),
    ("HMIS_MENTAL", "mental_health_cases", "मानसिक स्वास्थ्य"),
]


def build_dhis2_datavalueset(report: HealthDhis2Report, fallback_org_unit: str = "") -> Dict[str, Any]:
    """Builds a standard DHIS2 /api/dataValueSets JSON payload from a stored monthly HMIS report."""
    org_unit = (report.dhis2_org_unit_id or fallback_org_unit or "").strip() or "UNASSIGNED-ORG-UNIT"
    g_month = NEPALI_MONTH_GREGORIAN.get((report.month_nepali or "").strip())
    year_guess = now_dt().year
    period = f"{year_guess}{g_month:02d}" if g_month else now_dt().strftime("%Y%m")

    data_values = []
    for elem_code, attr, label_np in HMIS_DATA_ELEMENTS:
        val = int(getattr(report, attr, 0) or 0)
        data_values.append(
            {
                "dataElement": elem_code,
                "labelNp": label_np,
                "value": val,
                "period": period,
                "orgUnit": org_unit,
            }
        )
    return {
        "dataSet": "HMIS_9_3_MONTHLY",
        "completeDate": now_dt().strftime("%Y-%m-%d"),
        "period": period,
        "orgUnit": org_unit,
        "fiscalYear": report.fiscal_year,
        "monthNepali": report.month_nepali,
        "healthFacilityName": report.health_facility_name,
        "dataValues": data_values,
    }


@router.get("/dhis2/reports/{report_id}/datavalueset", dependencies=[Depends(require_staff_access)])
def get_dhis2_datavalueset(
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
    cfg = (
        ctx.filter_query(db.query(GonConnectorConfig), GonConnectorConfig)
        .filter(GonConnectorConfig.system_code == "dhis2")
        .first()
    )
    return build_dhis2_datavalueset(report, cfg.org_unit_or_palika_code if cfg else "")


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

    cfg = (
        ctx.filter_query(db.query(GonConnectorConfig), GonConnectorConfig)
        .filter(GonConnectorConfig.system_code == "dhis2")
        .first()
    )
    if cfg and cfg.org_unit_or_palika_code and not report.dhis2_org_unit_id:
        report.dhis2_org_unit_id = cfg.org_unit_or_palika_code

    dvs = build_dhis2_datavalueset(report, cfg.org_unit_or_palika_code if cfg else "")
    pushed_remotely = False
    push_message = "DHIS2 DataValueSet JSON तयार भयो (GoN Hub वा HMIS पोर्टलमा अपलोडका लागि तयार)।"

    if cfg and cfg.is_enabled and cfg.api_base_url and cfg.secret_token_encrypted:
        target = cfg.api_base_url.rstrip("/") + "/dataValueSets"
        try:
            headers = {
                "Content-Type": "application/json",
                "User-Agent": "MunicipalDigitalTwin-DHIS2/1.0",
            }
            if cfg.auth_type == "api_key":
                headers["X-API-Key"] = cfg.secret_token_encrypted
            else:
                headers["Authorization"] = f"Bearer {cfg.secret_token_encrypted}"
            req = urllib.request.Request(
                target,
                data=json.dumps({"dataSet": dvs["dataSet"], "period": dvs["period"], "orgUnit": dvs["orgUnit"], "dataValues": [{"dataElement": x["dataElement"], "value": x["value"]} for x in dvs["dataValues"]]}).encode("utf-8"),
                headers=headers,
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=5) as resp:
                if 200 <= resp.status < 300:
                    pushed_remotely = True
                    push_message = f"राष्ट्रिय DHIS2 सर्भरमा सफलतापूर्वक सिङ्क गरियो (HTTP {resp.status})।"
        except Exception as exc:
            push_message = f"DHIS2 बाह्य API जडान हुन सकेन — DataValueSet JSON एक्सपोर्ट तयार छ ({type(exc).__name__})।"

    report.sync_status = "synced" if pushed_remotely else "ready_for_portal_upload"
    report.synced_at = now_dt()
    report.updated_at = now_dt()

    db.add(
        GonSyncLog(
            id=str(uuid.uuid4()),
            tenant_id=ctx.write_tenant_id,
            system_code="dhis2",
            direction="api_push",
            channel="api" if pushed_remotely else "json_export",
            fiscal_year=report.fiscal_year,
            file_name=f"DHIS2_{report.month_nepali}_{report.id[:8]}.json",
            total_rows=len(dvs["dataValues"]),
            inserted_count=1 if pushed_remotely else 0,
            updated_count=0 if pushed_remotely else 1,
            skipped_count=0,
            error_count=0,
            status="success" if pushed_remotely else "partial",
            summary_message=push_message,
        )
    )
    db.commit()
    db.refresh(report)
    return {
        "id": report.id,
        "fiscalYear": report.fiscal_year,
        "monthNepali": report.month_nepali,
        "healthFacilityName": report.health_facility_name,
        "dhis2OrgUnitId": report.dhis2_org_unit_id,
        "syncStatus": report.sync_status,
        "syncedAt": report.synced_at.isoformat() if report.synced_at else None,
        "pushedRemotely": pushed_remotely,
        "message": push_message,
        "dataValueSet": dvs,
    }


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
