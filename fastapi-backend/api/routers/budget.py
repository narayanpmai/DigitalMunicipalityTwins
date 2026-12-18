from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional, Dict, Any
from datetime import datetime
import uuid

from core.database import get_db
from core.fiscal_year import fy_to_english_code, get_tenant_active_fiscal_year, normalize_nepali_fy
from core.tenant import get_tenant_context, TenantContext
from core.budget_cascade import (
    resolve_active_fy,
    run_budget_book_cascade,
    upsert_budget_sources_for_tenant,
)
from models.budget import Budget, BudgetSource
from core.permissions import require_staff_access

router = APIRouter(
    prefix="/api/v1/budgets",
    tags=["Budgets (बजेट व्यवस्थापन तथा बाँडफाँड)"]
)

TYPE_MAP = {
    "capital": "capital",
    "पुँजीगत": "capital",
    "recurrent": "recurrent",
    "चालु": "recurrent",
    "conditional": "conditional",
    "सशर्त": "conditional",
    "special": "conditional",
    "विशेष": "conditional"
}

def normalize_budget_type(val: Optional[str]) -> str:
    if not val: return "capital"
    v = val.lower().strip()
    for k, target in TYPE_MAP.items():
        if k in v:
            return target
    return "capital"

STATUS_MAP = {
    "draft": "draft",
    "मस्यौदा": "draft",
    "approved": "approved",
    "स्वीकृत": "approved",
    "released": "released",
    "निकासा": "released",
    "exhausted": "exhausted",
    "सम्पन्न": "exhausted"
}

def normalize_budget_status(val: Optional[str]) -> str:
    if not val: return "draft"
    v = val.lower().strip()
    for k, target in STATUS_MAP.items():
        if k in v:
            return target
    return "draft"


def find_budget(id_str: str, db: Session, ctx: Optional[TenantContext] = None) -> Optional[Budget]:
    q = db.query(Budget).filter(Budget.deleted_at.is_(None))
    if ctx:
        q = ctx.filter_query(q, Budget)
    try:
        tid = uuid.UUID(id_str)
        b = q.filter(Budget.id == tid).first()
        if b: return b
    except ValueError:
        pass
    return q.filter(Budget.title.ilike(f"%{id_str}%")).first()


