"""Municipality Public Notices, News, Press Releases, Service Delivery & Unified Aggregation CMS Router."""
from datetime import datetime
import re
from typing import Any, Dict, List, Optional, Tuple
import uuid

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from sqlalchemy.orm import Session

from api.routers.open_procurement import save_strict_portal_document
from core.database import get_db
from core.permissions import require_staff_access
from core.tenant import TenantContext, get_tenant_context
from models.calendar import EventCalendar
from models.circular import OfficialCircular
from models.municipality import MunicipalityProfile
from models.notification import EmergencyBroadcast
from models.open_procurement_training import ProcurementNotice, TrainingProgram
from models.procurement import Procurement
from models.public_notice import PublicNoticeNews
from models.recruitment import (
    JobApplication,
    RecruitmentApplicationSelection,
    RecruitmentSelectionDecision,
    VacancyAnnouncement,
)
from core.branch_ssot import get_default_branch, get_official_branches, resolve_official_branch

router = APIRouter(
    prefix="/api/v1/public-notices",
    tags=["Public Notices, News & Activities CMS"],
)

_ALLOWED_CATEGORIES = {
    "notice",
    "service_delivery",
    "recruitment",
    "procurement",
    "training",
    "news",
    "press_release",
    "activity",
    "event",
    "emergency",
}
_ALLOWED_STATUSES = {"draft", "published", "archived"}


def _parse_optional_dt(val: Any) -> Optional[datetime]:
    if not val:
        return None
    if isinstance(val, datetime):
        return val
    try:
        return datetime.fromisoformat(str(val).replace("Z", "+00:00")).replace(tzinfo=None)
    except ValueError:
        return None


def _municipality_header(db: Session, ctx: TenantContext) -> Dict[str, str]:
    profile = ctx.filter_query(db.query(MunicipalityProfile), MunicipalityProfile).first()
    return {
        "municipalityName": (profile.name_np if profile and profile.name_np else None)
        or (ctx.tenant.name_np if ctx.tenant and ctx.tenant.name_np else "स्थानीय तह"),
        "province": (profile.province if profile and profile.province else ""),
        "address": (profile.office_address if profile and hasattr(profile, "office_address") and profile.office_address else "")
        or (profile.district if profile and profile.district else ""),
    }


def _clean_html_text(raw: Optional[str]) -> str:
    txt = re.sub(r"<[^>]+>", " ", raw or "")
    return re.sub(r"\s+", " ", txt).strip()


def _source_action_url(source_module: str, category: str, title: str = "") -> str:
    if source_module == "recruitment_result":
        return "/recruitment?tab=results"
    if source_module == "recruitment" or category == "recruitment":
        if any(k in (title or "") for k in ("अन्तिम नतिजा", "छनौट निर्णय", "वैकल्पिक")):
            return "/recruitment?tab=results"
        return "/recruitment"
    if source_module == "open_procurement":
        return "/open-procurement"
    if source_module == "procurement":
        return "/procurement"
    if source_module == "open_training" or category == "training":
        return "/open-training"
    if source_module == "emergency" or category == "emergency":
        return "/disaster"
    return "/notices"


