from datetime import datetime
from typing import Any, Dict, List, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from core.database import get_db
from core.permissions import require_staff_access
from core.tenant import TenantContext, get_tenant_context, resolve_tenant_record
from models.social_inclusion import SocialInclusionRecord

router = APIRouter(
    prefix="/api/v1/social-inclusion",
    tags=["Social Inclusion (सामाजिक विकास तथा लक्षित वर्ग समावेशीकरण)"],
)


def _to_camel_record(rec: SocialInclusionRecord) -> Dict[str, Any]:
    return {
        "id": rec.id,
        "category": rec.category or "women_children",
        "wardNumber": rec.ward_number,
        "fiscalYear": rec.fiscal_year or "२०८१/०८२",
        "title": rec.title or "",
        "serviceType": rec.service_type,
        "subCategory": rec.sub_category,
        "beneficiariesCount": rec.beneficiaries_count or 0,
        "femaleBeneficiaries": rec.female_beneficiaries or 0,
        "maleBeneficiaries": rec.male_beneficiaries or 0,
        "disabilityCardType": rec.disability_card_type,
        "targetGroup": rec.target_group,
        "budgetAllocated": float(rec.budget_allocated or 0.0),
        "budgetSpent": float(rec.budget_spent or 0.0),
        "coordinatorName": rec.coordinator_name,
        "coordinatorPhone": rec.coordinator_phone,
        "location": rec.location,
        "address": rec.address or "",
        "latitude": rec.latitude,
        "longitude": rec.longitude,
        "status": rec.status or "regular",
        "remarks": rec.remarks,
        "details": rec.details,
        "createdAt": rec.created_at.isoformat() if rec.created_at else "",
        "updatedAt": rec.updated_at.isoformat() if rec.updated_at else "",
    }


def _get_records_dataset(db: Session, ctx: TenantContext) -> List[Dict[str, Any]]:
    results = (
        ctx.filter_query(db.query(SocialInclusionRecord), SocialInclusionRecord)
        .filter(SocialInclusionRecord.deleted_at.is_(None))
        .all()
    )
    return [_to_camel_record(r) for r in results]


def _default_tenant_address(db: Session, ctx: TenantContext) -> str:
    t = resolve_tenant_record(db, ctx.tenant_subdomain)
    return t.name_np if (t and t.name_np) else ""


