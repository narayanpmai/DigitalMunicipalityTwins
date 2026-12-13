from datetime import datetime
import json
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Body, Depends, HTTPException, status
from sqlalchemy.orm import Session

from core.database import get_db
from core.permissions import rate_limit_public, require_staff_access
from core.tenant import TenantContext, get_tenant_context
from models.tourism import (
    Destination,
    Hotel,
    LocalProduct,
    Reservation,
    TourPackage,
    TouristLog,
)

router = APIRouter(
    prefix="/api/v1/tourism",
    tags=["Tourism Management (पर्यटन प्रवर्द्धन तथा व्यवस्थापन)"],
)


def _parse_highlights(hl: Any) -> List[str]:
    if not hl:
        return []
    if isinstance(hl, list):
        return hl
    if isinstance(hl, str):
        try:
            parsed = json.loads(hl)
            if isinstance(parsed, list):
                return parsed
        except Exception:
            return [s.strip() for s in hl.split(",") if s.strip()]
    return []


def _norm_dest(d: Destination) -> Dict[str, Any]:
    return {
        "id": d.id,
        "name": d.name,
        "nameEn": d.name_en,
        "wardNo": d.ward_no,
        "altitudeMeters": d.altitude_meters,
        "category": d.category,
        "description": d.description,
        "bestSeason": d.best_season,
        "trekDuration": d.trek_duration,
        "highlights": _parse_highlights(d.highlights),
        "imageUrl": d.image_url,
        "lat": d.lat,
        "lng": d.lng,
    }


def _norm_hotel(h: Hotel) -> Dict[str, Any]:
    return {
        "id": h.id,
        "name": h.name,
        "type": h.type,
        "homestayType": h.homestay_type,
        "classification": h.classification,
        "wardNo": h.ward_no,
        "ownerName": h.owner_name,
        "proprietorName": h.proprietor_name or h.owner_name,
        "contactNumber": h.contact_number or h.phone,
        "phone": h.phone or h.contact_number,
        "palikaRegNo": h.palika_reg_no,
        "operatorPanOrCitizenship": h.operator_pan_or_citizenship,
        "totalRooms": h.total_rooms,
        "bedCapacity": h.bed_capacity,
        "capacity": h.capacity,
        "pricePerNight": h.price_per_night,
        "amenities": h.amenities or [],
        "status": h.status,
        "imageUrl": h.image_url,
    }


def _norm_log(log: TouristLog) -> Dict[str, Any]:
    return {
        "id": log.id,
        "touristName": log.tourist_name,
        "country": log.country,
        "gender": log.gender,
        "ageGroup": log.age_group,
        "purpose": log.purpose,
        "entryDate": log.entry_date,
        "exitDate": log.exit_date,
        "destination": log.destination,
        "permitNumber": log.permit_number,
        "guideName": log.guide_name,
        "guideLicenseNo": log.guide_license_no,
        "guidePhone": log.guide_phone,
        "emergencyContact": log.emergency_contact,
        "insurancePolicyNo": log.insurance_policy_no,
        "entryFeeNpr": log.entry_fee_npr,
        "entryFeeStatus": log.entry_fee_status,
    }


