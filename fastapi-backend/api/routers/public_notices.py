"""Municipality Public Notices, News, Press Releases & Activities CMS Router."""
from datetime import datetime
import re
from typing import Any, Dict, List, Optional
import uuid

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from sqlalchemy.orm import Session

from api.routers.open_procurement import save_strict_portal_document
from core.database import get_db
from core.permissions import require_staff_access
from core.tenant import TenantContext, get_tenant_context
from models.circular import OfficialCircular
from models.municipality import MunicipalityProfile
from models.public_notice import PublicNoticeNews

router = APIRouter(
    prefix="/api/v1/public-notices",
    tags=["Public Notices, News & Activities CMS"],
)

_ALLOWED_CATEGORIES = {"notice", "news", "press_release", "activity", "event"}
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


# ---------------------------------------------------------------------------
# Public Portal Endpoints (No Login Required, Strictly Published & Non-Expired)
# ---------------------------------------------------------------------------

@router.get("/public")
def list_public_notices_and_news(
    category: Optional[str] = Query(None),
    wardNo: Optional[int] = Query(None),
    tickerOnly: bool = Query(False),
    search: Optional[str] = Query(None),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    q = ctx.filter_query(db.query(PublicNoticeNews), PublicNoticeNews).filter(
        PublicNoticeNews.publish_status == "published"
    )
    if category and category != "all":
        q = q.filter(PublicNoticeNews.category == category)
    if wardNo is not None and wardNo > 0:
        q = q.filter(PublicNoticeNews.ward_no == wardNo)
    if tickerOnly:
        q = q.filter(PublicNoticeNews.is_breaking_ticker.is_(True))

    rows = q.order_by(
        PublicNoticeNews.is_pinned.desc(),
        PublicNoticeNews.published_at.desc(),
        PublicNoticeNews.created_at.desc(),
    ).all()

    visible = [r for r in rows if r.is_currently_visible()]
    if search:
        s = search.strip().lower()
        visible = [
            r
            for r in visible
            if s in (r.title or "").lower()
            or s in (r.summary or "").lower()
            or s in (r.reference_no or "").lower()
        ]

    return {
        **_municipality_header(db, ctx),
        "total": len(visible),
        "items": [r.to_dict() for r in visible[:limit]],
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
    return {**_municipality_header(db, ctx), "item": item.to_dict()}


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
    return {"items": [r.to_dict() for r in rows]}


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

    gallery: List[str] = []
    if isinstance(payload.get("galleryImages"), list):
        gallery = [str(u).strip() for u in payload["galleryImages"] if u]

    item = PublicNoticeNews(
        id=str(uuid.uuid4()),
        tenant_id=ctx.write_tenant_id,
        category=cat,
        reference_no=str(payload.get("referenceNo") or "").strip() or None,
        title=title,
        summary=str(payload.get("summary") or "").strip() or None,
        body_content=str(payload.get("bodyContent") or "").strip() or None,
        ward_no=int(payload.get("wardNo") or 0),
        branch_name=str(payload.get("branchName") or "").strip() or None,
        published_date_bs=str(payload.get("publishedDateBs") or "").strip() or None,
        expiry_date_ad=_parse_optional_dt(payload.get("expiryDateAd")),
        attachment_url=payload.get("attachmentUrl"),
        cover_image_url=payload.get("coverImageUrl"),
        gallery_images_json=gallery,
        is_breaking_ticker=bool(payload.get("isBreakingTicker", False)),
        is_pinned=bool(payload.get("isPinned", False)),
        publish_status=pub_status,
        published_by=getattr(user, "full_name", None) or getattr(user, "email", None) or "पालिका एडमिन",
        published_at=datetime.utcnow(),
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return item.to_dict()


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
    if "galleryImages" in payload and isinstance(payload["galleryImages"], list):
        item.gallery_images_json = [str(u).strip() for u in payload["galleryImages"] if u]

    db.commit()
    db.refresh(item)
    return item.to_dict()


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

    clean_text = re.sub(r"<[^>]+>", " ", circ.body_html or "")
    clean_text = re.sub(r"\s+", " ", clean_text).strip()

    existing = (
        ctx.filter_query(db.query(PublicNoticeNews), PublicNoticeNews)
        .filter(PublicNoticeNews.reference_no == circ.circular_no, PublicNoticeNews.title == circ.subject)
        .first()
    )
    if existing:
        existing.publish_status = "published"
        db.commit()
        db.refresh(existing)
        return existing.to_dict()

    item = PublicNoticeNews(
        id=str(uuid.uuid4()),
        tenant_id=ctx.write_tenant_id,
        category="notice",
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
    return item.to_dict()
