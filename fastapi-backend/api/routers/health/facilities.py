"""Health facilities and ambulance contact endpoints.

Public portal surface: GET /facilities, GET /institutions (alias), GET /ambulances.
Everything else requires authenticated municipal staff.
"""
from __future__ import annotations

from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from core.database import get_db
from core.permissions import require_staff_access
from core.tenant import TenantContext, get_tenant_context
from models.health import AmbulanceContact, HealthFacility

from .helpers import generate_id, now_dt

router = APIRouter(prefix="/api/v1/health", tags=["Health Facilities"])


# ── Public: facilities / institutions ────────────────────────────────────────
@router.get("/facilities")
@router.get("/institutions")
def get_health_facilities(
    ward: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    q = ctx.filter_query(db.query(HealthFacility), HealthFacility).filter(HealthFacility.deleted_at == None)
    if ward:
        q = q.filter(HealthFacility.ward_number == ward)
    return q.order_by(HealthFacility.order_no).all()


@router.get("/institutions/stats", dependencies=[Depends(require_staff_access)])
def get_health_institutions_stats(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    total = (
        ctx.filter_query(db.query(HealthFacility), HealthFacility)
        .filter(HealthFacility.deleted_at == None)
        .count()
    )
    return {"total": total}


@router.get("/facilities/{facility_id}", dependencies=[Depends(require_staff_access)])
def get_facility(
    facility_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    facility = (
        ctx.filter_query(db.query(HealthFacility), HealthFacility)
        .filter(HealthFacility.id == facility_id)
        .first()
    )
    if not facility:
        raise HTTPException(status_code=404, detail="Facility not found")
    return facility


@router.post("/facilities", status_code=201, dependencies=[Depends(require_staff_access)])
def create_health_facility(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    facility = HealthFacility(
        tenant_id=ctx.write_tenant_id,
        id=generate_id(),
        name=data.get("name", "") or data.get("nameNepali", ""),
        name_en=data.get("nameEn") or data.get("nameEnglish"),
        ward_number=int(data.get("wardNumber", 0)),
        type=data.get("type", "health_post"),
        total_beds=int(data.get("totalBeds", 0)),
        has_ambulance=bool(data.get("hasAmbulance", False)),
        latitude=data.get("latitude"),
        longitude=data.get("longitude"),
        order_no=int(data.get("orderNo", 0)),
        address=data.get("address", ""),
        location=data.get("location"),
        category_nepali=data.get("categoryNepali"),
        designation=data.get("designation"),
        chief_name=data.get("chiefName") or data.get("inChargeName"),
        phone=data.get("phone") or data.get("contactNumber"),
    )
    db.add(facility)
    db.commit()
    db.refresh(facility)
    return facility


@router.put("/facilities/{facility_id}", dependencies=[Depends(require_staff_access)])
def update_health_facility(
    facility_id: str,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    facility = (
        ctx.filter_query(db.query(HealthFacility), HealthFacility)
        .filter(HealthFacility.id == facility_id)
        .first()
    )
    if not facility:
        raise HTTPException(status_code=404, detail="Facility not found")
    col_map = {
        "wardNumber": "ward_number",
        "totalBeds": "total_beds",
        "hasAmbulance": "has_ambulance",
        "nameEn": "name_en",
        "orderNo": "order_no",
        "categoryNepali": "category_nepali",
        "chiefName": "chief_name",
        "inChargeName": "chief_name",
        "contactNumber": "phone",
    }
    for key, value in data.items():
        attr = col_map.get(key, key)
        if hasattr(facility, attr):
            setattr(facility, attr, value)
    facility.updated_at = now_dt()
    db.commit()
    db.refresh(facility)
    return facility


@router.delete("/facilities/{facility_id}", dependencies=[Depends(require_staff_access)])
def delete_health_facility(
    facility_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    facility = (
        ctx.filter_query(db.query(HealthFacility), HealthFacility)
        .filter(HealthFacility.id == facility_id)
        .first()
    )
    if not facility:
        raise HTTPException(status_code=404, detail="Facility not found")
    facility.deleted_at = now_dt()
    db.commit()
    return {"success": True}


# ── Public: ambulance contacts ────────────────────────────────────────────────
@router.get("/ambulances")
def get_ambulances(
    ward: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    q = ctx.filter_query(db.query(AmbulanceContact), AmbulanceContact).filter(
        AmbulanceContact.deleted_at == None
    )
    if ward:
        q = q.filter(AmbulanceContact.ward_number == ward)
    return q.order_by(AmbulanceContact.created_at.desc()).all()


@router.post("/ambulances", status_code=201, dependencies=[Depends(require_staff_access)])
def create_ambulance(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    amb = AmbulanceContact(
        tenant_id=ctx.write_tenant_id,
        id=generate_id(),
        driver_name=data.get("driverName", ""),
        vehicle_number=data.get("vehicleNumber", ""),
        contact_number=data.get("contactNumber", ""),
        station_location=data.get("stationLocation", ""),
        ward_number=int(data.get("wardNumber", 0)),
        is_available=bool(data.get("isAvailable", True)),
        notes=data.get("notes"),
    )
    db.add(amb)
    db.commit()
    db.refresh(amb)
    return amb


@router.put("/ambulances/{amb_id}", dependencies=[Depends(require_staff_access)])
def update_ambulance(
    amb_id: str,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    amb = (
        ctx.filter_query(db.query(AmbulanceContact), AmbulanceContact)
        .filter(AmbulanceContact.id == amb_id)
        .first()
    )
    if not amb:
        raise HTTPException(status_code=404, detail="Ambulance not found")
    field_map = {
        "driverName": "driver_name",
        "vehicleNumber": "vehicle_number",
        "contactNumber": "contact_number",
        "stationLocation": "station_location",
        "wardNumber": "ward_number",
        "isAvailable": "is_available",
    }
    for k, v in data.items():
        attr = field_map.get(k, k)
        if hasattr(amb, attr):
            setattr(amb, attr, v)
    amb.updated_at = now_dt()
    db.commit()
    db.refresh(amb)
    return amb


@router.patch("/ambulances/{amb_id}/toggle-status", dependencies=[Depends(require_staff_access)])
def toggle_ambulance_status(
    amb_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    amb = (
        ctx.filter_query(db.query(AmbulanceContact), AmbulanceContact)
        .filter(AmbulanceContact.id == amb_id)
        .first()
    )
    if not amb:
        raise HTTPException(status_code=404, detail="Ambulance not found")
    amb.is_available = not amb.is_available
    amb.updated_at = now_dt()
    db.commit()
    db.refresh(amb)
    return amb


@router.delete("/ambulances/{amb_id}", dependencies=[Depends(require_staff_access)])
def delete_ambulance(
    amb_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    amb = (
        ctx.filter_query(db.query(AmbulanceContact), AmbulanceContact)
        .filter(AmbulanceContact.id == amb_id)
        .first()
    )
    if not amb:
        raise HTTPException(status_code=404, detail="Ambulance not found")
    amb.deleted_at = now_dt()
    db.commit()
    return {"success": True}
