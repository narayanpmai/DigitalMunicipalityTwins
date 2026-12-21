"""
IT Branch Management System (सूचना प्रविधि शाखा व्यवस्थापन प्रणाली)

Fully multi-tenant PostgreSQL-backed via `municipal_sectoral_records` (`SectoralModuleRecord`).
Covers: IT Asset Management, Software/License Tracking, Support Tickets,
Network & Infrastructure, Cybersecurity Logs, Digital Service Delivery, IT Budget & Staff.
"""

import datetime
import uuid
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from core.database import get_db
from core.fiscal_year import get_tenant_active_fiscal_year, get_tenant_active_fy_start_year
from core.permissions import require_admin_access
from core.tenant import TenantContext, get_tenant_context, get_tenant_identity
from models.sectoral_module import SectoralModuleRecord

router = APIRouter(
    prefix="/api/v1/it-branch",
    tags=["IT Branch Management (सूचना प्रविधि शाखा)"],
)

MODULE_KEY = "it_branch"


# ─────────────────────────────────────────────────────────────────────────────
# PYDANTIC SCHEMAS
# ─────────────────────────────────────────────────────────────────────────────


class ITAssetCreate(BaseModel):
    asset_code: str
    name: str
    category: str
    brand_model: Optional[str] = None
    serial_number: Optional[str] = None
    purchase_date_bs: Optional[str] = None
    purchase_price: Optional[float] = None
    warranty_expiry_bs: Optional[str] = None
    assigned_to: Optional[str] = None
    location: Optional[str] = None
    status: str = "सक्रिय (Active)"
    condition: str = "राम्रो (Good)"
    remarks: Optional[str] = None


class SoftwareLicenseCreate(BaseModel):
    software_name: str
    vendor: Optional[str] = None
    license_key: Optional[str] = None
    license_type: str = "Paid"
    seats: int = 1
    purchase_date_bs: Optional[str] = None
    expiry_date_bs: Optional[str] = None
    annual_cost: Optional[float] = None
    assigned_to: Optional[str] = None
    status: str = "सक्रिय (Active)"
    remarks: Optional[str] = None


class SupportTicketCreate(BaseModel):
    ticket_no: Optional[str] = None
    title: str
    description: str
    category: str
    priority: str = "मध्यम (Medium)"
    raised_by: str
    raised_department: Optional[str] = None
    assigned_to: Optional[str] = None
    status: str = "खुला (Open)"
    resolution_notes: Optional[str] = None
    created_at_bs: Optional[str] = None
    resolved_at_bs: Optional[str] = None


class NetworkDeviceCreate(BaseModel):
    device_name: str
    device_type: str
    ip_address: Optional[str] = None
    mac_address: Optional[str] = None
    location: Optional[str] = None
    vlan: Optional[str] = None
    isp_provider: Optional[str] = None
    bandwidth_mbps: Optional[int] = None
    status: str = "अनलाइन (Online)"
    last_checked_bs: Optional[str] = None
    remarks: Optional[str] = None


class DigitalServiceCreate(BaseModel):
    service_name: str
    service_type: str
    url: Optional[str] = None
    responsible_officer: Optional[str] = None
    launch_date_bs: Optional[str] = None
    status: str = "सक्रिय (Active)"
    uptime_percent: Optional[float] = 99.5
    monthly_users: Optional[int] = None
    remarks: Optional[str] = None


class CyberLogCreate(BaseModel):
    log_type: str
    severity: str = "मध्यम (Medium)"
    source_ip: Optional[str] = None
    target_system: Optional[str] = None
    action_taken: Optional[str] = None
    detected_at_bs: Optional[str] = None
    resolved: bool = False
    remarks: Optional[str] = None


class ITBudgetCreate(BaseModel):
    fiscal_year: Optional[str] = None
    head: str
    budget_allocated: float
    budget_spent: float = 0.0
    remarks: Optional[str] = None


class ITStaffCreate(BaseModel):
    name: str
    designation: str
    level: str
    qualifications: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    join_date_bs: Optional[str] = None
    responsibilities: Optional[List[str]] = []


# ─────────────────────────────────────────────────────────────────────────────
# POSTGRESQL CRUD HELPERS (SectoralModuleRecord)
# ─────────────────────────────────────────────────────────────────────────────


