from fastapi import APIRouter, Depends, HTTPException, Query, Body, UploadFile, File
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional, Dict, Any
from datetime import datetime
import os
import uuid
import shutil

from core.database import get_db
from core.tenant import TenantContext, get_tenant_context
from models.circular import (
    SubordinateUnit,
    OfficialCircular,
    CircularDeliveryReceipt,
    UnitToPalikaLetter,
)
from models.ward import Ward
from models.health import HealthFacility
from models.education import School
from models.branch import Branch
from models.darta_chalani import Darta, Chalani
from models.notification import EmergencyBroadcast
from api.routers.darta_chalani import to_ne_digit, from_ne_digit

router = APIRouter(
    prefix="/api/v1/circulars",
    tags=["Circulars & Inter-Office Correspondence (परिपत्र तथा चिठ्ठीपत्र)"]
)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CIRCULAR_UPLOAD_DIR = os.path.join(BASE_DIR, "uploads", "circulars")
os.makedirs(CIRCULAR_UPLOAD_DIR, exist_ok=True)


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
    subject = (payload.get("subject") or "").strip()
    if not subject:
        raise HTTPException(status_code=400, detail="परिपत्रको विषय अनिवार्य छ।")

    # Ensure subordinate units exist before targeting
    if ctx.filter_query(db.query(SubordinateUnit), SubordinateUnit).count() == 0:
        sync_subordinate_units_for_tenant(db, ctx)

    # Allocate sequential Nepali Chalani number integrated with Darta-Chalani ledger
    existing_chalanis = ctx.filter_query(db.query(Chalani).filter(Chalani.fiscal_year == fy), Chalani).all()
    max_num = max([from_ne_digit(x.dispatch_no) for x in existing_chalanis] + [0])
    chalani_no = to_ne_digit(max_num + 1)

    existing_circs = ctx.filter_query(db.query(OfficialCircular).filter(OfficialCircular.fiscal_year == fy), OfficialCircular).all()
    circ_seq = len(existing_circs) + 1
    circular_no = f"परिपत्र-{fy.replace('/', '-')}-{to_ne_digit(circ_seq)}"
    qr_token = f"MDT-CIR-{fy.replace('/', '-')}-{chalani_no}-{uuid.uuid4().hex[:6].upper()}"

    issued_bs = payload.get("issuedDateBs") or "२०८३/०८/१६"
    issued_ad = payload.get("issuedDateAd") or datetime.utcnow().strftime("%Y-%m-%d")
    sender_branch = payload.get("senderBranch") or "सामान्य प्रशासन शाखा"
    issued_by = payload.get("issuedByName") or (ctx.current_user.full_name if ctx.current_user else "प्रमुख प्रशासकीय अधिकृत")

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
    }
    db_chalani = Chalani(
        id=str(uuid.uuid4()),
        tenant_id=eff_tenant,
        dispatch_no=str(chalani_no),
        fiscal_year=fy,
        dispatch_date=issued_bs,
        dispatch_date_ad=issued_ad,
        letter_ref_no=circular_no,
        receiver_name=audience_labels.get(audience, "मातहतका निकायहरू"),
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

    # Create CircularDeliveryReceipt rows for all targeted subordinate units
    targeted_units = _resolve_target_units(db, ctx, audience, target_ids)
    for unit in targeted_units:
        receipt = CircularDeliveryReceipt(
            id=str(uuid.uuid4()),
            tenant_id=eff_tenant,
            circular_id=circ.id,
            unit_id=unit.id,
            unit_name=unit.name_np,
            unit_type=unit.unit_type,
            ward_number=unit.ward_number,
            delivery_status="sent",
        )
        db.add(receipt)

    # Trigger notification log for urgent directives / circulars
    sms_dispatched = False
    if priority == "urgent" or circular_type == "urgent_directive":
        broadcast = EmergencyBroadcast(
            id=f"cir-{uuid.uuid4().hex[:8]}",
            title=f"अति जरुरी परिपत्र (च.नं. {chalani_no}): {subject}",
            message=f"पालिका केन्द्र ({sender_branch}) बाट परिपत्र नं. {circular_no} जारी गरिएको छ। कृपया डिजिटल पोर्टलमा तुरुन्त हेर्नुहोला।",
            hazard_type="circular_alert",
            severity="high",
            target_ward="all",
            channels=["in_app", "sms"],
            recipients_count=len(targeted_units),
            status="delivered",
            timestamp_bs=issued_bs,
        )
        db.add(broadcast)
        sms_dispatched = True

    db.commit()
    db.refresh(circ)
    out = circ.to_dict()
    out["stats"] = {
        "totalTargeted": len(targeted_units),
        "readCount": 0,
        "acknowledgedCount": 0,
        "repliedCount": 0,
        "pendingCount": len(targeted_units),
    }
    out["smsNotified"] = sms_dispatched
    return out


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

    unit_id = payload.get("unitId")
    ward_no = payload.get("wardNumber")
    reader_name = payload.get("readByName") or (ctx.current_user.full_name if ctx.current_user else "एकाइ प्रमुख")
    acknowledge = bool(payload.get("acknowledge", False))

    q = db.query(CircularDeliveryReceipt).filter(CircularDeliveryReceipt.circular_id == circular_id)
    receipt = None
    if unit_id:
        receipt = q.filter(CircularDeliveryReceipt.unit_id == unit_id).first()
    elif ward_no is not None:
        receipt = q.filter(CircularDeliveryReceipt.ward_number == int(ward_no)).first()
    else:
        receipt = q.first()

    if not receipt:
        raise HTTPException(status_code=404, detail="सम्बन्धित एकाइको प्राप्ति अभिलेख फेला परेन।")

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

    unit_id = payload.get("unitId")
    ward_no = payload.get("wardNumber")
    q = db.query(CircularDeliveryReceipt).filter(CircularDeliveryReceipt.circular_id == circular_id)
    receipt = None
    if unit_id:
        receipt = q.filter(CircularDeliveryReceipt.unit_id == unit_id).first()
    elif ward_no is not None:
        receipt = q.filter(CircularDeliveryReceipt.ward_number == int(ward_no)).first()
    else:
        receipt = q.first()

    if not receipt:
        raise HTTPException(status_code=404, detail="सम्बन्धित एकाइको प्राप्ति अभिलेख फेला परेन।")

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
