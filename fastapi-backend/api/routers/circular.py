from fastapi import APIRouter, Depends, HTTPException, Query, Body, UploadFile, File
from sqlalchemy.orm import Session
from sqlalchemy import desc, func, or_
from typing import List, Optional, Dict, Any
from datetime import datetime
import os
import uuid
import shutil

from core.database import get_db
from core.tenant import TenantContext, get_tenant_context
from core.permissions import require_staff_access
from models.circular import (
    SubordinateUnit,
    OfficialCircular,
    CircularDeliveryReceipt,
    UnitToPalikaLetter,
    CircularSmsDispatchLog,
    CircularChatMessage,
)
from models.ward import Ward
from models.health import HealthFacility
from models.education import School
from models.branch import Branch
from models.user import User
from models.employee import Employee
from models.darta_chalani import Darta, Chalani
from models.notification import EmergencyBroadcast
from api.routers.darta_chalani import to_ne_digit, from_ne_digit

router = APIRouter(
    prefix="/api/v1/circulars",
    tags=["Circulars & Inter-Office Correspondence (परिपत्र तथा चिठ्ठीपत्र)"],
    dependencies=[Depends(require_staff_access)],
)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CIRCULAR_UPLOAD_DIR = os.path.join(BASE_DIR, "uploads", "circulars")
os.makedirs(CIRCULAR_UPLOAD_DIR, exist_ok=True)

_COMM_TABLES_READY = False


def _ensure_comm_tables(db: Session):
    global _COMM_TABLES_READY
    if _COMM_TABLES_READY:
        return
    try:
        bind = db.get_bind()
        CircularSmsDispatchLog.__table__.create(bind=bind, checkfirst=True)
        CircularChatMessage.__table__.create(bind=bind, checkfirst=True)
        _COMM_TABLES_READY = True
    except Exception:
        pass


def _dispatch_sms_batch(
    db: Session,
    tenant_id: str,
    recipients: List[Dict[str, str]],
    message_text: str,
    delivery_mode: str,
    sent_by_name: str,
    circular_id: Optional[str] = None,
    chat_message_id: Optional[str] = None,
) -> Dict[str, Any]:
    """Logs and dispatches SMS notifications via Sparrow/Aakash SMS gateway when configured."""
    from services.sms_gateway import send_nepal_sms

    _ensure_comm_tables(db)
    sent_count = 0
    skipped_no_phone = 0
    seen_phones = set()
    for rec in recipients:
        phone = (rec.get("phone") or "").strip()
        unit_name = (rec.get("unitName") or "").strip()
        rec_name = (rec.get("recipientName") or unit_name or "प्राप्तकर्ता").strip()
        if phone and phone in seen_phones:
            continue
        if phone:
            seen_phones.add(phone)
            gw_res = send_nepal_sms(phone, message_text)
            status = gw_res.get("status", "sent")
            if status in ("sent", "queued"):
                sent_count += 1
            else:
                skipped_no_phone += 1
        else:
            status = "skipped_no_phone"
            skipped_no_phone += 1
        db.add(
            CircularSmsDispatchLog(
                id=str(uuid.uuid4()),
                tenant_id=tenant_id,
                circular_id=circular_id,
                chat_message_id=chat_message_id,
                delivery_mode=delivery_mode,
                unit_name=unit_name,
                recipient_name=rec_name,
                recipient_phone=phone,
                message_text=message_text,
                status=status,
                sent_by_name=sent_by_name,
            )
        )
    return {"smsSentCount": sent_count, "smsSkippedNoPhone": skipped_no_phone}


def _upsert_unit(
    db: Session,
    tenant_id: str,
    unit_type: str,
    unit_code: str,
    name_np: str,
    ward_number: Optional[int],
    head_name: Optional[str],
    phone: Optional[str],
    email: Optional[str],
    source_id: str,
) -> bool:
    existing = db.query(SubordinateUnit).filter(
        SubordinateUnit.tenant_id == tenant_id,
        SubordinateUnit.unit_type == unit_type,
        SubordinateUnit.source_id == source_id,
    ).first()
    if not existing:
        existing = db.query(SubordinateUnit).filter(
            SubordinateUnit.tenant_id == tenant_id,
            SubordinateUnit.unit_code == unit_code,
        ).first()

    if existing:
        existing.name_np = name_np
        existing.ward_number = ward_number
        if head_name:
            existing.head_name = head_name
        if phone:
            existing.phone = phone
        if email:
            existing.email = email
        existing.is_active = True
        db.add(existing)
        return False

    new_unit = SubordinateUnit(
        id=str(uuid.uuid4()),
        tenant_id=tenant_id,
        unit_type=unit_type,
        unit_code=unit_code,
        name_np=name_np,
        ward_number=ward_number,
        head_name=head_name or "",
        phone=phone or "",
        email=email or "",
        source_id=source_id,
        is_active=True,
    )
    db.add(new_unit)
    return True


def sync_subordinate_units_for_tenant(db: Session, ctx: TenantContext) -> Dict[str, int]:
    """Synchronizes Wards, Health Facilities, Schools, and Branches into SubordinateUnit."""
    tenant_id = ctx.effective_tenant_id
    created = 0

    wards = ctx.filter_query(db.query(Ward), Ward).order_by(Ward.ward_number).all()
    for w in wards:
        wno = int(w.ward_number or 0)
        name = w.name if (w.name and "वडा" in w.name) else f"वडा नं. {to_ne_digit(wno)} कार्यालय"
        if "कार्यालय" not in name:
            name = f"{name} — वडा कार्यालय"
        if _upsert_unit(
            db, tenant_id, "ward_office", f"WARD-{wno:02d}",
            name, wno, w.secretary or w.chairperson or w.ward_chair_name,
            w.phone, None, str(w.id)
        ):
            created += 1

    health_facs = ctx.filter_query(db.query(HealthFacility).filter(HealthFacility.deleted_at.is_(None)), HealthFacility).all()
    if health_facs:
        for idx, hf in enumerate(health_facs, 1):
            if _upsert_unit(
                db, tenant_id, "health_post", f"HLTH-{idx:02d}",
                hf.name or f"स्वास्थ्य संस्था {idx}", hf.ward_number,
                hf.chief_name, hf.phone, None, str(hf.id)
            ):
                created += 1
    else:
        # Ensure each Ward has a default Health Post subordinate unit when health_facilities table has no records
        for w in wards:
            wno = int(w.ward_number or 0)
            settlement = (w.main_settlement or "").strip()
            hp_name = f"{settlement} स्वास्थ्य चौकी (वडा नं. {to_ne_digit(wno)})" if settlement else f"वडा नं. {to_ne_digit(wno)} आधारभूत स्वास्थ्य सेवा केन्द्र"
            if _upsert_unit(
                db, tenant_id, "health_post", f"HLTH-{wno:02d}",
                hp_name, wno, "स्वास्थ्य चौकी प्रमुख",
                w.phone, None, f"default-hp-ward-{wno}"
            ):
                created += 1

    schools = ctx.filter_query(db.query(School).filter(School.deleted_at.is_(None)), School).all()
    for idx, sc in enumerate(schools, 1):
        if _upsert_unit(
            db, tenant_id, "school", sc.emis_code or f"SCH-{idx:02d}",
            sc.name or f"विद्यालय {idx}", sc.ward_number,
            sc.principal_name, sc.contact_phone, sc.email, str(sc.id)
        ):
            created += 1

    branches = ctx.filter_query(db.query(Branch), Branch).all()
    for idx, br in enumerate(branches, 1):
        if br.type == "ward":
            continue
        if _upsert_unit(
            db, tenant_id, "branch", br.code or f"BR-{idx:02d}",
            br.name, br.ward_number, br.head_employee_name,
            br.contact_phone, br.email, str(br.id)
        ):
            created += 1

    db.commit()
    total = ctx.filter_query(db.query(SubordinateUnit).filter(SubordinateUnit.is_active.is_(True)), SubordinateUnit).count()
    return {"created": created, "total": total}