def _collect_linked_source_notices(
    db: Session,
    ctx: TenantContext,
    include_circulars: bool = False,
) -> List[Dict[str, Any]]:
    """Aggregates public notices/announcements dynamically from tenant-scoped municipal modules."""
    feed: List[Dict[str, Any]] = []

    # 1. Staff Recruitment Notices (कर्मचारी पदपूर्ति विज्ञापन)
    for v in (
        ctx.filter_query(db.query(VacancyAnnouncement), VacancyAnnouncement)
        .order_by(VacancyAnnouncement.created_at.desc())
        .limit(40)
        .all()
    ):
        status_str = str(v.status or "")
        if "रद्द" in status_str or "बन्द" in status_str or "closed" in status_str.lower():
            continue
        summary = f"सेवा/तह: {v.service_group or '-'} ({v.level or '-'}) • माग: {v.openings_count or 1} • म्याद: {v.deadline_date_bs or '-'}"
        feed.append({
            "id": f"src-rec-{v.id}",
            "sourceKey": f"recruitment:{v.id}",
            "sourceModule": "recruitment",
            "category": "recruitment",
            "referenceNo": v.vacancy_no or "",
            "title": v.title or "कर्मचारी पदपूर्ति सूचना",
            "summary": summary,
            "bodyContent": (v.description or summary)
            + (f"\nपरीक्षा मिति: {v.exam_date_bs} | परीक्षा केन्द्र: {v.exam_center}" if v.exam_date_bs else ""),
            "wardNo": 0,
            "branchName": "कर्मचारी प्रशासन तथा पदपूर्ति समिति",
            "publishedDateBs": v.publish_date_bs or "",
            "attachmentUrl": None,
            "coverImageUrl": None,
            "galleryImages": [],
            "isBreakingTicker": True,
            "isPinned": False,
            "publishStatus": "published",
            "viewCount": 0,
            "publishedBy": "e-Recruit प्रणाली",
            "publishedAt": v.created_at.isoformat() if v.created_at else None,
            "actionUrl": "/recruitment",
            "isExternalFeed": True,
        })

    # 1B. Published Recruitment Final Selection Results (अन्तिम नतिजा तथा वैकल्पिक छनौट निर्णय — एकद्वार प्रणाली)
    existing_cms_refs = {
        (r[0] or "").strip()
        for r in ctx.filter_query(db.query(PublicNoticeNews.reference_no), PublicNoticeNews)
        .filter(PublicNoticeNews.publish_status == "published", PublicNoticeNews.reference_no.isnot(None))
        .all()
        if (r[0] or "").strip()
    }
    default_br = get_default_branch(db, ctx)
    default_br_name = default_br.name if default_br else "कर्मचारी पदपूर्ति तथा छनौट समिति"

    for dec in (
        ctx.filter_query(db.query(RecruitmentSelectionDecision), RecruitmentSelectionDecision)
        .filter(RecruitmentSelectionDecision.published_status == "PUBLISHED")
        .order_by(RecruitmentSelectionDecision.updated_at.desc())
        .limit(30)
        .all()
    ):
        ref_no = (dec.decision_no or dec.vacancy_no or "").strip()
        if ref_no and ref_no in existing_cms_refs:
            continue
        vac = (
            ctx.filter_query(db.query(VacancyAnnouncement), VacancyAnnouncement)
            .filter(VacancyAnnouncement.id == dec.vacancy_id)
            .first()
        )
        if not vac:
            continue
        sel_rows = (
            db.query(RecruitmentApplicationSelection)
            .filter(
                RecruitmentApplicationSelection.vacancy_id == str(vac.id),
                RecruitmentApplicationSelection.selection_status.in_(["MAIN", "ALTERNATE"]),
            )
            .all()
        )
        if not sel_rows:
            continue
        app_map = {
            str(a.id): a
            for a in db.query(JobApplication)
            .filter(JobApplication.id.in_([str(s.application_id) for s in sel_rows]))
            .all()
        }
        mains = sorted(
            [s for s in sel_rows if s.selection_status == "MAIN" and str(s.application_id) in app_map],
            key=lambda s: s.merit_rank or 9999,
        )
        alts = sorted(
            [s for s in sel_rows if s.selection_status == "ALTERNATE" and str(s.application_id) in app_map],
            key=lambda s: s.alternate_rank or 9999,
        )
        main_lines = [
            f"  {i}. {app_map[str(s.application_id)].full_name_np} ({app_map[str(s.application_id)].admit_card_roll_no or app_map[str(s.application_id)].application_no})"
            for i, s in enumerate(mains, start=1)
        ]
        alt_lines = [
            f"  वैकल्पिक {s.alternate_rank or i}: {app_map[str(s.application_id)].full_name_np} ({app_map[str(s.application_id)].admit_card_roll_no or app_map[str(s.application_id)].application_no})"
            for i, s in enumerate(alts, start=1)
        ]
        body_parts = [
            f"विज्ञापन नं. {vac.vacancy_no} — पद: {vac.title} ({vac.level or '-'}) को पदपूर्ति समितिको अन्तिम नतिजा तथा छनौट निर्णय:",
            "१. मुख्य छनोटमा सिफारिस भएका उम्मेदवारहरू:\n" + ("\n".join(main_lines) if main_lines else "  (सूचीकृत छैन)"),
        ]
        if alt_lines:
            body_parts.append("२. वैकल्पिक (प्रतीक्षा) सूची:\n" + "\n".join(alt_lines))
        if dec.notice_remarks:
            body_parts.append(f"निर्देशन (म्याद: {dec.joining_deadline_days or 7} दिन): {dec.notice_remarks}")

        summary_txt = f"विज्ञापन नं. {vac.vacancy_no} • मुख्य छनोट: {len(mains)} जना, वैकल्पिक: {len(alts)} जना • करार म्याद: {dec.joining_deadline_days or 7} दिन"
        feed.append({
            "id": f"src-rec-res-{dec.id}",
            "sourceKey": f"recruitment_result:{dec.id}",
            "sourceModule": "recruitment_result",
            "category": "recruitment",
            "referenceNo": ref_no,
            "title": f"अन्तिम नतिजा प्रकाशन तथा छनौट निर्णय — {vac.title} (विज्ञापन नं. {vac.vacancy_no})",
            "summary": summary_txt,
            "bodyContent": "\n\n".join(body_parts),
            "wardNo": 0,
            "branchName": default_br_name,
            "publishedDateBs": dec.decision_date_bs or "",
            "attachmentUrl": None,
            "coverImageUrl": None,
            "galleryImages": [],
            "isBreakingTicker": True,
            "isPinned": True,
            "publishStatus": "published",
            "viewCount": 0,
            "publishedBy": "कर्मचारी पदपूर्ति तथा छनौट समिति",
            "publishedAt": (dec.updated_at or dec.created_at).isoformat() if (dec.updated_at or dec.created_at) else None,
            "actionUrl": "/recruitment?tab=results",
            "isExternalFeed": True,
        })

    # 2. Open e-Procurement & Consultancy Notices
    for n in (
        ctx.filter_query(db.query(ProcurementNotice), ProcurementNotice)
        .filter(ProcurementNotice.status.in_(("open", "evaluation", "awarded")))
        .order_by(ProcurementNotice.created_at.desc())
        .limit(40)
        .all()
    ):
        summary = f"{n.boq_tor_summary or n.procurement_method} • अनुमानित: रु. {float(n.estimated_amount_npr or 0):,.0f} • म्याद: {n.deadline_date_bs or '-'}"
        feed.append({
            "id": f"src-op-{n.id}",
            "sourceKey": f"open_procurement:{n.id}",
            "sourceModule": "open_procurement",
            "category": "procurement",
            "referenceNo": n.notice_no or "",
            "title": n.title,
            "summary": summary,
            "bodyContent": n.boq_tor_summary or summary,
            "wardNo": 0,
            "branchName": "खरिद एकाइ / प्रशासन शाखा",
            "publishedDateBs": n.publish_date_bs or "",
            "attachmentUrl": n.tor_doc_url,
            "coverImageUrl": None,
            "galleryImages": [],
            "isBreakingTicker": n.status == "open",
            "isPinned": False,
            "publishStatus": "published",
            "viewCount": 0,
            "publishedBy": "सार्वजनिक ई-खरिद पोर्टल",
            "publishedAt": n.created_at.isoformat() if n.created_at else None,
            "actionUrl": "/open-procurement",
            "isExternalFeed": True,
        })

    # 3. Core e-Bidding (Procurements)
    for p in (
        ctx.filter_query(db.query(Procurement).filter(Procurement.deleted_at.is_(None)), Procurement)
        .filter(Procurement.status.in_(("advertised", "evaluation", "awarded")))
        .order_by(Procurement.created_at.desc())
        .limit(30)
        .all()
    ):
        summary = f"अनुमानित रकम: रु. {float(p.estimated_amount or 0):,.0f} • म्याद: {p.deadline_date_bs or '-'}"
        feed.append({
            "id": f"src-proc-{p.id}",
            "sourceKey": f"procurement:{p.id}",
            "sourceModule": "procurement",
            "category": "procurement",
            "referenceNo": p.procurement_no or "",
            "title": p.title or "खरिद तथा बोलपत्र सूचना",
            "summary": summary,
            "bodyContent": p.description or summary,
            "wardNo": 0,
            "branchName": "खरिद एकाइ",
            "publishedDateBs": p.advertised_date_bs or "",
            "attachmentUrl": p.document_url,
            "coverImageUrl": None,
            "galleryImages": [],
            "isBreakingTicker": False,
            "isPinned": False,
            "publishStatus": "published",
            "viewCount": 0,
            "publishedBy": "ई-बोलपत्र प्रणाली",
            "publishedAt": p.created_at.isoformat() if p.created_at else None,
            "actionUrl": "/procurement",
            "isExternalFeed": True,
        })

    # 4. Open Citizen Training Notices (खुला नागरिक तालिम)
    for t in (
        ctx.filter_query(db.query(TrainingProgram), TrainingProgram)
        .filter(TrainingProgram.status.in_(("open", "ongoing")))
        .order_by(TrainingProgram.created_at.desc())
        .limit(30)
        .all()
    ):
        summary = f"विषय: {t.sector_theme} • सिट: {t.quota_seats} • स्थान: {t.venue} • म्याद: {t.application_deadline_bs or '-'}"
        feed.append({
            "id": f"src-trn-{t.id}",
            "sourceKey": f"open_training:{t.id}",
            "sourceModule": "open_training",
            "category": "training",
            "referenceNo": t.program_code or "",
            "title": t.title,
            "summary": summary,
            "bodyContent": t.description or summary,
            "wardNo": int(t.ward_no or 0),
            "branchName": t.trainer_or_institute or "सीप विकास तथा तालिम शाखा",
            "publishedDateBs": t.start_date_bs or "",
            "attachmentUrl": None,
            "coverImageUrl": None,
            "galleryImages": [],
            "isBreakingTicker": t.status == "open",
            "isPinned": False,
            "publishStatus": "published",
            "viewCount": 0,
            "publishedBy": "खुला नागरिक तालिम पोर्टल",
            "publishedAt": t.created_at.isoformat() if t.created_at else None,
            "actionUrl": "/open-training",
            "isExternalFeed": True,
        })

    # 5. DB Emergency / Public Service Alerts
    for eb in (
        ctx.filter_query(db.query(EmergencyBroadcast), EmergencyBroadcast)
        .order_by(EmergencyBroadcast.created_at.desc())
        .limit(20)
        .all()
    ):
        ward_i = int(eb.target_ward) if str(eb.target_ward or "").isdigit() else 0
        feed.append({
            "id": f"src-emg-{eb.id}",
            "sourceKey": f"emergency:{eb.id}",
            "sourceModule": "emergency",
            "category": "emergency",
            "referenceNo": eb.hazard_type or "अलर्ट",
            "title": eb.title,
            "summary": eb.message,
            "bodyContent": eb.message,
            "wardNo": ward_i,
            "branchName": "विपद् तथा सूचना व्यवस्थापन केन्द्र",
            "publishedDateBs": eb.timestamp_bs or "",
            "attachmentUrl": None,
            "coverImageUrl": None,
            "galleryImages": [],
            "isBreakingTicker": eb.severity in ("high", "critical"),
            "isPinned": False,
            "publishStatus": "published",
            "viewCount": 0,
            "publishedBy": "आपत्कालीन सूचना केन्द्र",
            "publishedAt": eb.created_at.isoformat() if eb.created_at else None,
            "actionUrl": "/disaster",
            "isExternalFeed": True,
        })

    # 5b. Event Calendar Schedules (कार्यक्रम समय तालिका)
    for ev in (
        ctx.filter_query(db.query(EventCalendar), EventCalendar)
        .order_by(EventCalendar.created_at.desc())
        .limit(40)
        .all()
    ):
        event_date_label = f"{ev.month} {ev.date}".strip() if ev.month else str(ev.date or "")
        summary_parts = [p for p in [event_date_label, ev.time, ev.location] if p]
        feed.append({
            "id": f"src-cal-{ev.id}",
            "sourceKey": f"event_calendar:{ev.id}",
            "sourceModule": "event_calendar",
            "category": "event",
            "referenceNo": ev.event_type or "कार्यक्रम",
            "title": ev.title,
            "summary": ev.description or " • ".join(summary_parts) or ev.title,
            "bodyContent": ev.description or ev.title,
            "wardNo": 0,
            "branchName": "कार्यक्रम तथा प्रशासन शाखा",
            "publishedDateBs": event_date_label,
            "eventDateBs": event_date_label,
            "startTime": ev.time or "",
            "endTime": "",
            "venue": ev.location or "",
            "organizer": "गाउँ/नगर कार्यपालिका",
            "showOnTv": True,
            "attachmentUrl": None,
            "coverImageUrl": None,
            "galleryImages": [],
            "isBreakingTicker": False,
            "isPinned": False,
            "publishStatus": "published",
            "viewCount": 0,
            "publishedBy": "कार्यक्रम पात्रो",
            "publishedAt": ev.created_at.isoformat() if ev.created_at else None,
            "actionUrl": "/event-calendar",
            "isExternalFeed": True,
        })

    # 6. Admin-only sync view: also include Official Circulars as archivable notice candidates
    if include_circulars:
        for c in (
            ctx.filter_query(db.query(OfficialCircular), OfficialCircular)
            .order_by(OfficialCircular.created_at.desc())
            .limit(40)
            .all()
        ):
            clean = _clean_html_text(c.body_html)
            feed.append({
                "id": f"src-circ-{c.id}",
                "sourceKey": f"circular:{c.id}",
                "sourceModule": "circular",
                "category": "service_delivery",
                "referenceNo": c.circular_no or "",
                "title": c.subject,
                "summary": clean[:240] if clean else c.subject,
                "bodyContent": clean or c.subject,
                "wardNo": 0,
                "branchName": c.sender_branch or "सामान्य प्रशासन शाखा",
                "publishedDateBs": c.issued_date_bs or "",
                "attachmentUrl": c.attachment_url,
                "coverImageUrl": None,
                "galleryImages": [],
                "isBreakingTicker": c.priority == "urgent",
                "isPinned": c.priority == "urgent",
                "publishStatus": "published",
                "viewCount": 0,
                "publishedBy": "आधिकारिक परिपत्र",
                "publishedAt": c.created_at.isoformat() if c.created_at else None,
                "actionUrl": "/notices",
                "isExternalFeed": True,
            })

    return feed


