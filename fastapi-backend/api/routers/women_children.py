from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from core.database import get_db
from core.tenant import TenantContext, get_tenant_context
from core.permissions import require_staff_access
from models.women_children import WomenChildren
from schemas.women_children import WomenChildrenSchema, WomenChildrenCreate
import uuid

router = APIRouter(
    prefix="/api/v1/women-children",
    tags=["Women and Children (महिला तथा बालबालिका)"],
    dependencies=[Depends(require_staff_access)],
)

@router.get("/data/", response_model=List[WomenChildrenSchema])
def get_women_children_data(db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    return ctx.filter_query(db.query(WomenChildren), WomenChildren).all()

@router.post("/data/", response_model=WomenChildrenSchema)
def create_women_children_data(data: WomenChildrenCreate, db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    db_data = WomenChildren(
        id=str(uuid.uuid4()),
        tenant_id=ctx.write_tenant_id,
        **data.dict()
    )
    db.add(db_data)
    db.commit()
    db.refresh(db_data)
    return db_data

@router.get("/data/{id}", response_model=WomenChildrenSchema)
def get_women_children_by_id(id: str, db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    data = ctx.filter_query(db.query(WomenChildren).filter(WomenChildren.id == id), WomenChildren).first()
    if not data:
        raise HTTPException(status_code=404, detail="Women and Children Data not found")
    return data
