"""Integrated Public & Admin Open Citizen Training Portal Router."""
from datetime import datetime
from typing import Any, Dict, Optional
import uuid

from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, UploadFile
from sqlalchemy.orm import Session

from api.routers.open_procurement import public_portal_limiter, save_strict_portal_document
from core.database import get_db
from core.permissions import require_admin_access, require_staff_access
from core.tenant import TenantContext, get_tenant_context
from models.fiscal_year import FiscalYear
from models.municipality import MunicipalityProfile
from models.open_procurement_training import (
    TrainingApplication,
    TrainingCertificate,
    TrainingProgram,
)

router = APIRouter(
    prefix="/api/v1/open-training",
    tags=["Open Citizen Training & Certificate Portal"],
)


def _active_fy(db: Session, ctx: TenantContext) -> str:
    curr = (
        ctx.filter_query(db.query(FiscalYear), FiscalYear)
        .filter(FiscalYear.is_current.is_(True))
        .first()
    )
    return curr.year_np if (curr and curr.year_np) else "२०८३/०८४"


def _municipality_header(db: Session, ctx: TenantContext) -> Dict[str, str]:
    profile = ctx.filter_query(db.query(MunicipalityProfile), MunicipalityProfile).first()
    return {
        "municipalityName": (profile.name_np if profile and profile.name_np else None)
        or (ctx.tenant.name_np if ctx.tenant and ctx.tenant.name_np else "स्थानीय तह"),
        "province": (profile.province if profile and profile.province else ""),
        "address": (profile.office_address if profile and hasattr(profile, "office_address") and profile.office_address else "")
        or (profile.district if profile and profile.district else ""),
        "logoUrl": (profile.logo_url if profile and hasattr(profile, "logo_url") and profile.logo_url else "") or "",
    }


def _safe_float(val: Any) -> float:
    try:
        if val is None or val == "":
            return 0.0
        return float(str(val).replace(",", "").strip())
    except (TypeError, ValueError):
        return 0.0


def _normalize_citizenship(raw: str) -> str:
    nep_to_eng = str.maketrans("०१२३४५६७८९", "0123456789")
    return "".join(ch for ch in str(raw or "").translate(nep_to_eng).strip() if ch.isalnum() or ch in "-/")


def _parse_optional_dt(val: Any) -> Optional[datetime]:
    if not val:
        return None
    if isinstance(val, datetime):
        return val
    try:
        return datetime.fromisoformat(str(val).replace("Z", "+00:00")).replace(tzinfo=None)
    except ValueError:
        return None


def _client_key(request: Request, scope: str) -> str:
    ip = (request.headers.get("x-forwarded-for") or "").split(",")[0].strip() or (
        request.client.host if request.client else "unknown"
    )
    return f"{scope}:{ip}"


# ---------------------------------------------------------------------------
# Public Endpoints (Citizen Portal)
# ---------------------------------------------------------------------------

