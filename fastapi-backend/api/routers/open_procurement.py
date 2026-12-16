"""Integrated Public e-Procurement, Consultancy Roster & Comparative Evaluation Router."""
from datetime import datetime
import logging
import os
import time
from typing import Any, Dict, List, Optional
import uuid

logger = logging.getLogger(__name__)

from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, UploadFile
from sqlalchemy.orm import Session

from core.database import get_db
from core.fiscal_year import get_tenant_active_fiscal_year
from core.permissions import require_admin_access, require_staff_access
from core.security import SlidingWindowRateLimiter
from core.tenant import TenantContext, get_tenant_context
from models.fiscal_year import FiscalYear
from models.municipality import MunicipalityProfile
from models.open_procurement_training import (
    ProcurementNotice,
    VendorRoster,
    VendorSubmission,
)
from models.procurement import Procurement

router = APIRouter(
    prefix="/api/v1/open-procurement",
    tags=["Open e-Procurement & Consultancy Portal"],
)

_STRICT_ALLOWED_EXTS = {".pdf", ".jpg", ".jpeg", ".png"}
_STRICT_ALLOWED_MIMES = {"application/pdf", "image/jpeg", "image/png"}
_UPLOAD_ROOT = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
    "uploads",
    "portal_docs",
)
os.makedirs(_UPLOAD_ROOT, exist_ok=True)

public_portal_limiter = SlidingWindowRateLimiter(max_attempts=25, window_seconds=300)


def _client_key(request: Request, scope: str) -> str:
    ip = (request.headers.get("x-forwarded-for") or "").split(",")[0].strip() or (
        request.client.host if request.client else "unknown"
    )
    return f"{scope}:{ip}"


async def save_strict_portal_document(file: UploadFile) -> Dict[str, Any]:
    """Strictly validates extension, MIME type, and file magic header (.pdf/.jpg/.png only)."""
    raw_name = file.filename or ""
    _, ext = os.path.splitext(raw_name)
    ext_lower = ext.lower()
    ctype = (file.content_type or "").lower().strip()

    if ext_lower not in _STRICT_ALLOWED_EXTS or (ctype and ctype not in _STRICT_ALLOWED_MIMES):
        raise HTTPException(
            status_code=400,
            detail="सुरक्षा नियम: केवल .pdf, .jpg वा .png फाइल मात्र अपलोड गर्न अनुमति छ।",
        )

    contents = await file.read()
    if not contents:
        raise HTTPException(status_code=400, detail="खाली फाइल अपलोड गर्न मिल्दैन।")
    if len(contents) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="फाइल साइज ५ MB भन्दा कम हुनुपर्छ।")

    # Verify magic signature matches extension (blocks disguised HTML/SVG/XML payloads)
    if ext_lower == ".pdf" and not contents.startswith(b"%PDF-"):
        raise HTTPException(status_code=400, detail="अमान्य PDF फाइल संरचना भेटियो।")
    if ext_lower == ".png" and not contents.startswith(b"\x89PNG\r\n\x1a\n"):
        raise HTTPException(status_code=400, detail="अमान्य PNG तस्बिर संरचना भेटियो।")
    if ext_lower in (".jpg", ".jpeg") and not contents.startswith(b"\xff\xd8\xff"):
        raise HTTPException(status_code=400, detail="अमान्य JPG तस्बिर संरचना भेटियो।")

    fname = f"doc-{int(time.time() * 1000)}-{uuid.uuid4().hex[:8]}{ext_lower}"
    path = os.path.join(_UPLOAD_ROOT, fname)
    with open(path, "wb") as f:
        f.write(contents)

    return {"url": f"/uploads/portal_docs/{fname}", "filename": fname, "size": len(contents)}


def _active_fy(db: Session, ctx: TenantContext) -> str:
    return get_tenant_active_fiscal_year(db, ctx)


def _municipality_header(db: Session, ctx: TenantContext) -> Dict[str, str]:
    profile = ctx.filter_query(db.query(MunicipalityProfile), MunicipalityProfile).first()
    return {
        "municipalityName": (profile.name_np if profile and profile.name_np else None)
        or (ctx.tenant.name_np if ctx.tenant and ctx.tenant.name_np else "स्थानीय तह"),
        "province": (profile.province if profile and profile.province else ""),
        "address": (profile.office_address if profile and hasattr(profile, "office_address") and profile.office_address else "")
        or (profile.district if profile and profile.district else ""),
    }


