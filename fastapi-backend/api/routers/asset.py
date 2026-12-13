from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc, func
from typing import List, Optional, Dict, Any
from datetime import datetime
import uuid

from core.database import get_db
from models.asset import PublicAsset
from models.digital_twin_assets import UnifiedAsset
from core.tenant import TenantContext, get_tenant_context
from core.permissions import require_staff_access

router = APIRouter(
    prefix="/api/v1/assets",
    tags=["Assets (सार्वजनिक सम्पत्ति)"]
)

def find_asset(id_str: str, db: Session, ctx: Optional[TenantContext] = None) -> Optional[PublicAsset]:
    q = db.query(PublicAsset).filter(PublicAsset.deleted_at.is_(None))
    if ctx:
        q = ctx.filter_query(q, PublicAsset)
    try:
        aid = uuid.UUID(id_str)
        a = q.filter(PublicAsset.id == aid).first()
        if a: return a
    except ValueError:
        pass
    return q.filter(PublicAsset.asset_code == id_str).first()


@router.get("")
@router.get("/")
def get_assets(
    category: Optional[str] = None,
    ward: Optional[int] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    query = ctx.filter_query(db.query(PublicAsset).filter(PublicAsset.deleted_at.is_(None)), PublicAsset)
    if ward and ward > 0:
        query = query.filter(PublicAsset.ward_number == ward)
    if category and category.strip() and category != "all":
        query = query.filter(PublicAsset.category == category.strip())
    if search and search.strip():
        s = f"%{search.strip()}%"
        query = query.filter(
            (PublicAsset.asset_name.ilike(s)) |
            (PublicAsset.asset_code.ilike(s)) |
            (PublicAsset.custodian_name.ilike(s)) |
            (PublicAsset.department.ilike(s)) |
            (PublicAsset.location.ilike(s))
        )
    assets = query.order_by(desc(PublicAsset.created_at)).all()
    return [a.to_dict() for a in assets]


@router.get("/stats/summary")
def get_assets_summary(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    assets = ctx.filter_query(db.query(PublicAsset).filter(PublicAsset.deleted_at.is_(None)), PublicAsset).all()
    total_cost = sum(float(a.purchase_cost or 0) for a in assets)
    total_book_value = sum(float(a.current_book_value or a.purchase_cost or 0) for a in assets)

    by_category = {}
    by_condition = {}
    for a in assets:
        c = a.category or "अन्य"
        by_category[c] = by_category.get(c, 0) + 1
        cond = a.condition or "चालु"
        by_condition[cond] = by_condition.get(cond, 0) + 1

    return {
        "totalAssets": len(assets),
        "totalPurchaseCostNpr": total_cost,
        "totalCurrentBookValueNpr": total_book_value,
        "byCategory": [{"category": k, "count": v} for k, v in by_category.items()],
        "byCondition": [{"condition": k, "count": v} for k, v in by_condition.items()]
    }


@router.post("", dependencies=[Depends(require_staff_access)])
@router.post("/", dependencies=[Depends(require_staff_access)])
def create_asset(
    payload: Dict[str, Any], 
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    aid = uuid.uuid4()
    code = payload.get("assetCode")
    if not code:
        cat_prefix = "AST"
        cat = payload.get("category", "")
        if "सवारी" in cat: cat_prefix = "VEH"
        elif "कम्प्युटर" in cat or "आईटी" in cat: cat_prefix = "IT"
        elif "भवन" in cat or "जग्गा" in cat: cat_prefix = "BLD"
        elif "फर्निचर" in cat: cat_prefix = "FUR"
        elif "मेशिनरी" in cat: cat_prefix = "MCH"
        code = f"PAMS-{cat_prefix}-{uuid.uuid4().hex[:4].upper()}"

    cost = float(payload.get("purchaseCost") or 0)
    dep_rate = float(payload.get("depreciationRatePercent") or 10.0)
    book_val = float(payload.get("currentBookValue") or (cost * (1 - dep_rate / 100.0)))

    new_asset = PublicAsset(
        id=aid,
        tenant_id=ctx.write_tenant_id,
        asset_code=code,
        asset_name=payload.get("assetName", "नयाँ सम्पत्ति"),
        category=payload.get("category", "अन्य पुँजीगत सम्पत्ति"),
        malepa_form=payload.get("malepaForm", "मलेप फारम नं ४०७ (खर्च नहुने जिन्सी खाता)"),
        condition=payload.get("condition", "चालु अवस्थामा (Operational)"),
        ward_number=int(payload.get("wardNumber") or 0),
        department=payload.get("department", "सामान्य प्रशासन शाखा"),
        custodian_name=payload.get("custodianName"),
        location=payload.get("location", "कार्यपालिका भवन"),
        purchase_date_bs=payload.get("purchaseDateBs", "२०८१-०४-१५"),
        purchase_cost=cost,
        depreciation_rate_percent=dep_rate,
        current_book_value=book_val,
        model_or_plate_no=payload.get("modelOrPlateNo"),
        vendor_name=payload.get("vendorName"),
        remarks=payload.get("remarks"),
        inspections=[],
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow()
    )
    db.add(new_asset)
    db.commit()
    db.refresh(new_asset)
    return new_asset.to_dict()


@router.get("/{id}")
def get_asset(
    id: str, 
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    asset = find_asset(id, db, ctx)
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    return asset.to_dict()


@router.put("/{id}", dependencies=[Depends(require_staff_access)])
def update_asset(
    id: str, 
    payload: Dict[str, Any], 
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    asset = find_asset(id, db, ctx)
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")

    if "assetName" in payload: asset.asset_name = payload["assetName"]
    if "category" in payload: asset.category = payload["category"]
    if "condition" in payload: asset.condition = payload["condition"]
    if "wardNumber" in payload: asset.ward_number = int(payload["wardNumber"])
    if "department" in payload: asset.department = payload["department"]
    if "custodianName" in payload: asset.custodian_name = payload["custodianName"]
    if "location" in payload: asset.location = payload["location"]
    if "purchaseCost" in payload:
        asset.purchase_cost = float(payload["purchaseCost"])
    if "depreciationRatePercent" in payload:
        asset.depreciation_rate_percent = float(payload["depreciationRatePercent"])
    if "currentBookValue" in payload:
        asset.current_book_value = float(payload["currentBookValue"])
    if "modelOrPlateNo" in payload: asset.model_or_plate_no = payload["modelOrPlateNo"]
    if "vendorName" in payload: asset.vendor_name = payload["vendorName"]
    if "remarks" in payload: asset.remarks = payload["remarks"]

    asset.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(asset)
    return asset.to_dict()


@router.post("/pams/recalculate-depreciation", dependencies=[Depends(require_staff_access)])
def recalculate_pams_depreciation(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Recalculates annual depreciation & current book values on all tenant PAMS assets."""
    assets = (
        ctx.filter_query(db.query(PublicAsset).filter(PublicAsset.deleted_at.is_(None)), PublicAsset)
        .all()
    )
    updated = 0
    total_cost = 0.0
    total_book_value = 0.0
    for a in assets:
        cost = float(a.purchase_cost or 0)
        rate = float(a.depreciation_rate_percent or 0)
        new_book = round(max(0.0, cost * (1.0 - rate / 100.0)), 2)
        if abs(float(a.current_book_value or 0) - new_book) > 0.01:
            a.current_book_value = new_book
            a.updated_at = datetime.utcnow()
            updated += 1
        total_cost += cost
        total_book_value += new_book

    db.commit()
    return {
        "success": True,
        "totalAssets": len(assets),
        "updatedCount": updated,
        "totalPurchaseCostNpr": round(total_cost, 2),
        "totalCurrentBookValueNpr": round(total_book_value, 2),
    }


@router.post("/pams/sync-to-digital-twin", dependencies=[Depends(require_staff_access)])
def sync_pams_to_digital_twin(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Synchronizes PAMS PublicAsset rows into UnifiedAsset Digital Twin Registry."""
    assets = (
        ctx.filter_query(db.query(PublicAsset).filter(PublicAsset.deleted_at.is_(None)), PublicAsset)
        .all()
    )
    existing_twin = {
        u.asset_code: u
        for u in ctx.filter_query(db.query(UnifiedAsset), UnifiedAsset).all()
    }
    created = 0
    updated = 0
    for a in assets:
        code = a.asset_code or f"PAMS-{str(a.id)[:8].upper()}"
        twin = existing_twin.get(code)
        cost = float(a.current_book_value or a.purchase_cost or 0)
        if twin:
            twin.name = a.asset_name or twin.name
            twin.category = a.category or twin.category
            twin.current_condition = a.condition or twin.current_condition
            twin.acquisition_cost = cost
            twin.updated_at = datetime.utcnow()
            updated += 1
        else:
            db.add(
                UnifiedAsset(
                    id=str(uuid.uuid4()),
                    tenant_id=ctx.write_tenant_id,
                    asset_code=code,
                    asset_type="pams_public_asset",
                    category=a.category or "सार्वजनिक सम्पत्ति",
                    name=a.asset_name or "PAMS सम्पत्ति",
                    description=f"{a.malepa_form or ''} • {a.department or ''} • {a.location or ''}".strip(" •"),
                    acquisition_cost=cost,
                    current_condition=a.condition or "good",
                )
            )
            created += 1

    db.commit()
    return {"success": True, "created": created, "updated": updated, "totalAssetsSynced": created + updated}


@router.delete("/{id}", dependencies=[Depends(require_staff_access)])
def delete_asset(
    id: str, 
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    asset = find_asset(id, db, ctx)
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")

    asset.deleted_at = datetime.utcnow()
    db.commit()
    return {"deleted": True, "id": str(asset.id)}


@router.post("/{id}/inspect", dependencies=[Depends(require_staff_access)])
def inspect_asset(
    id: str, 
    payload: Dict[str, Any], 
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    asset = find_asset(id, db, ctx)
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")

    inspection_record = {
        "dateBs": payload.get("dateBs", datetime.utcnow().strftime("%Y-%m-%d")),
        "inspector": payload.get("inspector", "जिन्सी निरीक्षण अधिकृत"),
        "condition": payload.get("condition", asset.condition),
        "remarks": payload.get("remarks", "नियमित जिन्सी निरीक्षण सम्पन्न।"),
        "timestamp": datetime.utcnow().isoformat()
    }

    inspections = list(asset.inspections or [])
    inspections.insert(0, inspection_record)
    asset.inspections = inspections

    if "condition" in payload and payload["condition"]:
        asset.condition = payload["condition"]
    if "remarks" in payload and payload["remarks"]:
        asset.remarks = payload["remarks"]

    asset.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(asset)
    return asset.to_dict()


@router.post("/pams/recalculate-depreciation", dependencies=[Depends(require_staff_access)])
def recalculate_pams_depreciation(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Recalculates annual depreciation & current book values on all tenant PAMS assets."""
    assets = (
        ctx.filter_query(db.query(PublicAsset).filter(PublicAsset.deleted_at.is_(None)), PublicAsset)
        .all()
    )
    updated = 0
    total_cost = 0.0
    total_book_value = 0.0
    for a in assets:
        cost = float(a.purchase_cost or 0)
        rate = float(a.depreciation_rate_percent or 0)
        new_book = round(max(0.0, cost * (1.0 - rate / 100.0)), 2)
        if abs(float(a.current_book_value or 0) - new_book) > 0.01:
            a.current_book_value = new_book
            a.updated_at = datetime.utcnow()
            updated += 1
        total_cost += cost
        total_book_value += new_book

    db.commit()
    return {
        "success": True,
        "totalAssets": len(assets),
        "updatedCount": updated,
        "totalPurchaseCostNpr": round(total_cost, 2),
        "totalCurrentBookValueNpr": round(total_book_value, 2),
    }


@router.post("/pams/sync-to-digital-twin", dependencies=[Depends(require_staff_access)])
def sync_pams_to_digital_twin(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Synchronizes PAMS PublicAsset rows into UnifiedAsset Digital Twin Registry."""
    assets = (
        ctx.filter_query(db.query(PublicAsset).filter(PublicAsset.deleted_at.is_(None)), PublicAsset)
        .all()
    )
    existing_twin = {
        u.asset_code: u
        for u in ctx.filter_query(db.query(UnifiedAsset), UnifiedAsset).all()
    }
    created = 0
    updated = 0
    for a in assets:
        code = a.asset_code or f"PAMS-{str(a.id)[:8].upper()}"
        twin = existing_twin.get(code)
        cost = float(a.current_book_value or a.purchase_cost or 0)
        if twin:
            twin.name = a.asset_name or twin.name
            twin.category = a.category or twin.category
            twin.current_condition = a.condition or twin.current_condition
            twin.acquisition_cost = cost
            twin.updated_at = datetime.utcnow()
            updated += 1
        else:
            db.add(
                UnifiedAsset(
                    id=str(uuid.uuid4()),
                    tenant_id=ctx.write_tenant_id,
                    asset_code=code,
                    asset_type="pams_public_asset",
                    category=a.category or "सार्वजनिक सम्पत्ति",
                    name=a.asset_name or "PAMS सम्पत्ति",
                    description=f"{a.malepa_form or ''} • {a.department or ''} • {a.location or ''}".strip(" •"),
                    acquisition_cost=cost,
                    current_condition=a.condition or "good",
                )
            )
            created += 1

    db.commit()
    return {"success": True, "created": created, "updated": updated, "totalAssetsSynced": created + updated}


