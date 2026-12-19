from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import asc, desc
from sqlalchemy.orm import Session

from core.database import get_db
from core.permissions import rate_limit_public, require_staff_access
from core.tenant import TenantContext, get_tenant_context
from models.citizen import Citizen
from models.citizen_services import CitizenService
from models.complaint import Complaint
from models.employee import Employee
from models.ossd import (
    DEFAULT_OSSD_DESKS,
    FEEDBACK_CHANNELS,
    OSSD_STATUTORY_ROLES,
    PRIORITY_CATEGORIES,
    SATISFACTION_LEVELS,
    OssdAnnualAssessment,
    OssdCommitteeMeeting,
    OssdDesk,
    OssdFeedback,
    OssdMaintenanceNotice,
    OssdOnboardingRequest,
    OssdStaffRoster,
    OssdToken,
    OssdTokenLog,
)
from models.user import User
from services.sms_gateway import send_nepal_sms

router = APIRouter(
    prefix="/api/v1/ossd",
    tags=["OSSD (एकद्वार सेवा प्रवाह व्यवस्थापन — कार्यविधि २०८३)"],
)

VALID_DESK_CODES = {d["desk_code"] for d in DEFAULT_OSSD_DESKS}
DESK_MAP = {d["desk_code"]: d for d in DEFAULT_OSSD_DESKS}


def _today_npt_str() -> str:
    """Returns current Nepal Time (UTC+5:45) date string YYYY-MM-DD."""
    npt_now = datetime.utcnow() + timedelta(hours=5, minutes=45)
    return npt_now.strftime("%Y-%m-%d")


def _ensure_default_desks(db: Session, tenant_id: str, ward_number: int = 0) -> List[OssdDesk]:
    """Ensures the 5 statutory desks (अनुसूची-३) exist for the given tenant and ward."""
    existing = (
        db.query(OssdDesk)
        .filter(OssdDesk.tenant_id == tenant_id, OssdDesk.ward_number == ward_number)
        .order_by(asc(OssdDesk.step_order))
        .all()
    )
    if existing:
        return existing

    created: List[OssdDesk] = []
    for d in DEFAULT_OSSD_DESKS:
        desk = OssdDesk(
            id=str(uuid.uuid4()),
            tenant_id=tenant_id,
            ward_number=ward_number,
            desk_code=d["desk_code"],
            desk_name_np=d["desk_name_np"],
            desk_name_en=d["desk_name_en"],
            counter_no=d["counter_no"],
            step_order=d["step_order"],
            responsibility_np=d["responsibility_np"],
            is_active=True,
        )
        db.add(desk)
        created.append(desk)
    db.commit()
    for desk in created:
        db.refresh(desk)
    return created


class IssueTokenPayload(BaseModel):
    citizenName: Optional[str] = Field(default="", max_length=160)
    citizenPhone: Optional[str] = Field(default="", max_length=30)
    citizenshipNo: Optional[str] = Field(default="", max_length=60)
    serviceName: str = Field(default="सामान्य सेवा", min_length=1, max_length=200)
    serviceCategory: Optional[str] = Field(default="", max_length=80)
    applicationNo: Optional[str] = Field(default="", max_length=80)
    priorityType: str = Field(default="normal")
    wardNumber: int = Field(default=0, ge=0, le=50)
    startDeskCode: str = Field(default="help_desk")
    slaTargetMinutes: int = Field(default=30, ge=5, le=480)
    isOfflineBackentry: bool = Field(default=False)
    sendSms: bool = Field(default=False)
    remarks: Optional[str] = Field(default="", max_length=500)


class DeskUpdatePayload(BaseModel):
    counterNo: Optional[str] = Field(default=None, max_length=40)
    assignedStaffName: Optional[str] = Field(default=None, max_length=160)
    isActive: Optional[bool] = None
    deskNameNp: Optional[str] = Field(default=None, max_length=200)


class TokenActionPayload(BaseModel):
    action: str  # call | recall | start_serving | transfer | complete | no_show | cancel
    targetDeskCode: Optional[str] = None
    counterNo: Optional[str] = None
    assignedBranch: Optional[str] = None
    applicationNo: Optional[str] = None
    remarks: Optional[str] = Field(default="", max_length=500)
    sendSms: bool = Field(default=False)


@router.get("/meta")
def get_ossd_meta():
    """Returns statutory OSSD desks (अनुसूची-३) and priority categories (दफा ५(४))."""
    return {
        "desks": DEFAULT_OSSD_DESKS,
        "priorityCategories": [
            {"code": code, **meta} for code, meta in PRIORITY_CATEGORIES.items()
        ],
    }


