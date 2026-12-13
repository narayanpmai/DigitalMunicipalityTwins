"""Health Insurance Board (HIB) claim and reconciliation endpoints."""
from __future__ import annotations

from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from core.database import get_db
from core.permissions import require_staff_access
from core.tenant import TenantContext, get_tenant_context
from models.health import HealthInsuranceClaim

from .helpers import generate_id, now_dt, require_finance_roles, tenant_name

router = APIRouter(prefix="/api/v1/health", tags=["Insurance HIB"])


@router.get("/insurance/claims", dependencies=[Depends(require_staff_access)])
def get_insurance_claims(
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    q = ctx.filter_query(db.query(HealthInsuranceClaim), HealthInsuranceClaim)
    if status and status != "all":
        q = q.filter(HealthInsuranceClaim.claim_status == status)
    return q.order_by(HealthInsuranceClaim.created_at.desc()).limit(200).all()


@router.get("/insurance/summary", dependencies=[Depends(require_staff_access)])
def get_insurance_summary(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    claims = ctx.filter_query(db.query(HealthInsuranceClaim), HealthInsuranceClaim).all()
    return {
        "totalClaims": len(claims),
        "submittedCount": sum(1 for c in claims if c.claim_status == "submitted"),
        "approvedCount": sum(1 for c in claims if c.claim_status == "approved"),
        "rejectedCount": sum(1 for c in claims if c.claim_status == "rejected"),
        "totalClaimedAmount": sum(float(c.claimed_amount or 0) for c in claims),
        "totalCopayAmount": sum(float(c.copay_amount or 0) for c in claims),
        "totalReimbursedAmount": sum(float(c.reimbursed_amount or 0) for c in claims),
    }


@router.post("/insurance/claims", status_code=201, dependencies=[Depends(require_finance_roles())])
def create_insurance_claim(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    claim = HealthInsuranceClaim(
        tenant_id=ctx.write_tenant_id,
        id=generate_id(),
        claim_no=data.get("claimNo"),
        patient_no=data.get("patientNo", ""),
        patient_name=data.get("patientName", ""),
        patient_age=data.get("patientAge"),
        patient_gender=data.get("patientGender"),
        policy_number=data.get("policyNumber", ""),
        service_type=data.get("insuranceCompany") or data.get("serviceType"),
        diagnosis_name=data.get("diagnosis") or data.get("diagnosisName"),
        claim_date_bs=data.get("claimDate") or data.get("claimDateBs"),
        total_bill_amount=float(data.get("totalBillAmount", 0)),
        claimed_amount=float(data.get("claimedAmount", 0)),
        copay_amount=float(data.get("copayAmount", 0)),
        reimbursed_amount=float(data.get("reimbursedAmount", 0)) if data.get("reimbursedAmount") is not None else None,
        claim_status=data.get("claimStatus", "submitted"),
        health_facility_name=data.get("healthFacilityName") or tenant_name(ctx),
        ward_number=data.get("wardNumber"),
        remarks=data.get("remarks"),
    )
    db.add(claim)
    db.commit()
    db.refresh(claim)
    return claim


@router.put("/insurance/claims/{claim_id}", dependencies=[Depends(require_finance_roles())])
def update_insurance_claim(
    claim_id: str,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    claim = (
        ctx.filter_query(db.query(HealthInsuranceClaim), HealthInsuranceClaim)
        .filter(HealthInsuranceClaim.id == claim_id)
        .first()
    )
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
    field_map = {
        "claimStatus": "claim_status",
        "reimbursedAmount": "reimbursed_amount",
        "copayAmount": "copay_amount",
        "claimedAmount": "claimed_amount",
        "totalBillAmount": "total_bill_amount",
        "policyNumber": "policy_number",
        "insuranceCompany": "service_type",
        "serviceType": "service_type",
        "diagnosis": "diagnosis_name",
        "diagnosisName": "diagnosis_name",
        "remarks": "remarks",
    }
    for k, v in data.items():
        attr = field_map.get(k, k)
        if hasattr(claim, attr):
            setattr(claim, attr, v)
    claim.updated_at = now_dt()
    db.commit()
    db.refresh(claim)
    return claim