@router.get("/stats")
def get_social_inclusion_stats(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Returns aggregated KPI statistics for Social Inclusion Dashboard strictly from Postgres."""
    records = _get_records_dataset(db, ctx)

    total_beneficiaries = sum(r.get("beneficiariesCount", 0) for r in records)
    senior_count = sum(r.get("beneficiariesCount", 0) for r in records if r.get("category") == "senior")

    disability_records = [r for r in records if r.get("category") == "disability"]
    ka_count = sum(r.get("beneficiariesCount", 0) for r in disability_records if r.get("disabilityCardType") == "ka")
    kha_count = sum(r.get("beneficiariesCount", 0) for r in disability_records if r.get("disabilityCardType") == "kha")
    ga_count = sum(r.get("beneficiariesCount", 0) for r in disability_records if r.get("disabilityCardType") == "ga")
    gha_count = sum(r.get("beneficiariesCount", 0) for r in disability_records if r.get("disabilityCardType") == "gha")
    total_disability = ka_count + kha_count + ga_count + gha_count
    if total_disability == 0 and disability_records:
        total_disability = sum(r.get("beneficiariesCount", 0) for r in disability_records)

    total_allocated = sum(float(r.get("budgetAllocated", 0) or 0) for r in records)
    total_spent = sum(float(r.get("budgetSpent", 0) or 0) for r in records)

    return {
        "totalTargetedBeneficiaries": total_beneficiaries,
        "seniorCitizensCount": senior_count,
        "disabilityCardHolders": total_disability,
        "disabilityBreakdown": {
            "ka_red": ka_count,
            "kha_blue": kha_count,
            "ga_yellow": ga_count,
            "gha_white": gha_count,
        },
        "womenEmpowermentGroups": len([r for r in records if r.get("category") == "women_children"]),
        "childProtectionCommittees": len({r.get("wardNumber") for r in records if r.get("wardNumber")}),
        "allocatedBudgetNpr": total_allocated,
        "disbursedBudgetNpr": total_spent,
    }


@router.get("", response_model=List[Dict[str, Any]])
@router.get("/", response_model=List[Dict[str, Any]])
@router.get("/records/", response_model=List[Dict[str, Any]])
def list_records(
    category: Optional[str] = Query(None, description="Category filter (women_children, senior, disability, economic, marginalized)"),
    ward: Optional[int] = Query(None, description="Ward number filter"),
    fiscalYear: Optional[str] = Query(None, description="Fiscal year (e.g. २०८१/०८२)"),
    search: Optional[str] = Query(None, description="Search term in title, remarks, location"),
    status: Optional[str] = Query(None, description="Status filter"),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """List social inclusion records with multi-criteria filtering."""
    filtered = _get_records_dataset(db, ctx)

    if category and category.lower() != "all":
        filtered = [r for r in filtered if r.get("category") == category]
    if ward and ward > 0:
        filtered = [r for r in filtered if r.get("wardNumber") == ward]
    if fiscalYear:
        filtered = [r for r in filtered if r.get("fiscalYear") == fiscalYear]
    if status and status.lower() != "all":
        filtered = [r for r in filtered if r.get("status") == status]
    if search:
        s = search.strip().lower()
        filtered = [
            r
            for r in filtered
            if s in str(r.get("title", "")).lower()
            or s in str(r.get("location", "")).lower()
            or s in str(r.get("coordinatorName", "")).lower()
            or s in str(r.get("remarks", "")).lower()
            or s in str(r.get("serviceType", "")).lower()
        ]

    return filtered


@router.get("/{id}")
@router.get("/records/{id}")
def get_record_by_id(
    id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Get single social inclusion record by ID."""
    rec = (
        ctx.filter_query(db.query(SocialInclusionRecord), SocialInclusionRecord)
        .filter(SocialInclusionRecord.id == id, SocialInclusionRecord.deleted_at.is_(None))
        .first()
    )
    if not rec:
        raise HTTPException(status_code=404, detail="Social Inclusion Record not found (रेकर्ड फेला परेन)")
    return _to_camel_record(rec)


@router.post("", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_staff_access)])
@router.post("/", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_staff_access)])
@router.post("/records/", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_staff_access)])
def create_record(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Create a new social inclusion record in Postgres."""
    rec_id = str(uuid.uuid4())
    db_record = SocialInclusionRecord(
        id=rec_id,
        tenant_id=ctx.write_tenant_id,
        category=data.get("category", "women_children"),
        ward_number=int(data.get("wardNumber") or data.get("ward_number") or 1),
        fiscal_year=str(data.get("fiscalYear") or data.get("fiscal_year") or "२०८१/०८२"),
        title=str(data.get("title") or "नयाँ सामाजिक कार्यक्रम"),
        service_type=data.get("serviceType") or data.get("service_type"),
        sub_category=data.get("subCategory") or data.get("sub_category"),
        beneficiaries_count=int(data.get("beneficiariesCount") or data.get("beneficiaries_count") or 0),
        female_beneficiaries=int(data.get("femaleBeneficiaries") or data.get("female_beneficiaries") or 0),
        male_beneficiaries=int(data.get("maleBeneficiaries") or data.get("male_beneficiaries") or 0),
        disability_card_type=data.get("disabilityCardType") or data.get("disability_card_type"),
        target_group=data.get("targetGroup") or data.get("target_group"),
        budget_allocated=float(data.get("budgetAllocated") or data.get("budget_allocated") or 0.0),
        budget_spent=float(data.get("budgetSpent") or data.get("budget_spent") or 0.0),
        coordinator_name=data.get("coordinatorName") or data.get("coordinator_name"),
        coordinator_phone=data.get("coordinatorPhone") or data.get("coordinator_phone"),
        location=data.get("location"),
        address=data.get("address") or _default_tenant_address(db, ctx),
        latitude=float(data["latitude"]) if data.get("latitude") is not None else None,
        longitude=float(data["longitude"]) if data.get("longitude") is not None else None,
        status=data.get("status", "regular"),
        remarks=data.get("remarks"),
        details=data.get("details"),
    )
    db.add(db_record)
    db.commit()
    db.refresh(db_record)
    return _to_camel_record(db_record)


@router.put("/{id}", dependencies=[Depends(require_staff_access)])
@router.put("/records/{id}", dependencies=[Depends(require_staff_access)])
def update_record(
    id: str,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Update an existing social inclusion record in Postgres."""
    db_record = (
        ctx.filter_query(db.query(SocialInclusionRecord), SocialInclusionRecord)
        .filter(SocialInclusionRecord.id == id, SocialInclusionRecord.deleted_at.is_(None))
        .first()
    )
    if not db_record:
        raise HTTPException(status_code=404, detail="Social Inclusion Record not found")

    if "category" in data:
        db_record.category = data["category"]
    if "wardNumber" in data or "ward_number" in data:
        db_record.ward_number = int(data.get("wardNumber", data.get("ward_number")) or 1)
    if "fiscalYear" in data or "fiscal_year" in data:
        db_record.fiscal_year = data.get("fiscalYear", data.get("fiscal_year"))
    if "title" in data:
        db_record.title = data["title"]
    if "serviceType" in data:
        db_record.service_type = data["serviceType"]
    if "subCategory" in data:
        db_record.sub_category = data["subCategory"]
    if "beneficiariesCount" in data:
        db_record.beneficiaries_count = int(data["beneficiariesCount"])
    if "femaleBeneficiaries" in data:
        db_record.female_beneficiaries = int(data["femaleBeneficiaries"])
    if "maleBeneficiaries" in data:
        db_record.male_beneficiaries = int(data["maleBeneficiaries"])
    if "disabilityCardType" in data:
        db_record.disability_card_type = data["disabilityCardType"]
    if "budgetAllocated" in data:
        db_record.budget_allocated = float(data["budgetAllocated"])
    if "budgetSpent" in data:
        db_record.budget_spent = float(data["budgetSpent"])
    if "coordinatorName" in data:
        db_record.coordinator_name = data["coordinatorName"]
    if "coordinatorPhone" in data:
        db_record.coordinator_phone = data["coordinatorPhone"]
    if "location" in data:
        db_record.location = data["location"]
    if "status" in data:
        db_record.status = data["status"]
    if "remarks" in data:
        db_record.remarks = data["remarks"]
    if "latitude" in data:
        db_record.latitude = float(data["latitude"]) if data["latitude"] is not None else None
    if "longitude" in data:
        db_record.longitude = float(data["longitude"]) if data["longitude"] is not None else None

    db.commit()
    db.refresh(db_record)
    return _to_camel_record(db_record)


@router.delete("/{id}", dependencies=[Depends(require_staff_access)])
@router.delete("/records/{id}", dependencies=[Depends(require_staff_access)])
def delete_record(
    id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Delete a social inclusion record."""
    db_record = (
        ctx.filter_query(db.query(SocialInclusionRecord), SocialInclusionRecord)
        .filter(SocialInclusionRecord.id == id, SocialInclusionRecord.deleted_at.is_(None))
        .first()
    )
    if not db_record:
        raise HTTPException(status_code=404, detail="Social Inclusion Record not found")
    db.delete(db_record)
    db.commit()
    return {"success": True, "message": "Record deleted successfully", "id": id}


@router.post("/bulk", dependencies=[Depends(require_staff_access)])
def bulk_import_records(
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Bulk import social inclusion records into Postgres."""
    records = payload.get("records", [])
    if not records:
        raise HTTPException(status_code=400, detail="No records provided for import")

    default_addr = _default_tenant_address(db, ctx)
    imported_count = 0
    for r in records:
        rec_id = r.get("id") or str(uuid.uuid4())
        db_record = SocialInclusionRecord(
            id=rec_id,
            tenant_id=ctx.write_tenant_id,
            category=r.get("category", "women_children"),
            ward_number=int(r.get("wardNumber") or r.get("ward_number") or 1),
            fiscal_year=str(r.get("fiscalYear") or r.get("fiscal_year") or "२०८१/०८२"),
            title=str(r.get("title") or "आयातित कार्यक्रम"),
            service_type=r.get("serviceType") or r.get("service_type"),
            sub_category=r.get("subCategory") or r.get("sub_category"),
            beneficiaries_count=int(r.get("beneficiariesCount") or r.get("beneficiaries_count") or 0),
            female_beneficiaries=int(r.get("femaleBeneficiaries") or r.get("female_beneficiaries") or 0),
            male_beneficiaries=int(r.get("maleBeneficiaries") or r.get("male_beneficiaries") or 0),
            disability_card_type=r.get("disabilityCardType") or r.get("disability_card_type"),
            budget_allocated=float(r.get("budgetAllocated") or r.get("budget_allocated") or 0.0),
            budget_spent=float(r.get("budgetSpent") or r.get("budget_spent") or 0.0),
            coordinator_name=r.get("coordinatorName") or r.get("coordinator_name"),
            coordinator_phone=r.get("coordinatorPhone") or r.get("coordinator_phone"),
            location=r.get("location"),
            address=r.get("address") or default_addr,
            latitude=float(r["latitude"]) if r.get("latitude") is not None else None,
            longitude=float(r["longitude"]) if r.get("longitude") is not None else None,
            status=r.get("status", "regular"),
            remarks=r.get("remarks"),
        )
        db.add(db_record)
        imported_count += 1

    db.commit()
    return {
        "success": True,
        "message": f"{imported_count} वटा विवरण सफलतापूर्वक प्रविष्टि भयो!",
        "count": imported_count,
    }