def _list_records(db: Session, ctx: TenantContext, record_type: str) -> List[Dict[str, Any]]:
    q = (
        ctx.filter_query(db.query(SectoralModuleRecord), SectoralModuleRecord)
        .filter(
            SectoralModuleRecord.module_key == MODULE_KEY,
            SectoralModuleRecord.record_type == record_type,
            SectoralModuleRecord.deleted_at.is_(None),
        )
        .order_by(SectoralModuleRecord.created_at.desc())
    )
    items: List[Dict[str, Any]] = []
    for row in q.all():
        payload = dict(row.payload) if isinstance(row.payload, dict) else {}
        payload["id"] = row.id
        items.append(payload)
    return items


def _find_record(
    db: Session, ctx: TenantContext, record_type: str, item_id: str
) -> Optional[SectoralModuleRecord]:
    return (
        ctx.filter_query(db.query(SectoralModuleRecord), SectoralModuleRecord)
        .filter(
            SectoralModuleRecord.id == item_id,
            SectoralModuleRecord.module_key == MODULE_KEY,
            SectoralModuleRecord.record_type == record_type,
            SectoralModuleRecord.deleted_at.is_(None),
        )
        .first()
    )


def _create_record(
    db: Session,
    ctx: TenantContext,
    record_type: str,
    payload: Dict[str, Any],
    title: Optional[str] = None,
    status: Optional[str] = None,
    fiscal_year: Optional[str] = None,
) -> Dict[str, Any]:
    new_id = str(uuid.uuid4())
    row = SectoralModuleRecord(
        id=new_id,
        tenant_id=ctx.write_tenant_id,
        module_key=MODULE_KEY,
        record_type=record_type,
        title=title,
        status=status,
        fiscal_year=fiscal_year,
        payload=payload,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"id": row.id, **payload}


def _update_record(
    db: Session,
    ctx: TenantContext,
    record_type: str,
    item_id: str,
    payload: Dict[str, Any],
    not_found_msg: str,
    title: Optional[str] = None,
    status: Optional[str] = None,
    fiscal_year: Optional[str] = None,
) -> Dict[str, Any]:
    row = _find_record(db, ctx, record_type, item_id)
    if not row:
        raise HTTPException(status_code=404, detail=not_found_msg)
    row.payload = payload
    if title is not None:
        row.title = title
    if status is not None:
        row.status = status
    if fiscal_year is not None:
        row.fiscal_year = fiscal_year
    row.updated_at = datetime.datetime.utcnow()
    db.commit()
    db.refresh(row)
    return {"id": row.id, **payload}


def _delete_record(db: Session, ctx: TenantContext, record_type: str, item_id: str) -> Dict[str, Any]:
    row = _find_record(db, ctx, record_type, item_id)
    if row:
        row.deleted_at = datetime.datetime.utcnow()
        db.commit()
    return {"success": True}


# ─────────────────────────────────────────────────────────────────────────────
# ENDPOINTS
# ─────────────────────────────────────────────────────────────────────────────