def _split_gallery_and_schedule(raw_gallery: Any) -> Tuple[List[str], Dict[str, Any]]:
    images: List[str] = []
    meta: Dict[str, Any] = {}
    if isinstance(raw_gallery, list):
        for entry in raw_gallery:
            if isinstance(entry, str) and entry.strip():
                images.append(entry.strip())
            elif isinstance(entry, dict) and entry.get("__scheduleMeta"):
                meta = entry
    return images, meta


def _pack_gallery_and_schedule(images: List[str], payload: Dict[str, Any], existing_meta: Optional[Dict[str, Any]] = None) -> List[Any]:
    clean_imgs = [str(u).strip() for u in (images or []) if isinstance(u, str) and str(u).strip()]
    base = dict(existing_meta or {})
    has_updates = False
    for k in ("eventDateBs", "startTime", "endTime", "venue", "organizer"):
        if k in payload:
            base[k] = str(payload.get(k) or "").strip()
            has_updates = True
    if "showOnTv" in payload:
        base["showOnTv"] = bool(payload.get("showOnTv"))
        has_updates = True

    if has_updates or base:
        base["__scheduleMeta"] = True
        return [*clean_imgs, base]
    return clean_imgs


def _serialize_cms_item(r: PublicNoticeNews) -> Dict[str, Any]:
    d = r.to_dict()
    imgs, meta = _split_gallery_and_schedule(r.gallery_images_json)
    d["galleryImages"] = imgs
    d["eventDateBs"] = meta.get("eventDateBs") or d.get("publishedDateBs") or ""
    d["startTime"] = meta.get("startTime") or ""
    d["endTime"] = meta.get("endTime") or ""
    d["venue"] = meta.get("venue") or ""
    d["organizer"] = meta.get("organizer") or d.get("branchName") or ""
    d["showOnTv"] = meta.get("showOnTv") if "showOnTv" in meta else (r.category in ("activity", "event", "emergency") or bool(r.is_pinned))
    d["sourceModule"] = "cms"
    base_url = _source_action_url("cms", r.category, r.title)
    d["actionUrl"] = f"/notices?noticeId={r.id}" if base_url == "/notices" else base_url
    d["isExternalFeed"] = False
    return d