@router.get("/citizen-lookup")
def lookup_returning_citizen(
    q: str = Query(..., min_length=3, max_length=80),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """
    एकीकृत पुनः सेवाग्राही पहिचान (Unified Returning Citizen & Once-Only KYC Lookup):
    नागरिकता नं., राष्ट्रिय परिचयपत्र (NID) वा मोबाइल नम्बरबाट नागरिकले पहिले लिएका सेवाहरू,
    सक्रिय आवेदन, प्राथमिकता वर्ग, र पुनः प्रयोगयोग्य कागजातहरू एकैपटक देखाउँछ।
    """
    key = q.strip()
    citizen = (
        ctx.filter_query(db.query(Citizen), Citizen)
        .filter(
            (Citizen.citizenship_no == key)
            | (Citizen.national_id == key)
            | (Citizen.phone == key)
        )
        .first()
    )

    # Match past OSSD tokens by citizenship_no or phone
    match_keys = {key}
    if citizen:
        if citizen.citizenship_no:
            match_keys.add(citizen.citizenship_no.strip())
        if citizen.phone:
            match_keys.add(citizen.phone.strip())

    past_tokens = (
        ctx.filter_query(db.query(OssdToken), OssdToken)
        .filter(
            (OssdToken.citizenship_no.in_(list(match_keys)))
            | (OssdToken.citizen_phone.in_(list(match_keys)))
        )
        .order_by(desc(OssdToken.issued_at))
        .limit(20)
        .all()
    )

    # Match CitizenService applications by phone or form_data citizenshipNo/nationalId
    all_recent_svcs = (
        ctx.filter_query(db.query(CitizenService), CitizenService)
        .order_by(desc(CitizenService.created_at))
        .limit(150)
        .all()
    )
    matched_svcs: List[CitizenService] = []
    reusable_docs: List[Dict[str, Any]] = []
    seen_doc_urls = set()

    for svc in all_recent_svcs:
        fd = svc.form_data if isinstance(svc.form_data, dict) else {}
        svc_cno = str(fd.get("citizenshipNo") or fd.get("citizenship_no") or "").strip()
        svc_nid = str(fd.get("nationalId") or fd.get("national_id") or "").strip()
        svc_phone = str(svc.applicant_phone or "").strip()
        if (svc_cno and svc_cno in match_keys) or (svc_nid and svc_nid in match_keys) or (svc_phone and svc_phone in match_keys):
            matched_svcs.append(svc)
            docs = svc.documents if isinstance(svc.documents, list) else []
            for doc in docs:
                url = doc.get("url") if isinstance(doc, dict) else (doc if isinstance(doc, str) else None)
                if url and url not in seen_doc_urls:
                    seen_doc_urls.add(url)
                    reusable_docs.append(
                        doc if isinstance(doc, dict) else {"name": "पूर्व-अपलोड कागजात", "url": url}
                    )

    # Open complaints count
    open_complaints = 0
    try:
        open_complaints = (
            ctx.filter_query(db.query(Complaint), Complaint)
            .filter(
                Complaint.complainant_phone.in_(list(match_keys)),
                Complaint.status.notin_(["resolved", "closed"]),
            )
            .count()
        )
    except Exception:
        open_complaints = 0

    total_visits = len(past_tokens) + len(matched_svcs)
    is_returning = bool(citizen or total_visits > 0)

    if not is_returning:
        return {
            "found": False,
            "isReturningCitizen": False,
            "totalPreviousServices": 0,
            "recentServices": [],
            "reusableDocuments": [],
        }

    # Infer best known profile details across Citizen, OssdToken, and CitizenService
    full_name = (
        (citizen.full_name if citizen else None)
        or (past_tokens[0].citizen_name if past_tokens else None)
        or (matched_svcs[0].applicant_name if matched_svcs else None)
        or "सेवाग्राही"
    )
    phone = (
        (citizen.phone if citizen else None)
        or (past_tokens[0].citizen_phone if past_tokens else None)
        or (matched_svcs[0].applicant_phone if matched_svcs else None)
        or ""
    )
    ward_no = (
        (int(citizen.ward_number) if (citizen and citizen.ward_number) else None)
        or (int(matched_svcs[0].ward_number) if (matched_svcs and matched_svcs[0].ward_number) else None)
        or (int(past_tokens[0].ward_number) if past_tokens else 0)
    )
    citizenship_no = (
        (citizen.citizenship_no if citizen else None)
        or (past_tokens[0].citizenship_no if past_tokens else None)
        or key
    )
    tole = (citizen.tole or citizen.address or "") if citizen else ""

    # Auto-suggest priority category if previously registered as priority (e.g. senior citizen / disability)
    last_priority = "normal"
    for pt in past_tokens:
        if pt.is_priority and pt.priority_type in PRIORITY_CATEGORIES:
            last_priority = pt.priority_type
            break

    recent_services = []
    for svc in matched_svcs[:6]:
        recent_services.append({
            "source": "citizen_service",
            "referenceNo": svc.application_no,
            "serviceName": svc.purpose or svc.service_type or "नागरिक सेवा",
            "status": svc.status,
            "date": svc.created_at.strftime("%Y-%m-%d") if svc.created_at else "",
        })
    for pt in past_tokens[:6]:
        recent_services.append({
            "source": "ossd_token",
            "referenceNo": pt.application_no or pt.token_no,
            "tokenNo": pt.token_no,
            "serviceName": pt.service_name,
            "status": pt.status,
            "date": pt.token_date,
        })

    active_apps = [
        {
            "applicationNo": s.application_no,
            "serviceName": s.purpose or s.service_type,
            "status": s.status,
        }
        for s in matched_svcs
        if s.status in ("applied", "processing", "approved")
    ]

    return {
        "found": True,
        "isReturningCitizen": True,
        "fullName": full_name,
        "phone": phone,
        "wardNumber": ward_no,
        "tole": tole,
        "citizenshipNo": citizenship_no,
        "suggestedPriorityType": last_priority,
        "suggestedPriorityLabelNp": PRIORITY_CATEGORIES.get(last_priority, PRIORITY_CATEGORIES["normal"])["label_np"],
        "totalPreviousServices": total_visits,
        "ossdVisitsCount": len(past_tokens),
        "onlineApplicationsCount": len(matched_svcs),
        "openComplaintsCount": open_complaints,
        "activeApplications": active_apps[:5],
        "recentServices": recent_services[:8],
        "reusableDocuments": reusable_docs[:10],
    }


@router.get("/desks")
def list_desks(
    wardNumber: int = Query(default=0, ge=0, le=50),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    desks = _ensure_default_desks(db, ctx.tenant_id, wardNumber)
    return [d.to_dict() for d in desks]


@router.put("/desks/{desk_id}")
def update_desk(
    desk_id: str,
    payload: DeskUpdatePayload,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    desk = (
        ctx.filter_query(db.query(OssdDesk), OssdDesk)
        .filter(OssdDesk.id == desk_id)
        .first()
    )
    if not desk:
        raise HTTPException(status_code=404, detail="सेवाकक्ष / डेस्क फेला परेन।")

    if payload.counterNo is not None:
        desk.counter_no = payload.counterNo.strip() or desk.counter_no
    if payload.assignedStaffName is not None:
        desk.assigned_staff_name = payload.assignedStaffName.strip()
    if payload.isActive is not None:
        desk.is_active = payload.isActive
    if payload.deskNameNp is not None and payload.deskNameNp.strip():
        desk.desk_name_np = payload.deskNameNp.strip()

    db.commit()
    db.refresh(desk)
    return desk.to_dict()


@router.post(
    "/tokens",
    dependencies=[Depends(rate_limit_public("ossd_token_issue", 60, 300))],
)
def issue_token(
    payload: IssueTokenPayload,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """
    नयाँ एकद्वार सेवा टोकन जारी गर्ने (दफा ५(४), ५(५))।
    प्राथमिकता वर्ग (गर्भवती/सुत्केरी, ज्येष्ठ नागरिक, अपाङ्गता, अशक्त, ५ वर्ष मुनिका नाबालक साथमा आएका महिला)
    भएमा स्वचालित रूपमा 'P-' प्राथमिकता टोकन जारी हुन्छ।
    """
    priority_key = payload.priorityType if payload.priorityType in PRIORITY_CATEGORIES else "normal"
    p_meta = PRIORITY_CATEGORIES[priority_key]
    is_priority = bool(p_meta["is_priority"])
    prefix = p_meta["prefix"]

    desk_code = payload.startDeskCode if payload.startDeskCode in VALID_DESK_CODES else "help_desk"
    desks = _ensure_default_desks(db, ctx.tenant_id, payload.wardNumber)
    desk_obj = next((d for d in desks if d.desk_code == desk_code), desks[0])

    # Once-Only KYC lookup: if citizenshipNo is given and citizenName is empty, auto-fill from citizens table
    citizen_name = (payload.citizenName or "").strip()
    citizen_phone = (payload.citizenPhone or "").strip()
    citizenship_no = (payload.citizenshipNo or "").strip()
    if citizenship_no and not citizen_name:
        matched_citizen = (
            ctx.filter_query(db.query(Citizen), Citizen)
            .filter(Citizen.citizenship_no == citizenship_no)
            .first()
        )
        if matched_citizen:
            citizen_name = matched_citizen.full_name or ""
            if not citizen_phone and matched_citizen.phone:
                citizen_phone = matched_citizen.phone

    today_str = _today_npt_str()

    # Daily sequential numbering per tenant + ward + priority prefix
    existing_count = (
        ctx.filter_query(db.query(OssdToken), OssdToken)
        .filter(
            OssdToken.token_date == today_str,
            OssdToken.ward_number == payload.wardNumber,
            OssdToken.is_priority == is_priority,
        )
        .count()
    )
    seq = existing_count + 1
    token_no = f"{prefix}-{seq:03d}"

    # Estimate wait time based on waiting tokens ahead at the same desk
    waiting_ahead = (
        ctx.filter_query(db.query(OssdToken), OssdToken)
        .filter(
            OssdToken.token_date == today_str,
            OssdToken.ward_number == payload.wardNumber,
            OssdToken.current_desk_code == desk_code,
            OssdToken.status == "waiting",
        )
        .count()
    )
    est_wait = max(3, (waiting_ahead * 4) if is_priority else ((waiting_ahead + 1) * 7))

    token = OssdToken(
        id=str(uuid.uuid4()),
        tenant_id=ctx.tenant_id,
        token_no=token_no,
        token_date=today_str,
        ward_number=payload.wardNumber,
        citizen_name=citizen_name or "सेवाग्राही",
        citizen_phone=citizen_phone or None,
        citizenship_no=citizenship_no or None,
        service_name=payload.serviceName.strip(),
        service_category=(payload.serviceCategory or "").strip() or None,
        application_no=(payload.applicationNo or "").strip() or None,
        priority_type=priority_key,
        is_priority=is_priority,
        current_desk_code=desk_code,
        current_counter_no=desk_obj.counter_no,
        status="waiting",
        estimated_wait_minutes=est_wait,
        sla_target_minutes=payload.slaTargetMinutes,
        issued_at=datetime.utcnow(),
        is_offline_backentry=payload.isOfflineBackentry,
        remarks=(payload.remarks or "").strip() or None,
    )
    db.add(token)
    db.flush()

    log = OssdTokenLog(
        id=str(uuid.uuid4()),
        tenant_id=ctx.tenant_id,
        token_id=token.id,
        from_desk_code=None,
        to_desk_code=desk_code,
        action="issued",
        counter_no=desk_obj.counter_no,
        acted_by="कियोस्क / सहायता डेस्क",
        remarks=f"टोकन {token_no} जारी ({p_meta['label_np']})",
    )
    db.add(log)
    db.commit()
    db.refresh(token)

    sms_result = None
    if payload.sendSms and citizen_phone:
        sms_msg = (
            f"एकद्वार सेवाकेन्द्र: तपाईंको टोकन नं. {token_no} ({payload.serviceName.strip()}) "
            f"जारी भएको छ। डेस्क: {desk_obj.counter_no}, अनुमानित प्रतीक्षा: {est_wait} मिनेट।"
        )
        sms_result = send_nepal_sms(citizen_phone, sms_msg)

    res = token.to_dict(include_logs=True)
    if sms_result:
        res["smsResult"] = sms_result
    return res


@router.get("/tokens")
def list_tokens(
    tokenDate: Optional[str] = None,
    wardNumber: Optional[int] = None,
    deskCode: Optional[str] = None,
    status: Optional[str] = None,
    priorityOnly: bool = False,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    day_key = tokenDate or _today_npt_str()
    query = ctx.filter_query(db.query(OssdToken), OssdToken).filter(OssdToken.token_date == day_key)

    if wardNumber is not None:
        query = query.filter(OssdToken.ward_number == wardNumber)
    if deskCode and deskCode != "all":
        query = query.filter(OssdToken.current_desk_code == deskCode)
    if status and status != "all":
        query = query.filter(OssdToken.status == status)
    if priorityOnly:
        query = query.filter(OssdToken.is_priority.is_(True))
    if search and search.strip():
        s = f"%{search.strip()}%"
        query = query.filter(
            (OssdToken.token_no.ilike(s))
            | (OssdToken.citizen_name.ilike(s))
            | (OssdToken.service_name.ilike(s))
            | (OssdToken.application_no.ilike(s))
            | (OssdToken.citizen_phone.ilike(s))
        )

    # Priority tokens first, then oldest issued first
    rows = query.order_by(desc(OssdToken.is_priority), asc(OssdToken.issued_at)).all()
    return [r.to_dict(include_logs=True) for r in rows]


@router.get("/tokens/track/{token_or_app_no}")
def track_token(
    token_or_app_no: str,
    tokenDate: Optional[str] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """सार्वजनिक टोकन / निवेदन ट्र्याकिङ (दफा ५(९), अनुसूची-४)."""
    key = token_or_app_no.strip()
    query = ctx.filter_query(db.query(OssdToken), OssdToken).filter(
        (OssdToken.token_no.ilike(key)) | (OssdToken.application_no.ilike(key))
    )
    if tokenDate:
        query = query.filter(OssdToken.token_date == tokenDate)
    token = query.order_by(desc(OssdToken.issued_at)).first()
    if not token:
        raise HTTPException(status_code=404, detail="उक्त टोकन वा दर्ता नम्बर फेला परेन।")
    return token.to_dict(include_logs=True)


@router.get("/display/live")
def get_live_display_board(
    wardNumber: int = Query(default=0, ge=0, le=50),
    tokenDate: Optional[str] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """
    प्रतीक्षा कक्षको डिजिटल डिस्प्लेका लागि रियल-टाइम बोर्ड डाटा (दफा ५(९), अनुसूची-१)।
    """
    day_key = tokenDate or _today_npt_str()
    desks = _ensure_default_desks(db, ctx.tenant_id, wardNumber)

    tokens = (
        ctx.filter_query(db.query(OssdToken), OssdToken)
        .filter(OssdToken.token_date == day_key, OssdToken.ward_number == wardNumber)
        .order_by(desc(OssdToken.is_priority), asc(OssdToken.issued_at))
        .all()
    )

    now_serving = [
        t.to_dict() for t in tokens if t.status in ("called", "serving")
    ]
    # Sort now_serving so most recently called is first
    now_serving.sort(key=lambda x: x.get("calledAt") or x.get("updatedAt") or "", reverse=True)

    priority_waiting = [t.to_dict() for t in tokens if t.status == "waiting" and t.is_priority]
    general_waiting = [t.to_dict() for t in tokens if t.status == "waiting" and not t.is_priority]
    completed_list = [t for t in tokens if t.status == "completed"]
    completed_list.sort(key=lambda x: x.completed_at or x.updated_at or datetime.min, reverse=True)

    wait_vals = [t.wait_minutes for t in tokens if t.wait_minutes is not None]
    svc_vals = [t.total_service_minutes for t in completed_list if t.total_service_minutes is not None]
    sla_checked = [t for t in completed_list if t.is_within_sla is not None]
    sla_ok = [t for t in sla_checked if t.is_within_sla]

    return {
        "tokenDate": day_key,
        "wardNumber": wardNumber,
        "desks": [d.to_dict() for d in desks],
        "nowServing": now_serving,
        "priorityWaiting": priority_waiting,
        "generalWaiting": general_waiting,
        "recentlyCompleted": [t.to_dict() for t in completed_list[:6]],
        "summary": {
            "totalToday": len(tokens),
            "waitingTotal": len(priority_waiting) + len(general_waiting),
            "priorityWaiting": len(priority_waiting),
            "servingNow": len(now_serving),
            "completedToday": len(completed_list),
            "avgWaitMinutes": round(sum(wait_vals) / len(wait_vals), 1) if wait_vals else 0.0,
            "avgServiceMinutes": round(sum(svc_vals) / len(svc_vals), 1) if svc_vals else 0.0,
            "slaCompliancePct": round((len(sla_ok) / len(sla_checked)) * 100, 1) if sla_checked else 100.0,
        },
        "serverTime": datetime.utcnow().isoformat(),
    }


@router.post("/desks/{desk_code}/call-next")
def call_next_token(
    desk_code: str,
    wardNumber: int = Query(default=0, ge=0, le=50),
    counterNo: Optional[str] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    """
    सम्बन्धित डेस्कको अर्को टोकन बोलाउने — दफा ५(४) बमोजिम प्राथमिकता वर्गलाई पहिलो प्राथमिकता!
    """
    if desk_code not in VALID_DESK_CODES:
        raise HTTPException(status_code=400, detail="अमान्य सेवाकक्ष / डेस्क कोड।")

    day_key = _today_npt_str()
    desks = _ensure_default_desks(db, ctx.tenant_id, wardNumber)
    desk_obj = next((d for d in desks if d.desk_code == desk_code), None)
    resolved_counter = (counterNo or (desk_obj.counter_no if desk_obj else "काउन्टर १")).strip()

    # Priority-first ordering: is_priority DESC, issued_at ASC
    next_token = (
        ctx.filter_query(db.query(OssdToken), OssdToken)
        .filter(
            OssdToken.token_date == day_key,
            OssdToken.ward_number == wardNumber,
            OssdToken.current_desk_code == desk_code,
            OssdToken.status == "waiting",
        )
        .order_by(desc(OssdToken.is_priority), asc(OssdToken.issued_at))
        .first()
    )

    if not next_token:
        raise HTTPException(status_code=404, detail="यस डेस्कमा प्रतीक्षारत टोकन छैन।")

    now = datetime.utcnow()
    next_token.status = "called"
    next_token.called_at = now
    next_token.current_counter_no = resolved_counter
    if next_token.issued_at and next_token.wait_minutes is None:
        next_token.wait_minutes = max(0.0, (now - next_token.issued_at).total_seconds() / 60.0)

    actor = getattr(current_user, "full_name", None) or getattr(current_user, "email", "कर्मचारी")
    db.add(
        OssdTokenLog(
            id=str(uuid.uuid4()),
            tenant_id=ctx.tenant_id,
            token_id=next_token.id,
            from_desk_code=desk_code,
            to_desk_code=desk_code,
            action="called",
            counter_no=resolved_counter,
            acted_by=actor,
            remarks=f"{resolved_counter} मा बोलाइयो",
        )
    )
    db.commit()
    db.refresh(next_token)
    return next_token.to_dict(include_logs=True)


@router.post("/tokens/{token_id}/action")
def perform_token_action(
    token_id: str,
    payload: TokenActionPayload,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    """
    टोकन कार्यप्रवाह सञ्चालन: call, recall, start_serving, transfer (५-डेस्क), complete, no_show, cancel.
    """
    token = (
        ctx.filter_query(db.query(OssdToken), OssdToken)
        .filter(OssdToken.id == token_id)
        .first()
    )
    if not token:
        raise HTTPException(status_code=404, detail="टोकन फेला परेन।")

    action = (payload.action or "").strip().lower()
    now = datetime.utcnow()
    actor = getattr(current_user, "full_name", None) or getattr(current_user, "email", "कर्मचारी")
    from_desk = token.current_desk_code
    to_desk = from_desk
    duration_min: Optional[float] = None

    if payload.applicationNo and payload.applicationNo.strip():
        token.application_no = payload.applicationNo.strip()
    if payload.assignedBranch and payload.assignedBranch.strip():
        token.assigned_branch = payload.assignedBranch.strip()

    if action in ("call", "recall"):
        token.status = "called"
        token.called_at = now
        if payload.counterNo:
            token.current_counter_no = payload.counterNo.strip()
        if token.issued_at and token.wait_minutes is None:
            token.wait_minutes = max(0.0, (now - token.issued_at).total_seconds() / 60.0)
    elif action == "start_serving":
        token.status = "serving"
        if not token.called_at:
            token.called_at = now
        if not token.service_started_at:
            token.service_started_at = now
        if token.issued_at and token.wait_minutes is None:
            token.wait_minutes = max(0.0, (now - token.issued_at).total_seconds() / 60.0)
    elif action == "transfer":
        target = (payload.targetDeskCode or "").strip()
        if target not in VALID_DESK_CODES:
            raise HTTPException(status_code=400, detail="अमान्य लक्ष्य डेस्क कोड।")
        desks = _ensure_default_desks(db, ctx.tenant_id, int(token.ward_number or 0))
        target_desk_obj = next((d for d in desks if d.desk_code == target), None)
        if token.updated_at:
            duration_min = max(0.0, (now - token.updated_at).total_seconds() / 60.0)
        token.current_desk_code = target
        token.current_counter_no = (
            payload.counterNo.strip()
            if payload.counterNo
            else (target_desk_obj.counter_no if target_desk_obj else DESK_MAP[target]["counter_no"])
        )
        token.status = "waiting"
        to_desk = target
    elif action == "complete":
        token.status = "completed"
        token.completed_at = now
        if token.issued_at:
            total_min = max(0.1, (now - token.issued_at).total_seconds() / 60.0)
            token.total_service_minutes = total_min
            token.is_within_sla = total_min <= float(token.sla_target_minutes or 30)
            duration_min = total_min
    elif action == "no_show":
        token.status = "no_show"
    elif action == "cancel":
        token.status = "cancelled"
    else:
        raise HTTPException(status_code=400, detail=f"अमान्य कार्य (action): {action}")

    if payload.remarks and payload.remarks.strip():
        token.remarks = payload.remarks.strip()

    db.add(
        OssdTokenLog(
            id=str(uuid.uuid4()),
            tenant_id=ctx.tenant_id,
            token_id=token.id,
            from_desk_code=from_desk,
            to_desk_code=to_desk,
            action=action,
            counter_no=token.current_counter_no,
            acted_by=actor,
            duration_minutes=duration_min,
            remarks=(payload.remarks or "").strip() or None,
        )
    )
    # Sync linked CitizenService status automatically when OSSD token progresses (अन्तर-प्रणाली आबद्धता)
    synced_service_status = None
    if token.application_no:
        linked_svc = (
            ctx.filter_query(db.query(CitizenService), CitizenService)
            .filter(CitizenService.application_no == token.application_no)
            .first()
        )
        if linked_svc:
            if action == "transfer" and to_desk in ("darta_chalani", "subject_branch", "revenue_desk"):
                if linked_svc.status == "applied":
                    linked_svc.status = "processing"
                    linked_svc.processed_at = linked_svc.processed_at or now
                    synced_service_status = "processing"
            elif action == "transfer" and to_desk == "delivery_desk":
                if linked_svc.status in ("applied", "processing"):
                    linked_svc.status = "approved"
                    linked_svc.processed_at = linked_svc.processed_at or now
                    synced_service_status = "approved"
            elif action == "complete":
                linked_svc.status = "delivered"
                linked_svc.delivered_at = now
                synced_service_status = "delivered"

    db.commit()
    db.refresh(token)

    sms_result = None
    if payload.sendSms and token.citizen_phone:
        if action == "transfer":
            desk_label = DESK_MAP.get(to_desk, {}).get("desk_name_np", to_desk)
            msg = f"एकद्वार सेवाकेन्द्र: टोकन {token.token_no} अब '{desk_label}' ({token.current_counter_no}) मा सारिएको छ।"
            sms_result = send_nepal_sms(token.citizen_phone, msg)
        elif action == "complete":
            msg = f"एकद्वार सेवाकेन्द्र: तपाईंको टोकन {token.token_no} ({token.service_name}) को सेवा सम्पन्न भएको छ। धन्यवाद!"
            sms_result = send_nepal_sms(token.citizen_phone, msg)

    res = token.to_dict(include_logs=True)
    if synced_service_status:
        res["syncedCitizenServiceStatus"] = synced_service_status
    if sms_result:
        res["smsResult"] = sms_result
    return res


@router.get("/stats")
def get_ossd_queue_stats(
    tokenDate: Optional[str] = None,
    wardNumber: Optional[int] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    """दैनिक एकद्वार सेवाकेन्द्र टोकन तथा SLA तथ्याङ्क (अनुसूची-६ आधार)."""
    day_key = tokenDate or _today_npt_str()
    query = ctx.filter_query(db.query(OssdToken), OssdToken).filter(OssdToken.token_date == day_key)
    if wardNumber is not None:
        query = query.filter(OssdToken.ward_number == wardNumber)
    tokens = query.all()

    completed = [t for t in tokens if t.status == "completed"]
    priority = [t for t in tokens if t.is_priority]
    wait_vals = [t.wait_minutes for t in tokens if t.wait_minutes is not None]
    svc_vals = [t.total_service_minutes for t in completed if t.total_service_minutes is not None]
    sla_ok = [t for t in completed if t.is_within_sla]

    by_desk: Dict[str, Dict[str, int]] = {}
    for d in DEFAULT_OSSD_DESKS:
        code = d["desk_code"]
        desk_tokens = [t for t in tokens if t.current_desk_code == code]
        by_desk[code] = {
            "waiting": sum(1 for t in desk_tokens if t.status == "waiting"),
            "serving": sum(1 for t in desk_tokens if t.status in ("called", "serving")),
            "completed": sum(1 for t in desk_tokens if t.status == "completed"),
        }

    return {
        "tokenDate": day_key,
        "totalTokens": len(tokens),
        "priorityTokens": len(priority),
        "waitingCount": sum(1 for t in tokens if t.status == "waiting"),
        "servingCount": sum(1 for t in tokens if t.status in ("called", "serving")),
        "completedCount": len(completed),
        "noShowCount": sum(1 for t in tokens if t.status == "no_show"),
        "avgWaitMinutes": round(sum(wait_vals) / len(wait_vals), 1) if wait_vals else 0.0,
        "avgServiceMinutes": round(sum(svc_vals) / len(svc_vals), 1) if svc_vals else 0.0,
        "slaCompliancePct": round((len(sla_ok) / len(completed)) * 100, 1) if completed else 100.0,
        "byDesk": by_desk,
    }


# ---------------------------------------------------------------------------
# दफा ६: सेवाग्राही सन्तुष्टि मापन तथा "स्तर छुट्याइएको पृष्ठपोषण" प्रणाली
# ---------------------------------------------------------------------------

def _current_quarter_code() -> str:
    month = (datetime.utcnow() + timedelta(hours=5, minutes=45)).month
    # Approximate Nepali FY quarters: Shrawan-Ashwin (Jul-Oct)=Q1, Kartik-Poush=Q2, Magh-Chaitra=Q3, Baisakh-Ashar=Q4
    if month in (7, 8, 9, 10):
        return "Q1"
    if month in (11, 12, 1):
        return "Q2"
    if month in (2, 3, 4):
        return "Q3"
    return "Q4"


class CreateFeedbackPayload(BaseModel):
    wardNumber: int = Field(default=0, ge=0, le=50)
    tokenNo: Optional[str] = Field(default="", max_length=30)
    applicationNo: Optional[str] = Field(default="", max_length=80)
    serviceName: Optional[str] = Field(default="सामान्य सेवा", max_length=200)
    deskCode: Optional[str] = Field(default="", max_length=40)
    citizenName: Optional[str] = Field(default="", max_length=160)
    citizenPhone: Optional[str] = Field(default="", max_length=30)
    isAnonymous: bool = Field(default=False)
    satisfactionLevel: str = Field(default="satisfied")  # very_satisfied | satisfied | neutral | dissatisfied
    ratingScore: Optional[int] = Field(default=None, ge=1, le=5)
    channel: str = Field(default="qr")  # qr | online | feedback_box | help_desk
    feedbackType: str = Field(default="feedback")  # feedback | suggestion | grievance
    comment: Optional[str] = Field(default="", max_length=1500)
    fiscalYear: Optional[str] = Field(default="२०८३/०८४", max_length=20)
    quarter: Optional[str] = Field(default=None, max_length=10)


class ReviewFeedbackPayload(BaseModel):
    status: str = Field(default="addressed")  # received | reviewed | addressed
    grievanceOfficerNotes: Optional[str] = Field(default="", max_length=1000)


@router.post(
    "/feedback",
    dependencies=[Depends(rate_limit_public("ossd_feedback_submit", 40, 300))],
)
def submit_ossd_feedback(
    payload: CreateFeedbackPayload,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """
    सेवाग्राही सन्तुष्टि तथा स्तर छुट्याइएको पृष्ठपोषण दर्ता (दफा ६(२)–(३))।
    QR कोड, अनलाइन पोर्टल, वा भौतिक 'पृष्ठपोषण पेटिका' प्रविष्टि सबैका लागि प्रयोग हुन्छ।
    """
    sat_key = payload.satisfactionLevel if payload.satisfactionLevel in SATISFACTION_LEVELS else "satisfied"
    sat_meta = SATISFACTION_LEVELS[sat_key]
    score = payload.ratingScore if payload.ratingScore is not None else sat_meta["score"]
    channel_key = payload.channel if payload.channel in FEEDBACK_CHANNELS else "qr"
    fb_type = payload.feedbackType if payload.feedbackType in ("feedback", "suggestion", "grievance") else "feedback"
    q_code = payload.quarter if payload.quarter in ("Q1", "Q2", "Q3", "Q4") else _current_quarter_code()

    fb = OssdFeedback(
        id=str(uuid.uuid4()),
        tenant_id=ctx.tenant_id,
        ward_number=payload.wardNumber,
        token_no=(payload.tokenNo or "").strip() or None,
        application_no=(payload.applicationNo or "").strip() or None,
        service_name=(payload.serviceName or "सामान्य सेवा").strip(),
        desk_code=(payload.deskCode or "").strip() or None,
        citizen_name=None if payload.isAnonymous else ((payload.citizenName or "").strip() or None),
        citizen_phone=None if payload.isAnonymous else ((payload.citizenPhone or "").strip() or None),
        is_anonymous=payload.isAnonymous,
        satisfaction_level=sat_key,
        rating_score=score,
        channel=channel_key,
        feedback_type=fb_type,
        comment=(payload.comment or "").strip() or None,
        fiscal_year=(payload.fiscalYear or "२०८३/०८४").strip(),
        quarter=q_code,
        status="received",
    )
    db.add(fb)
    db.commit()
    db.refresh(fb)
    return fb.to_dict()


@router.get("/feedback")
def list_ossd_feedback(
    wardNumber: Optional[int] = None,
    channel: Optional[str] = None,
    satisfactionLevel: Optional[str] = None,
    quarter: Optional[str] = None,
    fiscalYear: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    query = ctx.filter_query(db.query(OssdFeedback), OssdFeedback)
    if wardNumber is not None:
        query = query.filter(OssdFeedback.ward_number == wardNumber)
    if channel and channel != "all":
        query = query.filter(OssdFeedback.channel == channel)
    if satisfactionLevel and satisfactionLevel != "all":
        query = query.filter(OssdFeedback.satisfaction_level == satisfactionLevel)
    if quarter and quarter != "all":
        query = query.filter(OssdFeedback.quarter == quarter)
    if fiscalYear and fiscalYear != "all":
        query = query.filter(OssdFeedback.fiscal_year == fiscalYear)
    if status and status != "all":
        query = query.filter(OssdFeedback.status == status)

    rows = query.order_by(desc(OssdFeedback.created_at)).limit(300).all()
    return [r.to_dict() for r in rows]


@router.patch("/feedback/{feedback_id}")
def review_ossd_feedback(
    feedback_id: str,
    payload: ReviewFeedbackPayload,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    """गुनासो सुन्ने अधिकारीद्वारा पृष्ठपोषण / गुनासो सम्बोधन (दफा ६(५))।"""
    fb = (
        ctx.filter_query(db.query(OssdFeedback), OssdFeedback)
        .filter(OssdFeedback.id == feedback_id)
        .first()
    )
    if not fb:
        raise HTTPException(status_code=404, detail="पृष्ठपोषण अभिलेख फेला परेन।")

    if payload.status in ("received", "reviewed", "addressed"):
        fb.status = payload.status
    if payload.grievanceOfficerNotes is not None:
        fb.grievance_officer_notes = payload.grievanceOfficerNotes.strip()
    if fb.status == "addressed":
        fb.addressed_at = datetime.utcnow()
        fb.addressed_by = getattr(current_user, "full_name", None) or getattr(current_user, "email", "गुनासो अधिकृत")

    db.commit()
    db.refresh(fb)
    return fb.to_dict()


@router.get("/feedback/quarterly-report")
def get_quarterly_feedback_report(
    fiscalYear: str = Query(default="२०८३/०८४"),
    quarter: str = Query(default="all"),
    wardNumber: Optional[int] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    """
    कार्यपालिकामा पेस गर्ने त्रैमासिक पृष्ठपोषण तथा गुनासो प्रतिवेदन (दफा ६(४) र अनुसूची-६(२))।
    """
    fb_query = ctx.filter_query(db.query(OssdFeedback), OssdFeedback)
    if fiscalYear and fiscalYear != "all":
        fb_query = fb_query.filter(OssdFeedback.fiscal_year == fiscalYear)
    if quarter and quarter != "all":
        fb_query = fb_query.filter(OssdFeedback.quarter == quarter)
    if wardNumber is not None:
        fb_query = fb_query.filter(OssdFeedback.ward_number == wardNumber)
    feedbacks = fb_query.all()

    total_fb = len(feedbacks)
    positive_fb = sum(1 for f in feedbacks if f.satisfaction_level in ("very_satisfied", "satisfied"))
    satisfaction_rate_pct = round((positive_fb / total_fb) * 100, 1) if total_fb else 0.0
    avg_rating = round(sum(int(f.rating_score or 0) for f in feedbacks) / total_fb, 2) if total_fb else 0.0

    # Graded levels breakdown
    by_level = {
        code: {
            "labelNp": meta["label_np"],
            "count": sum(1 for f in feedbacks if f.satisfaction_level == code),
            "pct": round((sum(1 for f in feedbacks if f.satisfaction_level == code) / total_fb) * 100, 1) if total_fb else 0.0,
        }
        for code, meta in SATISFACTION_LEVELS.items()
    }

    # Channel usage rate (बाकस / QR / अनलाइन — अनुसूची-६ २(ङ))
    by_channel = {
        code: {
            "labelNp": label,
            "count": sum(1 for f in feedbacks if f.channel == code),
            "pct": round((sum(1 for f in feedbacks if f.channel == code) / total_fb) * 100, 1) if total_fb else 0.0,
        }
        for code, label in FEEDBACK_CHANNELS.items()
    }

    # Combine with general Complaints table for Grievance KPIs (अनुसूची-६ २(ख)-(घ))
    complaints: List[Complaint] = []
    try:
        comp_q = ctx.filter_query(db.query(Complaint), Complaint)
        if wardNumber is not None and wardNumber > 0:
            comp_q = comp_q.filter(Complaint.ward_number == wardNumber)
        complaints = comp_q.all()
    except Exception:
        complaints = []

    ossd_grievances = [f for f in feedbacks if f.feedback_type == "grievance"]
    total_grievances = len(complaints) + len(ossd_grievances)
    resolved_complaints = [c for c in complaints if (c.status or "").lower() in ("resolved", "closed")]
    addressed_ossd_grievances = [f for f in ossd_grievances if f.status == "addressed"]
    total_resolved = len(resolved_complaints) + len(addressed_ossd_grievances)
    resolution_pct = round((total_resolved / total_grievances) * 100, 1) if total_grievances else 100.0

    res_hours: List[float] = []
    for c in resolved_complaints:
        if c.created_at and c.resolved_at:
            res_hours.append(max(0.1, (c.resolved_at - c.created_at).total_seconds() / 3600.0))
    for f in addressed_ossd_grievances:
        if f.created_at and f.addressed_at:
            res_hours.append(max(0.1, (f.addressed_at - f.created_at).total_seconds() / 3600.0))
    avg_resolution_hours = round(sum(res_hours) / len(res_hours), 1) if res_hours else 0.0

    # Designated Grievance Officer (दफा ६(५))
    grievance_officer = None
    try:
        go_emp = (
            ctx.filter_query(db.query(Employee), Employee)
            .filter(Employee.is_grievance_officer.is_(True))
            .first()
        )
        if go_emp:
            grievance_officer = {
                "fullName": go_emp.full_name,
                "designation": go_emp.designation or "गुनासो सुन्ने अधिकारी",
                "phone": go_emp.contact_phone or "",
                "email": go_emp.email or "",
            }
    except Exception:
        grievance_officer = None

    return {
        "fiscalYear": fiscalYear,
        "quarter": quarter,
        "wardNumber": wardNumber if wardNumber is not None else 0,
        "generatedAt": datetime.utcnow().isoformat(),
        "totalFeedbacks": total_fb,
        "satisfactionRatePct": satisfaction_rate_pct,
        "avgRatingOutOf5": avg_rating,
        "bySatisfactionLevel": by_level,
        "byChannel": by_channel,
        "grievanceMetrics": {
            "totalGrievances": total_grievances,
            "resolvedGrievances": total_resolved,
            "resolutionRatePct": resolution_pct,
            "avgResolutionHours": avg_resolution_hours,
        },
        "grievanceOfficer": grievance_officer,
        "recentComments": [
            f.to_dict() for f in sorted(feedbacks, key=lambda x: x.created_at or datetime.min, reverse=True)[:10]
        ],
    }


# ---------------------------------------------------------------------------
# दफा १४–१५: अनुसूची-६ (८-क्षेत्र KPI ड्यासबोर्ड) र अनुसूची-७ (२०-बुँदे प्रगति प्रतिवेदन)
# ---------------------------------------------------------------------------

def _get_or_create_assessment(
    db: Session, tenant_id: str, fiscal_year: str, ward_number: int
) -> OssdAnnualAssessment:
    row = (
        db.query(OssdAnnualAssessment)
        .filter(
            OssdAnnualAssessment.tenant_id == tenant_id,
            OssdAnnualAssessment.fiscal_year == fiscal_year,
            OssdAnnualAssessment.ward_number == ward_number,
        )
        .first()
    )
    if row:
        return row
    row = OssdAnnualAssessment(
        id=str(uuid.uuid4()),
        tenant_id=tenant_id,
        fiscal_year=fiscal_year,
        ward_number=ward_number,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


class AnnualAssessmentUpdatePayload(BaseModel):
    fiscalYear: str = Field(default="२०८३/०८४", max_length=20)
    wardNumber: int = Field(default=0, ge=0, le=50)
    preOssdAvgServiceMinutes: Optional[float] = Field(default=None, ge=1, le=2000)
    totalPalikaServicesCount: Optional[int] = Field(default=None, ge=0, le=500)
    ossdCoveredServicesCount: Optional[int] = Field(default=None, ge=0, le=500)
    transparencyChecklist: Optional[Dict[str, Any]] = None
    hrMetrics: Optional[Dict[str, Any]] = None
    ictMetrics: Optional[Dict[str, Any]] = None
    inclusionChecklist: Optional[Dict[str, Any]] = None
    financialMetrics: Optional[Dict[str, Any]] = None
    coordinationMetrics: Optional[Dict[str, Any]] = None
    demographicsBreakdown: Optional[Dict[str, Any]] = None
    narrativeSections: Optional[Dict[str, Any]] = None


def _compute_kpi_bundle(
    db: Session, ctx: TenantContext, fiscal_year: str, ward_number: int
) -> Dict[str, Any]:
    assessment = _get_or_create_assessment(db, ctx.tenant_id, fiscal_year, ward_number)
    a_dict = assessment.to_dict()

    # Live Token Metrics (अनुसूची-६ क्षेत्र १ र ६)
    tok_q = ctx.filter_query(db.query(OssdToken), OssdToken)
    if ward_number > 0:
        tok_q = tok_q.filter(OssdToken.ward_number == ward_number)
    tokens = tok_q.all()
    completed_tokens = [t for t in tokens if t.status == "completed"]
    priority_tokens = [t for t in tokens if t.is_priority]
    unique_days = len({t.token_date for t in tokens if t.token_date}) or 1
    daily_avg_citizens = round(len(tokens) / unique_days, 1)

    svc_mins = [float(t.total_service_minutes) for t in completed_tokens if t.total_service_minutes is not None]
    post_ossd_avg_min = round(sum(svc_mins) / len(svc_mins), 1) if svc_mins else 0.0
    pre_ossd_avg_min = float(a_dict["preOssdAvgServiceMinutes"])
    time_reduction_pct = (
        round(((pre_ossd_avg_min - post_ossd_avg_min) / pre_ossd_avg_min) * 100, 1)
        if (pre_ossd_avg_min > 0 and post_ossd_avg_min > 0)
        else 0.0
    )
    sla_within_count = sum(1 for t in completed_tokens if t.is_within_sla)
    sla_compliance_pct = round((sla_within_count / len(completed_tokens)) * 100, 1) if completed_tokens else 100.0

    # Live Feedback & Grievance Metrics (अनुसूची-६ क्षेत्र २)
    fb_q = ctx.filter_query(db.query(OssdFeedback), OssdFeedback).filter(OssdFeedback.fiscal_year == fiscal_year)
    if ward_number > 0:
        fb_q = fb_q.filter(OssdFeedback.ward_number == ward_number)
    feedbacks = fb_q.all()
    total_fb = len(feedbacks)
    pos_fb = sum(1 for f in feedbacks if f.satisfaction_level in ("very_satisfied", "satisfied"))
    sat_rate_pct = round((pos_fb / total_fb) * 100, 1) if total_fb else 0.0
    avg_rating = round(sum(int(f.rating_score or 0) for f in feedbacks) / total_fb, 2) if total_fb else 0.0
    channel_usage = {
        code: {
            "labelNp": label,
            "count": sum(1 for f in feedbacks if f.channel == code),
            "pct": round((sum(1 for f in feedbacks if f.channel == code) / total_fb) * 100, 1) if total_fb else 0.0,
        }
        for code, label in FEEDBACK_CHANNELS.items()
    }

    complaints = []
    try:
        comp_q = ctx.filter_query(db.query(Complaint), Complaint)
        if ward_number > 0:
            comp_q = comp_q.filter(Complaint.ward_number == ward_number)
        complaints = comp_q.all()
    except Exception:
        complaints = []
    ossd_gr = [f for f in feedbacks if f.feedback_type == "grievance"]
    total_gr = len(complaints) + len(ossd_gr)
    resolved_gr = sum(1 for c in complaints if (c.status or "").lower() in ("resolved", "closed")) + sum(
        1 for f in ossd_gr if f.status == "addressed"
    )
    gr_res_pct = round((resolved_gr / total_gr) * 100, 1) if total_gr else 100.0

    # Assisted priority citizens (live + baseline)
    inclusion = dict(a_dict["inclusionChecklist"])
    live_assisted = len(priority_tokens)
    inclusion["assistedCitizensCount"] = max(int(inclusion.get("assistedCitizensCount") or 0), live_assisted)

    return {
        "fiscalYear": fiscal_year,
        "wardNumber": ward_number,
        "assessment": a_dict,
        "domains": {
            "1_serviceAccessDelivery": {
                "titleNp": "१. सेवा पहुँच तथा सेवा प्रवाह सम्बन्धी",
                "totalPalikaServices": a_dict["totalPalikaServicesCount"],
                "ossdCoveredServices": a_dict["ossdCoveredServicesCount"],
                "ossdDeliveredTokensCount": len(tokens),
                "preOssdAvgServiceMinutes": pre_ossd_avg_min,
                "postOssdAvgServiceMinutes": post_ossd_avg_min,
                "timeReductionPct": time_reduction_pct,
                "dailyAvgCitizens": daily_avg_citizens,
                "withinSlaCount": sla_within_count,
                "slaCompliancePct": sla_compliance_pct,
            },
            "2_citizenSatisfaction": {
                "titleNp": "२. सेवाग्राही सन्तुष्टि तथा अनुभव सम्बन्धी",
                "satisfactionRatePct": sat_rate_pct,
                "avgRatingOutOf5": avg_rating,
                "totalFeedbacks": total_fb,
                "totalGrievances": total_gr,
                "resolvedGrievances": resolved_gr,
                "grievanceResolutionPct": gr_res_pct,
                "channelUsage": channel_usage,
            },
            "3_transparencyAccountability": {
                "titleNp": "३. पारदर्शिता तथा उत्तरदायित्व सम्बन्धी (छ/छैन)",
                **a_dict["transparencyChecklist"],
            },
            "4_hrInternalEfficiency": {
                "titleNp": "४. मानव स्रोत तथा आन्तरिक कार्यक्षमता सम्बन्धी",
                **a_dict["hrMetrics"],
                "postOssdStaffAvgMinutes": post_ossd_avg_min,
            },
            "5_digitalIctUsage": {
                "titleNp": "५. डिजिटल प्रणाली तथा ICT प्रयोगसम्बन्धी",
                **a_dict["ictMetrics"],
            },
            "6_inclusionCitizenFriendly": {
                "titleNp": "६. समावेशिता तथा नागरिकमैत्री सेवा सम्बन्धी",
                **inclusion,
                "priorityTokensBreakdown": {
                    code: sum(1 for t in priority_tokens if t.priority_type == code)
                    for code, meta in PRIORITY_CATEGORIES.items()
                    if meta["is_priority"]
                },
            },
            "7_financialSustainability": {
                "titleNp": "७. वित्तीय दिगोपनासम्बन्धी",
                **a_dict["financialMetrics"],
            },
            "8_coordinationMonitoringImprovement": {
                "titleNp": "८. समन्वय, अनुगमन तथा सुधारसम्बन्धी",
                **a_dict["coordinationMetrics"],
            },
        },
    }


@router.get("/kpi-dashboard")
def get_ossd_kpi_dashboard(
    fiscalYear: str = Query(default="२०८३/०८४"),
    wardNumber: int = Query(default=0, ge=0, le=50),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    """अनुसूची-६ (दफा १४) बमोजिमको ८-क्षेत्र एकद्वार सेवाकेन्द्र KPI ड्यासबोर्ड।"""
    return _compute_kpi_bundle(db, ctx, fiscalYear, wardNumber)


@router.put("/annual-assessment")
def update_ossd_annual_assessment(
    payload: AnnualAssessmentUpdatePayload,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    """अनुसूची-६ र अनुसूची-७ का आधारभूत विवरण, चेकलिस्ट र विवरणात्मक बुँदाहरू अद्यावधिक गर्ने।"""
    row = _get_or_create_assessment(db, ctx.tenant_id, payload.fiscalYear, payload.wardNumber)

    if payload.preOssdAvgServiceMinutes is not None:
        row.pre_ossd_avg_service_minutes = payload.preOssdAvgServiceMinutes
    if payload.totalPalikaServicesCount is not None:
        row.total_palika_services_count = payload.totalPalikaServicesCount
    if payload.ossdCoveredServicesCount is not None:
        row.ossd_covered_services_count = payload.ossdCoveredServicesCount
    if payload.transparencyChecklist is not None:
        row.transparency_checklist = payload.transparencyChecklist
    if payload.hrMetrics is not None:
        row.hr_metrics = payload.hrMetrics
    if payload.ictMetrics is not None:
        row.ict_metrics = payload.ictMetrics
    if payload.inclusionChecklist is not None:
        row.inclusion_checklist = payload.inclusionChecklist
    if payload.financialMetrics is not None:
        row.financial_metrics = payload.financialMetrics
    if payload.coordinationMetrics is not None:
        row.coordination_metrics = payload.coordinationMetrics
    if payload.demographicsBreakdown is not None:
        row.demographics_breakdown = payload.demographicsBreakdown
    if payload.narrativeSections is not None:
        row.narrative_sections = payload.narrativeSections

    row.updated_by = getattr(current_user, "full_name", None) or getattr(current_user, "email", "प्रशासक")
    db.commit()
    db.refresh(row)
    return row.to_dict()


@router.get("/progress-report")
def get_ossd_ministry_progress_report(
    fiscalYear: str = Query(default="२०८३/०८४"),
    wardNumber: int = Query(default=0, ge=0, le=50),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    """
    अनुसूची-७ (दफा १५ को उपदफा ३) बमोजिम मन्त्रालयमा पेस गर्ने २०-बुँदे वार्षिक प्रगति प्रतिवेदन।
    """
    bundle = _compute_kpi_bundle(db, ctx, fiscalYear, wardNumber)
    d = bundle["domains"]
    a = bundle["assessment"]
    n = a["narrativeSections"]
    demo = a["demographicsBreakdown"]
    fin = d["7_financialSustainability"]
    hr = d["4_hrInternalEfficiency"]

    sections = [
        {"no": 1, "title": "परिचय", "content": n.get("introduction", "")},
        {
            "no": 2,
            "title": "प्रतिवेदनको उद्देश्य र कार्यक्षेत्र",
            "content": f"क) संक्षिप्त विवरण: एकद्वार सेवाकेन्द्रको वार्षिक कार्यसम्पादन समीक्षा। ख) नाम र स्थान: {n.get('centerNameAndLocation', '')}। ग) सञ्चालन अवस्था र अवधि: {n.get('operationalStatusAndPeriod', '')} (आ.व. {fiscalYear})।",
        },
        {"no": 3, "title": "सङ्गठनात्मक संरचना", "content": n.get("orgStructure", "")},
        {
            "no": 4,
            "title": "सेवा प्रवाहको अवस्था",
            "content": f"क) OSSD मार्फत प्रवाह सेवाहरू: कुल {d['1_serviceAccessDelivery']['totalPalikaServices']} मध्ये {d['1_serviceAccessDelivery']['ossdCoveredServices']} सेवा समेटिएको ({d['1_serviceAccessDelivery']['ossdDeliveredTokensCount']} टोकन प्रवाह)। ख) दैनिक औसत सेवाग्राही: {d['1_serviceAccessDelivery']['dailyAvgCitizens']}। ग) औसत सेवा समय: स्थापना अघि {d['1_serviceAccessDelivery']['preOssdAvgServiceMinutes']} मिनेट → स्थापना पछि {d['1_serviceAccessDelivery']['postOssdAvgServiceMinutes']} मिनेट ({d['1_serviceAccessDelivery']['timeReductionPct']}% बचत)।",
        },
        {
            "no": 5,
            "title": "सेवाग्राहीको प्रकार (लिङ्ग, जातियता, अपाङ्गता, उमेर समूह, भौगोलिक, शारीरिक अवस्था)",
            "content": f"महिला: {demo.get('femalePct', 0)}% | पुरुष: {demo.get('malePct', 0)}% | अन्य: {demo.get('otherGenderPct', 0)}% | दलित/जनजाति पहुँच: {demo.get('dalitJanajatiPct', 0)}% | प्राथमिकता वर्ग सहायता प्राप्त: {d['6_inclusionCitizenFriendly']['assistedCitizensCount']} जना।",
        },
        {
            "no": 6,
            "title": "सेवा गुणस्तर तथा सेवाग्राही सन्तुष्टि",
            "content": f"सेवाग्राही सन्तुष्टि दर: {d['2_citizenSatisfaction']['satisfactionRatePct']}% (औसत स्कोर {d['2_citizenSatisfaction']['avgRatingOutOf5']}/५)।",
        },
        {
            "no": 7,
            "title": "सेवा गुणस्तर मापदण्डको पालना",
            "content": f"नागरिक बडापत्रमा तोकिएको समय (SLA) भित्र सम्पन्न सेवा दर: {d['1_serviceAccessDelivery']['slaCompliancePct']}% ({d['1_serviceAccessDelivery']['withinSlaCount']} सेवा)।",
        },
        {
            "no": 8,
            "title": "सेवाग्राही प्रतिक्रिया र सन्तुष्टि",
            "content": f"जम्मा संकलित प्रतिक्रिया: {d['2_citizenSatisfaction']['totalFeedbacks']} (QR: {d['2_citizenSatisfaction']['channelUsage']['qr']['pct']}%, अनलाइन: {d['2_citizenSatisfaction']['channelUsage']['online']['pct']}%, पेटिका: {d['2_citizenSatisfaction']['channelUsage']['feedback_box']['pct']}%)।",
        },
        {
            "no": 9,
            "title": "गुनासो व्यवस्थापनको अवस्था",
            "content": f"कुल गुनासो: {d['2_citizenSatisfaction']['totalGrievances']} | समाधान भएका: {d['2_citizenSatisfaction']['resolvedGrievances']} ({d['2_citizenSatisfaction']['grievanceResolutionPct']}%)।",
        },
        {
            "no": 10,
            "title": "मानव स्रोत व्यवस्थापन",
            "content": f"क) कार्यरत जनशक्ति: स्थायी {hr.get('permanentStaff', 0)}, करार {hr.get('contractStaff', 0)}, अन्य {hr.get('otherStaff', 0)}। ख) तालिम प्राप्त: {hr.get('trainedStaffPct', 0)}% | अनुपस्थित दर: {hr.get('absenteeRatePct', 0)}% | कर्मचारी सन्तुष्टि: {hr.get('staffSatisfactionPct', 0)}%।",
        },
        {"no": 11, "title": "भौतिक पूर्वाधार तथा सुविधा", "content": n.get("physicalInfra", "")},
        {
            "no": 12,
            "title": "सूचना प्रविधि (ICT) व्यवस्था",
            "content": f"{n.get('ictSetup', '')} (डिजिटल प्रवाह: {d['5_digitalIctUsage'].get('digitalDeliveryPct', 0)}%, अनलाइन सेवा: {d['5_digitalIctUsage'].get('onlineApplicationServicesCount', 0)}, अनलाइन भुक्तानी: {d['5_digitalIctUsage'].get('onlinePaymentServicesCount', 0)})।",
        },
        {
            "no": 13,
            "title": "वित्तीय प्रगति",
            "content": f"स्थानीय स्रोत साझेदारी: {fin.get('localSourceSharePct', 0)}% | सेवा शुल्कबाट प्राप्त राजस्व: रू. {fin.get('serviceFeeRevenueNpr', 0):,} | दिगो सञ्चालन योजना (Business Plan): {'उपलब्ध छ' if fin.get('hasBusinessPlan') else 'तयारी क्रममा'}।",
        },
        {
            "no": 14,
            "title": "वार्षिक बजेट तथा खर्च विवरण",
            "content": f"विनियोजित वार्षिक बजेट: रू. {fin.get('annualBudgetNpr', 0):,} | यथार्थ वार्षिक खर्च: रू. {fin.get('annualExpenseNpr', 0):,}।",
        },
        {
            "no": 15,
            "title": "समन्वय, अनुगमन तथा रिपोर्टिङ",
            "content": f"समन्वय समिति बैठक: {d['8_coordinationMonitoringImprovement'].get('quarterlyMeetingsCount', 0)} पटक | अनुगमन: {d['8_coordinationMonitoringImprovement'].get('monitoringVisitsCount', 0)} पटक | सुधार कार्यान्वयन: {d['8_coordinationMonitoringImprovement'].get('implementedImprovementsPct', 0)}% | सङ्घ/प्रदेश समन्वय: {d['8_coordinationMonitoringImprovement'].get('federalProvincialActivitiesCount', 0)} क्रियाकलाप।",
        },
        {"no": 16, "title": "प्रमुख उपलब्धिहरू", "content": n.get("keyAchievements", "")},
        {"no": 17, "title": "देखिएका चुनौतीहरू र जोखिमहरू", "content": n.get("challengesAndRisks", "")},
        {"no": 18, "title": "सुधारका उपाय तथा आगामी कार्ययोजना", "content": n.get("improvementPlan", "")},
        {"no": 19, "title": "निष्कर्ष", "content": n.get("conclusion", "")},
        {"no": 20, "title": "फोटो तथा अन्य प्रमाण", "content": n.get("photosAndEvidence", "")},
    ]

    return {
        "fiscalYear": fiscalYear,
        "wardNumber": wardNumber,
        "generatedAt": datetime.utcnow().isoformat(),
        "kpiSummary": d,
        "sections": sections,
    }


# ---------------------------------------------------------------------------
# दफा १०(३) आलोपालो कार्यतालिका, दफा १३ समन्वय समिति, अनुसूची-५ फाराम, दफा ९(२) मर्मत सूचना
# ---------------------------------------------------------------------------

class RosterCreatePayload(BaseModel):
    wardNumber: int = Field(default=0, ge=0, le=50)
    staffName: str = Field(min_length=1, max_length=160)
    designation: Optional[str] = Field(default="", max_length=120)
    ossdRole: str = Field(default="ossd_assistant")
    deskCode: str = Field(default="help_desk")
    shiftLabel: str = Field(default="आइतबार–शुक्रबार (१०:००–१७:००)", max_length=60)
    backupStaffName: Optional[str] = Field(default="", max_length=160)
    contactPhone: Optional[str] = Field(default="", max_length=30)
    isTrained: bool = Field(default=True)


@router.get("/roster")
def list_ossd_roster(
    wardNumber: Optional[int] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    q = ctx.filter_query(db.query(OssdStaffRoster), OssdStaffRoster)
    if wardNumber is not None:
        q = q.filter(OssdStaffRoster.ward_number == wardNumber)
    rows = q.order_by(asc(OssdStaffRoster.desk_code), desc(OssdStaffRoster.created_at)).all()
    return {
        "roles": [{"code": k, "labelNp": v} for k, v in OSSD_STATUTORY_ROLES.items()],
        "items": [r.to_dict() for r in rows],
    }


@router.post("/roster")
def create_ossd_roster_entry(
    payload: RosterCreatePayload,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    role_key = payload.ossdRole if payload.ossdRole in OSSD_STATUTORY_ROLES else "ossd_assistant"
    desk_key = payload.deskCode if payload.deskCode in VALID_DESK_CODES else "help_desk"
    item = OssdStaffRoster(
        id=str(uuid.uuid4()),
        tenant_id=ctx.tenant_id,
        ward_number=payload.wardNumber,
        staff_name=payload.staffName.strip(),
        designation=(payload.designation or "").strip() or None,
        ossd_role=role_key,
        desk_code=desk_key,
        shift_label=payload.shiftLabel.strip(),
        backup_staff_name=(payload.backupStaffName or "").strip() or None,
        contact_phone=(payload.contactPhone or "").strip() or None,
        is_trained=payload.isTrained,
        is_active=True,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return item.to_dict()


@router.delete("/roster/{roster_id}")
def delete_ossd_roster_entry(
    roster_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    row = (
        ctx.filter_query(db.query(OssdStaffRoster), OssdStaffRoster)
        .filter(OssdStaffRoster.id == roster_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="कार्यतालिका अभिलेख फेला परेन।")
    db.delete(row)
    db.commit()
    return {"deleted": True, "id": roster_id}


class CommitteeMeetingCreatePayload(BaseModel):
    fiscalYear: str = Field(default="२०८३/०८४", max_length=20)
    meetingDateBs: str = Field(min_length=4, max_length=30)
    chairpersonName: Optional[str] = Field(default="प्रमुख / अध्यक्ष", max_length=160)
    rotatingWardChairWard: int = Field(default=1, ge=1, le=50)
    rotatingWardChairName: Optional[str] = Field(default="", max_length=160)
    femaleExecutiveMember: Optional[str] = Field(default="", max_length=160)
    memberSecretaryName: Optional[str] = Field(default="प्रशासन शाखा प्रमुख", max_length=160)
    agenda: Optional[str] = Field(default="", max_length=2000)
    decisions: Optional[str] = Field(default="", max_length=3000)
    improvementsIdentified: int = Field(default=0, ge=0)
    improvementsImplemented: int = Field(default=0, ge=0)


@router.get("/committee-meetings")
def list_committee_meetings(
    fiscalYear: Optional[str] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    q = ctx.filter_query(db.query(OssdCommitteeMeeting), OssdCommitteeMeeting)
    if fiscalYear and fiscalYear != "all":
        q = q.filter(OssdCommitteeMeeting.fiscal_year == fiscalYear)
    rows = q.order_by(desc(OssdCommitteeMeeting.meeting_no), desc(OssdCommitteeMeeting.created_at)).all()
    next_ward = ((rows[0].rotating_ward_chair_ward) % 12) + 1 if rows else 1
    return {
        "nextSuggestedWardRotation": next_ward,
        "totalMeetings": len(rows),
        "items": [r.to_dict() for r in rows],
    }


@router.post("/committee-meetings")
def create_committee_meeting(
    payload: CommitteeMeetingCreatePayload,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    count = (
        ctx.filter_query(db.query(OssdCommitteeMeeting), OssdCommitteeMeeting)
        .filter(OssdCommitteeMeeting.fiscal_year == payload.fiscalYear)
        .count()
    )
    meeting = OssdCommitteeMeeting(
        id=str(uuid.uuid4()),
        tenant_id=ctx.tenant_id,
        fiscal_year=payload.fiscalYear.strip(),
        meeting_no=count + 1,
        meeting_date_bs=payload.meetingDateBs.strip(),
        chairperson_name=(payload.chairpersonName or "").strip() or "प्रमुख / अध्यक्ष",
        rotating_ward_chair_ward=payload.rotatingWardChairWard,
        rotating_ward_chair_name=(payload.rotatingWardChairName or "").strip() or None,
        female_executive_member=(payload.femaleExecutiveMember or "").strip() or None,
        member_secretary_name=(payload.memberSecretaryName or "").strip() or "प्रशासन शाखा प्रमुख",
        agenda=(payload.agenda or "").strip() or None,
        decisions=(payload.decisions or "").strip() or None,
        improvements_identified=payload.improvementsIdentified,
        improvements_implemented=payload.improvementsImplemented,
    )
    db.add(meeting)
    db.commit()
    db.refresh(meeting)
    return meeting.to_dict()


class OnboardingUpdatePayload(BaseModel):
    localLevelName: Optional[str] = ""
    district: Optional[str] = ""
    province: Optional[str] = ""
    centerLocationType: Optional[str] = "palika"
    wardNo: Optional[str] = ""
    hasRegularInternet: Optional[bool] = True
    hasPowerBackup: Optional[bool] = True
    hasBasicComputers: Optional[bool] = True
    hasExecutiveDecision: Optional[bool] = True
    chiefName: Optional[str] = ""
    chiefDesignation: Optional[str] = "प्रमुख प्रशासकीय अधिकृत"
    chiefPhone: Optional[str] = ""
    chiefEmail: Optional[str] = ""
    adminName: Optional[str] = ""
    adminDesignation: Optional[str] = "सूचना प्रविधि अधिकृत"
    adminPhone: Optional[str] = ""
    adminEmail: Optional[str] = ""
    costSharingRequired: Optional[bool] = False
    localCostSharePct: Optional[float] = 0.0
    budgetAllocatedStatus: Optional[str] = "allocated"
    auditStatus: Optional[str] = "committed"
    trainingStatus: Optional[str] = "planned"
    certifyingCaoName: Optional[str] = ""
    certifyingCaoContact: Optional[str] = ""


@router.get("/onboarding-form")
def get_onboarding_form(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    row = (
        db.query(OssdOnboardingRequest)
        .filter(OssdOnboardingRequest.tenant_id == ctx.tenant_id)
        .first()
    )
    if not row:
        row = OssdOnboardingRequest(id=str(uuid.uuid4()), tenant_id=ctx.tenant_id)
        db.add(row)
        db.commit()
        db.refresh(row)
    return row.to_dict()


@router.put("/onboarding-form")
def save_onboarding_form(
    payload: OnboardingUpdatePayload,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    row = (
        db.query(OssdOnboardingRequest)
        .filter(OssdOnboardingRequest.tenant_id == ctx.tenant_id)
        .first()
    )
    if not row:
        row = OssdOnboardingRequest(id=str(uuid.uuid4()), tenant_id=ctx.tenant_id)
        db.add(row)

    mapping = {
        "localLevelName": "local_level_name",
        "district": "district",
        "province": "province",
        "centerLocationType": "center_location_type",
        "wardNo": "ward_no",
        "hasRegularInternet": "has_regular_internet",
        "hasPowerBackup": "has_power_backup",
        "hasBasicComputers": "has_basic_computers",
        "hasExecutiveDecision": "has_executive_decision",
        "chiefName": "chief_name",
        "chiefDesignation": "chief_designation",
        "chiefPhone": "chief_phone",
        "chiefEmail": "chief_email",
        "adminName": "admin_name",
        "adminDesignation": "admin_designation",
        "adminPhone": "admin_phone",
        "adminEmail": "admin_email",
        "costSharingRequired": "cost_sharing_required",
        "localCostSharePct": "local_cost_share_pct",
        "budgetAllocatedStatus": "budget_allocated_status",
        "auditStatus": "audit_status",
        "trainingStatus": "training_status",
        "certifyingCaoName": "certifying_cao_name",
        "certifyingCaoContact": "certifying_cao_contact",
    }
    data = payload.model_dump(exclude_none=True)
    for k, col in mapping.items():
        if k in data:
            setattr(row, col, data[k])

    db.commit()
    db.refresh(row)
    return row.to_dict()


class MaintenanceNoticePayload(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    message: str = Field(min_length=2, max_length=1500)
    scheduledWindow: Optional[str] = Field(default="", max_length=120)
    paperFallbackNote: Optional[str] = Field(
        default="प्रणाली अवरुद्ध अवधिमा कागजी प्रक्रियाबाट सेवा प्रवाह हुनेछ र प्रणाली सुचारु भएपछि विवरण प्रविष्टि गरिनेछ (दफा ९(२)-(३))।",
        max_length=300,
    )
    isActive: bool = Field(default=True)


@router.get("/maintenance/active")
def get_active_maintenance_notices(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """सार्वजनिक सक्रिय मर्मत सम्भार पूर्व-सूचना (TV डिस्प्ले र कन्सोलका लागि — दफा ९(२))."""
    rows = (
        ctx.filter_query(db.query(OssdMaintenanceNotice), OssdMaintenanceNotice)
        .filter(OssdMaintenanceNotice.is_active.is_(True))
        .order_by(desc(OssdMaintenanceNotice.created_at))
        .limit(5)
        .all()
    )
    return [r.to_dict() for r in rows]


@router.post("/maintenance")
def create_maintenance_notice(
    payload: MaintenanceNoticePayload,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    actor = getattr(current_user, "full_name", None) or getattr(current_user, "email", "प्रणाली एडमिन")
    notice = OssdMaintenanceNotice(
        id=str(uuid.uuid4()),
        tenant_id=ctx.tenant_id,
        title=payload.title.strip(),
        message=payload.message.strip(),
        scheduled_window=(payload.scheduledWindow or "").strip() or None,
        paper_fallback_note=(payload.paperFallbackNote or "").strip() or None,
        is_active=payload.isActive,
        created_by=actor,
    )
    db.add(notice)
    db.commit()
    db.refresh(notice)
    return notice.to_dict()


@router.patch("/maintenance/{notice_id}/deactivate")
def deactivate_maintenance_notice(
    notice_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    row = (
        ctx.filter_query(db.query(OssdMaintenanceNotice), OssdMaintenanceNotice)
        .filter(OssdMaintenanceNotice.id == notice_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="मर्मत सूचना फेला परेन।")
    row.is_active = False
    db.commit()
    db.refresh(row)
    return row.to_dict()
