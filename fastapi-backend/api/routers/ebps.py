from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from core.database import get_db
from core.tenant import TenantContext, get_tenant_context
import models.ebps as models
import schemas.ebps as schemas
from core.permissions import require_staff_access

router = APIRouter(
    prefix="/api/v1/ebps",
    tags=["Electronic Building Permit System (EBPS)"]
)

@router.post("/applications/", response_model=schemas.EBPSApplicationResponse, status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_staff_access)])
def create_application(
    application: schemas.EBPSApplicationCreate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    payload = application.model_dump()
    payload["tenant_id"] = ctx.effective_tenant_id
    db_app = models.EBPSApplication(**payload)
    db.add(db_app)
    try:
        db.commit()
        db.refresh(db_app)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))
    return db_app

@router.get("/applications/", response_model=List[schemas.EBPSApplicationResponse])
def read_applications(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    return ctx.filter_query(db.query(models.EBPSApplication), models.EBPSApplication).offset(skip).limit(limit).all()

# --- EBPS Inspections ---
@router.get("/inspections/")
def read_inspections(skip: int = 0, limit: int = 100):
    return []

@router.post("/inspections/", dependencies=[Depends(require_staff_access)])
def create_inspection(data: dict):
    return {"status": "success", "data": data}

# --- EBPS Certificates ---
@router.get("/certificates/")
def read_certificates(skip: int = 0, limit: int = 100):
    return []

@router.post("/certificates/", dependencies=[Depends(require_staff_access)])
def create_certificate(data: dict):
    return {"status": "success", "data": data}