@router.get("/summary")
def get_it_summary(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    assets = _list_records(db, ctx, "assets")
    licenses = _list_records(db, ctx, "licenses")
    tickets = _list_records(db, ctx, "tickets")
    network_devices = _list_records(db, ctx, "network_devices")
    digital_services = _list_records(db, ctx, "digital_services")
    cyber_logs = _list_records(db, ctx, "cyber_logs")
    budget_items = _list_records(db, ctx, "budget_items")
    active_fy = get_tenant_active_fiscal_year(db, ctx)

    total_assets = len(assets)
    active_assets = sum(1 for a in assets if "सक्रिय" in str(a.get("status", "")))
    repair_assets = sum(1 for a in assets if "मर्मत" in str(a.get("status", "")))

    total_licenses = len(licenses)
    expiring_licenses = sum(1 for l in licenses if "म्याद सकिँदै" in str(l.get("status", "")))

    open_tickets = sum(1 for t in tickets if "खुला" in str(t.get("status", "")))
    in_progress_tickets = sum(1 for t in tickets if "प्रगतिमा" in str(t.get("status", "")))
    resolved_tickets = sum(1 for t in tickets if "समाधान" in str(t.get("status", "")))
    critical_tickets = sum(
        1
        for t in tickets
        if "अत्यावश्यक" in str(t.get("priority", "")) and "समाधान" not in str(t.get("status", ""))
    )

    online_devices = sum(1 for n in network_devices if "अनलाइन" in str(n.get("status", "")))
    offline_devices = sum(1 for n in network_devices if "अफलाइन" in str(n.get("status", "")))

    active_services = sum(1 for s in digital_services if "सक्रिय" in str(s.get("status", "")))
    avg_uptime = (
        round(sum(float(s.get("uptime_percent") or 0) for s in digital_services) / len(digital_services), 2)
        if digital_services
        else 0.0
    )

    total_cyber_incidents = len(cyber_logs)
    unresolved_incidents = sum(1 for c in cyber_logs if not c.get("resolved"))
    critical_incidents = sum(1 for c in cyber_logs if "अत्यावश्यक" in str(c.get("severity", "")))

    total_budget = sum(float(b.get("budget_allocated") or 0) for b in budget_items)
    total_spent = sum(float(b.get("budget_spent") or 0) for b in budget_items)

    return {
        "assets": {
            "total": total_assets,
            "active": active_assets,
            "under_repair": repair_assets,
        },
        "licenses": {
            "total": total_licenses,
            "expiring_soon": expiring_licenses,
        },
        "tickets": {
            "open": open_tickets,
            "in_progress": in_progress_tickets,
            "resolved": resolved_tickets,
            "critical": critical_tickets,
        },
        "network": {
            "total_devices": len(network_devices),
            "online": online_devices,
            "offline": offline_devices,
        },
        "digital_services": {
            "total": len(digital_services),
            "active": active_services,
            "avg_uptime_percent": avg_uptime,
        },
        "cybersecurity": {
            "total_incidents": total_cyber_incidents,
            "unresolved": unresolved_incidents,
            "critical": critical_incidents,
        },
        "budget": {
            "fiscal_year": active_fy,
            "total_allocated": total_budget,
            "total_spent": total_spent,
            "utilization_percent": round((total_spent / total_budget * 100) if total_budget else 0, 1),
        },
    }


# ─── IT Assets ───────────────────────────────────────────────────────────────


@router.get("/assets")
def get_assets(
    category: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    result = _list_records(db, ctx, "assets")
    if category and category != "all":
        result = [a for a in result if category.lower() in str(a.get("category", "")).lower()]
    if status and status != "all":
        result = [a for a in result if status in str(a.get("status", ""))]
    return result


@router.get("/assets/{asset_id}")
def get_asset(
    asset_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = _find_record(db, ctx, "assets", asset_id)
    if not row:
        raise HTTPException(status_code=404, detail="Asset not found")
    return {"id": row.id, **(row.payload or {})}


@router.post("/assets", dependencies=[Depends(require_admin_access)])
def create_asset(
    data: ITAssetCreate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    payload = data.model_dump()
    return _create_record(db, ctx, "assets", payload, title=data.name, status=data.status)


@router.put("/assets/{asset_id}", dependencies=[Depends(require_admin_access)])
def update_asset(
    asset_id: str,
    data: ITAssetCreate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    payload = data.model_dump()
    return _update_record(db, ctx, "assets", asset_id, payload, "Asset not found", title=data.name, status=data.status)


@router.delete("/assets/{asset_id}", dependencies=[Depends(require_admin_access)])
def delete_asset(
    asset_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    return _delete_record(db, ctx, "assets", asset_id)


# ─── Software Licenses ───────────────────────────────────────────────────────


@router.get("/licenses")
def get_licenses(
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    result = _list_records(db, ctx, "licenses")
    if status and status != "all":
        result = [l for l in result if status in str(l.get("status", ""))]
    return result


@router.post("/licenses", dependencies=[Depends(require_admin_access)])
def create_license(
    data: SoftwareLicenseCreate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    payload = data.model_dump()
    return _create_record(db, ctx, "licenses", payload, title=data.software_name, status=data.status)


@router.put("/licenses/{license_id}", dependencies=[Depends(require_admin_access)])
def update_license(
    license_id: str,
    data: SoftwareLicenseCreate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    payload = data.model_dump()
    return _update_record(
        db, ctx, "licenses", license_id, payload, "License not found", title=data.software_name, status=data.status
    )


@router.delete("/licenses/{license_id}", dependencies=[Depends(require_admin_access)])
def delete_license(
    license_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    return _delete_record(db, ctx, "licenses", license_id)


# ─── Support Tickets ─────────────────────────────────────────────────────────


@router.get("/tickets")
def get_tickets(
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    result = _list_records(db, ctx, "tickets")
    if status and status != "all":
        result = [t for t in result if status in str(t.get("status", ""))]
    if priority and priority != "all":
        result = [t for t in result if priority in str(t.get("priority", ""))]
    if category and category != "all":
        result = [t for t in result if category.lower() in str(t.get("category", "")).lower()]
    return result


@router.post("/tickets", dependencies=[Depends(require_admin_access)])
def create_ticket(
    data: SupportTicketCreate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    existing_count = len(_list_records(db, ctx, "tickets"))
    ident = get_tenant_identity(db, ctx)
    fy_year = get_tenant_active_fy_start_year(db, ctx)
    prefix = "TKT" if ctx.is_panchpokhari else f"{ident['short_code']}-TKT"
    ticket_no = data.ticket_no or f"{prefix}-{fy_year}-{existing_count + 1:03d}"
    payload = {"ticket_no": ticket_no, **{k: v for k, v in data.model_dump().items() if k != "ticket_no"}}
    return _create_record(db, ctx, "tickets", payload, title=data.title, status=data.status)


@router.put("/tickets/{ticket_id}", dependencies=[Depends(require_admin_access)])
def update_ticket(
    ticket_id: str,
    data: SupportTicketCreate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = _find_record(db, ctx, "tickets", ticket_id)
    if not row:
        raise HTTPException(status_code=404, detail="Ticket not found")
    fy_year = get_tenant_active_fy_start_year(db, ctx)
    old_no = (row.payload or {}).get("ticket_no")
    ticket_no = old_no or data.ticket_no or f"TKT-{fy_year}-{uuid.uuid4().hex[:4].upper()}"
    payload = {"ticket_no": ticket_no, **{k: v for k, v in data.model_dump().items() if k != "ticket_no"}}
    return _update_record(db, ctx, "tickets", ticket_id, payload, "Ticket not found", title=data.title, status=data.status)


@router.put("/tickets/{ticket_id}/resolve", dependencies=[Depends(require_admin_access)])
def resolve_ticket(
    ticket_id: str,
    resolution: dict,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = _find_record(db, ctx, "tickets", ticket_id)
    if not row:
        raise HTTPException(status_code=404, detail="Ticket not found")
    payload = dict(row.payload or {})
    payload["status"] = "समाधान भयो (Resolved)"
    payload["resolution_notes"] = resolution.get("notes", "")
    payload["resolved_at_bs"] = resolution.get("resolved_at_bs") or datetime.datetime.now().strftime("%Y-%m-%d")
    return _update_record(db, ctx, "tickets", ticket_id, payload, "Ticket not found", status=payload["status"])


@router.delete("/tickets/{ticket_id}", dependencies=[Depends(require_admin_access)])
def delete_ticket(
    ticket_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    return _delete_record(db, ctx, "tickets", ticket_id)


# ─── Network Devices ─────────────────────────────────────────────────────────


@router.get("/network")
def get_network_devices(
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    result = _list_records(db, ctx, "network_devices")
    if status and status != "all":
        result = [n for n in result if status in str(n.get("status", ""))]
    return result


@router.post("/network", dependencies=[Depends(require_admin_access)])
def create_network_device(
    data: NetworkDeviceCreate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    payload = data.model_dump()
    return _create_record(db, ctx, "network_devices", payload, title=data.device_name, status=data.status)


@router.put("/network/{device_id}", dependencies=[Depends(require_admin_access)])
def update_network_device(
    device_id: str,
    data: NetworkDeviceCreate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    payload = data.model_dump()
    return _update_record(
        db, ctx, "network_devices", device_id, payload, "Device not found", title=data.device_name, status=data.status
    )


@router.delete("/network/{device_id}", dependencies=[Depends(require_admin_access)])
def delete_network_device(
    device_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    return _delete_record(db, ctx, "network_devices", device_id)


# ─── Digital Services ────────────────────────────────────────────────────────


@router.get("/services")
def get_digital_services(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    return _list_records(db, ctx, "digital_services")


@router.post("/services", dependencies=[Depends(require_admin_access)])
def create_digital_service(
    data: DigitalServiceCreate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    payload = data.model_dump()
    return _create_record(db, ctx, "digital_services", payload, title=data.service_name, status=data.status)


@router.put("/services/{service_id}", dependencies=[Depends(require_admin_access)])
def update_digital_service(
    service_id: str,
    data: DigitalServiceCreate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    payload = data.model_dump()
    return _update_record(
        db, ctx, "digital_services", service_id, payload, "Service not found", title=data.service_name, status=data.status
    )


@router.delete("/services/{service_id}", dependencies=[Depends(require_admin_access)])
def delete_digital_service(
    service_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    return _delete_record(db, ctx, "digital_services", service_id)


# ─── Cybersecurity Logs ──────────────────────────────────────────────────────


@router.get("/cyber-logs", dependencies=[Depends(require_admin_access)])
def get_cyber_logs(
    resolved: Optional[bool] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    result = _list_records(db, ctx, "cyber_logs")
    if resolved is not None:
        result = [c for c in result if bool(c.get("resolved")) == resolved]
    return result


@router.post("/cyber-logs", dependencies=[Depends(require_admin_access)])
def create_cyber_log(
    data: CyberLogCreate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    payload = data.model_dump()
    return _create_record(
        db, ctx, "cyber_logs", payload, title=data.log_type, status="resolved" if data.resolved else "open"
    )


@router.put("/cyber-logs/{log_id}", dependencies=[Depends(require_admin_access)])
def update_cyber_log(
    log_id: str,
    data: CyberLogCreate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    payload = data.model_dump()
    return _update_record(
        db,
        ctx,
        "cyber_logs",
        log_id,
        payload,
        "Log not found",
        title=data.log_type,
        status="resolved" if data.resolved else "open",
    )


@router.put("/cyber-logs/{log_id}/resolve", dependencies=[Depends(require_admin_access)])
def resolve_cyber_incident(
    log_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    row = _find_record(db, ctx, "cyber_logs", log_id)
    if not row:
        raise HTTPException(status_code=404, detail="Log not found")
    payload = dict(row.payload or {})
    payload["resolved"] = True
    return _update_record(db, ctx, "cyber_logs", log_id, payload, "Log not found", status="resolved")


@router.delete("/cyber-logs/{log_id}", dependencies=[Depends(require_admin_access)])
def delete_cyber_log(
    log_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    return _delete_record(db, ctx, "cyber_logs", log_id)


# ─── IT Budget ───────────────────────────────────────────────────────────────


@router.get("/budget")
def get_it_budget(
    fiscal_year: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    result = _list_records(db, ctx, "budget_items")
    if fiscal_year:
        result = [b for b in result if b.get("fiscal_year") == fiscal_year]
    return result


@router.post("/budget", dependencies=[Depends(require_admin_access)])
def create_budget_item(
    data: ITBudgetCreate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    fy = data.fiscal_year or get_tenant_active_fiscal_year(db, ctx)
    payload = {**data.model_dump(), "fiscal_year": fy}
    return _create_record(db, ctx, "budget_items", payload, title=data.head, fiscal_year=fy)


@router.put("/budget/{budget_id}", dependencies=[Depends(require_admin_access)])
def update_budget_item(
    budget_id: str,
    data: ITBudgetCreate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    fy = data.fiscal_year or get_tenant_active_fiscal_year(db, ctx)
    payload = {**data.model_dump(), "fiscal_year": fy}
    return _update_record(
        db, ctx, "budget_items", budget_id, payload, "Budget item not found", title=data.head, fiscal_year=fy
    )


@router.delete("/budget/{budget_id}", dependencies=[Depends(require_admin_access)])
def delete_budget_item(
    budget_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    return _delete_record(db, ctx, "budget_items", budget_id)


# ─── IT Officers / Staff ─────────────────────────────────────────────────────


@router.get("/staff")
def get_it_staff(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    return _list_records(db, ctx, "staff")


@router.post("/staff", dependencies=[Depends(require_admin_access)])
def create_it_staff(
    data: ITStaffCreate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    payload = data.model_dump()
    return _create_record(db, ctx, "staff", payload, title=data.name)


@router.put("/staff/{staff_id}", dependencies=[Depends(require_admin_access)])
def update_it_staff(
    staff_id: str,
    data: ITStaffCreate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    payload = data.model_dump()
    return _update_record(db, ctx, "staff", staff_id, payload, "Staff not found", title=data.name)


@router.delete("/staff/{staff_id}", dependencies=[Depends(require_admin_access)])
def delete_it_staff(
    staff_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    return _delete_record(db, ctx, "staff", staff_id)


@router.get("/systems")
def get_it_branch_systems(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    return _list_records(db, ctx, "digital_services")
