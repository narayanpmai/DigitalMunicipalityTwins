from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from core.database import get_db
from core.tenant import TenantContext, get_tenant_context
from core.permissions import require_staff_access
from models.disability import DisabilityRecord
from schemas.disability import DisabilityRecordSchema, DisabilityRecordCreate
import uuid

router = APIRouter(
    prefix="/api/v1/disability",
    tags=["Disability (अपाङ्गता)"],
    dependencies=[Depends(require_staff_access)],
)

@router.get("/data/", response_model=List[DisabilityRecordSchema])
def get_disability_data(db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    return ctx.filter_query(db.query(DisabilityRecord), DisabilityRecord).all()

@router.post("/data/", response_model=DisabilityRecordSchema)
def create_disability_data(data: DisabilityRecordCreate, db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    db_data = DisabilityRecord(
        id=str(uuid.uuid4()),
        tenant_id=ctx.write_tenant_id,
        **data.dict()
    )
    db.add(db_data)
    db.commit()
    db.refresh(db_data)
    return db_data

@router.get("/data/{id}", response_model=DisabilityRecordSchema)
def get_disability_by_id(id: str, db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    data = ctx.filter_query(db.query(DisabilityRecord).filter(DisabilityRecord.id == id), DisabilityRecord).first()
    if not data:
        raise HTTPException(status_code=404, detail="Disability Data not found")
    return data