@router.get("/public-programs")
def list_public_training_programs(
    sectorTheme: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    fy = _active_fy(db, ctx)
    pq = ctx.filter_query(db.query(TrainingProgram), TrainingProgram).filter(
        TrainingProgram.status.in_(("open", "ongoing", "completed", "closed"))
    )
    if sectorTheme and sectorTheme != "all":
        pq = pq.filter(TrainingProgram.sector_theme == sectorTheme)
    programs = pq.order_by(TrainingProgram.created_at.desc()).all()

    if search:
        s = search.strip().lower()
        programs = [p for p in programs if s in (p.title or "").lower() or s in (p.trainer_or_institute or "").lower()]

    # Aggregate application counts only (never expose citizen PII)
    app_counts: Dict[str, int] = {}
    selected_counts: Dict[str, int] = {}
    for pid, sel_status in ctx.filter_query(
        db.query(TrainingApplication.program_id, TrainingApplication.selection_status),
        TrainingApplication,
    ).all():
        app_counts[pid] = app_counts.get(pid, 0) + 1
        if sel_status == "selected":
            selected_counts[pid] = selected_counts.get(pid, 0) + 1

    out = []
    for p in programs:
        d = p.to_dict()
        d["applicantCount"] = app_counts.get(p.id, 0)
        d["selectedCount"] = selected_counts.get(p.id, 0)
        out.append(d)

    return {**_municipality_header(db, ctx), "fiscalYear": fy, "items": out}


@router.post("/upload-doc")
async def upload_training_supporting_doc(
    request: Request,
    file: UploadFile = File(...),
):
    public_portal_limiter.hit_or_raise(_client_key(request, "training_upload"))
    return await save_strict_portal_document(file)


@router.post("/programs/{program_id}/apply", status_code=201)
def apply_to_training_public(
    program_id: str,
    request: Request,
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    public_portal_limiter.hit_or_raise(_client_key(request, "training_apply"))
    prog = (
        ctx.filter_query(db.query(TrainingProgram), TrainingProgram)
        .filter(TrainingProgram.id == program_id)
        .first()
    )
    if not prog:
        raise HTTPException(status_code=404, detail="तालिम कार्यक्रम फेला परेन।")
    if not prog.is_accepting_applications():
        raise HTTPException(
            status_code=400,
            detail="यस तालिमको अनलाइन आवेदन म्याद समाप्त भइसकेको वा बन्द भएको छ।",
        )

    name = str(payload.get("applicantName") or "").strip()
    cit = _normalize_citizenship(payload.get("citizenshipNo") or "")
    phone = str(payload.get("phone") or "").strip()
    if not name or not cit or not phone:
        raise HTTPException(status_code=400, detail="नाम, नागरिकता नं. र फोन नं. अनिवार्य छ।")

    # Duplicate application guard per (tenant, program, normalized citizenship_no)
    existing = (
        ctx.filter_query(db.query(TrainingApplication), TrainingApplication)
        .filter(
            TrainingApplication.program_id == program_id,
            TrainingApplication.citizenship_no == cit,
        )
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=409,
            detail=f"नागरिकता नं. {cit} बाट यस तालिममा आवेदन दर्ता भइसकेको छ (दर्ता कोड: {existing.registration_code})।",
        )

    reg_code = f"TRN-{uuid.uuid4().hex[:8].upper()}"
    app_row = TrainingApplication(
        id=str(uuid.uuid4()),
        tenant_id=ctx.write_tenant_id,
        program_id=program_id,
        registration_code=reg_code,
        applicant_name=name,
        citizenship_no=cit,
        ward_no=int(_safe_float(payload.get("wardNo") or 1)) or 1,
        phone=phone,
        email=str(payload.get("email") or "").strip() or None,
        target_category=str(payload.get("targetCategory") or "खुला"),
        qualification=str(payload.get("qualification") or "").strip() or None,
        motivation=str(payload.get("motivation") or "").strip() or None,
        supporting_doc_url=payload.get("supportingDocUrl"),
        selection_status="applied",
    )
    db.add(app_row)
    db.commit()
    db.refresh(app_row)
    return app_row.to_public_track_dict()


@router.get("/track")
def track_training_application_public(
    code: str = Query(..., min_length=4),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    app_row = (
        ctx.filter_query(db.query(TrainingApplication), TrainingApplication)
        .filter(TrainingApplication.registration_code == code.strip())
        .first()
    )
    if not app_row:
        raise HTTPException(status_code=404, detail="तालिम दर्ता कोड फेला परेन।")
    prog = db.query(TrainingProgram).filter(TrainingProgram.id == app_row.program_id).first()
    cert = (
        ctx.filter_query(db.query(TrainingCertificate), TrainingCertificate)
        .filter(TrainingCertificate.application_id == app_row.id, TrainingCertificate.is_revoked.is_(False))
        .first()
    )
    res = app_row.to_public_track_dict()
    res["programTitle"] = prog.title if prog else ""
    res["startDateBs"] = prog.start_date_bs if prog else ""
    res["venue"] = prog.venue if prog else ""
    res["certificateQrToken"] = cert.qr_token if cert else None
    res["certificateNo"] = cert.certificate_no if cert else None
    return res


@router.get("/verify-certificate/{qr_token}")
def verify_training_certificate_public(
    qr_token: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    cert = (
        ctx.filter_query(db.query(TrainingCertificate), TrainingCertificate)
        .filter(TrainingCertificate.qr_token == qr_token.strip())
        .first()
    )
    if not cert:
        raise HTTPException(status_code=404, detail="प्रमाणपत्र टोकन फेला परेन वा अमान्य छ।")
    return {
        "valid": not bool(cert.is_revoked),
        "certificate": cert.to_dict(mask_citizenship=True),
        **_municipality_header(db, ctx),
    }


# ---------------------------------------------------------------------------
# Staff / Admin Endpoints (RBAC Protected)
# ---------------------------------------------------------------------------

@router.get("/programs")
def list_training_programs_admin(
    fiscalYear: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    q = ctx.filter_query(db.query(TrainingProgram), TrainingProgram)
    if fiscalYear and fiscalYear != "all":
        q = q.filter(TrainingProgram.fiscal_year == fiscalYear)
    programs = q.order_by(TrainingProgram.created_at.desc()).all()

    app_counts: Dict[str, int] = {}
    sel_counts: Dict[str, int] = {}
    for pid, sel in ctx.filter_query(
        db.query(TrainingApplication.program_id, TrainingApplication.selection_status),
        TrainingApplication,
    ).all():
        app_counts[pid] = app_counts.get(pid, 0) + 1
        if sel == "selected":
            sel_counts[pid] = sel_counts.get(pid, 0) + 1

    out = []
    for p in programs:
        d = p.to_dict()
        d["applicantCount"] = app_counts.get(p.id, 0)
        d["selectedCount"] = sel_counts.get(p.id, 0)
        out.append(d)
    return {"items": out}


@router.post("/programs", status_code=201)
def create_training_program_admin(
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    title = str(payload.get("title") or "").strip()
    if not title:
        raise HTTPException(status_code=400, detail="तालिमको शीर्षक अनिवार्य छ।")
    fy = str(payload.get("fiscalYear") or _active_fy(db, ctx))
    prog = TrainingProgram(
        id=str(uuid.uuid4()),
        tenant_id=ctx.write_tenant_id,
        fiscal_year=fy,
        program_code=str(payload.get("programCode") or f"TP-{uuid.uuid4().hex[:6].upper()}"),
        title=title,
        sector_theme=str(payload.get("sectorTheme") or "सीप विकास र स्वरोजगार"),
        trainer_or_institute=str(payload.get("trainerOrInstitute") or "पालिका तालिम केन्द्र"),
        quota_seats=int(_safe_float(payload.get("quotaSeats") or 30)),
        target_group=str(payload.get("targetGroup") or "बेरोजगार युवा, महिला तथा लक्षित वर्ग"),
        venue=str(payload.get("venue") or "गाउँपालिका तालिम हल"),
        ward_no=int(_safe_float(payload.get("wardNo") or 0)),
        start_date_bs=payload.get("startDateBs") or "",
        end_date_bs=payload.get("endDateBs") or "",
        application_deadline_bs=payload.get("applicationDeadlineBs") or "",
        application_deadline_at=_parse_optional_dt(payload.get("applicationDeadlineAt")),
        duration_days=int(_safe_float(payload.get("durationDays") or 7)),
        description=payload.get("description") or "",
        status=str(payload.get("status") or "open"),
    )
    db.add(prog)
    db.commit()
    db.refresh(prog)
    return prog.to_dict()


@router.patch("/programs/{program_id}")
def update_training_program_admin(
    program_id: str,
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    prog = (
        ctx.filter_query(db.query(TrainingProgram), TrainingProgram)
        .filter(TrainingProgram.id == program_id)
        .first()
    )
    if not prog:
        raise HTTPException(status_code=404, detail="तालिम कार्यक्रम फेला परेन।")
    for field, attr in (
        ("status", "status"),
        ("quotaSeats", "quota_seats"),
        ("venue", "venue"),
        ("startDateBs", "start_date_bs"),
        ("endDateBs", "end_date_bs"),
    ):
        if field in payload:
            setattr(prog, attr, int(_safe_float(payload[field])) if attr == "quota_seats" else payload[field])
    db.commit()
    db.refresh(prog)
    return prog.to_dict()


@router.get("/programs/{program_id}/applications")
def list_training_applications_admin(
    program_id: str,
    selectionStatus: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    prog = (
        ctx.filter_query(db.query(TrainingProgram), TrainingProgram)
        .filter(TrainingProgram.id == program_id)
        .first()
    )
    if not prog:
        raise HTTPException(status_code=404, detail="तालिम कार्यक्रम फेला परेन।")

    q = ctx.filter_query(db.query(TrainingApplication), TrainingApplication).filter(
        TrainingApplication.program_id == program_id
    )
    if selectionStatus and selectionStatus != "all":
        q = q.filter(TrainingApplication.selection_status == selectionStatus)
    apps = q.order_by(TrainingApplication.applied_at.asc()).all()

    certs_by_app = {
        c.application_id: c
        for c in ctx.filter_query(db.query(TrainingCertificate), TrainingCertificate)
        .filter(TrainingCertificate.program_id == program_id, TrainingCertificate.is_revoked.is_(False))
        .all()
    }
    items = []
    for a in apps:
        d = a.to_dict()
        c = certs_by_app.get(a.id)
        d["certificate"] = c.to_dict() if c else None
        items.append(d)

    return {"program": prog.to_dict(), "items": items}


@router.post("/applications/{app_id}/status")
def update_training_application_status(
    app_id: str,
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    app_row = (
        ctx.filter_query(db.query(TrainingApplication), TrainingApplication)
        .filter(TrainingApplication.id == app_id)
        .first()
    )
    if not app_row:
        raise HTTPException(status_code=404, detail="तालिम आवेदन फेला परेन।")
    if "selectionStatus" in payload:
        st = str(payload["selectionStatus"]).lower()
        if st not in ("applied", "shortlisted", "selected", "rejected"):
            raise HTTPException(status_code=400, detail="अवैध छनोट अवस्था।")
        app_row.selection_status = st
    if "attendancePercent" in payload:
        app_row.attendance_percent = min(100.0, max(0.0, _safe_float(payload["attendancePercent"])))
    if "completionResult" in payload:
        app_row.completion_result = str(payload["completionResult"])
    if "adminRemarks" in payload:
        app_row.admin_remarks = str(payload["adminRemarks"] or "")
    db.commit()
    db.refresh(app_row)
    return app_row.to_dict()


@router.post("/programs/{program_id}/issue-certificate/{app_id}", status_code=201)
def issue_training_certificate_admin(
    program_id: str,
    app_id: str,
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    admin_user: Any = Depends(require_admin_access),
):
    prog = (
        ctx.filter_query(db.query(TrainingProgram), TrainingProgram)
        .filter(TrainingProgram.id == program_id)
        .first()
    )
    if not prog:
        raise HTTPException(status_code=404, detail="तालिम कार्यक्रम फेला परेन।")
    app_row = (
        ctx.filter_query(db.query(TrainingApplication), TrainingApplication)
        .filter(TrainingApplication.id == app_id, TrainingApplication.program_id == program_id)
        .first()
    )
    if not app_row:
        raise HTTPException(status_code=404, detail="सहभागीको आवेदन फेला परेन।")
    if app_row.selection_status != "selected":
        raise HTTPException(status_code=400, detail="प्रमाणपत्र जारी गर्न सहभागी 'छनोट (Selected)' भएको हुनुपर्छ।")

    existing = (
        ctx.filter_query(db.query(TrainingCertificate), TrainingCertificate)
        .filter(TrainingCertificate.application_id == app_id, TrainingCertificate.is_revoked.is_(False))
        .first()
    )
    if existing:
        return {"certificate": existing.to_dict(), **_municipality_header(db, ctx)}

    att_pct = _safe_float(payload.get("attendancePercent") or app_row.attendance_percent or 100)
    app_row.attendance_percent = att_pct
    app_row.completion_result = "completed"

    cert = TrainingCertificate(
        id=str(uuid.uuid4()),
        tenant_id=ctx.write_tenant_id,
        program_id=program_id,
        application_id=app_id,
        certificate_no=f"CERT-{prog.program_code}-{uuid.uuid4().hex[:6].upper()}",
        qr_token=f"TRNQR-{uuid.uuid4().hex[:14].upper()}",
        participant_name=app_row.applicant_name,
        citizenship_no=app_row.citizenship_no,
        ward_no=app_row.ward_no,
        training_title=prog.title,
        trainer_or_institute=prog.trainer_or_institute,
        start_date_bs=prog.start_date_bs,
        end_date_bs=prog.end_date_bs,
        attendance_percent=att_pct,
        grade_or_remark=str(payload.get("gradeOrRemark") or "सफलतापूर्वक सम्पन्न"),
        issued_date_bs=str(payload.get("issuedDateBs") or prog.end_date_bs or "२०८३/०९/०१"),
        issued_by_name=getattr(admin_user, "full_name", None) or "प्रमुख प्रशासकीय अधिकृत",
    )
    db.add(cert)
    db.commit()
    db.refresh(cert)
    return {"certificate": cert.to_dict(), **_municipality_header(db, ctx)}


@router.get("/certificates")
def list_training_certificates_admin(
    programId: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    q = ctx.filter_query(db.query(TrainingCertificate), TrainingCertificate)
    if programId:
        q = q.filter(TrainingCertificate.program_id == programId)
    rows = q.order_by(TrainingCertificate.issued_at.desc()).all()
    return {"items": [r.to_dict() for r in rows]}