def _safe_float(val: Any) -> float:
    try:
        if val is None or val == "":
            return 0.0
        return float(str(val).replace(",", "").strip())
    except (TypeError, ValueError):
        return 0.0


def _parse_optional_dt(val: Any) -> Optional[datetime]:
    if not val:
        return None
    if isinstance(val, datetime):
        return val
    try:
        return datetime.fromisoformat(str(val).replace("Z", "+00:00")).replace(tzinfo=None)
    except ValueError:
        return None


# ---------------------------------------------------------------------------
# Public Endpoints (Rate-Limited, Tenant-Scoped, Non-Sensitive Projections)
# ---------------------------------------------------------------------------

@router.get("/public-overview")
def get_public_procurement_overview(
    noticeType: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Public view of published notices & approved vendor roster directory."""
    fy = _active_fy(db, ctx)
    nq = ctx.filter_query(db.query(ProcurementNotice), ProcurementNotice).filter(
        ProcurementNotice.status.in_(("open", "evaluation", "awarded", "closed"))
    )
    if noticeType and noticeType != "all":
        nq = nq.filter(ProcurementNotice.notice_type == noticeType)
    notices = nq.order_by(ProcurementNotice.created_at.desc()).all()

    if search:
        s = search.strip().lower()
        notices = [n for n in notices if s in (n.title or "").lower() or s in (n.notice_no or "").lower()]

    approved_vendors = (
        ctx.filter_query(db.query(VendorRoster), VendorRoster)
        .filter(VendorRoster.approval_status == "approved")
        .order_by(VendorRoster.created_at.desc())
        .all()
    )

    sub_counts: Dict[str, int] = {}
    for srow in ctx.filter_query(db.query(VendorSubmission.notice_id), VendorSubmission).all():
        sub_counts[srow[0]] = sub_counts.get(srow[0], 0) + 1

    notice_dicts = []
    for n in notices:
        d = n.to_dict()
        d["submissionCount"] = sub_counts.get(n.id, 0)
        notice_dicts.append(d)

    return {
        **_municipality_header(db, ctx),
        "fiscalYear": fy,
        "notices": notice_dicts,
        "approvedVendors": [v.to_public_dict() for v in approved_vendors],
    }


@router.post("/upload-doc")
async def upload_procurement_portal_doc(
    request: Request,
    file: UploadFile = File(...),
):
    """Public rate-limited strict PDF/JPG/PNG upload for vendor/bidder documents."""
    public_portal_limiter.hit_or_raise(_client_key(request, "proc_upload"))
    return await save_strict_portal_document(file)


@router.post("/vendor-roster", status_code=201)
def register_vendor_roster_public(
    request: Request,
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    public_portal_limiter.hit_or_raise(_client_key(request, "vendor_roster"))
    firm_name = str(payload.get("firmName") or "").strip()
    pan_vat = str(payload.get("panVatNo") or "").strip()
    if not firm_name or not pan_vat:
        raise HTTPException(status_code=400, detail="फर्म/व्यक्तिको नाम र PAN/VAT नं. अनिवार्य छ।")

    existing = (
        ctx.filter_query(db.query(VendorRoster), VendorRoster)
        .filter(VendorRoster.pan_vat_no == pan_vat)
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=409,
            detail=f"PAN/VAT नं. {pan_vat} पहिले नै दर्ता भइसकेको छ (दर्ता कोड: {existing.roster_token})।",
        )

    token = f"VR-{uuid.uuid4().hex[:8].upper()}"
    vr = VendorRoster(
        id=str(uuid.uuid4()),
        tenant_id=ctx.write_tenant_id,
        firm_name=firm_name,
        contact_person=str(payload.get("contactPerson") or "").strip() or None,
        pan_vat_no=pan_vat,
        registration_no=str(payload.get("registrationNo") or "").strip() or None,
        tax_clearance_fy=str(payload.get("taxClearanceFy") or "").strip() or None,
        tax_clearance_url=payload.get("taxClearanceUrl"),
        registration_doc_url=payload.get("registrationDocUrl"),
        vendor_type=str(payload.get("vendorType") or "supplier"),
        sector_category=str(payload.get("sectorCategory") or "सामान्य आपूर्ति"),
        ward_no=int(_safe_float(payload.get("wardNo") or 0)),
        address=str(payload.get("address") or "").strip() or None,
        phone=str(payload.get("phone") or "").strip() or None,
        email=str(payload.get("email") or "").strip() or None,
        roster_token=token,
        approval_status="pending",
    )
    db.add(vr)
    db.commit()
    db.refresh(vr)
    return vr.to_public_dict()


@router.get("/vendor-track")
def track_vendor_roster_public(
    panOrToken: str = Query(..., min_length=3),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    key = panOrToken.strip()
    v = (
        ctx.filter_query(db.query(VendorRoster), VendorRoster)
        .filter((VendorRoster.roster_token == key) | (VendorRoster.pan_vat_no == key))
        .first()
    )
    if not v:
        raise HTTPException(status_code=404, detail="दर्ता विवरण फेला परेन।")
    return {
        **v.to_public_dict(),
        "reviewedAt": v.reviewed_at.isoformat() if v.reviewed_at else None,
        "remarks": v.remarks or "",
    }


@router.post("/notices/{notice_id}/submit", status_code=201)
def submit_bid_or_proposal_public(
    notice_id: str,
    request: Request,
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    public_portal_limiter.hit_or_raise(_client_key(request, "bid_submit"))
    notice = (
        ctx.filter_query(db.query(ProcurementNotice), ProcurementNotice)
        .filter(ProcurementNotice.id == notice_id)
        .first()
    )
    if not notice:
        raise HTTPException(status_code=404, detail="खरिद/परामर्श सूचना फेला परेन।")
    if notice.is_deadline_passed():
        raise HTTPException(
            status_code=400,
            detail="यस सूचनाको आवेदन म्याद समाप्त भइसकेकाले दरभाउ/प्रस्ताव पेश गर्न मिल्दैन।",
        )

    vendor_name = str(payload.get("vendorName") or "").strip()
    pan_vat = str(payload.get("panVatNo") or "").strip()
    if not vendor_name or not pan_vat:
        raise HTTPException(status_code=400, detail="फर्म/परामर्शदाताको नाम र PAN/VAT नं. अनिवार्य छ।")

    # Prevent duplicate submission on same notice by same PAN unless edited by staff
    dup = (
        ctx.filter_query(db.query(VendorSubmission), VendorSubmission)
        .filter(VendorSubmission.notice_id == notice_id, VendorSubmission.pan_vat_no == pan_vat)
        .first()
    )
    if dup:
        raise HTTPException(
            status_code=409,
            detail=f"PAN/VAT {pan_vat} बाट यस सूचनामा पहिले नै प्रस्ताव पेश भइसकेको छ (कोड: {dup.submission_code})।",
        )

    item_rates = payload.get("itemRates") or []
    computed_total = 0.0
    cleaned_rates: List[Dict[str, Any]] = []
    if isinstance(item_rates, list) and item_rates:
        for r in item_rates:
            qty = _safe_float(r.get("qty") or 1)
            rate = _safe_float(r.get("unitRate") or 0)
            line_total = round(qty * rate, 2)
            computed_total += line_total
            cleaned_rates.append({
                "itemName": str(r.get("itemName") or ""),
                "unit": str(r.get("unit") or ""),
                "qty": qty,
                "unitRate": rate,
                "lineTotal": line_total,
            })

    quoted = round(computed_total, 2) if computed_total > 0 else round(_safe_float(payload.get("quotedAmountNpr")), 2)
    if quoted <= 0:
        raise HTTPException(status_code=400, detail="वैध कबोल रकम (रु.) वा दररेट उल्लेख गर्नुहोस्।")

    roster = (
        ctx.filter_query(db.query(VendorRoster), VendorRoster)
        .filter(VendorRoster.pan_vat_no == pan_vat)
        .first()
    )
    sub_code = f"SUB-{uuid.uuid4().hex[:8].upper()}"
    sub = VendorSubmission(
        id=str(uuid.uuid4()),
        tenant_id=ctx.write_tenant_id,
        notice_id=notice_id,
        vendor_id=roster.id if roster else None,
        vendor_name=vendor_name,
        pan_vat_no=pan_vat,
        phone=str(payload.get("phone") or "").strip() or None,
        email=str(payload.get("email") or "").strip() or None,
        submission_code=sub_code,
        item_rates_json=cleaned_rates,
        quoted_amount_npr=quoted,
        technical_proposal_summary=payload.get("technicalProposalSummary") or "",
        technical_doc_url=payload.get("technicalDocUrl"),
        financial_doc_url=payload.get("financialDocUrl"),
        sealed_lock_status="sealed",
        selection_result="submitted",
    )
    db.add(sub)
    db.commit()
    db.refresh(sub)
    return sub.to_public_track_dict()


@router.get("/track")
def track_submission_public(
    code: str = Query(..., min_length=4),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    sub = (
        ctx.filter_query(db.query(VendorSubmission), VendorSubmission)
        .filter(VendorSubmission.submission_code == code.strip())
        .first()
    )
    if not sub:
        raise HTTPException(status_code=404, detail="पेश गरिएको प्रस्ताव कोड फेला परेन।")
    notice = db.query(ProcurementNotice).filter(ProcurementNotice.id == sub.notice_id).first()
    res = sub.to_public_track_dict()
    res["noticeTitle"] = notice.title if notice else ""
    res["noticeStatus"] = notice.status if notice else ""
    return res


# ---------------------------------------------------------------------------
# Staff / Admin Endpoints (RBAC Protected)
# ---------------------------------------------------------------------------

@router.get("/rosters")
def list_vendor_rosters_admin(
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    q = ctx.filter_query(db.query(VendorRoster), VendorRoster)
    if status and status != "all":
        q = q.filter(VendorRoster.approval_status == status)
    rows = q.order_by(VendorRoster.created_at.desc()).all()
    return {"items": [r.to_dict() for r in rows]}


@router.post("/rosters/{roster_id}/decision")
def decide_vendor_roster(
    roster_id: str,
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    admin_user: Any = Depends(require_admin_access),
):
    vr = (
        ctx.filter_query(db.query(VendorRoster), VendorRoster)
        .filter(VendorRoster.id == roster_id)
        .first()
    )
    if not vr:
        raise HTTPException(status_code=404, detail="आपूर्तिकर्ता/परामर्शदाता फेला परेन।")
    decision = str(payload.get("decision") or "").strip().lower()
    if decision not in ("approved", "rejected", "pending"):
        raise HTTPException(status_code=400, detail="अवैध निर्णय मान (approved/rejected) दिनुहोस्।")
    vr.approval_status = decision
    vr.remarks = payload.get("remarks") or vr.remarks
    vr.reviewed_by = getattr(admin_user, "full_name", None) or getattr(admin_user, "email", "CAO")
    vr.reviewed_at = datetime.utcnow()
    db.commit()
    db.refresh(vr)
    return vr.to_dict()


@router.get("/notices")
def list_procurement_notices_admin(
    fiscalYear: Optional[str] = Query(None),
    noticeType: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    q = ctx.filter_query(db.query(ProcurementNotice), ProcurementNotice)
    if fiscalYear and fiscalYear != "all":
        q = q.filter(ProcurementNotice.fiscal_year == fiscalYear)
    if noticeType and noticeType != "all":
        q = q.filter(ProcurementNotice.notice_type == noticeType)
    rows = q.order_by(ProcurementNotice.created_at.desc()).all()

    counts: Dict[str, int] = {}
    for nid, in ctx.filter_query(db.query(VendorSubmission.notice_id), VendorSubmission).all():
        counts[nid] = counts.get(nid, 0) + 1

    out = []
    for n in rows:
        d = n.to_dict()
        d["submissionCount"] = counts.get(n.id, 0)
        out.append(d)
    return {"items": out}


@router.post("/notices", status_code=201)
def create_procurement_notice_admin(
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    title = str(payload.get("title") or "").strip()
    if not title:
        raise HTTPException(status_code=400, detail="सूचनाको शीर्षक अनिवार्य छ।")
    fy = str(payload.get("fiscalYear") or _active_fy(db, ctx))
    notice_no = str(payload.get("noticeNo") or f"IFB-{uuid.uuid4().hex[:6].upper()}")
    est_amt = _safe_float(payload.get("estimatedAmountNpr") or 0)
    notice_type = str(payload.get("noticeType") or "goods")
    proc_method = str(payload.get("procurementMethod") or ("consulting" if notice_type == "consulting" else "sq"))

    linked_proc_id = None
    if payload.get("syncToProcurement"):
        method_map = {
            "ncb": "open_tendering",
            "sq": "request_for_quotation",
            "direct": "direct_procurement",
            "consulting": "consulting",
        }
        proc = Procurement(
            id=uuid.uuid4(),
            tenant_id=ctx.write_tenant_id,
            procurement_no=notice_no,
            title=title,
            description=payload.get("boqTorSummary") or "",
            method=method_map.get(proc_method, "request_for_quotation"),
            status="advertised",
            fiscal_year=fy,
            estimated_amount=est_amt,
            advertised_date_bs=payload.get("publishDateBs"),
            deadline_date_bs=payload.get("deadlineDateBs"),
        )
        db.add(proc)
        db.flush()
        linked_proc_id = str(proc.id)

    n = ProcurementNotice(
        id=str(uuid.uuid4()),
        tenant_id=ctx.write_tenant_id,
        fiscal_year=fy,
        notice_no=notice_no,
        title=title,
        notice_type=notice_type,
        procurement_method=proc_method,
        estimated_amount_npr=est_amt,
        boq_tor_summary=payload.get("boqTorSummary") or "",
        boq_items_json=payload.get("boqItems") or [],
        tor_doc_url=payload.get("torDocUrl"),
        publish_date_bs=payload.get("publishDateBs") or "",
        deadline_date_bs=payload.get("deadlineDateBs") or "",
        deadline_at=_parse_optional_dt(payload.get("deadlineAt")),
        status=str(payload.get("status") or "open"),
        linked_procurement_id=linked_proc_id,
    )
    db.add(n)
    db.commit()
    db.refresh(n)
    return n.to_dict()


@router.get("/notices/{notice_id}/submissions")
def list_notice_submissions_admin(
    notice_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    notice = (
        ctx.filter_query(db.query(ProcurementNotice), ProcurementNotice)
        .filter(ProcurementNotice.id == notice_id)
        .first()
    )
    if not notice:
        raise HTTPException(status_code=404, detail="खरिद सूचना फेला परेन।")

    subs = (
        ctx.filter_query(db.query(VendorSubmission), VendorSubmission)
        .filter(VendorSubmission.notice_id == notice_id)
        .order_by(VendorSubmission.evaluation_rank.asc().nulls_last(), VendorSubmission.quoted_amount_npr.asc())
        .all()
    )
    out = []
    for s in subs:
        d = s.to_dict()
        # Keep quoted amount hidden in comparative view while strictly sealed
        if s.sealed_lock_status == "sealed":
            d["quotedAmountNpr"] = None
            d["itemRates"] = []
        out.append(d)
    return {"notice": notice.to_dict(), "items": out}


@router.post("/notices/{notice_id}/open-sealed")
def open_sealed_submissions(
    notice_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _staff: Any = Depends(require_staff_access),
):
    notice = (
        ctx.filter_query(db.query(ProcurementNotice), ProcurementNotice)
        .filter(ProcurementNotice.id == notice_id)
        .first()
    )
    if not notice:
        raise HTTPException(status_code=404, detail="खरिद सूचना फेला परेन।")
    subs = (
        ctx.filter_query(db.query(VendorSubmission), VendorSubmission)
        .filter(VendorSubmission.notice_id == notice_id)
        .all()
    )
    for s in subs:
        s.sealed_lock_status = "opened"
    if notice.status == "open":
        notice.status = "evaluation"
    db.commit()
    return {"noticeId": notice_id, "openedCount": len(subs), "noticeStatus": notice.status}


@router.post("/notices/{notice_id}/evaluate")
def evaluate_notice_submissions(
    notice_id: str,
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _admin: Any = Depends(require_admin_access),
):
    notice = (
        ctx.filter_query(db.query(ProcurementNotice), ProcurementNotice)
        .filter(ProcurementNotice.id == notice_id)
        .first()
    )
    if not notice:
        raise HTTPException(status_code=404, detail="खरिद सूचना फेला परेन।")

    subs = (
        ctx.filter_query(db.query(VendorSubmission), VendorSubmission)
        .filter(VendorSubmission.notice_id == notice_id)
        .all()
    )
    by_id = {s.id: s for s in subs}

    for ev in payload.get("evaluations") or []:
        sid = str(ev.get("submissionId") or "")
        s = by_id.get(sid)
        if not s:
            continue
        s.sealed_lock_status = "opened"
        tech = _safe_float(ev.get("technicalScore") or 0)
        fin = _safe_float(ev.get("financialScore") or 0)
        s.technical_score = tech
        s.financial_score = fin
        s.total_score = round(tech + fin, 2)
        if ev.get("selectionResult"):
            s.selection_result = str(ev["selectionResult"])
        elif s.selection_result == "submitted":
            s.selection_result = "qualified"
        if "remarks" in ev:
            s.evaluator_remarks = str(ev.get("remarks") or "")

    # Auto-rank all non-disqualified submissions
    eligible = [s for s in subs if s.selection_result != "disqualified"]
    disqualified = [s for s in subs if s.selection_result == "disqualified"]
    if any(float(s.total_score or 0) > 0 for s in eligible):
        eligible.sort(key=lambda x: (-float(x.total_score or 0), float(x.quoted_amount_npr or 0)))
    else:
        eligible.sort(key=lambda x: float(x.quoted_amount_npr or 0))

    for rank_idx, s in enumerate(eligible, start=1):
        s.evaluation_rank = rank_idx
    for s in disqualified:
        s.evaluation_rank = None

    notice.status = "evaluation"
    db.commit()
    return {"noticeId": notice_id, "ranked": [s.to_dict() for s in eligible]}


@router.post("/notices/{notice_id}/award")
def award_notice_winner(
    notice_id: str,
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _admin: Any = Depends(require_admin_access),
):
    notice = (
        ctx.filter_query(db.query(ProcurementNotice), ProcurementNotice)
        .filter(ProcurementNotice.id == notice_id)
        .first()
    )
    if not notice:
        raise HTTPException(status_code=404, detail="खरिद सूचना फेला परेन।")

    winner_id = str(payload.get("submissionId") or "")
    subs = (
        ctx.filter_query(db.query(VendorSubmission), VendorSubmission)
        .filter(VendorSubmission.notice_id == notice_id)
        .all()
    )
    winner = next((s for s in subs if s.id == winner_id), None)
    if not winner:
        raise HTTPException(status_code=404, detail="छनोट गर्ने प्रस्ताव फेला परेन।")

    for s in subs:
        s.sealed_lock_status = "opened"
        if s.id == winner.id:
            s.selection_result = "selected"
            s.evaluation_rank = 1
        elif s.selection_result != "disqualified":
            s.selection_result = "rejected"

    notice.status = "awarded"
    notice.awarded_submission_id = winner.id

    # Sync back to core Procurement module if linked
    if notice.linked_procurement_id:
        try:
            proc_uuid = uuid.UUID(notice.linked_procurement_id)
            proc = db.query(Procurement).filter(Procurement.id == proc_uuid).first()
            if proc:
                proc.status = "awarded"
                proc.awarded_to = winner.vendor_name
                proc.awarded_vendor_pan = winner.pan_vat_no
                proc.awarded_amount = winner.quoted_amount_npr
                proc.awarded_date = datetime.utcnow()
                proc.bidders_count = len(subs)
        except Exception as exc:
            logger.warning("Failed to sync awarded tender %s back to Procurement %s: %s", notice.id, notice.linked_procurement_id, exc)

    db.commit()
    db.refresh(notice)
    return {"notice": notice.to_dict(), "winner": winner.to_dict()}
