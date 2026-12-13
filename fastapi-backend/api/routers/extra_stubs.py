"""Real tenant-scoped summary endpoints replacing legacy static stubs."""
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from typing import Any, Dict, Optional
from sqlalchemy.orm import Session

from core.database import get_db
from core.permissions import require_staff_access
from core.tenant import TenantContext, get_tenant_context
from models.budget import Budget
from models.complaint import Complaint
from models.disaster_risk import DisasterIncident
from models.ebps import EBPSApplication
from models.judicial import JudicialCase

extra_router = APIRouter(
    tags=["Integrated Cross-Module Summaries"]
)


@extra_router.get("/api/environment")
def get_environment(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    incidents = (
        ctx.filter_query(db.query(DisasterIncident), DisasterIncident)
        .order_by(DisasterIncident.created_at.desc())
        .limit(20)
        .all()
    )
    return {
        "module": "environment",
        "status": "operational",
        "totalIncidents": len(incidents),
        "data": [{"id": i.id, "type": i.incident_type, "severity": i.severity, "status": i.status} for i in incidents],
    }


@extra_router.get("/api/finance")
def get_finance(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    rows = ctx.filter_query(db.query(Budget), Budget).all()
    total_alloc = sum(float(r.allocated_amount or 0) for r in rows)
    total_spent = sum(float(r.spent_amount or 0) for r in rows)
    return {
        "module": "finance",
        "status": "operational",
        "budgetCount": len(rows),
        "totalAllocatedNpr": total_alloc,
        "totalSpentNpr": total_spent,
        "data": [{"id": r.id, "title": r.title, "allocatedAmount": float(r.allocated_amount or 0)} for r in rows[:20]],
    }


@extra_router.get("/api/feedback")
def get_feedback(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    items = (
        ctx.filter_query(db.query(Complaint), Complaint)
        .order_by(Complaint.created_at.desc())
        .limit(20)
        .all()
    )
    return {
        "module": "feedback",
        "status": "operational",
        "totalComplaints": len(items),
        "data": [{"id": c.id, "title": c.title, "category": c.category, "status": c.status} for c in items],
    }


@extra_router.get("/api/governance")
def get_governance(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    cases_count = ctx.filter_query(db.query(JudicialCase), JudicialCase).count()
    return {
        "module": "governance",
        "status": "operational",
        "judicialCasesCount": cases_count,
        "data": [],
    }


class AIReportRequest(BaseModel):
    type: str
    data: Dict[str, Any]


@extra_router.get("/api/ai/info")
def ai_info():
    return {
        "provider": "live_db_ai_engine",
        "model": "ssot-postgres-rag",
        "demoMode": False,
    }


@extra_router.post("/api/ai/cad-analysis", dependencies=[Depends(require_staff_access)])
def ai_cad_analysis(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    pending_apps = (
        ctx.filter_query(db.query(EBPSApplication), EBPSApplication)
        .filter(EBPSApplication.status != "approved")
        .count()
    )
    total_apps = ctx.filter_query(db.query(EBPSApplication), EBPSApplication).count()
    return {
        "success": True,
        "analysis": {
            "totalEbpsApplications": total_apps,
            "pendingScrutinyCount": pending_apps,
            "overallStatus": "LIVE_DB_CHECKED",
        },
    }