# ---------------------------------------------------------------------------
# Public Portal Endpoints (No Login Required, Strictly Published & Non-Expired)
# ---------------------------------------------------------------------------

@router.get("/public")
def list_public_notices_and_news(
    category: Optional[str] = Query(None),
    wardNo: Optional[int] = Query(None),
    branchName: Optional[str] = Query(None),
    tickerOnly: bool = Query(False),
    includeLinkedFeeds: bool = Query(True),
    search: Optional[str] = Query(None),
    limit: int = Query(60, ge=1, le=250),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    rows = (
        ctx.filter_query(db.query(PublicNoticeNews), PublicNoticeNews)
        .filter(PublicNoticeNews.publish_status == "published")
        .order_by(
            PublicNoticeNews.is_pinned.desc(),
            PublicNoticeNews.published_at.desc(),
            PublicNoticeNews.created_at.desc(),
        )
        .all()
    )
    visible_cms = [_serialize_cms_item(r) for r in rows if r.is_currently_visible()]

    seen_keys: set[Tuple[str, str]] = {
        ((it.get("referenceNo") or "").strip().lower(), (it.get("title") or "").strip().lower())
        for it in visible_cms
    }

    combined: List[Dict[str, Any]] = list(visible_cms)
    if includeLinkedFeeds:
        for src in _collect_linked_source_notices(db, ctx, include_circulars=False):
            if tickerOnly and src.get("sourceModule") not in ("recruitment_result", "emergency"):
                continue
            key = ((src.get("referenceNo") or "").strip().lower(), (src.get("title") or "").strip().lower())
            if key in seen_keys:
                continue
            seen_keys.add(key)
            combined.append(src)

    if category and category != "all":
        combined = [it for it in combined if it.get("category") == category]
    if wardNo is not None and wardNo > 0:
        combined = [it for it in combined if int(it.get("wardNo") or 0) == wardNo]
    if branchName and branchName != "all":
        bn_low = branchName.strip().lower()
        combined = [it for it in combined if (it.get("branchName") or "").strip().lower() == bn_low]
    if tickerOnly:
        ticker_flagged = [it for it in combined if it.get("isBreakingTicker") or it.get("isPinned")]
        combined = ticker_flagged if ticker_flagged else combined[:10]
    if search:
        s = search.strip().lower()
        combined = [
            it
            for it in combined
            if s in (it.get("title") or "").lower()
            or s in (it.get("summary") or "").lower()
            or s in (it.get("referenceNo") or "").lower()
            or s in (it.get("branchName") or "").lower()
        ]

    # Keep pinned CMS items first, then newest publishedAt
    combined.sort(key=lambda x: (bool(x.get("isPinned")), x.get("publishedAt") or ""), reverse=True)

    official_branches = [b.name for b in get_official_branches(db, ctx, include_inactive=False) if b.name]

    return {
        **_municipality_header(db, ctx),
        "branches": official_branches,
        "total": len(combined),
        "items": combined[:limit],
    }


@router.get("/tv-board")
def get_public_tv_board_bundle(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Unified Digital Signage & Daily Municipal Presentation feed for /tv-board & /notices."""
    from api.routers.badapatra import get_data_bundle

    rows = (
        ctx.filter_query(db.query(PublicNoticeNews), PublicNoticeNews)
        .filter(PublicNoticeNews.publish_status == "published")
        .order_by(
            PublicNoticeNews.is_pinned.desc(),
            PublicNoticeNews.published_at.desc(),
            PublicNoticeNews.created_at.desc(),
        )
        .all()
    )
    visible_cms = [_serialize_cms_item(r) for r in rows if r.is_currently_visible()]

    seen_keys: set[Tuple[str, str]] = {
        ((it.get("referenceNo") or "").strip().lower(), (it.get("title") or "").strip().lower())
        for it in visible_cms
    }
    combined: List[Dict[str, Any]] = list(visible_cms)
    for src in _collect_linked_source_notices(db, ctx, include_circulars=False):
        key = ((src.get("referenceNo") or "").strip().lower(), (src.get("title") or "").strip().lower())
        if key in seen_keys:
            continue
        seen_keys.add(key)
        combined.append(src)

    combined.sort(key=lambda x: (bool(x.get("isPinned")), x.get("publishedAt") or ""), reverse=True)

    schedules = [
        it for it in combined
        if it.get("category") == "event" or it.get("startTime") or it.get("venue")
    ][:12]
    activities = [
        it for it in combined
        if it.get("category") in ("activity", "news", "press_release")
    ][:12]
    notices = [
        it for it in combined
        if it.get("category") in ("notice", "emergency", "recruitment", "procurement", "training", "service_delivery")
    ][:15]
    ticker_items = [
        it for it in combined if it.get("isBreakingTicker") or it.get("isPinned")
    ][:15] or combined[:10]

    charter_bundle = get_data_bundle() or {}
    all_charter = (charter_bundle.get("wardServices", []) or []) + (charter_bundle.get("palikaServices", []) or [])

    return {
        **_municipality_header(db, ctx),
        "schedules": schedules,
        "activities": activities,
        "notices": notices,
        "tickerItems": ticker_items,
        "charterTotal": len(all_charter),
        "charterHighlights": all_charter[:12],
    }


@router.get("/public/{notice_id}")
def get_public_notice_detail(
    notice_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    item = (
        ctx.filter_query(db.query(PublicNoticeNews), PublicNoticeNews)
        .filter(PublicNoticeNews.id == notice_id)
        .first()
    )
    if not item or not item.is_currently_visible():
        raise HTTPException(status_code=404, detail="सूचना वा समाचार फेला परेन।")
    item.view_count = int(item.view_count or 0) + 1
    db.commit()
    db.refresh(item)
    return {**_municipality_header(db, ctx), "item": _serialize_cms_item(item)}


# ---------------------------------------------------------------------------
# Staff / Admin Endpoints (RBAC Protected)
# ---------------------------------------------------------------------------

@router.post("/upload")
async def upload_public_notice_media(
    file: UploadFile = File(...),
    _user: Any = Depends(require_staff_access),
):
    """Strict .pdf/.jpg/.png upload for notices, press releases, and activity galleries."""
    return await save_strict_portal_document(file)


@router.get("/source-candidates")
def list_consolidation_source_candidates(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    """Lists notices from Recruitment, Procurement, Training & Circulars so Admin can archive them into CMS."""
    existing = ctx.filter_query(db.query(PublicNoticeNews), PublicNoticeNews).all()
    existing_keys = {
        ((r.reference_no or "").strip().lower(), (r.title or "").strip().lower())
        for r in existing
    }
    candidates = _collect_linked_source_notices(db, ctx, include_circulars=True)
    for c in candidates:
        key = ((c.get("referenceNo") or "").strip().lower(), (c.get("title") or "").strip().lower())
        c["alreadyArchived"] = key in existing_keys
    return {"items": candidates}


@router.post("/sync-sources", status_code=201)
def sync_and_archive_source_notices(
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    user: Any = Depends(require_staff_access),
):
    """Idempotently consolidates/archives notices from Recruitment, Procurement, Training & Circulars into public_notices_news."""
    selected_keys = set(str(k) for k in (payload.get("sourceKeys") or []) if k)
    sync_all = bool(payload.get("syncAll", not selected_keys))

    existing = ctx.filter_query(db.query(PublicNoticeNews), PublicNoticeNews).all()
    existing_keys = {
        ((r.reference_no or "").strip().lower(), (r.title or "").strip().lower())
        for r in existing
    }

    candidates = _collect_linked_source_notices(db, ctx, include_circulars=True)
    created: List[Dict[str, Any]] = []
    skipped = 0

    for c in candidates:
        if not sync_all and c.get("sourceKey") not in selected_keys:
            continue
        k = ((c.get("referenceNo") or "").strip().lower(), (c.get("title") or "").strip().lower())
        if k in existing_keys:
            skipped += 1
            continue
        item = PublicNoticeNews(
            id=str(uuid.uuid4()),
            tenant_id=ctx.write_tenant_id,
            category=c.get("category") if c.get("category") in _ALLOWED_CATEGORIES else "notice",
            reference_no=c.get("referenceNo") or None,
            title=c["title"],
            summary=c.get("summary") or None,
            body_content=c.get("bodyContent") or c.get("summary") or c["title"],
            ward_no=int(c.get("wardNo") or 0),
            branch_name=c.get("branchName") or None,
            published_date_bs=c.get("publishedDateBs") or "",
            attachment_url=c.get("attachmentUrl"),
            is_breaking_ticker=bool(c.get("isBreakingTicker", False)),
            is_pinned=bool(c.get("isPinned", False)),
            publish_status="published",
            published_by=getattr(user, "full_name", None) or getattr(user, "email", None) or "एकीकृत सिङ्क",
            published_at=datetime.utcnow(),
        )
        db.add(item)
        existing_keys.add(k)
        created.append(_serialize_cms_item(item))

    db.commit()
    return {"archivedCount": len(created), "skippedDuplicates": skipped, "items": created}


@router.get("")
def list_admin_notices_and_news(
    category: Optional[str] = Query(None),
    publishStatus: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    q = ctx.filter_query(db.query(PublicNoticeNews), PublicNoticeNews)
    if category and category != "all":
        q = q.filter(PublicNoticeNews.category == category)
    if publishStatus and publishStatus != "all":
        q = q.filter(PublicNoticeNews.publish_status == publishStatus)
    rows = q.order_by(
        PublicNoticeNews.is_pinned.desc(),
        PublicNoticeNews.published_at.desc(),
        PublicNoticeNews.created_at.desc(),
    ).all()
    if search:
        s = search.strip().lower()
        rows = [
            r
            for r in rows
            if s in (r.title or "").lower()
            or s in (r.summary or "").lower()
            or s in (r.reference_no or "").lower()
        ]
    return {"items": [_serialize_cms_item(r) for r in rows]}


@router.post("", status_code=201)
def create_admin_notice_or_news(
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    user: Any = Depends(require_staff_access),
):
    title = str(payload.get("title") or "").strip()
    if not title:
        raise HTTPException(status_code=400, detail="सूचना/समाचारको शीर्षक अनिवार्य छ।")

    cat = str(payload.get("category") or "notice").strip().lower()
    if cat not in _ALLOWED_CATEGORIES:
        cat = "notice"
    pub_status = str(payload.get("publishStatus") or "published").strip().lower()
    if pub_status not in _ALLOWED_STATUSES:
        pub_status = "published"

    gallery = _pack_gallery_and_schedule(
        payload.get("galleryImages") if isinstance(payload.get("galleryImages"), list) else [],
        payload,
    )

    raw_branch = str(payload.get("branchName") or "").strip()
    ward_no_val = int(payload.get("wardNo") or 0)
    resolved_br = resolve_official_branch(
        db,
        ctx,
        raw_name=raw_branch or (f"वडा नं. {ward_no_val}" if ward_no_val > 0 else None),
        fallback_default=True,
    )
    final_branch_name = resolved_br.name if resolved_br else (raw_branch or None)
    if resolved_br and resolved_br.type == "ward" and resolved_br.ward_number:
        ward_no_val = int(resolved_br.ward_number)

    item = PublicNoticeNews(
        id=str(uuid.uuid4()),
        tenant_id=ctx.write_tenant_id,
        category=cat,
        reference_no=str(payload.get("referenceNo") or "").strip() or None,
        title=title,
        summary=str(payload.get("summary") or "").strip() or None,
        body_content=str(payload.get("bodyContent") or "").strip() or None,
        ward_no=ward_no_val,
        branch_name=final_branch_name,
        published_date_bs=str(payload.get("publishedDateBs") or "").strip() or None,
        expiry_date_ad=_parse_optional_dt(payload.get("expiryDateAd")),
        attachment_url=payload.get("attachmentUrl"),
        cover_image_url=payload.get("coverImageUrl"),
        gallery_images_json=gallery,
        is_breaking_ticker=bool(payload.get("isBreakingTicker", True)),
        is_pinned=bool(payload.get("isPinned", False)),
        publish_status=pub_status,
        published_by=getattr(user, "full_name", None) or getattr(user, "email", None) or "पालिका एडमिन",
        published_at=datetime.utcnow(),
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return _serialize_cms_item(item)


@router.patch("/{notice_id}")
def update_admin_notice_or_news(
    notice_id: str,
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    item = (
        ctx.filter_query(db.query(PublicNoticeNews), PublicNoticeNews)
        .filter(PublicNoticeNews.id == notice_id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="सूचना/समाचार फेला परेन।")

    for js_key, attr in (
        ("title", "title"),
        ("summary", "summary"),
        ("bodyContent", "body_content"),
        ("referenceNo", "reference_no"),
        ("branchName", "branch_name"),
        ("publishedDateBs", "published_date_bs"),
        ("attachmentUrl", "attachment_url"),
        ("coverImageUrl", "cover_image_url"),
    ):
        if js_key in payload:
            setattr(item, attr, payload[js_key])

    if "category" in payload and str(payload["category"]).lower() in _ALLOWED_CATEGORIES:
        item.category = str(payload["category"]).lower()
    if "publishStatus" in payload and str(payload["publishStatus"]).lower() in _ALLOWED_STATUSES:
        item.publish_status = str(payload["publishStatus"]).lower()
    if "wardNo" in payload:
        item.ward_no = int(payload["wardNo"] or 0)
    if "isBreakingTicker" in payload:
        item.is_breaking_ticker = bool(payload["isBreakingTicker"])
    if "isPinned" in payload:
        item.is_pinned = bool(payload["isPinned"])
    if "expiryDateAd" in payload:
        item.expiry_date_ad = _parse_optional_dt(payload["expiryDateAd"])
    existing_imgs, existing_meta = _split_gallery_and_schedule(item.gallery_images_json)
    next_imgs = (
        [str(u).strip() for u in payload["galleryImages"] if u]
        if ("galleryImages" in payload and isinstance(payload["galleryImages"], list))
        else existing_imgs
    )
    if (
        "galleryImages" in payload
        or any(k in payload for k in ("eventDateBs", "startTime", "endTime", "venue", "organizer", "showOnTv"))
    ):
        item.gallery_images_json = _pack_gallery_and_schedule(next_imgs, payload, existing_meta)

    db.commit()
    db.refresh(item)
    return _serialize_cms_item(item)


@router.delete("/{notice_id}")
def delete_admin_notice_or_news(
    notice_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    item = (
        ctx.filter_query(db.query(PublicNoticeNews), PublicNoticeNews)
        .filter(PublicNoticeNews.id == notice_id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="सूचना/समाचार फेला परेन।")
    db.delete(item)
    db.commit()
    return {"success": True, "deletedId": notice_id}


@router.post("/from-circular/{circular_id}", status_code=201)
def publish_circular_to_public_notices(
    circular_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    user: Any = Depends(require_staff_access),
):
    """One-click promotion of an OfficialCircular into the Public Citizen Notice Board."""
    circ = (
        ctx.filter_query(db.query(OfficialCircular), OfficialCircular)
        .filter(OfficialCircular.id == circular_id)
        .first()
    )
    if not circ:
        raise HTTPException(status_code=404, detail="परिपत्र फेला परेन।")

    clean_text = _clean_html_text(circ.body_html)

    existing = (
        ctx.filter_query(db.query(PublicNoticeNews), PublicNoticeNews)
        .filter(PublicNoticeNews.reference_no == circ.circular_no, PublicNoticeNews.title == circ.subject)
        .first()
    )
    if existing:
        existing.publish_status = "published"
        db.commit()
        db.refresh(existing)
        return _serialize_cms_item(existing)

    item = PublicNoticeNews(
        id=str(uuid.uuid4()),
        tenant_id=ctx.write_tenant_id,
        category="service_delivery",
        reference_no=circ.circular_no,
        title=circ.subject,
        summary=clean_text[:280] if clean_text else circ.subject,
        body_content=clean_text or circ.subject,
        ward_no=0,
        branch_name=circ.sender_branch or "सामान्य प्रशासन शाखा",
        published_date_bs=circ.issued_date_bs or "",
        attachment_url=circ.attachment_url,
        is_breaking_ticker=(circ.priority == "urgent"),
        is_pinned=(circ.priority == "urgent"),
        publish_status="published",
        published_by=getattr(user, "full_name", None) or "पालिका एडमिन",
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return _serialize_cms_item(item)