@router.get("")
@router.get("/")
def get_budgets(
    type: Optional[str] = None,
    status: Optional[str] = None,
    sector: Optional[str] = None,
    fiscalYear: Optional[str] = None,
    ward: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    query = db.query(Budget).filter(Budget.deleted_at.is_(None))
    query = ctx.filter_query(query, Budget)

    if type and type != "all":
        query = query.filter(Budget.type == normalize_budget_type(type))
    if status and status != "all":
        query = query.filter(Budget.status == normalize_budget_status(status))
    if sector and sector != "all":
        query = query.filter(Budget.sector.ilike(f"%{sector}%"))
    if fiscalYear and fiscalYear != "all":
        query = query.filter(Budget.fiscal_year == fiscalYear)
    if ward and ward != "all":
        try:
            w_int = int(ward)
            query = query.filter(Budget.ward_number == w_int)
        except ValueError:
            pass

    if search and search.strip():
        s = f"%{search.strip()}%"
        query = query.filter(
            (Budget.title.ilike(s)) |
            (Budget.description.ilike(s)) |
            (Budget.source_of_fund.ilike(s))
        )

    records = query.order_by(desc(Budget.created_at)).all()
    return [b.to_dict() for b in records]


@router.get("/stats")
def get_budget_stats(
    fiscalYear: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    query = ctx.filter_query(db.query(Budget).filter(Budget.deleted_at.is_(None)), Budget)
    if fiscalYear and fiscalYear != "all":
        query = query.filter(Budget.fiscal_year == fiscalYear)
    budgets = query.all()
    
    total_allocated = sum(float(b.allocated_amount or 0) for b in budgets)
    total_released = sum(float(b.released_amount or 0) for b in budgets)
    total_spent = sum(float(b.spent_amount or 0) for b in budgets)
    remaining = total_allocated - total_spent
    overall_burn_rate = round((total_spent / total_allocated * 100), 1) if total_allocated > 0 else 0.0

    by_type = {}
    by_sector = {}

    for b in budgets:
        t = b.type or "capital"
        by_type[t] = by_type.get(t, 0) + float(b.allocated_amount or 0)
        sec = b.sector or "अन्य"
        by_sector[sec] = by_sector.get(sec, 0) + float(b.allocated_amount or 0)

    return {
        "totalAllocated": total_allocated,
        "totalReleased": total_released,
        "totalSpent": total_spent,
        "totalRemaining": remaining,
        "burnRate": overall_burn_rate,
        "byType": by_type,
        "bySector": by_sector,
        "capitalBudget": by_type.get("capital", 0),
        "recurrentBudget": by_type.get("recurrent", 0),
        "conditionalBudget": by_type.get("conditional", 0)
    }


@router.get("/by-fiscal-year")
def get_budgets_by_fiscal_year(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    """
    Aggregates total allocated/released/spent municipal budget and internal revenue
    for each fiscal year (आर्थिक वर्ष अनुसार कुल बजेट र आन्तरिक राजस्व सारांश).
    """
    from models.revenue import Revenue

    active_fy = normalize_nepali_fy(get_tenant_active_fiscal_year(db, ctx))
    budgets = ctx.filter_query(
        db.query(Budget).filter(Budget.deleted_at.is_(None)),
        Budget,
    ).all()

    by_fy: Dict[str, Dict[str, Any]] = {}
    for b in budgets:
        fy = normalize_nepali_fy(b.fiscal_year) or active_fy
        if not fy:
            continue
        bucket = by_fy.setdefault(
            fy,
            {
                "fiscalYear": fy,
                "fiscalYearCode": fy_to_english_code(fy),
                "totalAllocated": 0.0,
                "totalReleased": 0.0,
                "totalSpent": 0.0,
                "budgetCount": 0,
                "internalRevenue": 0.0,
                "isActive": fy == active_fy,
            },
        )
        bucket["totalAllocated"] += float(b.allocated_amount or 0)
        bucket["totalReleased"] += float(b.released_amount or 0)
        bucket["totalSpent"] += float(b.spent_amount or 0)
        bucket["budgetCount"] += 1

    try:
        revenues = ctx.filter_query(db.query(Revenue), Revenue).all()
        for r in revenues:
            fy = normalize_nepali_fy(r.fiscal_year)
            if not fy:
                continue
            bucket = by_fy.setdefault(
                fy,
                {
                    "fiscalYear": fy,
                    "fiscalYearCode": fy_to_english_code(fy),
                    "totalAllocated": 0.0,
                    "totalReleased": 0.0,
                    "totalSpent": 0.0,
                    "budgetCount": 0,
                    "internalRevenue": 0.0,
                    "isActive": fy == active_fy,
                },
            )
            bucket["internalRevenue"] += float(r.amount or 0)
    except Exception:
        pass

    items = sorted(
        by_fy.values(),
        key=lambda row: row["fiscalYearCode"] or row["fiscalYear"],
        reverse=True,
    )
    for row in items:
        row["totalAllocated"] = round(row["totalAllocated"], 2)
        row["totalReleased"] = round(row["totalReleased"], 2)
        row["totalSpent"] = round(row["totalSpent"], 2)
        row["internalRevenue"] = round(row["internalRevenue"], 2)
        row["burnRate"] = (
            round((row["totalSpent"] / row["totalAllocated"]) * 100, 1)
            if row["totalAllocated"] > 0
            else 0.0
        )

    return {
        "activeFiscalYear": active_fy,
        "items": items,
    }



@router.post("", dependencies=[Depends(require_staff_access)])
@router.post("/", dependencies=[Depends(require_staff_access)])
def create_budget(
    payload: Dict[str, Any], 
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    bid = uuid.uuid4()
    alloc = float(payload.get("allocatedAmount") or 0)
    rel = float(payload.get("releasedAmount") or 0)
    spent = float(payload.get("spentAmount") or 0)
    eff_tenant = payload.get("tenant_id") or payload.get("tenantId") or ctx.effective_tenant_id

    new_budget = Budget(
        id=bid,
        tenant_id=ctx.write_tenant_id,
        title=payload.get("title", "नयाँ बजेट उपशीर्षक"),
        sub_head_no=payload.get("subHeadNo") or payload.get("sub_head_no"),
        expense_type=payload.get("expenseType") or payload.get("expense_type") or "capital",
        fiscal_year=normalize_nepali_fy(payload.get("fiscalYear")) or get_tenant_active_fiscal_year(db, ctx),
        type=normalize_budget_type(payload.get("type")),
        status=normalize_budget_status(payload.get("status")),
        sector=payload.get("sector", "पूर्वाधार विकास"),
        ward_number=payload.get("wardNumber"),
        allocated_amount=alloc,
        released_amount=rel,
        spent_amount=spent,
        source_of_fund=payload.get("sourceOfFund", "आन्तरिक स्रोत"),
        description=payload.get("description", ""),
        approved_by=payload.get("approvedBy", "सभा"),
        approved_at=datetime.utcnow() if payload.get("status") == "approved" else None,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow()
    )
    db.add(new_budget)
    upsert_budget_sources_for_tenant(db, ctx, [new_budget.source_of_fund or ""])
    db.commit()
    db.refresh(new_budget)
    return new_budget.to_dict()


@router.post("/bulk-import", dependencies=[Depends(require_staff_access)])
def bulk_import_budgets(
    items: List[Dict[str, Any]],
    fiscalYear: Optional[str] = Query(None),
    syncWorksToProjects: bool = Query(True),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    """
    SuTRA / Red Book Excel Bulk Importer for Municipal Budgets.
    Runs the unified Single Budget SSOT Cascade Pipeline (`core/budget_cascade.py`)
    to update `budget_sources`, `budgets`, `action_plan_items`, Annual Procurement Plan,
    and physical construction `projects` automatically.
    """
    if not items:
        return {
            "success": True,
            "message": "आयात गर्न कुनै बजेट हरफ फेला परेन।",
            "count": 0,
            "inserted": 0,
            "updated": 0,
            "cascadeSummary": {},
        }

    fy = (
        fiscalYear
        or next((str(it.get("fiscalYear") or it.get("fiscal_year") or "").strip() for it in items if isinstance(it, dict) and (it.get("fiscalYear") or it.get("fiscal_year"))), "")
        or resolve_active_fy(db, ctx)
    )
    cascade_res = run_budget_book_cascade(
        db=db,
        ctx=ctx,
        fiscal_year=fy,
        rows=items,
        sync_red_book=True,
        sync_works_to_projects=syncWorksToProjects,
    )
    imported = cascade_res["budgetsCreated"]
    updated = cascade_res["budgetsUpdated"]
    return {
        "success": True,
        "message": f"बजेटबुक एकीकृत सिङ्क सफल: {imported} नयाँ बजेट, {updated} अद्यावधिक, {cascade_res['cascadeSummary']['totalActionPlansAffected']} कार्ययोजना, {cascade_res['cascadeSummary']['totalProjectsAffected']} निर्माण आयोजना।",
        "count": imported + updated,
        "inserted": imported,
        "updated": updated,
        "cascadeSummary": cascade_res["cascadeSummary"],
    }


# ═══════════════════════════════════════════════════════════════════════════
# BUDGET SOURCES (बजेट स्रोत सुची) API ENDPOINTS
# ═══════════════════════════════════════════════════════════════════════════

@router.get("/sources")
def get_budget_sources(
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    """Retrieve all municipal budget sources (e.g., संघीय सरकार वित्तीय समानीकरण, आन्तरीक स्रोत, etc.)."""
    q = db.query(BudgetSource).filter(BudgetSource.deleted_at.is_(None))
    q = ctx.filter_query(q, BudgetSource)
    if status and status != "all":
        q = q.filter(BudgetSource.status == status)
    records = q.order_by(BudgetSource.sn.asc().nulls_last(), BudgetSource.name.asc()).all()
    return [s.to_dict() for s in records]


@router.post("/sources", dependencies=[Depends(require_staff_access)])
def create_budget_source(
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    """Create a new municipal budget source."""
    name = (payload.get("name") or "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="बजेट स्रोत नाम अनिवार्य छ।")

    eff_tenant = ctx.effective_tenant_id
    existing = db.query(BudgetSource).filter(
        BudgetSource.name == name,
        BudgetSource.deleted_at.is_(None)
    )
    existing = ctx.filter_query(existing, BudgetSource).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"'{name}' नामको बजेट स्रोत पहिले नै दर्ता छ।")

    max_sn = db.query(BudgetSource.sn).order_by(BudgetSource.sn.desc().nulls_last()).first()
    next_sn = (max_sn[0] + 1) if max_sn and max_sn[0] else 1

    src = BudgetSource(
        id=uuid.uuid4(),
        tenant_id=eff_tenant,
        sn=payload.get("sn") or next_sn,
        name=name,
        status=payload.get("status") or "सक्रिय",
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow()
    )
    db.add(src)
    db.commit()
    db.refresh(src)
    return src.to_dict()


@router.patch("/sources/{id}/status", dependencies=[Depends(require_staff_access)])
def toggle_budget_source_status(
    id: str,
    payload: Optional[Dict[str, Any]] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    """Toggle budget source status between 'सक्रिय' and 'निष्क्रिय'."""
    try:
        sid = uuid.UUID(id)
    except ValueError:
        raise HTTPException(status_code=400, detail="अमान्य बजेट स्रोत ID")

    src = db.query(BudgetSource).filter(BudgetSource.id == sid, BudgetSource.deleted_at.is_(None)).first()
    if not src:
        raise HTTPException(status_code=404, detail="बजेट स्रोत फेला परेन।")

    if payload and "status" in payload:
        src.status = payload["status"]
    else:
        src.status = "निष्क्रिय" if src.status == "सक्रिय" else "सक्रिय"

    src.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(src)
    return src.to_dict()


@router.put("/sources/{id}", dependencies=[Depends(require_staff_access)])
def update_budget_source(
    id: str,
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    """Update budget source name or status."""
    try:
        sid = uuid.UUID(id)
    except ValueError:
        raise HTTPException(status_code=400, detail="अमान्य बजेट स्रोत ID")

    src = db.query(BudgetSource).filter(BudgetSource.id == sid, BudgetSource.deleted_at.is_(None)).first()
    if not src:
        raise HTTPException(status_code=404, detail="बजेट स्रोत फेला परेन।")

    if "name" in payload and str(payload["name"]).strip():
        src.name = str(payload["name"]).strip()
    if "status" in payload and str(payload["status"]).strip():
        src.status = str(payload["status"]).strip()
    if "sn" in payload:
        src.sn = int(payload["sn"])

    src.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(src)
    return src.to_dict()


@router.delete("/sources/{id}", dependencies=[Depends(require_staff_access)])
def delete_budget_source(
    id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    """Soft delete budget source."""
    try:
        sid = uuid.UUID(id)
    except ValueError:
        raise HTTPException(status_code=400, detail="अमान्य बजेट स्रोत ID")

    src = db.query(BudgetSource).filter(BudgetSource.id == sid, BudgetSource.deleted_at.is_(None)).first()
    if not src:
        raise HTTPException(status_code=404, detail="बजेट स्रोत फेला परेन।")

    src.deleted_at = datetime.utcnow()
    db.commit()
    return {"message": "बजेट स्रोत सफलतापूर्वक मेटाइयो", "id": str(src.id)}


# ═══════════════════════════════════════════════════════════════════════════
# BUDGET SUB-HEADS (बजेट उप-शिर्षक रकम सुची) API ENDPOINTS
# ═══════════════════════════════════════════════════════════════════════════

@router.get("/sub-heads")
def get_budget_sub_heads(
    fiscalYear: Optional[str] = None,
    level: Optional[str] = None,
    ward: Optional[str] = None,
    source: Optional[str] = None,
    expenseType: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    """Retrieve municipal budget sub-head program allocations."""
    q = db.query(Budget).filter(Budget.deleted_at.is_(None))
    q = ctx.filter_query(q, Budget)

    if fiscalYear and fiscalYear != "all":
        q = q.filter(Budget.fiscal_year == fiscalYear)
    if level and level != "all":
        q = q.filter(Budget.level.ilike(f"%{level}%"))
    if ward and ward != "all":
        try:
            w_int = int(ward)
            q = q.filter(Budget.ward_number == w_int)
        except ValueError:
            pass
    if source and source != "all":
        q = q.filter(Budget.source_of_fund.ilike(f"%{source}%"))
    if expenseType and expenseType != "all":
        q = q.filter(Budget.expense_type.ilike(f"%{expenseType}%"))
    if search and search.strip():
        s = f"%{search.strip()}%"
        q = q.filter(
            (Budget.title.ilike(s)) |
            (Budget.sub_head_no.ilike(s)) |
            (Budget.source_of_fund.ilike(s))
        )

    records = q.order_by(desc(Budget.allocated_amount)).all()
    return [b.to_dict() for b in records]


@router.post("/sub-heads", dependencies=[Depends(require_staff_access)])
def create_budget_sub_head(
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    """Create a new budget sub-head program entry."""
    eff_tenant = ctx.effective_tenant_id
    title = (payload.get("title") or payload.get("name") or "").strip()
    if not title:
        raise HTTPException(status_code=400, detail="योजना / कार्यक्रमको नाम अनिवार्य छ।")

    sub_head_no = str(payload.get("subHeadNo") or payload.get("sub_head_no") or "").strip()
    amount = float(payload.get("allocatedAmount") or payload.get("amount") or 0)
    source = str(payload.get("sourceOfFund") or payload.get("source") or "आन्तरीक स्रोत").strip()
    level = str(payload.get("level") or "नगर स्तरिय").strip()
    expense_type = str(payload.get("expenseType") or "पुँजीगत खर्च").strip()
    approval_state = str(payload.get("approvalState") or "स्विकृत भएको").strip()
    fiscal_year = normalize_nepali_fy(str(payload.get("fiscalYear") or "").strip()) or get_tenant_active_fiscal_year(db, ctx)
    ward_no = None
    if payload.get("wardNumber") is not None and str(payload.get("wardNumber")) != "":
        try:
            ward_no = int(payload.get("wardNumber"))
        except (ValueError, TypeError):
            ward_no = None

    b = Budget(
        id=uuid.uuid4(),
        tenant_id=eff_tenant,
        title=title,
        sub_head_no=sub_head_no,
        level=level,
        expense_type=expense_type,
        approval_state=approval_state,
        fiscal_year=fiscal_year,
        type="capital" if "पुँजीगत" in expense_type else "recurrent",
        status="approved" if "स्विकृत" in approval_state else "active",
        sector=payload.get("sector") or "पूर्वाधार विकास",
        ward_number=ward_no,
        allocated_amount=amount,
        released_amount=amount,
        spent_amount=0,
        source_of_fund=source,
        description=payload.get("description") or f"बजेट उप-शीर्षक नं. {sub_head_no} अन्तर्गत विनियोजित कार्यक्रम",
        approved_by="गाउँसभा / कार्यपालिका",
        approved_at=datetime.utcnow(),
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow()
    )
    db.add(b)
    upsert_budget_sources_for_tenant(db, ctx, [source])
    db.commit()
    db.refresh(b)
    return b.to_dict()


# ═══════════════════════════════════════════════════════════════════════════
# SINGLE BUDGET RECORD ENDPOINTS
# ═══════════════════════════════════════════════════════════════════════════

@router.get("/{id}")
def get_budget(
    id: str, 
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    b = find_budget(id, db, ctx)
    if not b:
        raise HTTPException(status_code=404, detail="बजेट फेला परेन।")
    return b.to_dict()


@router.put("/{id}", dependencies=[Depends(require_staff_access)])
def update_budget(
    id: str, 
    payload: Dict[str, Any], 
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    b = find_budget(id, db, ctx)
    if not b:
        raise HTTPException(status_code=404, detail="बजेट फेला परेन।")

    if "title" in payload: b.title = payload["title"]
    if "type" in payload: b.type = normalize_budget_type(payload["type"])
    if "status" in payload: b.status = payload["status"]
    if "sector" in payload: b.sector = payload["sector"]
    if "subHeadNo" in payload or "sub_head_no" in payload:
        b.sub_head_no = payload.get("subHeadNo") or payload.get("sub_head_no")
    if "level" in payload:
        b.level = payload["level"]
    if "expenseType" in payload or "expense_type" in payload:
        b.expense_type = payload.get("expenseType") or payload.get("expense_type")
    if "approvalState" in payload or "approval_state" in payload:
        b.approval_state = payload.get("approvalState") or payload.get("approval_state")
    if "allocatedAmount" in payload: b.allocated_amount = float(payload["allocatedAmount"])
    if "releasedAmount" in payload: b.released_amount = float(payload["releasedAmount"])
    if "spentAmount" in payload: b.spent_amount = float(payload["spentAmount"])
    if "sourceOfFund" in payload: b.source_of_fund = payload["sourceOfFund"]
    if "description" in payload: b.description = payload["description"]
    if "wardNumber" in payload:
        try:
            b.ward_number = int(payload["wardNumber"]) if payload["wardNumber"] is not None else None
        except (ValueError, TypeError):
            pass

    b.updated_at = datetime.utcnow()
    if "sourceOfFund" in payload and b.source_of_fund:
        upsert_budget_sources_for_tenant(db, ctx, [b.source_of_fund])

    # Propagate budget update to linked ActionPlanItem & Project for Single Budget SSOT
    if any(k in payload for k in ("allocatedAmount", "sourceOfFund", "subHeadNo", "title")):
        from models.action_plan import ActionPlanItem
        from models.project import Project

        linked_aps = (
            ctx.filter_query(db.query(ActionPlanItem), ActionPlanItem)
            .filter(ActionPlanItem.budget_id == str(b.id))
            .all()
        )
        for ap in linked_aps:
            if "allocatedAmount" in payload:
                ap.annual_budget_npr = b.allocated_amount
            if "sourceOfFund" in payload and b.source_of_fund:
                ap.source_of_fund = b.source_of_fund
            if "subHeadNo" in payload or "sub_head_no" in payload:
                ap.sub_head_no = b.sub_head_no
            if "title" in payload:
                ap.program_title = b.title
            ap.updated_at = datetime.utcnow()

        linked_projs = (
            ctx.filter_query(db.query(Project).filter(Project.deleted_at.is_(None)), Project)
            .filter(Project.budget_id == str(b.id))
            .all()
        )
        for lp in linked_projs:
            if "allocatedAmount" in payload:
                amt_val = float(b.allocated_amount or 0)
                lp.budget = amt_val
                lp.office_cost = amt_val
                lp.palika_grant = amt_val
                if float(lp.community_contribution or 0) <= 0:
                    lp.total_agreement_amount = amt_val
            if "sourceOfFund" in payload and b.source_of_fund:
                lp.funding_source = b.source_of_fund
                lp.budget_source = b.source_of_fund
            if "subHeadNo" in payload or "sub_head_no" in payload:
                lp.budget_sub_head = b.sub_head_no
            lp.updated_at = datetime.utcnow()

    db.commit()
    db.refresh(b)
    return b.to_dict()


@router.delete("/{id}", dependencies=[Depends(require_staff_access)])
def delete_budget(
    id: str, 
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    b = find_budget(id, db, ctx)
    if not b:
        raise HTTPException(status_code=404, detail="बजेट फेला परेन।")

    b.deleted_at = datetime.utcnow()
    db.commit()
    return {"message": "बजेट सफलतापूर्वक मेटाइयो", "id": str(b.id)}

