"""PostgreSQL-backed hospital HIMS configuration, blood bank and EPI schedules.

All data is tenant scoped. No static/browser-local fallbacks are used by the
frontend for these resources.
"""
from __future__ import annotations

from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from core.database import get_db
from core.permissions import require_staff_access
from core.tenant import TenantContext, get_tenant_context
from models.health import (
    HealthBloodStock,
    HealthDepartment,
    HealthImmunizationSchedule,
    HealthMedicineCategory,
    HealthMedicineUnit,
    HealthServiceFee,
    HealthWard,
    HealthWardBed,
)

from .helpers import (
    generate_id,
    now_dt,
    require_clinical_roles,
    require_finance_roles,
    require_pharmacy_roles,
    tenant_name,
)

router = APIRouter(prefix="/api/v1/health", tags=["Hospital HIMS Config"])


# ══════════════════════════════════════════════════════════════════════════════
# DEPARTMENTS + CONSULTATION FEES
# ══════════════════════════════════════════════════════════════════════════════
@router.get("/hospital/departments", dependencies=[Depends(require_staff_access)])
def list_departments(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    rows = (
        ctx.filter_query(db.query(HealthDepartment), HealthDepartment)
        .filter(HealthDepartment.deleted_at == None)
        .order_by(HealthDepartment.order_no)
        .all()
    )
    return [r.to_dict() for r in rows]


@router.post("/hospital/departments", status_code=201, dependencies=[Depends(require_clinical_roles())])
def create_department(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = HealthDepartment(
        tenant_id=ctx.write_tenant_id,
        id=generate_id(),
        name=data.get("name", ""),
        room_no=data.get("roomNo"),
        fee=float(data.get("fee", 0) or 0),
        in_charge_name=data.get("inChargeName"),
        description=data.get("description"),
        is_active=bool(data.get("isActive", True)),
        order_no=int(data.get("orderNo", 0) or 0),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row.to_dict()


@router.put("/hospital/departments/{dept_id}", dependencies=[Depends(require_clinical_roles())])
def update_department(
    dept_id: str,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = (
        ctx.filter_query(db.query(HealthDepartment), HealthDepartment)
        .filter(HealthDepartment.id == dept_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Department not found")
    field_map = {"roomNo": "room_no", "inChargeName": "in_charge_name", "isActive": "is_active", "orderNo": "order_no"}
    for k, v in data.items():
        attr = field_map.get(k, k)
        if hasattr(row, attr):
            setattr(row, attr, v)
    row.updated_at = now_dt()
    db.commit()
    db.refresh(row)
    return row.to_dict()


@router.delete("/hospital/departments/{dept_id}", dependencies=[Depends(require_clinical_roles())])
def delete_department(
    dept_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = (
        ctx.filter_query(db.query(HealthDepartment), HealthDepartment)
        .filter(HealthDepartment.id == dept_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Department not found")
    row.deleted_at = now_dt()
    db.commit()
    return {"success": True}


@router.get("/hospital/consultation-fees", dependencies=[Depends(require_staff_access)])
def list_consultation_fees(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    rows = (
        ctx.filter_query(db.query(HealthServiceFee), HealthServiceFee)
        .filter(HealthServiceFee.deleted_at == None)
        .order_by(HealthServiceFee.order_no)
        .all()
    )
    return [r.to_dict() for r in rows]


@router.post("/hospital/consultation-fees", status_code=201, dependencies=[Depends(require_finance_roles())])
def create_consultation_fee(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = HealthServiceFee(
        tenant_id=ctx.write_tenant_id,
        id=generate_id(),
        service_name=data.get("serviceName", ""),
        service_code=data.get("serviceCode"),
        service_type=data.get("serviceType", "consultation"),
        amount=float(data.get("amount", 0) or 0),
        is_insurance_covered=bool(data.get("isInsuranceCovered", False)),
        is_active=bool(data.get("isActive", True)),
        order_no=int(data.get("orderNo", 0) or 0),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row.to_dict()


@router.put("/hospital/consultation-fees/{fee_id}", dependencies=[Depends(require_finance_roles())])
def update_consultation_fee(
    fee_id: str,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = (
        ctx.filter_query(db.query(HealthServiceFee), HealthServiceFee)
        .filter(HealthServiceFee.id == fee_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Fee not found")
    field_map = {
        "serviceName": "service_name",
        "serviceCode": "service_code",
        "serviceType": "service_type",
        "isInsuranceCovered": "is_insurance_covered",
        "isActive": "is_active",
        "orderNo": "order_no",
    }
    for k, v in data.items():
        attr = field_map.get(k, k)
        if hasattr(row, attr):
            setattr(row, attr, v)
    row.updated_at = now_dt()
    db.commit()
    db.refresh(row)
    return row.to_dict()


@router.delete("/hospital/consultation-fees/{fee_id}", dependencies=[Depends(require_finance_roles())])
def delete_consultation_fee(
    fee_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = (
        ctx.filter_query(db.query(HealthServiceFee), HealthServiceFee)
        .filter(HealthServiceFee.id == fee_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Fee not found")
    row.deleted_at = now_dt()
    db.commit()
    return {"success": True}


# ══════════════════════════════════════════════════════════════════════════════
# IPD WARDS + BEDS
# ══════════════════════════════════════════════════════════════════════════════
@router.get("/hospital/wards", dependencies=[Depends(require_staff_access)])
def list_wards(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    from models.health import IpdAdmission

    rows = (
        ctx.filter_query(db.query(HealthWard), HealthWard)
        .filter(HealthWard.deleted_at == None)
        .order_by(HealthWard.order_no)
        .all()
    )
    occupied_rows = (
        ctx.filter_query(db.query(IpdAdmission.ward_number), IpdAdmission)
        .filter(IpdAdmission.status == "admitted")
        .all()
    )
    occupied_by_ward: Dict[int, int] = {}
    for (ward_no,) in occupied_rows:
        if ward_no is not None:
            occupied_by_ward[int(ward_no)] = occupied_by_ward.get(int(ward_no), 0) + 1
    return [r.to_dict(occupied=occupied_by_ward.get(r.order_no or 0, 0)) for r in rows]


@router.post("/hospital/wards", status_code=201, dependencies=[Depends(require_clinical_roles())])
def create_ward(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = HealthWard(
        tenant_id=ctx.write_tenant_id,
        id=generate_id(),
        ward_name=data.get("wardName", ""),
        ward_type=data.get("wardType"),
        bed_prefix=data.get("bedPrefix", "Bed-"),
        total_beds=int(data.get("totalBeds", 0) or 0),
        rate_per_day=float(data.get("ratePerDay", 0) or 0),
        is_active=bool(data.get("isActive", True)),
        order_no=int(data.get("orderNo", 0) or 0),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row.to_dict()


@router.put("/hospital/wards/{ward_id}", dependencies=[Depends(require_clinical_roles())])
def update_ward(
    ward_id: str,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = (
        ctx.filter_query(db.query(HealthWard), HealthWard)
        .filter(HealthWard.id == ward_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Ward not found")
    field_map = {
        "wardName": "ward_name",
        "wardType": "ward_type",
        "bedPrefix": "bed_prefix",
        "totalBeds": "total_beds",
        "ratePerDay": "rate_per_day",
        "isActive": "is_active",
        "orderNo": "order_no",
    }
    for k, v in data.items():
        attr = field_map.get(k, k)
        if hasattr(row, attr):
            setattr(row, attr, v)
    row.updated_at = now_dt()
    db.commit()
    db.refresh(row)
    return row.to_dict()


@router.delete("/hospital/wards/{ward_id}", dependencies=[Depends(require_clinical_roles())])
def delete_ward(
    ward_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = (
        ctx.filter_query(db.query(HealthWard), HealthWard)
        .filter(HealthWard.id == ward_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Ward not found")
    row.deleted_at = now_dt()
    db.commit()
    return {"success": True}


@router.get("/hospital/beds", dependencies=[Depends(require_staff_access)])
def list_beds(
    ward_id: Optional[str] = Query(None, alias="wardId"),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    q = ctx.filter_query(db.query(HealthWardBed), HealthWardBed).filter(HealthWardBed.deleted_at == None)
    if ward_id:
        q = q.filter(HealthWardBed.ward_id == ward_id)
    return [r.to_dict() for r in q.order_by(HealthWardBed.bed_number).all()]


@router.post("/hospital/beds", status_code=201, dependencies=[Depends(require_clinical_roles())])
def create_bed(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = HealthWardBed(
        tenant_id=ctx.write_tenant_id,
        id=generate_id(),
        ward_id=data.get("wardId"),
        bed_number=data.get("bedNumber", ""),
        bed_type=data.get("bedType"),
        status=data.get("status", "available"),
        daily_rate=float(data.get("dailyRate", 0) or 0),
        notes=data.get("notes"),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row.to_dict()


@router.put("/hospital/beds/{bed_id}", dependencies=[Depends(require_clinical_roles())])
def update_bed(
    bed_id: str,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = (
        ctx.filter_query(db.query(HealthWardBed), HealthWardBed)
        .filter(HealthWardBed.id == bed_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Bed not found")
    field_map = {"wardId": "ward_id", "bedNumber": "bed_number", "bedType": "bed_type", "dailyRate": "daily_rate"}
    for k, v in data.items():
        attr = field_map.get(k, k)
        if hasattr(row, attr):
            setattr(row, attr, v)
    row.updated_at = now_dt()
    db.commit()
    db.refresh(row)
    return row.to_dict()


@router.delete("/hospital/beds/{bed_id}", dependencies=[Depends(require_clinical_roles())])
def delete_bed(
    bed_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = (
        ctx.filter_query(db.query(HealthWardBed), HealthWardBed)
        .filter(HealthWardBed.id == bed_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Bed not found")
    row.deleted_at = now_dt()
    db.commit()
    return {"success": True}


# ══════════════════════════════════════════════════════════════════════════════
# MEDICINE CATEGORIES + UNITS
# ══════════════════════════════════════════════════════════════════════════════
@router.get("/hospital/medicine-categories", dependencies=[Depends(require_staff_access)])
def list_medicine_categories(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    rows = (
        ctx.filter_query(db.query(HealthMedicineCategory), HealthMedicineCategory)
        .filter(HealthMedicineCategory.deleted_at == None)
        .order_by(HealthMedicineCategory.order_no)
        .all()
    )
    return [r.to_dict() for r in rows]


@router.post("/hospital/medicine-categories", status_code=201, dependencies=[Depends(require_pharmacy_roles())])
def create_medicine_category(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = HealthMedicineCategory(
        tenant_id=ctx.write_tenant_id,
        id=generate_id(),
        name=data.get("name", ""),
        name_nepali=data.get("nameNepali", ""),
        description=data.get("description"),
        is_active=bool(data.get("isActive", True)),
        order_no=int(data.get("orderNo", 0) or 0),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row.to_dict()


@router.put("/hospital/medicine-categories/{cat_id}", dependencies=[Depends(require_pharmacy_roles())])
def update_medicine_category(
    cat_id: str,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = (
        ctx.filter_query(db.query(HealthMedicineCategory), HealthMedicineCategory)
        .filter(HealthMedicineCategory.id == cat_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Category not found")
    field_map = {"nameNepali": "name_nepali", "isActive": "is_active", "orderNo": "order_no"}
    for k, v in data.items():
        attr = field_map.get(k, k)
        if hasattr(row, attr):
            setattr(row, attr, v)
    row.updated_at = now_dt()
    db.commit()
    db.refresh(row)
    return row.to_dict()


@router.delete("/hospital/medicine-categories/{cat_id}", dependencies=[Depends(require_pharmacy_roles())])
def delete_medicine_category(
    cat_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = (
        ctx.filter_query(db.query(HealthMedicineCategory), HealthMedicineCategory)
        .filter(HealthMedicineCategory.id == cat_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Category not found")
    row.deleted_at = now_dt()
    db.commit()
    return {"success": True}


@router.get("/hospital/medicine-units", dependencies=[Depends(require_staff_access)])
def list_medicine_units(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    rows = (
        ctx.filter_query(db.query(HealthMedicineUnit), HealthMedicineUnit)
        .filter(HealthMedicineUnit.deleted_at == None)
        .order_by(HealthMedicineUnit.order_no)
        .all()
    )
    return [r.to_dict() for r in rows]


@router.post("/hospital/medicine-units", status_code=201, dependencies=[Depends(require_pharmacy_roles())])
def create_medicine_unit(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = HealthMedicineUnit(
        tenant_id=ctx.write_tenant_id,
        id=generate_id(),
        name=data.get("name", ""),
        name_nepali=data.get("nameNepali", ""),
        description=data.get("description"),
        is_active=bool(data.get("isActive", True)),
        order_no=int(data.get("orderNo", 0) or 0),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row.to_dict()


@router.put("/hospital/medicine-units/{unit_id}", dependencies=[Depends(require_pharmacy_roles())])
def update_medicine_unit(
    unit_id: str,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = (
        ctx.filter_query(db.query(HealthMedicineUnit), HealthMedicineUnit)
        .filter(HealthMedicineUnit.id == unit_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Unit not found")
    field_map = {"nameNepali": "name_nepali", "isActive": "is_active", "orderNo": "order_no"}
    for k, v in data.items():
        attr = field_map.get(k, k)
        if hasattr(row, attr):
            setattr(row, attr, v)
    row.updated_at = now_dt()
    db.commit()
    db.refresh(row)
    return row.to_dict()


@router.delete("/hospital/medicine-units/{unit_id}", dependencies=[Depends(require_pharmacy_roles())])
def delete_medicine_unit(
    unit_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = (
        ctx.filter_query(db.query(HealthMedicineUnit), HealthMedicineUnit)
        .filter(HealthMedicineUnit.id == unit_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Unit not found")
    row.deleted_at = now_dt()
    db.commit()
    return {"success": True}


# ══════════════════════════════════════════════════════════════════════════════
# BLOOD STOCK
# ══════════════════════════════════════════════════════════════════════════════
@router.get("/blood-stock", dependencies=[Depends(require_staff_access)])
def list_blood_stock(
    ward: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    q = ctx.filter_query(db.query(HealthBloodStock), HealthBloodStock).filter(
        HealthBloodStock.deleted_at == None
    )
    if ward:
        q = q.filter(HealthBloodStock.ward_number == ward)
    return [r.to_dict() for r in q.order_by(HealthBloodStock.blood_group).all()]


@router.post("/blood-stock", status_code=201, dependencies=[Depends(require_clinical_roles())])
def create_blood_stock(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = HealthBloodStock(
        tenant_id=ctx.write_tenant_id,
        id=generate_id(),
        blood_group=data.get("bloodGroup", ""),
        component=data.get("component", "whole_blood"),
        units_available=int(data.get("unitsAvailable", 0) or 0),
        units_reserved=int(data.get("unitsReserved", 0) or 0),
        expiry_date=data.get("expiryDate"),
        health_facility_name=data.get("healthFacilityName") or tenant_name(ctx),
        ward_number=int(data.get("wardNumber", 0) or 0),
        status=data.get("status", "sufficient"),
        notes=data.get("notes"),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row.to_dict()


@router.put("/blood-stock/{stock_id}", dependencies=[Depends(require_clinical_roles())])
def update_blood_stock(
    stock_id: str,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = (
        ctx.filter_query(db.query(HealthBloodStock), HealthBloodStock)
        .filter(HealthBloodStock.id == stock_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Blood stock not found")
    field_map = {
        "bloodGroup": "blood_group",
        "unitsAvailable": "units_available",
        "unitsReserved": "units_reserved",
        "expiryDate": "expiry_date",
        "healthFacilityName": "health_facility_name",
        "wardNumber": "ward_number",
    }
    for k, v in data.items():
        attr = field_map.get(k, k)
        if hasattr(row, attr):
            setattr(row, attr, v)
    row.updated_at = now_dt()
    db.commit()
    db.refresh(row)
    return row.to_dict()


@router.delete("/blood-stock/{stock_id}", dependencies=[Depends(require_clinical_roles())])
def delete_blood_stock(
    stock_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = (
        ctx.filter_query(db.query(HealthBloodStock), HealthBloodStock)
        .filter(HealthBloodStock.id == stock_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Blood stock not found")
    row.deleted_at = now_dt()
    db.commit()
    return {"success": True}


# ══════════════════════════════════════════════════════════════════════════════
# IMMUNIZATION SCHEDULE (EPI)
# ══════════════════════════════════════════════════════════════════════════════
@router.get("/immunization-schedule", dependencies=[Depends(require_staff_access)])
def list_immunization_schedule(
    ward: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    q = ctx.filter_query(db.query(HealthImmunizationSchedule), HealthImmunizationSchedule).filter(
        HealthImmunizationSchedule.deleted_at == None
    )
    if ward:
        q = q.filter(HealthImmunizationSchedule.ward_number == ward)
    return [r.to_dict() for r in q.order_by(HealthImmunizationSchedule.order_no).all()]


@router.post("/immunization-schedule", status_code=201, dependencies=[Depends(require_clinical_roles())])
def create_immunization_schedule(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = HealthImmunizationSchedule(
        tenant_id=ctx.write_tenant_id,
        id=generate_id(),
        vaccine_name=data.get("vaccineName", ""),
        vaccine_code=data.get("vaccineCode"),
        target_group=data.get("targetGroup"),
        scheduled_day=data.get("scheduledDay"),
        location=data.get("location"),
        ward_number=int(data.get("wardNumber", 0) or 0),
        due_age_months=data.get("dueAgeMonths"),
        dose_number=data.get("doseNumber"),
        schedule_type=data.get("scheduleType", "routine"),
        description=data.get("description"),
        is_active=bool(data.get("isActive", True)),
        order_no=int(data.get("orderNo", 0) or 0),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row.to_dict()


@router.put("/immunization-schedule/{sched_id}", dependencies=[Depends(require_clinical_roles())])
def update_immunization_schedule(
    sched_id: str,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = (
        ctx.filter_query(db.query(HealthImmunizationSchedule), HealthImmunizationSchedule)
        .filter(HealthImmunizationSchedule.id == sched_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Schedule not found")
    field_map = {
        "vaccineName": "vaccine_name",
        "vaccineCode": "vaccine_code",
        "targetGroup": "target_group",
        "scheduledDay": "scheduled_day",
        "wardNumber": "ward_number",
        "dueAgeMonths": "due_age_months",
        "doseNumber": "dose_number",
        "scheduleType": "schedule_type",
        "isActive": "is_active",
        "orderNo": "order_no",
    }
    for k, v in data.items():
        attr = field_map.get(k, k)
        if hasattr(row, attr):
            setattr(row, attr, v)
    row.updated_at = now_dt()
    db.commit()
    db.refresh(row)
    return row.to_dict()


@router.delete("/immunization-schedule/{sched_id}", dependencies=[Depends(require_clinical_roles())])
def delete_immunization_schedule(
    sched_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = (
        ctx.filter_query(db.query(HealthImmunizationSchedule), HealthImmunizationSchedule)
        .filter(HealthImmunizationSchedule.id == sched_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Schedule not found")
    row.deleted_at = now_dt()
    db.commit()
    return {"success": True}