# ── KPI SUMMARY ──────────────────────────────────────────────────────────────
@router.get("/stats")
def get_tourism_stats(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Return high-level tourism KPIs and registry counts strictly from Postgres."""
    return {
        "totalDestinations": ctx.filter_query(db.query(Destination), Destination).count(),
        "totalHotels": ctx.filter_query(db.query(Hotel), Hotel).count(),
        "totalPackages": ctx.filter_query(db.query(TourPackage), TourPackage).count(),
        "totalProducts": ctx.filter_query(db.query(LocalProduct), LocalProduct).count(),
        "totalReservations": ctx.filter_query(db.query(Reservation), Reservation).count(),
        "totalTourists": ctx.filter_query(db.query(TouristLog), TouristLog).count(),
    }


# ── DESTINATIONS ─────────────────────────────────────────────────────────────
@router.get("/destinations")
@router.get("/destinations/")
def get_destinations(
    wardNo: Optional[int] = None,
    category: Optional[str] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Get registered tourist destinations for the current tenant."""
    q = ctx.filter_query(db.query(Destination), Destination)
    if wardNo:
        q = q.filter(Destination.ward_no == wardNo)
    if category:
        q = q.filter(Destination.category == category)
    return [_norm_dest(d) for d in q.all()]


@router.get("/destinations/{id}")
def get_destination_by_id(
    id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Get single destination by ID."""
    dest = ctx.filter_query(db.query(Destination), Destination).filter(Destination.id == id).first()
    if not dest:
        raise HTTPException(status_code=404, detail="Destination not found")
    return _norm_dest(dest)


@router.post("/destinations", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_staff_access)])
def create_destination(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Register a new tourist destination in Postgres."""
    dest_id = data.get("id") or f"dest-{int(datetime.utcnow().timestamp())}"
    db_dest = Destination(
        tenant_id=ctx.write_tenant_id,
        id=dest_id,
        name=data.get("name", "नयाँ गन्तव्य"),
        name_en=data.get("nameEn") or data.get("name_en"),
        ward_no=int(data.get("wardNo") or data.get("ward_no") or 1),
        altitude_meters=int(data.get("altitudeMeters") or data.get("altitude_meters") or 0),
        category=data.get("category", "प्राकृतिक"),
        description=data.get("description", ""),
        best_season=data.get("bestSeason") or data.get("best_season"),
        trek_duration=data.get("trekDuration") or data.get("trek_duration"),
        highlights=data.get("highlights", []),
        image_url=data.get("imageUrl") or data.get("image_url"),
        lat=float(data["lat"]) if data.get("lat") is not None else None,
        lng=float(data["lng"]) if data.get("lng") is not None else None,
    )
    db.add(db_dest)
    db.commit()
    db.refresh(db_dest)
    return _norm_dest(db_dest)


@router.put("/destinations/{id}", dependencies=[Depends(require_staff_access)])
def update_destination(
    id: str,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Update destination details in Postgres."""
    dest = ctx.filter_query(db.query(Destination), Destination).filter(Destination.id == id).first()
    if not dest:
        raise HTTPException(status_code=404, detail="Destination not found")

    if "name" in data:
        dest.name = data["name"]
    if "nameEn" in data or "name_en" in data:
        dest.name_en = data.get("nameEn", data.get("name_en"))
    if "wardNo" in data or "ward_no" in data:
        dest.ward_no = int(data.get("wardNo", data.get("ward_no")) or 1)
    if "altitudeMeters" in data or "altitude_meters" in data:
        dest.altitude_meters = int(data.get("altitudeMeters", data.get("altitude_meters")) or 0)
    if "category" in data:
        dest.category = data["category"]
    if "description" in data:
        dest.description = data["description"]
    if "bestSeason" in data or "best_season" in data:
        dest.best_season = data.get("bestSeason", data.get("best_season"))
    if "trekDuration" in data or "trek_duration" in data:
        dest.trek_duration = data.get("trekDuration", data.get("trek_duration"))
    if "highlights" in data:
        dest.highlights = data["highlights"]
    if "imageUrl" in data or "image_url" in data:
        dest.image_url = data.get("imageUrl", data.get("image_url"))
    if "lat" in data and data["lat"] is not None:
        dest.lat = float(data["lat"])
    if "lng" in data and data["lng"] is not None:
        dest.lng = float(data["lng"])
    db.commit()
    db.refresh(dest)
    return _norm_dest(dest)


@router.delete("/destinations/{id}", dependencies=[Depends(require_staff_access)])
def delete_destination(
    id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Delete a destination."""
    dest = ctx.filter_query(db.query(Destination), Destination).filter(Destination.id == id).first()
    if not dest:
        raise HTTPException(status_code=404, detail="Destination not found")
    db.delete(dest)
    db.commit()
    return {"success": True, "message": "Deleted"}


# ── HOTELS & HOMESTAYS ───────────────────────────────────────────────────────
@router.get("/hotels")
@router.get("/hotels/")
def get_hotels(
    wardNo: Optional[int] = None,
    homestayType: Optional[str] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Get registered hotels and homestays."""
    q = ctx.filter_query(db.query(Hotel), Hotel)
    if wardNo:
        q = q.filter(Hotel.ward_no == wardNo)
    if homestayType:
        q = q.filter(Hotel.homestay_type == homestayType)
    return [_norm_hotel(h) for h in q.all()]


@router.post("/hotels", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_staff_access)])
def create_hotel(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Register a new hotel or community homestay."""
    ht_id = data.get("id") or f"ht-{int(datetime.utcnow().timestamp())}"
    db_hotel = Hotel(
        tenant_id=ctx.write_tenant_id,
        id=ht_id,
        name=data.get("name", "नयाँ होमस्टे/होटल"),
        type=data.get("type", "homestay"),
        homestay_type=data.get("homestayType") or data.get("homestay_type") or "community_homestay",
        classification=data.get("classification", "क"),
        ward_no=int(data.get("wardNo") or data.get("ward_no") or 1),
        owner_name=data.get("ownerName") or data.get("owner_name") or data.get("proprietorName"),
        proprietor_name=data.get("proprietorName") or data.get("ownerName"),
        contact_number=data.get("contactNumber") or data.get("phone"),
        phone=data.get("phone") or data.get("contactNumber"),
        palika_reg_no=data.get("palikaRegNo") or "",
        operator_pan_or_citizenship=data.get("operatorPanOrCitizenship"),
        total_rooms=int(data.get("totalRooms") or 5),
        bed_capacity=int(data.get("bedCapacity") or data.get("capacity") or 10),
        capacity=int(data.get("capacity") or 10),
        price_per_night=data.get("pricePerNight") or "",
        amenities=data.get("amenities") or [],
        status=data.get("status", "active"),
        image_url=data.get("imageUrl") or "",
    )
    db.add(db_hotel)
    db.commit()
    db.refresh(db_hotel)
    return _norm_hotel(db_hotel)


@router.put("/hotels/{id}", dependencies=[Depends(require_staff_access)])
def update_hotel(
    id: str,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Update hotel / homestay information."""
    hotel = ctx.filter_query(db.query(Hotel), Hotel).filter(Hotel.id == id).first()
    if not hotel:
        raise HTTPException(status_code=404, detail="Hotel not found")
    camel_map = {
        "homestayType": "homestay_type",
        "wardNo": "ward_no",
        "ownerName": "owner_name",
        "proprietorName": "proprietor_name",
        "contactNumber": "contact_number",
        "palikaRegNo": "palika_reg_no",
        "operatorPanOrCitizenship": "operator_pan_or_citizenship",
        "totalRooms": "total_rooms",
        "bedCapacity": "bed_capacity",
        "pricePerNight": "price_per_night",
        "imageUrl": "image_url",
    }
    for k, v in data.items():
        attr = camel_map.get(k, k)
        if hasattr(hotel, attr):
            setattr(hotel, attr, v)
    db.commit()
    db.refresh(hotel)
    return _norm_hotel(hotel)


@router.delete("/hotels/{id}", dependencies=[Depends(require_staff_access)])
def delete_hotel(
    id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Delete hotel record."""
    hotel = ctx.filter_query(db.query(Hotel), Hotel).filter(Hotel.id == id).first()
    if not hotel:
        raise HTTPException(status_code=404, detail="Hotel not found")
    db.delete(hotel)
    db.commit()
    return {"success": True, "message": "Deleted"}


# ── TOURIST LOGS & SAFETY TRACKING ──────────────────────────────────────────
@router.get("/logs")
@router.get("/logs/")
def get_tourist_logs(
    country: Optional[str] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Get tourist log entries and permits."""
    q = ctx.filter_query(db.query(TouristLog), TouristLog)
    if country:
        q = q.filter(TouristLog.country == country)
    return [_norm_log(lg) for lg in q.all()]


@router.post("/logs", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_staff_access)])
def create_tourist_log(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Issue a tourist permit and register trek safety entry."""
    log_id = data.get("id") or f"log-{int(datetime.utcnow().timestamp())}"
    cntry = data.get("country", "Nepal")
    default_fee = 100.0 if cntry.lower() == "nepal" else 2000.0
    db_log = TouristLog(
        tenant_id=ctx.write_tenant_id,
        id=log_id,
        tourist_name=data.get("touristName") or data.get("tourist_name") or "पर्यटक",
        country=cntry,
        gender=data.get("gender", "male"),
        age_group=data.get("ageGroup") or data.get("age_group") or "adult",
        purpose=data.get("purpose", "Trekking"),
        entry_date=data.get("entryDate") or data.get("entry_date") or datetime.utcnow().strftime("%Y-%m-%d"),
        exit_date=data.get("exitDate") or data.get("exit_date"),
        destination=data.get("destination") or "",
        permit_number=data.get("permitNumber") or data.get("permit_number") or f"TRK-{int(datetime.utcnow().timestamp()) % 10000}",
        guide_name=data.get("guideName") or data.get("guide_name"),
        guide_license_no=data.get("guideLicenseNo") or data.get("guide_license_no"),
        guide_phone=data.get("guidePhone") or data.get("guide_phone"),
        emergency_contact=data.get("emergencyContact") or data.get("emergency_contact"),
        insurance_policy_no=data.get("insurancePolicyNo") or data.get("insurance_policy_no"),
        entry_fee_npr=float(data.get("entryFeeNpr") or data.get("entry_fee_npr") or default_fee),
        entry_fee_status=data.get("entryFeeStatus") or data.get("entry_fee_status") or "paid",
    )
    db.add(db_log)
    db.commit()
    db.refresh(db_log)
    return _norm_log(db_log)


@router.put("/logs/{id}", dependencies=[Depends(require_staff_access)])
def update_tourist_log(
    id: str,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Update tourist log details."""
    log = ctx.filter_query(db.query(TouristLog), TouristLog).filter(TouristLog.id == id).first()
    if not log:
        raise HTTPException(status_code=404, detail="Tourist log not found")
    camel_map = {
        "touristName": "tourist_name",
        "ageGroup": "age_group",
        "entryDate": "entry_date",
        "exitDate": "exit_date",
        "permitNumber": "permit_number",
        "guideName": "guide_name",
        "guideLicenseNo": "guide_license_no",
        "guidePhone": "guide_phone",
        "emergencyContact": "emergency_contact",
        "insurancePolicyNo": "insurance_policy_no",
        "entryFeeNpr": "entry_fee_npr",
        "entryFeeStatus": "entry_fee_status",
    }
    for k, v in data.items():
        attr = camel_map.get(k, k)
        if hasattr(log, attr):
            setattr(log, attr, v)
    db.commit()
    db.refresh(log)
    return _norm_log(log)


@router.delete("/logs/{id}", dependencies=[Depends(require_staff_access)])
def delete_tourist_log(
    id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Delete tourist log."""
    log = ctx.filter_query(db.query(TouristLog), TouristLog).filter(TouristLog.id == id).first()
    if not log:
        raise HTTPException(status_code=404, detail="Tourist log not found")
    db.delete(log)
    db.commit()
    return {"success": True, "message": "Deleted"}


# ── TOUR PACKAGES ────────────────────────────────────────────────────────────
@router.get("/packages")
def get_packages(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Get active tour packages."""
    res = ctx.filter_query(db.query(TourPackage), TourPackage).all()
    return [
        {
            "id": p.id,
            "title": p.title,
            "titleEn": p.title_en,
            "durationDays": p.duration_days,
            "costPerPerson": p.cost_per_person,
            "difficulty": p.difficulty,
            "destinations": p.destinations or [],
            "inclusions": p.inclusions or [],
            "guideAvailable": p.guide_available,
            "imageUrl": p.image_url,
            "description": p.description,
            "isActive": p.is_active,
        }
        for p in res
    ]


@router.post("/packages", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_staff_access)])
def create_package(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Create a new tour package."""
    pkg_id = data.get("id") or f"pkg-{int(datetime.utcnow().timestamp())}"
    db_pkg = TourPackage(
        tenant_id=ctx.write_tenant_id,
        id=pkg_id,
        title=data.get("title", "नयाँ प्याकेज"),
        title_en=data.get("titleEn") or data.get("title_en"),
        duration_days=int(data.get("durationDays") or 3),
        cost_per_person=data.get("costPerPerson") or "",
        difficulty=data.get("difficulty", "मध्यम"),
        destinations=data.get("destinations") or [],
        inclusions=data.get("inclusions") or [],
        guide_available=data.get("guideAvailable", True),
        image_url=data.get("imageUrl") or "",
        description=data.get("description", ""),
        is_active=data.get("isActive", True),
    )
    db.add(db_pkg)
    db.commit()
    db.refresh(db_pkg)
    return {
        "id": db_pkg.id,
        "title": db_pkg.title,
        "durationDays": db_pkg.duration_days,
        "costPerPerson": db_pkg.cost_per_person,
    }


@router.put("/packages/{id}", dependencies=[Depends(require_staff_access)])
def update_package(
    id: str,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Update a tour package."""
    pkg = ctx.filter_query(db.query(TourPackage), TourPackage).filter(TourPackage.id == id).first()
    if not pkg:
        raise HTTPException(status_code=404, detail="Tour package not found")
    camel_map = {
        "titleEn": "title_en",
        "durationDays": "duration_days",
        "costPerPerson": "cost_per_person",
        "guideAvailable": "guide_available",
        "imageUrl": "image_url",
        "isActive": "is_active",
    }
    for k, v in data.items():
        attr = camel_map.get(k, k)
        if hasattr(pkg, attr):
            setattr(pkg, attr, v)
    db.commit()
    db.refresh(pkg)
    return {
        "id": pkg.id,
        "title": pkg.title,
        "titleEn": pkg.title_en,
        "durationDays": pkg.duration_days,
        "costPerPerson": pkg.cost_per_person,
        "difficulty": pkg.difficulty,
        "destinations": pkg.destinations or [],
        "inclusions": pkg.inclusions or [],
        "guideAvailable": pkg.guide_available,
        "imageUrl": pkg.image_url,
        "description": pkg.description,
        "isActive": pkg.is_active,
    }


@router.delete("/packages/{id}", dependencies=[Depends(require_staff_access)])
def delete_package(
    id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Delete a tour package."""
    pkg = ctx.filter_query(db.query(TourPackage), TourPackage).filter(TourPackage.id == id).first()
    if not pkg:
        raise HTTPException(status_code=404, detail="Tour package not found")
    db.delete(pkg)
    db.commit()
    return {"success": True, "message": "Deleted"}


# ── LOCAL PRODUCTS ───────────────────────────────────────────────────────────
@router.get("/local-products")
def get_local_products(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Get local authentic products, handicrafts, and agro items."""
    res = ctx.filter_query(db.query(LocalProduct), LocalProduct).all()
    return [
        {
            "id": p.id,
            "name": p.name,
            "nameEn": p.name_en,
            "category": p.category,
            "price": p.price,
            "vendorName": p.vendor_name,
            "wardNo": p.ward_no,
            "contactNumber": p.contact_number,
            "inStock": p.in_stock,
            "imageUrl": p.image_url,
            "description": p.description,
        }
        for p in res
    ]


@router.post("/local-products", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_staff_access)])
def create_local_product(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Register a local souvenir or agro product."""
    prod_id = data.get("id") or f"prod-{int(datetime.utcnow().timestamp())}"
    db_prod = LocalProduct(
        tenant_id=ctx.write_tenant_id,
        id=prod_id,
        name=data.get("name", "नयाँ उत्पादन"),
        name_en=data.get("nameEn") or data.get("name_en"),
        category=data.get("category", "हस्तकला"),
        price=data.get("price") or "",
        vendor_name=data.get("vendorName") or data.get("vendor_name") or "स्थानीय उद्यमी",
        ward_no=int(data.get("wardNo") or data.get("ward_no") or 1),
        contact_number=data.get("contactNumber") or data.get("contact_number"),
        in_stock=data.get("inStock", True),
        image_url=data.get("imageUrl") or "",
        description=data.get("description", ""),
    )
    db.add(db_prod)
    db.commit()
    db.refresh(db_prod)
    return {
        "id": db_prod.id,
        "name": db_prod.name,
        "price": db_prod.price,
        "vendorName": db_prod.vendor_name,
    }


@router.put("/local-products/{id}", dependencies=[Depends(require_staff_access)])
def update_local_product(
    id: str,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Update a local tourism product."""
    prod = ctx.filter_query(db.query(LocalProduct), LocalProduct).filter(LocalProduct.id == id).first()
    if not prod:
        raise HTTPException(status_code=404, detail="Local product not found")
    camel_map = {
        "nameEn": "name_en",
        "vendorName": "vendor_name",
        "wardNo": "ward_no",
        "contactNumber": "contact_number",
        "inStock": "in_stock",
        "imageUrl": "image_url",
    }
    for k, v in data.items():
        attr = camel_map.get(k, k)
        if hasattr(prod, attr):
            setattr(prod, attr, v)
    db.commit()
    db.refresh(prod)
    return {
        "id": prod.id,
        "name": prod.name,
        "nameEn": prod.name_en,
        "category": prod.category,
        "price": prod.price,
        "vendorName": prod.vendor_name,
        "wardNo": prod.ward_no,
        "contactNumber": prod.contact_number,
        "inStock": prod.in_stock,
        "imageUrl": prod.image_url,
        "description": prod.description,
    }


@router.delete("/local-products/{id}", dependencies=[Depends(require_staff_access)])
def delete_local_product(
    id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Delete a local tourism product."""
    prod = ctx.filter_query(db.query(LocalProduct), LocalProduct).filter(LocalProduct.id == id).first()
    if not prod:
        raise HTTPException(status_code=404, detail="Local product not found")
    db.delete(prod)
    db.commit()
    return {"success": True, "message": "Deleted"}


# ── RESERVATIONS ─────────────────────────────────────────────────────────────
@router.get("/reservations")
def get_reservations(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Get list of reservations."""
    res = ctx.filter_query(db.query(Reservation), Reservation).all()
    return [
        {
            "id": r.id,
            "guestName": r.guest_name,
            "phone": r.phone,
            "email": r.email,
            "bookingType": r.booking_type,
            "referenceId": r.reference_id,
            "checkInDate": r.check_in_date,
            "pax": r.pax,
            "totalAmount": r.total_amount,
            "status": r.status,
            "specialRequests": r.special_requests,
            "createdAt": r.created_at.isoformat() if hasattr(r.created_at, "isoformat") else str(r.created_at),
        }
        for r in res
    ]


@router.post(
    "/reservations",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit_public("tourism_reservation", 25, 300))],
)
def create_reservation(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Create a new hotel or package reservation."""
    res_id = data.get("id") or f"res-{int(datetime.utcnow().timestamp())}"
    db_res = Reservation(
        tenant_id=ctx.write_tenant_id,
        id=res_id,
        guest_name=data.get("guestName") or data.get("guest_name") or "पाहुना",
        phone=data.get("phone", ""),
        email=data.get("email"),
        booking_type=data.get("bookingType") or data.get("booking_type") or "hotel",
        reference_id=data.get("referenceId") or data.get("reference_id") or "",
        check_in_date=data.get("checkInDate") or data.get("check_in_date"),
        pax=int(data.get("pax") or 1),
        total_amount=data.get("totalAmount") or data.get("total_amount") or "",
        status=data.get("status", "pending"),
        special_requests=data.get("specialRequests") or data.get("special_requests"),
    )
    db.add(db_res)
    db.commit()
    db.refresh(db_res)
    return {
        "id": db_res.id,
        "guestName": db_res.guest_name,
        "status": db_res.status,
    }


@router.patch("/reservations/{id}/status", dependencies=[Depends(require_staff_access)])
def update_reservation_status(
    id: str,
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Update reservation booking status."""
    new_status = payload.get("status", "confirmed")
    res = ctx.filter_query(db.query(Reservation), Reservation).filter(Reservation.id == id).first()
    if not res:
        raise HTTPException(status_code=404, detail="Reservation not found")
    res.status = new_status
    db.commit()
    return {"id": id, "status": new_status, "message": "Updated successfully"}


@router.delete("/reservations/{id}", dependencies=[Depends(require_staff_access)])
def delete_reservation(
    id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Delete a tourism reservation."""
    res = ctx.filter_query(db.query(Reservation), Reservation).filter(Reservation.id == id).first()
    if not res:
        raise HTTPException(status_code=404, detail="Reservation not found")
    db.delete(res)
    db.commit()
    return {"success": True, "message": "Deleted"}


@router.get("/spots")
def get_tourism_spots():
    return []