def _resolve_target_units(db: Session, ctx: TenantContext, audience: str, target_ids: Optional[List[str]]) -> List[SubordinateUnit]:
    q = ctx.filter_query(db.query(SubordinateUnit).filter(SubordinateUnit.is_active.is_(True)), SubordinateUnit)
    if audience == "all_wards":
        return q.filter(SubordinateUnit.unit_type == "ward_office").order_by(SubordinateUnit.ward_number).all()
    if audience == "all_health_posts":
        return q.filter(SubordinateUnit.unit_type == "health_post").order_by(SubordinateUnit.ward_number).all()
    if audience == "all_schools":
        return q.filter(SubordinateUnit.unit_type == "school").order_by(SubordinateUnit.ward_number).all()
    if audience == "custom" and target_ids:
        return q.filter(SubordinateUnit.id.in_(target_ids)).all()
    return q.order_by(SubordinateUnit.unit_type, SubordinateUnit.ward_number).all()


@router.get("/units")
def get_subordinate_units(
    unitType: Optional[str] = Query(None),
    wardNo: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    q = ctx.filter_query(db.query(SubordinateUnit).filter(SubordinateUnit.is_active.is_(True)), SubordinateUnit)
    if q.count() == 0:
        sync_subordinate_units_for_tenant(db, ctx)
        q = ctx.filter_query(db.query(SubordinateUnit).filter(SubordinateUnit.is_active.is_(True)), SubordinateUnit)

    if unitType and unitType != "all":
        q = q.filter(SubordinateUnit.unit_type == unitType)
    if wardNo is not None:
        q = q.filter(SubordinateUnit.ward_number == wardNo)

    units = q.order_by(SubordinateUnit.unit_type, SubordinateUnit.ward_number, SubordinateUnit.name_np).all()
    return [u.to_dict() for u in units]


@router.post("/units/sync")
def sync_units(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    res = sync_subordinate_units_for_tenant(db, ctx)
    return {"status": "ok", **res}


@router.post("/units")
def create_subordinate_unit(
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    unit = SubordinateUnit(
        id=str(uuid.uuid4()),
        tenant_id=ctx.effective_tenant_id,
        unit_type=payload.get("unitType") or "service_center",
        unit_code=payload.get("unitCode") or f"UNIT-{uuid.uuid4().hex[:4].upper()}",
        name_np=payload.get("nameNp") or "सेवा केन्द्र",
        ward_number=int(payload["wardNumber"]) if payload.get("wardNumber") not in (None, "") else None,
        head_name=payload.get("headName") or "",
        phone=payload.get("phone") or "",
        email=payload.get("email") or "",
        is_active=True,
    )
    db.add(unit)
    db.commit()
    db.refresh(unit)
    return unit.to_dict()


@router.post("/upload")
async def upload_circular_attachment(file: UploadFile = File(...)):
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in {".pdf", ".png", ".jpg", ".jpeg", ".webp", ".doc", ".docx", ".xlsx"}:
        raise HTTPException(status_code=400, detail="Unsupported file format")
    fname = f"{uuid.uuid4()}{ext}"
    dest = os.path.join(CIRCULAR_UPLOAD_DIR, fname)
    with open(dest, "wb") as out:
        shutil.copyfileobj(file.file, out)
    return {"url": f"/uploads/circulars/{fname}", "filename": file.filename}


def _build_employee_lookup(db: Session, ctx: TenantContext) -> Dict[str, Employee]:
    """Builds a lookup of Employee records keyed by user_id and lowercased email."""
    emps = ctx.filter_query(db.query(Employee), Employee).all()
    lookup: Dict[str, Employee] = {}
    for emp in emps:
        if emp.user_id:
            lookup[f"uid:{emp.user_id}"] = emp
        if emp.email:
            lookup[f"email:{emp.email.strip().lower()}"] = emp
    return lookup


def _find_receipt_for_action(
    db: Session,
    ctx: TenantContext,
    circular_id: str,
    payload: Dict[str, Any],
) -> CircularDeliveryReceipt:
    """Resolves a CircularDeliveryReceipt by receiptId, unitId, wardNumber, or current user."""
    q = ctx.filter_query(
        db.query(CircularDeliveryReceipt).filter(CircularDeliveryReceipt.circular_id == circular_id),
        CircularDeliveryReceipt,
    )
    receipt = None
    receipt_id = payload.get("receiptId")
    unit_id = payload.get("unitId")
    ward_no = payload.get("wardNumber")

    if receipt_id:
        receipt = q.filter(CircularDeliveryReceipt.id == receipt_id).first()
    elif unit_id:
        receipt = q.filter(CircularDeliveryReceipt.unit_id == unit_id).first()
    elif ward_no is not None:
        receipt = q.filter(CircularDeliveryReceipt.ward_number == int(ward_no)).first()
    elif ctx.current_user:
        uid = str(ctx.current_user.id)
        uemail = (ctx.current_user.email or "").strip().lower()
        receipt = q.filter(CircularDeliveryReceipt.recipient_user_id == uid).first()
        if not receipt and uemail:
            receipt = q.filter(func.lower(CircularDeliveryReceipt.recipient_email) == uemail).first()
        if not receipt and ctx.current_user.ward_number is not None:
            receipt = q.filter(CircularDeliveryReceipt.ward_number == int(ctx.current_user.ward_number)).first()

    if not receipt and not (receipt_id or unit_id or ward_no is not None):
        receipt = q.first()

    if not receipt:
        raise HTTPException(status_code=404, detail="सम्बन्धित एकाइ वा प्रयोगकर्ताको प्राप्ति अभिलेख फेला परेन।")
    return receipt


@router.get("/recipients")
def list_individual_recipients(
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Lists active municipal users/staff within the tenant for individual circular targeting."""
    users = (
        ctx.filter_query(
            db.query(User).filter(User.is_active.is_(True), User.deleted_at.is_(None)),
            User,
        )
        .order_by(User.full_name)
        .all()
    )
    emp_lookup = _build_employee_lookup(db, ctx)
    results = []
    q_lower = (search or "").strip().lower()

    for u in users:
        role_val = u.role.value if hasattr(u.role, "value") else str(u.role or "")
        if role_val.lower() in ("public", "citizen", "public_user"):
            continue
        emp = emp_lookup.get(f"uid:{u.id}") or (emp_lookup.get(f"email:{(u.email or '').strip().lower()}") if u.email else None)
        designation = (emp.designation if emp and emp.designation else "") or role_val
        department = (emp.department if emp and emp.department else "") or (f"वडा नं. {to_ne_digit(u.ward_number)}" if u.ward_number else "पालिका केन्द्र")
        item = {
            "id": str(u.id),
            "userId": str(u.id),
            "fullName": u.full_name or u.email or "प्रयोगकर्ता",
            "email": u.email or "",
            "phone": (emp.contact_phone if emp and emp.contact_phone else "") or (u.phone or ""),
            "role": role_val,
            "wardNumber": u.ward_number,
            "designation": designation,
            "department": department,
        }
        if q_lower:
            haystack = f"{item['fullName']} {item['email']} {item['designation']} {item['department']}".lower()
            if q_lower not in haystack:
                continue
        results.append(item)

    return results


@router.get("/my-inbox")
def get_my_individual_inbox(
    filterMode: str = Query("all"),  # all | unread | direct | starred | archived
    fiscalYear: Optional[str] = Query(None),
    userId: Optional[str] = Query(None),
    wardNo: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Returns the authenticated user's personal circular inbox (direct + assigned unit circulars)."""
    eff_tenant = ctx.effective_tenant_id
    user = ctx.current_user
    uid = str(user.id) if user else (userId or "")
    uemail = (user.email or "").strip().lower() if user else ""
    uward = user.ward_number if (user and user.ward_number is not None) else wardNo
    role_val = user.role.value if (user and hasattr(user.role, "value")) else (str(user.role) if user else "")

    linked_unit_ids: List[str] = []
    if uid or uward is not None:
        unit_q = ctx.filter_query(db.query(SubordinateUnit).filter(SubordinateUnit.is_active.is_(True)), SubordinateUnit)
        unit_conds = []
        if uid:
            unit_conds.append(SubordinateUnit.head_user_id == uid)
        if uward is not None:
            unit_conds.append(SubordinateUnit.ward_number == int(uward))
        if unit_conds:
            linked_unit_ids = [u.id for u in unit_q.filter(or_(*unit_conds)).all()]

    receipt_q = ctx.filter_query(db.query(CircularDeliveryReceipt), CircularDeliveryReceipt)
    match_conds = []
    if uid:
        match_conds.append(CircularDeliveryReceipt.recipient_user_id == uid)
    if uemail:
        match_conds.append(func.lower(CircularDeliveryReceipt.recipient_email) == uemail)
    if linked_unit_ids:
        match_conds.append(CircularDeliveryReceipt.unit_id.in_(linked_unit_ids))
    if uward is not None:
        match_conds.append(CircularDeliveryReceipt.ward_number == int(uward))

    matched_receipts: List[CircularDeliveryReceipt] = receipt_q.filter(or_(*match_conds)).all() if match_conds else []

    # Deduplicate by circular_id, preferring direct personal receipts over unit-inherited ones
    best_by_cid: Dict[str, tuple[CircularDeliveryReceipt, bool]] = {}
    for r in matched_receipts:
        is_direct = bool(
            (uid and r.recipient_user_id == uid)
            or (uemail and (r.recipient_email or "").strip().lower() == uemail)
            or r.unit_type == "individual"
        )
        prev = best_by_cid.get(r.circular_id)
        if prev is None or (is_direct and not prev[1]):
            best_by_cid[r.circular_id] = (r, is_direct)

    if not best_by_cid:
        return {
            "user": {
                "id": uid,
                "fullName": user.full_name if user else "प्रयोगकर्ता",
                "email": user.email if user else "",
                "role": role_val,
                "wardNumber": uward,
            },
            "summary": {
                "total": 0,
                "unreadCount": 0,
                "directCount": 0,
                "starredCount": 0,
                "archivedCount": 0,
            },
            "items": [],
        }

    circ_q = ctx.filter_query(
        db.query(OfficialCircular).filter(OfficialCircular.id.in_(list(best_by_cid.keys()))),
        OfficialCircular,
    )
    if fiscalYear and fiscalYear != "all":
        circ_q = circ_q.filter(OfficialCircular.fiscal_year == fiscalYear)

    circulars = circ_q.order_by(desc(OfficialCircular.created_at)).all()

    unread_count = 0
    direct_count = 0
    starred_count = 0
    archived_count = 0
    items = []

    for c in circulars:
        rec, is_direct = best_by_cid[c.id]
        is_archived = bool(rec.is_archived)
        is_starred = bool(rec.is_starred)
        is_unread = rec.delivery_status == "sent"

        if is_archived:
            archived_count += 1
        else:
            if is_unread:
                unread_count += 1
            if is_direct:
                direct_count += 1
            if is_starred:
                starred_count += 1

        if filterMode == "archived":
            if not is_archived:
                continue
        else:
            if is_archived:
                continue
            if filterMode == "unread" and not is_unread:
                continue
            if filterMode == "direct" and not is_direct:
                continue
            if filterMode == "starred" and not is_starred:
                continue

        entry = c.to_dict()
        entry["receipt"] = rec.to_dict()
        entry["isDirectPersonal"] = is_direct
        items.append(entry)

    active_total = max(0, len(circulars) - archived_count)
    return {
        "user": {
            "id": uid,
            "fullName": user.full_name if user else "प्रयोगकर्ता",
            "email": user.email if user else "",
            "role": role_val,
            "wardNumber": uward,
        },
        "summary": {
            "total": active_total,
            "unreadCount": unread_count,
            "directCount": direct_count,
            "starredCount": starred_count,
            "archivedCount": archived_count,
        },
        "items": items,
    }


@router.get("")
@router.get("/")
def list_circulars(
    fiscalYear: Optional[str] = Query(None),
    type: Optional[str] = Query(None),
    targetUnit: Optional[str] = Query(None),
    wardNo: Optional[int] = Query(None),
    status: Optional[str] = Query(None),
    unreadOnly: bool = Query(False),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    q = ctx.filter_query(db.query(OfficialCircular), OfficialCircular)
    if fiscalYear and fiscalYear != "all":
        q = q.filter(OfficialCircular.fiscal_year == fiscalYear)
    if type and type != "all":
        q = q.filter(OfficialCircular.circular_type == type)
    if status and status != "all":
        q = q.filter(OfficialCircular.status == status)

    circulars = q.order_by(desc(OfficialCircular.created_at)).all()
    if not circulars:
        return []

    c_ids = [c.id for c in circulars]
    receipts = db.query(CircularDeliveryReceipt).filter(CircularDeliveryReceipt.circular_id.in_(c_ids)).all()
    receipts_by_cid: Dict[str, List[CircularDeliveryReceipt]] = {}
    for r in receipts:
        receipts_by_cid.setdefault(r.circular_id, []).append(r)

    results = []
    for c in circulars:
        c_recs = receipts_by_cid.get(c.id, [])
        matched_receipt = None
        if targetUnit and targetUnit != "all":
            matched_receipt = next((r for r in c_recs if r.unit_id == targetUnit), None)
            if not matched_receipt:
                continue
        elif wardNo is not None:
            matched_receipt = next((r for r in c_recs if r.ward_number == wardNo), None)
            if not matched_receipt:
                continue

        if unreadOnly and matched_receipt and matched_receipt.delivery_status != "sent":
            continue
        if unreadOnly and not matched_receipt:
            has_unread = any(r.delivery_status == "sent" for r in c_recs)
            if not has_unread:
                continue

        total = len(c_recs)
        read_cnt = sum(1 for r in c_recs if r.delivery_status in ("read", "acknowledged", "replied"))
        ack_cnt = sum(1 for r in c_recs if r.delivery_status in ("acknowledged", "replied"))
        reply_cnt = sum(1 for r in c_recs if r.delivery_status == "replied")

        item = c.to_dict()
        item["stats"] = {
            "totalTargeted": total,
            "readCount": read_cnt,
            "acknowledgedCount": ack_cnt,
            "repliedCount": reply_cnt,
            "pendingCount": max(0, total - read_cnt),
        }
        if matched_receipt:
            item["myReceipt"] = matched_receipt.to_dict()
        results.append(item)

    return results


@router.post("")
@router.post("/")
def create_circular(
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    eff_tenant = ctx.effective_tenant_id
    fy = payload.get("fiscalYear") or "२०८३/०८४"
    circular_type = payload.get("circularType") or "circular"
    priority = payload.get("priority") or "normal"
    audience = payload.get("targetAudience") or "all_units"
    target_ids = payload.get("targetUnitIds") or []
    target_user_ids = [str(x) for x in (payload.get("targetUserIds") or []) if x]
    delivery_mode = (payload.get("deliveryMode") or "circular_only").strip()  # circular_only | sms_only | both
    custom_sms_text = (payload.get("smsMessage") or "").strip()
    subject = (payload.get("subject") or "").strip()
    if delivery_mode == "sms_only":
        if not custom_sms_text and not subject:
            raise HTTPException(status_code=400, detail="SMS सन्देश वा विषय अनिवार्य छ।")
    elif not subject:
        raise HTTPException(status_code=400, detail="परिपत्रको विषय अनिवार्य छ।")
    if audience == "individual" and not target_user_ids:
        raise HTTPException(status_code=400, detail="व्यक्तिगत छनोटका लागि कम्तीमा एक जना कर्मचारी वा पदाधिकारी छान्नुहोस्।")

    # Ensure subordinate units exist before targeting
    if ctx.filter_query(db.query(SubordinateUnit), SubordinateUnit).count() == 0:
        sync_subordinate_units_for_tenant(db, ctx)

    issued_bs = payload.get("issuedDateBs") or "२०८३/०८/१६"
    issued_ad = payload.get("issuedDateAd") or datetime.utcnow().strftime("%Y-%m-%d")
    sender_branch = payload.get("senderBranch") or "सामान्य प्रशासन शाखा"
    issued_by = payload.get("issuedByName") or (ctx.current_user.full_name if ctx.current_user else "प्रमुख प्रशासकीय अधिकृत")

    # Handle SMS-only quick dispatch without creating a formal circular
    if delivery_mode == "sms_only":
        targeted_units = [] if audience == "individual" else _resolve_target_units(db, ctx, audience, target_ids)
        targeted_users: List[User] = []
        if target_user_ids:
            targeted_users = ctx.filter_query(
                db.query(User).filter(User.id.in_(target_user_ids), User.deleted_at.is_(None)),
                User,
            ).all()
        sms_targets: List[Dict[str, str]] = []
        for u in targeted_units:
            sms_targets.append({
                "unitName": u.name_np,
                "recipientName": u.head_name or u.name_np,
                "phone": u.phone or "",
            })
        for usr in targeted_users:
            sms_targets.append({
                "unitName": getattr(usr, "department", None) or getattr(usr, "role", "") or "कर्मचारी",
                "recipientName": usr.full_name or usr.email or "",
                "phone": getattr(usr, "phone", None) or "",
            })
        final_sms = custom_sms_text or f"पालिका सूचना ({sender_branch}): {subject}"
        sms_res = _dispatch_sms_batch(
            db=db,
            tenant_id=eff_tenant,
            recipients=sms_targets,
            message_text=final_sms,
            delivery_mode="sms_only",
            sent_by_name=issued_by,
        )
        db.add(
            EmergencyBroadcast(
                id=f"sms-{uuid.uuid4().hex[:8]}",
                title=f"पालिका SMS सूचना ({sender_branch})",
                message=final_sms,
                hazard_type="circular_sms",
                severity="high" if priority == "urgent" else "medium",
                target_ward="all",
                channels=["sms"],
                recipients_count=sms_res["smsSentCount"],
                status="delivered",
                timestamp_bs=issued_bs,
            )
        )
        db.commit()
        return {
            "deliveryMode": "sms_only",
            "subject": subject or final_sms[:60],
            "smsMessage": final_sms,
            "totalTargeted": len(sms_targets),
            "smsSentCount": sms_res["smsSentCount"],
            "smsSkippedNoPhone": sms_res["smsSkippedNoPhone"],
            "smsNotified": True,
            "message": f"{sms_res['smsSentCount']} वटा मोबाइल नम्बरमा SMS पठाइयो (फोन नभएको: {sms_res['smsSkippedNoPhone']})।",
        }

    # Allocate sequential Nepali Chalani number integrated with Darta-Chalani ledger
    existing_chalanis = ctx.filter_query(db.query(Chalani).filter(Chalani.fiscal_year == fy), Chalani).all()
    max_num = max([from_ne_digit(x.dispatch_no) for x in existing_chalanis] + [0])
    chalani_no = to_ne_digit(max_num + 1)

    existing_circs = ctx.filter_query(db.query(OfficialCircular).filter(OfficialCircular.fiscal_year == fy), OfficialCircular).all()
    circ_seq = len(existing_circs) + 1
    circular_no = f"परिपत्र-{fy.replace('/', '-')}-{to_ne_digit(circ_seq)}"
    qr_token = f"MDT-CIR-{fy.replace('/', '-')}-{chalani_no}-{uuid.uuid4().hex[:6].upper()}"

    circ = OfficialCircular(
        id=str(uuid.uuid4()),
        tenant_id=eff_tenant,
        circular_no=circular_no,
        chalani_no=chalani_no,
        fiscal_year=fy,
        issued_date_bs=issued_bs,
        issued_date_ad=issued_ad,
        circular_type=circular_type,
        priority=priority,
        subject=subject,
        body_html=payload.get("bodyHtml") or "",
        attachment_url=payload.get("attachmentUrl") or "",
        target_audience=audience,
        target_unit_ids=target_ids,
        target_user_ids=target_user_ids,
        sender_branch=sender_branch,
        issued_by_user_id=str(ctx.current_user.id) if ctx.current_user else None,
        issued_by_name=issued_by,
        reply_required=bool(payload.get("replyRequired", False)),
        reply_deadline_bs=payload.get("replyDeadlineBs") or "",
        qr_token=qr_token,
        status=payload.get("status") or "published",
    )
    db.add(circ)

    # Record in Chalani ledger automatically
    audience_labels = {
        "all_units": "सबै वडा कार्यालय, स्वास्थ्य चौकी, विद्यालय तथा शाखाहरू",
        "all_wards": "सबै वडा कार्यालयहरू",
        "all_health_posts": "सबै स्वास्थ्य चौकी तथा स्वास्थ्य संस्थाहरू",
        "all_schools": "सबै सामुदायिक विद्यालयहरू",
        "custom": "तोकिएका अधीनस्थ एकाइहरू",
        "individual": "तोकिएका व्यक्तिगत कर्मचारी तथा पदाधिकारीहरू",
    }
    targeted_units = [] if audience == "individual" else _resolve_target_units(db, ctx, audience, target_ids)
    targeted_users: List[User] = []
    if target_user_ids:
        targeted_users = (
            ctx.filter_query(db.query(User).filter(User.id.in_(target_user_ids), User.deleted_at.is_(None)), User).all()
        )
    receiver_label = audience_labels.get(audience, "मातहतका निकायहरू")
    if audience != "individual" and targeted_users:
        receiver_label = f"{receiver_label} (+{to_ne_digit(len(targeted_users))} व्यक्तिगत)"

    db_chalani = Chalani(
        id=str(uuid.uuid4()),
        tenant_id=eff_tenant,
        dispatch_no=str(chalani_no),
        fiscal_year=fy,
        dispatch_date=issued_bs,
        dispatch_date_ad=issued_ad,
        letter_ref_no=circular_no,
        receiver_name=receiver_label,
        subject=subject,
        department=sender_branch,
        signed_by=issued_by,
        classification="अति जरुरी" if priority == "urgent" else "परिपत्र",
        priority="अति जरुरी" if priority == "urgent" else "साधारण",
        verification_code=qr_token,
        letter_body=payload.get("bodyHtml") or "",
        delivery_method="डिजिटल परिपत्र पोर्टल",
        status="चलानी भएको",
        source_module="circulars",
        source_record_id=circ.id,
        source_title=subject,
        letter_type=circular_type,
    )
    db.add(db_chalani)

    # Create CircularDeliveryReceipt rows for targeted subordinate units and individual users
    emp_lookup = _build_employee_lookup(db, ctx) if targeted_users else {}
    for unit in targeted_units:
        receipt = CircularDeliveryReceipt(
            id=str(uuid.uuid4()),
            tenant_id=eff_tenant,
            circular_id=circ.id,
            unit_id=unit.id,
            unit_name=unit.name_np,
            unit_type=unit.unit_type,
            ward_number=unit.ward_number,
            recipient_user_id=unit.head_user_id or None,
            recipient_email=unit.email or None,
            delivery_status="sent",
        )
        db.add(receipt)

    for u in targeted_users:
        emp = emp_lookup.get(f"uid:{u.id}") or (emp_lookup.get(f"email:{(u.email or '').strip().lower()}") if u.email else None)
        desig = emp.designation if emp and emp.designation else (u.role.value if hasattr(u.role, "value") else str(u.role or ""))
        disp_name = f"{u.full_name or u.email}" + (f" ({desig})" if desig else "")
        receipt = CircularDeliveryReceipt(
            id=str(uuid.uuid4()),
            tenant_id=eff_tenant,
            circular_id=circ.id,
            unit_id=f"user:{u.id}",
            unit_name=disp_name,
            unit_type="individual",
            ward_number=u.ward_number,
            recipient_user_id=str(u.id),
            recipient_email=u.email or "",
            delivery_status="sent",
        )
        db.add(receipt)

    total_targeted = len(targeted_units) + len(targeted_users)

    # Trigger notification log for urgent directives OR when deliveryMode == 'both'
    sms_dispatched = False
    sms_sent_count = 0
    sms_skipped_no_phone = 0
    if delivery_mode == "both" or priority == "urgent" or circular_type == "urgent_directive":
        sms_targets: List[Dict[str, str]] = []
        for u in targeted_units:
            sms_targets.append({
                "unitName": u.name_np,
                "recipientName": u.head_name or u.name_np,
                "phone": u.phone or "",
            })
        for usr in targeted_users:
            sms_targets.append({
                "unitName": getattr(usr, "department", None) or getattr(usr, "role", "") or "कर्मचारी",
                "recipientName": usr.full_name or usr.email or "",
                "phone": getattr(usr, "phone", None) or "",
            })
        final_sms = custom_sms_text or f"पालिका परिपत्र (च.नं. {chalani_no}): {subject}। कृपया पोर्टलमा तुरुन्त हेर्नुहोला।"
        sms_res = _dispatch_sms_batch(
            db=db,
            tenant_id=eff_tenant,
            recipients=sms_targets,
            message_text=final_sms,
            delivery_mode="circular_and_sms",
            sent_by_name=issued_by,
            circular_id=circ.id,
        )
        sms_sent_count = sms_res["smsSentCount"]
        sms_skipped_no_phone = sms_res["smsSkippedNoPhone"]
        broadcast = EmergencyBroadcast(
            id=f"cir-{uuid.uuid4().hex[:8]}",
            title=f"परिपत्र अलर्ट (च.नं. {chalani_no}): {subject}",
            message=final_sms,
            hazard_type="circular_alert",
            severity="high" if priority == "urgent" else "medium",
            target_ward="all",
            channels=["in_app", "sms"],
            recipients_count=sms_sent_count or total_targeted,
            status="delivered",
            timestamp_bs=issued_bs,
        )
        db.add(broadcast)
        sms_dispatched = True

    db.commit()
    db.refresh(circ)
    out = circ.to_dict()
    out["deliveryMode"] = delivery_mode
    out["stats"] = {
        "totalTargeted": total_targeted,
        "readCount": 0,
        "acknowledgedCount": 0,
        "repliedCount": 0,
        "pendingCount": total_targeted,
    }
    out["smsNotified"] = sms_dispatched
    out["smsSentCount"] = sms_sent_count
    out["smsSkippedNoPhone"] = sms_skipped_no_phone
    return out


# ═══════════════════════════════════════════════════════════════════════════
# SMS LOGS, REMINDERS & INTER-UNIT CHAT BOX ENDPOINTS
# ═══════════════════════════════════════════════════════════════════════════

@router.get("/sms-logs")
def get_circular_sms_logs(
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    _ensure_comm_tables(db)
    rows = (
        ctx.filter_query(db.query(CircularSmsDispatchLog), CircularSmsDispatchLog)
        .order_by(desc(CircularSmsDispatchLog.created_at))
        .limit(limit)
        .all()
    )
    return [r.to_dict() for r in rows]


@router.get("/chat/channels")
def get_chat_channels(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Returns broadcast groups + all subordinate units as Chat Box channels."""
    _ensure_comm_tables(db)
    if ctx.filter_query(db.query(SubordinateUnit), SubordinateUnit).count() == 0:
        sync_subordinate_units_for_tenant(db, ctx)

    units = (
        ctx.filter_query(db.query(SubordinateUnit).filter(SubordinateUnit.is_active == True), SubordinateUnit)
        .order_by(SubordinateUnit.unit_type.asc(), SubordinateUnit.ward_number.asc().nullslast(), SubordinateUnit.name_np.asc())
        .all()
    )

    # Fetch recent messages to compute lastMessage & count per channel
    msgs = (
        ctx.filter_query(db.query(CircularChatMessage), CircularChatMessage)
        .order_by(desc(CircularChatMessage.created_at))
        .limit(500)
        .all()
    )
    uid = str(ctx.current_user.id) if ctx.current_user else ""
    stats_by_ch: Dict[str, Dict[str, Any]] = {}
    for m in msgs:
        st = stats_by_ch.setdefault(
            m.channel_id,
            {
                "lastMessage": m.message_text[:70],
                "lastSender": m.sender_name,
                "lastAt": m.created_at.isoformat() if m.created_at else None,
                "messageCount": 0,
                "unreadCount": 0,
            },
        )
        st["messageCount"] += 1
        if uid and uid not in (m.read_by_ids or []) and m.sender_user_id != uid:
            st["unreadCount"] += 1

    ward_cnt = sum(1 for u in units if u.unit_type == "ward_office")
    health_cnt = sum(1 for u in units if u.unit_type == "health_post")
    school_cnt = sum(1 for u in units if u.unit_type == "school")
    branch_cnt = sum(1 for u in units if u.unit_type in ("branch", "service_center"))

    groups = [
        {"channelId": "all_units", "channelType": "broadcast_all", "nameNp": f"सबै सार्वजनिक निकाय ({len(units)})", "unitType": "broadcast", "memberCount": len(units)},
        {"channelId": "all_wards", "channelType": "broadcast_wards", "nameNp": f"सबै वडा कार्यालय ({ward_cnt})", "unitType": "ward_office", "memberCount": ward_cnt},
        {"channelId": "all_health_posts", "channelType": "broadcast_health", "nameNp": f"सबै स्वास्थ्य चौकी ({health_cnt})", "unitType": "health_post", "memberCount": health_cnt},
        {"channelId": "all_schools", "channelType": "broadcast_schools", "nameNp": f"सबै विद्यालय ({school_cnt})", "unitType": "school", "memberCount": school_cnt},
        {"channelId": "all_branches", "channelType": "broadcast_branches", "nameNp": f"पालिका शाखा तथा सेवा केन्द्र ({branch_cnt})", "unitType": "branch", "memberCount": branch_cnt},
    ]

    for g in groups:
        st = stats_by_ch.get(g["channelId"], {})
        g.update({
            "lastMessage": st.get("lastMessage", ""),
            "lastSender": st.get("lastSender", ""),
            "lastAt": st.get("lastAt"),
            "messageCount": st.get("messageCount", 0),
            "unreadCount": st.get("unreadCount", 0),
        })

    direct_units = []
    for u in units:
        st = stats_by_ch.get(u.id, {})
        direct_units.append({
            "channelId": u.id,
            "channelType": "direct_unit",
            "nameNp": u.name_np,
            "unitType": u.unit_type,
            "wardNumber": u.ward_number,
            "headName": u.head_name or "",
            "phone": u.phone or "",
            "lastMessage": st.get("lastMessage", ""),
            "lastSender": st.get("lastSender", ""),
            "lastAt": st.get("lastAt"),
            "messageCount": st.get("messageCount", 0),
            "unreadCount": st.get("unreadCount", 0),
        })

    return {"groups": groups, "units": direct_units}


@router.get("/chat/messages")
def get_chat_messages(
    channelId: str = Query("all_units"),
    limit: int = Query(100, ge=1, le=300),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    _ensure_comm_tables(db)
    rows = (
        ctx.filter_query(
            db.query(CircularChatMessage).filter(CircularChatMessage.channel_id == channelId),
            CircularChatMessage,
        )
        .order_by(CircularChatMessage.created_at.asc())
        .limit(limit)
        .all()
    )
    uid = str(ctx.current_user.id) if ctx.current_user else ""
    dirty = False
    if uid:
        for m in rows:
            readers = list(m.read_by_ids or [])
            if uid not in readers:
                readers.append(uid)
                m.read_by_ids = readers
                dirty = True
    if dirty:
        db.commit()
    return [m.to_dict() for m in rows]


@router.post("/chat/messages")
def post_chat_message(
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    _ensure_comm_tables(db)
    eff_tenant = ctx.effective_tenant_id
    channel_id = (payload.get("channelId") or "all_units").strip()
    channel_type = (payload.get("channelType") or "broadcast_all").strip()
    channel_name = (payload.get("channelName") or "सबै सार्वजनिक निकाय").strip()
    message_text = (payload.get("messageText") or "").strip()
    if not message_text:
        raise HTTPException(status_code=400, detail="सन्देश खाली हुन सक्दैन।")

    sender_uid = str(ctx.current_user.id) if ctx.current_user else ""
    sender_name = (payload.get("senderName") or (ctx.current_user.full_name if ctx.current_user else "पालिका प्रशासक")).strip()
    sender_role = str(getattr(ctx.current_user, "role", "") or "")
    also_send_sms = bool(payload.get("alsoSendSms", False))
    is_urgent = bool(payload.get("isUrgent", False))

    msg = CircularChatMessage(
        id=str(uuid.uuid4()),
        tenant_id=eff_tenant,
        channel_type=channel_type,
        channel_id=channel_id,
        channel_name=channel_name,
        sender_user_id=sender_uid,
        sender_name=sender_name,
        sender_role=sender_role,
        sender_unit_name=payload.get("senderUnitName") or "पालिका केन्द्र",
        message_text=message_text,
        attachment_url=payload.get("attachmentUrl") or "",
        attachment_name=payload.get("attachmentName") or "",
        is_urgent=is_urgent,
        also_sent_sms=also_send_sms,
        read_by_ids=[sender_uid] if sender_uid else [],
    )
    db.add(msg)

    sms_sent_count = 0
    if also_send_sms:
        target_units: List[SubordinateUnit] = []
        if channel_type == "direct_unit":
            u = ctx.filter_query(db.query(SubordinateUnit).filter(SubordinateUnit.id == channel_id), SubordinateUnit).first()
            if u:
                target_units = [u]
        else:
            aud_map = {
                "all_units": "all_units",
                "all_wards": "all_wards",
                "all_health_posts": "all_health_posts",
                "all_schools": "all_schools",
                "all_branches": "custom",
            }
            if channel_id == "all_branches":
                target_units = ctx.filter_query(
                    db.query(SubordinateUnit).filter(
                        SubordinateUnit.is_active == True,
                        SubordinateUnit.unit_type.in_(["branch", "service_center"]),
                    ),
                    SubordinateUnit,
                ).all()
            else:
                target_units = _resolve_target_units(db, ctx, aud_map.get(channel_id, "all_units"), [])
        sms_targets = [
            {"unitName": u.name_np, "recipientName": u.head_name or u.name_np, "phone": u.phone or ""}
            for u in target_units
        ]
        sms_res = _dispatch_sms_batch(
            db=db,
            tenant_id=eff_tenant,
            recipients=sms_targets,
            message_text=f"पालिका सन्देश ({sender_name}): {message_text[:140]}",
            delivery_mode="chat_sms",
            sent_by_name=sender_name,
            chat_message_id=msg.id,
        )
        sms_sent_count = sms_res["smsSentCount"]
        msg.sms_sent_count = sms_sent_count

    db.commit()
    db.refresh(msg)
    return msg.to_dict()


@router.post("/chat/messages/{message_id}/promote-to-circular")
def promote_chat_to_circular(
    message_id: str,
    payload: Dict[str, Any] = Body(default={}),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Converts an important Chat Box message into an official numbered Circular (with Chalani)."""
    _ensure_comm_tables(db)
    msg = ctx.filter_query(
        db.query(CircularChatMessage).filter(CircularChatMessage.id == message_id),
        CircularChatMessage,
    ).first()
    if not msg:
        raise HTTPException(status_code=404, detail="सन्देश फेला परेन।")

    aud = "all_units"
    t_ids: List[str] = []
    if msg.channel_type == "direct_unit":
        aud = "custom"
        t_ids = [msg.channel_id]
    elif msg.channel_id in ("all_wards", "all_health_posts", "all_schools"):
        aud = msg.channel_id

    circ_payload = {
        "fiscalYear": payload.get("fiscalYear") or "२०८३/०८४",
        "circularType": "urgent_directive" if msg.is_urgent else "circular",
        "priority": "urgent" if msg.is_urgent else "normal",
        "targetAudience": aud,
        "targetUnitIds": t_ids,
        "subject": payload.get("subject") or (msg.message_text[:80] + ("..." if len(msg.message_text) > 80 else "")),
        "bodyHtml": f"<p>{msg.message_text}</p>",
        "attachmentUrl": msg.attachment_url or "",
        "senderBranch": msg.sender_unit_name or "सामान्य प्रशासन शाखा",
        "deliveryMode": "both" if msg.also_sent_sms else "circular_only",
    }
    created = create_circular(payload=circ_payload, db=db, ctx=ctx)
    msg.converted_circular_id = created.get("id")
    db.commit()
    return {"circular": created, "chatMessage": msg.to_dict()}


@router.post("/{circular_id}/remind-sms")
def send_unread_sms_reminder(
    circular_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Sends 1-click SMS reminders to all units/recipients who have not read this circular yet."""
    _ensure_comm_tables(db)
    circ = ctx.filter_query(
        db.query(OfficialCircular).filter(OfficialCircular.id == circular_id),
        OfficialCircular,
    ).first()
    if not circ:
        raise HTTPException(status_code=404, detail="परिपत्र फेला परेन।")

    unread_receipts = ctx.filter_query(
        db.query(CircularDeliveryReceipt).filter(
            CircularDeliveryReceipt.circular_id == circular_id,
            CircularDeliveryReceipt.delivery_status == "sent",
        ),
        CircularDeliveryReceipt,
    ).all()
    if not unread_receipts:
        return {"remindedCount": 0, "skippedNoPhone": 0, "message": "सबै प्राप्तकर्ताले यो परिपत्र पढिसक्नुभएको छ।"}

    unit_ids = [r.unit_id for r in unread_receipts if r.unit_id]
    units_map = {}
    if unit_ids:
        for u in ctx.filter_query(db.query(SubordinateUnit).filter(SubordinateUnit.id.in_(unit_ids)), SubordinateUnit).all():
            units_map[u.id] = u

    sms_targets: List[Dict[str, str]] = []
    for r in unread_receipts:
        u = units_map.get(r.unit_id) if r.unit_id else None
        sms_targets.append({
            "unitName": r.unit_name,
            "recipientName": (u.head_name if u else "") or r.unit_name,
            "phone": (u.phone if u else "") or "",
        })

    sender_name = ctx.current_user.full_name if ctx.current_user else "पालिका प्रशासक"
    msg_txt = f"स्मरणार्थ (च.नं. {circ.chalani_no}): '{circ.subject}' परिपत्र अझै पढिएको छैन। कृपया पोर्टलमा तुरुन्त हेर्नुहोला।"
    res = _dispatch_sms_batch(
        db=db,
        tenant_id=ctx.effective_tenant_id,
        recipients=sms_targets,
        message_text=msg_txt,
        delivery_mode="reminder",
        sent_by_name=sender_name,
        circular_id=circ.id,
    )
    db.commit()
    return {
        "remindedCount": res["smsSentCount"],
        "skippedNoPhone": res["smsSkippedNoPhone"],
        "totalUnread": len(unread_receipts),
        "message": f"{res['smsSentCount']} वटा निकायमा स्मरणार्थ SMS पठाइयो (फोन नभएको: {res['smsSkippedNoPhone']})।",
    }


@router.get("/{circular_id}/compliance")
def get_circular_compliance(
    circular_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    circ = ctx.filter_query(
        db.query(OfficialCircular).filter(OfficialCircular.id == circular_id),
        OfficialCircular,
    ).first()
    if not circ:
        raise HTTPException(status_code=404, detail="परिपत्र फेला परेन।")

    receipts = db.query(CircularDeliveryReceipt).filter(
        CircularDeliveryReceipt.circular_id == circular_id
    ).order_by(CircularDeliveryReceipt.unit_type, CircularDeliveryReceipt.ward_number, CircularDeliveryReceipt.unit_name).all()

    total = len(receipts)
    read_cnt = sum(1 for r in receipts if r.delivery_status in ("read", "acknowledged", "replied"))
    ack_cnt = sum(1 for r in receipts if r.delivery_status in ("acknowledged", "replied"))
    reply_cnt = sum(1 for r in receipts if r.delivery_status == "replied")

    return {
        "circular": circ.to_dict(),
        "summary": {
            "totalTargeted": total,
            "readCount": read_cnt,
            "acknowledgedCount": ack_cnt,
            "repliedCount": reply_cnt,
            "pendingCount": max(0, total - read_cnt),
            "compliancePercent": round((read_cnt / total) * 100, 1) if total > 0 else 0,
        },
        "receipts": [r.to_dict() for r in receipts],
    }


@router.post("/{circular_id}/mark-read")
def mark_circular_read(
    circular_id: str,
    payload: Dict[str, Any] = Body(default={}),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    circ = ctx.filter_query(
        db.query(OfficialCircular).filter(OfficialCircular.id == circular_id),
        OfficialCircular,
    ).first()
    if not circ:
        raise HTTPException(status_code=404, detail="परिपत्र फेला परेन।")

    reader_name = payload.get("readByName") or (ctx.current_user.full_name if ctx.current_user else "एकाइ प्रमुख")
    acknowledge = bool(payload.get("acknowledge", False))

    receipt = _find_receipt_for_action(db, ctx, circular_id, payload)

    now = datetime.utcnow()
    if not receipt.read_at:
        receipt.read_at = now
    receipt.read_by_name = reader_name
    if acknowledge:
        if receipt.delivery_status != "replied":
            receipt.delivery_status = "acknowledged"
        receipt.acknowledged_at = receipt.acknowledged_at or now
    elif receipt.delivery_status == "sent":
        receipt.delivery_status = "read"

    db.add(receipt)
    db.commit()
    db.refresh(receipt)
    return receipt.to_dict()


@router.post("/{circular_id}/reply")
def reply_to_circular(
    circular_id: str,
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    circ = ctx.filter_query(
        db.query(OfficialCircular).filter(OfficialCircular.id == circular_id),
        OfficialCircular,
    ).first()
    if not circ:
        raise HTTPException(status_code=404, detail="परिपत्र फेला परेन।")

    receipt = _find_receipt_for_action(db, ctx, circular_id, payload)

    now = datetime.utcnow()
    replied_by = payload.get("repliedByName") or (ctx.current_user.full_name if ctx.current_user else receipt.unit_name)
    receipt.read_at = receipt.read_at or now
    receipt.acknowledged_at = receipt.acknowledged_at or now
    receipt.replied_at = now
    receipt.replied_by_name = replied_by
    receipt.reply_text = payload.get("replyText") or ""
    receipt.reply_attachment_url = payload.get("replyAttachmentUrl") or ""
    receipt.reply_chalani_no = payload.get("replyChalaniNo") or f"जवाफ-{to_ne_digit(int(now.strftime('%m%d')))}"
    receipt.delivery_status = "replied"
    db.add(receipt)

    # Also auto-register reply into Palika Darta ledger
    existing_darta = ctx.filter_query(db.query(Darta).filter(Darta.fiscal_year == circ.fiscal_year), Darta).all()
    next_darta = to_ne_digit(max([from_ne_digit(x.registration_no) for x in existing_darta] + [0]) + 1)
    db.add(Darta(
        id=str(uuid.uuid4()),
        tenant_id=ctx.effective_tenant_id,
        registration_no=next_darta,
        fiscal_year=circ.fiscal_year,
        registered_date=circ.issued_date_bs or "२०८३/०८/१६",
        sender_chalani_no=receipt.reply_chalani_no,
        sender_name=receipt.unit_name,
        subject=f"परिपत्र च.नं. {circ.chalani_no} को कार्यान्वयन/जवाफ: {circ.subject}",
        department=circ.sender_branch,
        assigned_branch=circ.sender_branch,
        status="दर्ता भएको",
        delivery_method="डिजिटल परिपत्र जवाफ",
        attachment_url=receipt.reply_attachment_url or None,
    ))

    db.commit()
    db.refresh(receipt)
    return receipt.to_dict()


@router.post("/{circular_id}/receipt-flags")
def update_receipt_flags(
    circular_id: str,
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Toggles individual inbox flags (isStarred, isArchived) on a receipt."""
    circ = ctx.filter_query(
        db.query(OfficialCircular).filter(OfficialCircular.id == circular_id),
        OfficialCircular,
    ).first()
    if not circ:
        raise HTTPException(status_code=404, detail="परिपत्र फेला परेन।")

    receipt = _find_receipt_for_action(db, ctx, circular_id, payload)
    if "isStarred" in payload:
        receipt.is_starred = bool(payload["isStarred"])
    if "isArchived" in payload:
        receipt.is_archived = bool(payload["isArchived"])
    db.add(receipt)
    db.commit()
    db.refresh(receipt)
    return receipt.to_dict()


@router.get("/upward-letters")
def list_upward_letters(
    unitId: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    q = ctx.filter_query(db.query(UnitToPalikaLetter), UnitToPalikaLetter)
    if unitId and unitId != "all":
        q = q.filter(UnitToPalikaLetter.unit_id == unitId)
    if status and status != "all":
        q = q.filter(UnitToPalikaLetter.status == status)
    rows = q.order_by(desc(UnitToPalikaLetter.created_at)).all()
    return [r.to_dict() for r in rows]


@router.post("/upward-letter")
def send_upward_letter(
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    eff_tenant = ctx.effective_tenant_id
    subject = (payload.get("subject") or "").strip()
    if not subject:
        raise HTTPException(status_code=400, detail="पत्रको विषय अनिवार्य छ।")

    unit_id = payload.get("unitId")
    unit = None
    if unit_id:
        unit = ctx.filter_query(db.query(SubordinateUnit).filter(SubordinateUnit.id == unit_id), SubordinateUnit).first()

    fy = payload.get("fiscalYear") or "२०८३/०८४"
    sent_bs = payload.get("sentDateBs") or "२०८३/०८/१६"
    unit_name = payload.get("unitName") or (unit.name_np if unit else "वडा कार्यालय / स्वास्थ्य चौकी")
    unit_type = payload.get("unitType") or (unit.unit_type if unit else "ward_office")
    ward_no = payload.get("wardNumber") if payload.get("wardNumber") is not None else (unit.ward_number if unit else None)
    target_branch = payload.get("targetBranch") or "प्रमुख प्रशासकीय अधिकृत / प्रशासन शाखा"
    sent_by = payload.get("sentByName") or (ctx.current_user.full_name if ctx.current_user else "एकाइ प्रमुख")

    # Auto-register in Palika Darta ledger
    existing_darta = ctx.filter_query(db.query(Darta).filter(Darta.fiscal_year == fy), Darta).all()
    darta_no = to_ne_digit(max([from_ne_digit(x.registration_no) for x in existing_darta] + [0]) + 1)

    letter_no = payload.get("letterNo") or f"प.{to_ne_digit(len(existing_darta) + 1)}"

    db_darta = Darta(
        id=str(uuid.uuid4()),
        tenant_id=eff_tenant,
        registration_no=darta_no,
        fiscal_year=fy,
        registered_date=sent_bs,
        sender_chalani_no=letter_no,
        sender_name=unit_name,
        subject=subject,
        department=target_branch,
        assigned_branch=target_branch,
        attachment_url=payload.get("attachmentUrl") or None,
        status="दर्ता भएको",
        delivery_method="अन्तर-निकाय डिजिटल पत्र",
    )
    db.add(db_darta)

    letter = UnitToPalikaLetter(
        id=str(uuid.uuid4()),
        tenant_id=eff_tenant,
        unit_id=unit.id if unit else (unit_id or "general-unit"),
        unit_name=unit_name,
        unit_type=unit_type,
        ward_number=int(ward_no) if ward_no not in (None, "") else None,
        letter_no=letter_no,
        darta_no=darta_no,
        fiscal_year=fy,
        sent_date_bs=sent_bs,
        target_branch=target_branch,
        letter_category=payload.get("letterCategory") or "मासिक प्रतिवेदन",
        subject=subject,
        body_html=payload.get("bodyHtml") or "",
        attachment_url=payload.get("attachmentUrl") or "",
        sent_by_name=sent_by,
        status="registered",
    )
    db.add(letter)
    db.commit()
    db.refresh(letter)
    return letter.to_dict()


@router.patch("/upward-letter/{letter_id}/status")
def update_upward_letter_status(
    letter_id: str,
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    letter = ctx.filter_query(
        db.query(UnitToPalikaLetter).filter(UnitToPalikaLetter.id == letter_id),
        UnitToPalikaLetter,
    ).first()
    if not letter:
        raise HTTPException(status_code=404, detail="पत्र फेला परेन।")
    if payload.get("status"):
        letter.status = payload["status"]
    if "palikaRemarks" in payload:
        letter.palika_remarks = payload["palikaRemarks"]
    db.add(letter)
    db.commit()
    db.refresh(letter)
    return letter.to_dict()
