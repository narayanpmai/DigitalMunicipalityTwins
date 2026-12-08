from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from core.database import get_db
from core.tenant import TenantContext, get_tenant_context
from models.contract import Contract
from schemas.contract import ContractSchema, ContractCreate
import uuid
from core.permissions import require_staff_access

router = APIRouter(
    prefix="/api/v1/contracts",
    tags=["Contracts (ठेक्कापट्टा)"]
)

@router.get("", response_model=List[ContractSchema])
def get_contracts(db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    contracts = ctx.filter_query(db.query(Contract), Contract).all()
    return [
        {
            "id": str(c.id),
            "contract_no": c.contract_no,
            "title": c.title,
            "contractor_name": c.contractor_name,
            "status": str(c.status),
            "contract_amount": float(c.contract_amount or 0),
            "paid_amount": float(c.paid_amount or 0),
            "progress_percent": int(c.progress_percent or 0),
        }
        for c in contracts
    ]

@router.post("", response_model=ContractSchema, dependencies=[Depends(require_staff_access)])
def create_contract(contract: ContractCreate, db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    db_contract = Contract(
        id=str(uuid.uuid4()),
        tenant_id=ctx.write_tenant_id,
        **contract.dict()
    )
    db.add(db_contract)
    db.commit()
    db.refresh(db_contract)
    return db_contract

@router.get("/{id}", response_model=ContractSchema)
def get_contract(id: str, db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    contract = ctx.filter_query(db.query(Contract).filter(Contract.id == id), Contract).first()
    if not contract:
        raise HTTPException(status_code=404, detail="Contract not found")
    return contract
