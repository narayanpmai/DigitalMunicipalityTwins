from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional, Dict, Any
from core.database import get_db
from core.tenant import TenantContext, get_tenant_context
from models.livestock import LivestockRecord
from schemas.livestock import LivestockSchema, LivestockCreate
import uuid
from core.permissions import require_staff_access

router = APIRouter(
    prefix="/api/v1/livestock",
    tags=["Livestock (पशुपालन)"]
)

@router.get("")
@router.get("/")
def get_all_livestock(ward: Optional[int] = None, db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    query = ctx.filter_query(db.query(LivestockRecord), LivestockRecord)
    if ward and ward > 0:
        query = query.filter(LivestockRecord.ward_number == ward)
    records = query.order_by(LivestockRecord.ward_number.asc()).all()
    return [r.to_dict() for r in records]

@router.post("", dependencies=[Depends(require_staff_access)])
@router.post("/", dependencies=[Depends(require_staff_access)])
def create_livestock(payload: Dict[str, Any], db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    rec_id = payload.get("id") or str(uuid.uuid4())
    db_record = LivestockRecord(
        id=rec_id,
        tenant_id=ctx.write_tenant_id,
        ward_number=int(payload.get("wardNo") or payload.get("wardNumber") or 1),
        fiscal_year=payload.get("fiscalYear", "२०८२/०८३"),
        cattle=int(payload.get("cattle") or 0),
        buffaloes=int(payload.get("buffaloes") or 0),
        goats=int(payload.get("goats") or 0),
        sheep=int(payload.get("sheep") or 0),
        pigs=int(payload.get("pigs") or 0),
        poultry=int(payload.get("poultry") or 0),
        yaks=int(payload.get("yaks") or 0),
        milk_production_liters=float(payload.get("milkProductionLiters") or 0),
        meat_production_kg=float(payload.get("meatProductionKg") or 0),
        wool_production_kg=float(payload.get("woolProductionKg") or 0),
        total_households_rearing=int(payload.get("totalHouseholdsRearing") or payload.get("farmsCount") or 0),
        notes=payload.get("notes") or payload.get("animalNameNepali") or ""
    )
    db.add(db_record)
    db.commit()
    db.refresh(db_record)
    return db_record.to_dict()

@router.get("/records/", response_model=List[LivestockSchema])
def get_livestock_records(db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    return ctx.filter_query(db.query(LivestockRecord), LivestockRecord).all()

@router.post("/records/", response_model=LivestockSchema, dependencies=[Depends(require_staff_access)])
def create_livestock_record(record: LivestockCreate, db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    db_record = LivestockRecord(
        id=str(uuid.uuid4()),
        tenant_id=ctx.write_tenant_id,
        **record.dict()
    )
    db.add(db_record)
    db.commit()
    db.refresh(db_record)
    return db_record

@router.get("/records/{id}", response_model=LivestockSchema)
def get_livestock_record(id: str, db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    record = ctx.filter_query(db.query(LivestockRecord).filter(LivestockRecord.id == id), LivestockRecord).first()
    if not record:
        raise HTTPException(status_code=404, detail="Livestock Record not found")
    return record
