"""
Civic Dialogue, Development Feedback & Participatory Budget Suggestions API Router.
"""

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Body, Depends, HTTPException, Query, Request, status
from sqlalchemy import desc
from sqlalchemy.orm import Session

from api.routers.auth import get_optional_current_user
from core.database import get_db
from core.fiscal_year import get_tenant_active_fiscal_year
from core.permissions import STAFF_ROLES, require_staff_access
from core.tenant import TenantContext, get_tenant_context
from models.civic_feed import CivicComment, CivicPost, CivicPostVote
from models.municipality import MunicipalityProfile
from models.project import Project
from models.setting import SystemSetting
from models.user import User

router = APIRouter(
    prefix="/api/v1/civic-feed",
    tags=["Civic Dialogue & Participatory Budgeting (नागरिक चौतारी तथा बजेट सुझाव)"],
)

_ALLOWED_STATUSES = {
    "विचाराधीन",
    "समीक्षाधीन",
    "योजनामा समावेश",
    "कार्यान्वयनमा",
    "जवाफ दिइयो",
}


def _resolve_palika_name(db: Session, ctx: TenantContext) -> str:
    profile = None if ctx.is_all else ctx.filter_query(db.query(MunicipalityProfile), MunicipalityProfile).first()
    if profile and getattr(profile, "name_np", None):
        return str(profile.name_np)
    s = ctx.filter_query(db.query(SystemSetting), SystemSetting).filter(SystemSetting.key == "palika_name").first()
    if s and s.value:
        return str(s.value)
    return "स्थानीय तह"


def _voter_key(request: Request, current_user: Optional[User], fallback_key: str = "") -> str:
    if current_user and getattr(current_user, "id", None):
        return f"u:{current_user.id}"
    hdr = (request.headers.get("x-civic-visitor") or fallback_key or "").strip()
    if hdr:
        return f"v:{hdr[:64]}"
    ip = request.client.host if request.client else "anon"
    return f"ip:{ip}"


def _format_nepali_time_ago(dt: Optional[datetime]) -> str:
    if not dt:
        return "भर्खरै"
    now = datetime.now(timezone.utc)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    diff = now - dt
    secs = max(0, int(diff.total_seconds()))
    if secs < 120:
        return "भर्खरै"
    mins = secs // 60
    if mins < 60:
        return f"{mins} मिनेट अगाडि"
    hrs = mins // 60
    if hrs < 24:
        return f"{hrs} घण्टा अगाडि"
    days = hrs // 24
    if days == 1:
        return "हिजो"
    return f"{days} दिन अगाडि"


def _ensure_initial_civic_posts(db: Session, ctx: TenantContext) -> None:
    if ctx.is_all:
        return
    existing = ctx.filter_query(db.query(CivicPost), CivicPost).count()
    if existing > 0:
        return

    palika_name = _resolve_palika_name(db, ctx)
    fy = get_tenant_active_fiscal_year(db, ctx) or "२०८३/०८४"
    t_id = ctx.write_tenant_id

    poll_post = CivicPost(
        tenant_id=t_id,
        author_name=f"योजना तथा बजेट तर्जुमा शाखा — {palika_name}",
        author_role="पालिका कार्यपालिका",
        author_type="official",
        ward_number=0,
        title=f"आ.व. {fy} को बजेट तथा विकास निर्माण प्राथमिकता जनमत सर्वेक्षण",
        content=(
            f"{palika_name}को आगामी वार्षिक नीति, कार्यक्रम र बजेट तर्जुमामा नागरिक सहभागिता सुनिश्चित गर्न "
            "यो जनमत संकलन खुला गरिएको छ। तपाईंको वडा तथा टोलमा कुन क्षेत्रलाई उच्च प्राथमिकता दिनुपर्छ, मतदान गर्नुहोस् र टिप्पणीमा सुझाव लेख्नुहोस्।"
        ),
        category="जनमत सर्वेक्षण",
        sector="पूर्वाधार विकास",
        fiscal_year=fy,
        official_status="कार्यान्वयनमा",
        likes_count=12,
        poll_question=f"आ.व. {fy} मा तपाईंको वडा/टोलमा पहिलो प्राथमिकता कुन क्षेत्रलाई दिनुपर्छ?",
        poll_options_json=[
            {"text": "सडक स्तरोन्नति, कल्भर्ट तथा पक्की नाला निर्माण", "votes": 18},
            {"text": "कृषि सिँचाइ, उन्नत बीउबिजन र स्थानीय बजार प्रवर्द्धन", "votes": 14},
            {"text": "खानेपानी, सरसफाइ तथा स्वास्थ्य संस्था सुदृढीकरण", "votes": 11},
            {"text": "विद्यालय प्रविधि, सीपमूलक तालिम र युवा रोजगार", "votes": 8},
        ],
        tags_json=["#नागरिक_बजेट", "#जनमत_सर्वेक्षण", "#सहभागितामूलक_योजना"],
    )

    consult_post = CivicPost(
        tenant_id=t_id,
        author_name=palika_name,
        author_role="पालिका कार्यपालिका",
        author_type="official",
        ward_number=0,
        title=f"विकास निर्माण र बजेट तर्जुमाका लागि प्रत्यक्ष नागरिक सुझाव तथा सामाजिक संवाद खुला",
        content=(
            f"{palika_name}भित्र सञ्चालित विकास योजनाहरूको गुणस्तर निगरानी, टोलको आवश्यकता र आगामी बजेटका लागि "
            "सम्पूर्ण नागरिक, टोल विकास संस्था तथा सरोकारवालाहरूले यस मञ्चबाट प्रत्यक्ष सुझाव र विचार पेश गर्न सक्नुहुनेछ। "
            "प्राप्त सुझावहरू सम्बन्धित वडा र विषयगत समितिबाट समीक्षा गरी योजना तर्जुमामा समावेश गरिनेछ।"
        ),
        category="आधिकारिक सूचना",
        sector="सुशासन तथा सेवा",
        fiscal_year=fy,
        official_status="जवाफ दिइयो",
        official_response="प्रत्येक वडाबाट प्राप्त हुने प्राथमिकता सुझावहरू योजना तर्जुमा समितिमा पेश गरिन्छ।",
        likes_count=19,
        tags_json=["#विकास_सुझाव", "#बजेट_संवाद", "#सुशासन"],
        action_label="विकास आयोजनाहरू हेर्नुहोस्",
        action_url="/projects",
    )

    db.add(poll_post)
    db.add(consult_post)
    try:
        db.commit()
    except Exception:
        db.rollback()


@router.get("/posts")
def list_civic_posts(
    request: Request,
    category: Optional[str] = Query(None),
    ward: Optional[int] = Query(None),
    sector: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
):
    """Fetch persistent civic dialogue posts, budget/development suggestions, polls, and dashboard metrics."""
    _ensure_initial_civic_posts(db, ctx)
    vkey = _voter_key(request, current_user)

    all_posts = (
        ctx.filter_query(db.query(CivicPost), CivicPost)
        .order_by(desc(CivicPost.created_at))
        .all()
    )
    post_ids = [p.id for p in all_posts]

    comments_by_post: Dict[str, List[Dict[str, Any]]] = {}
    if post_ids:
        all_comments = (
            ctx.filter_query(db.query(CivicComment), CivicComment)
            .filter(CivicComment.post_id.in_(post_ids))
            .order_by(CivicComment.created_at.asc())
            .all()
        )
        for cm in all_comments:
            d = cm.to_dict()
            d["timeAgo"] = _format_nepali_time_ago(cm.created_at)
            comments_by_post.setdefault(cm.post_id, []).append(d)

    votes_rows = []
    if post_ids:
        votes_rows = (
            ctx.filter_query(db.query(CivicPostVote), CivicPostVote)
            .filter(CivicPostVote.post_id.in_(post_ids), CivicPostVote.voter_key == vkey)
            .all()
        )
    liked_post_ids = {v.post_id for v in votes_rows if v.vote_type == "like"}
    poll_vote_map = {v.post_id: v.option_index for v in votes_rows if v.vote_type == "poll"}

    # Dashboard aggregate metrics (from all tenant posts)
    budget_count = sum(1 for p in all_posts if "बजेट" in (p.category or ""))
    dev_count = sum(1 for p in all_posts if "विकास" in (p.category or ""))
    issue_count = sum(1 for p in all_posts if "समस्या" in (p.category or ""))
    poll_count = sum(1 for p in all_posts if p.poll_question)
    total_poll_votes = sum(
        sum(int(opt.get("votes", 0) or 0) for opt in (p.poll_options_json or []))
        for p in all_posts
        if p.poll_options_json
    )
    total_likes = sum(int(p.likes_count or 0) for p in all_posts)
    total_comments = sum(len(v) for v in comments_by_post.values())
    official_replies = sum(
        1
        for p in all_posts
        if (p.official_response and p.official_response.strip())
        or p.official_status in ("योजनामा समावेश", "कार्यान्वयनमा", "जवाफ दिइयो")
        or any(cm.get("role") in ("official", "representative") for cm in comments_by_post.get(p.id, []))
    )
    included_in_plan = sum(1 for p in all_posts if p.official_status in ("योजनामा समावेश", "कार्यान्वयनमा"))

    sector_counts: Dict[str, int] = {}
    for p in all_posts:
        sec = (p.sector or "अन्य").strip()
        sector_counts[sec] = sector_counts.get(sec, 0) + 1

    # Filter items cleanly
    items = []
    q_lower = (search or "").strip().lower()
    for p in all_posts:
        if category and category != "all" and p.category != category:
            if not (category == "official" and p.author_type == "official") and not (
                category == "community" and p.author_type != "official"
            ):
                continue
        if ward is not None and ward > 0 and int(p.ward_number or 0) != ward:
            continue
        if sector and sector != "all" and (p.sector or "") != sector:
            continue
        if q_lower:
            haystack = f"{p.title} {p.content} {p.author_name} {p.sector or ''} {p.related_project_name or ''}".lower()
            if q_lower not in haystack:
                continue

        d = p.to_dict()
        d["timeAgo"] = _format_nepali_time_ago(p.created_at)
        d["userLiked"] = p.id in liked_post_ids
        d["bookmarked"] = False
        d["comments"] = comments_by_post.get(p.id, [])
        if d.get("pollData") and p.id in poll_vote_map:
            d["pollData"]["userVotedOption"] = poll_vote_map[p.id]
        items.append(d)

    # Pull live ongoing projects for citizens to discuss/suggest on
    projects = (
        ctx.filter_query(db.query(Project), Project)
        .filter(Project.deleted_at.is_(None))
        .order_by(desc(Project.updated_at))
        .limit(6)
        .all()
    )
    ongoing_projects = [
        {
            "id": str(pr.id),
            "name": pr.name,
            "wardNumber": int(pr.ward_number or 0),
            "sector": pr.sector or "",
            "progressPercent": int(float(getattr(pr, "progress_percentage", 0) or 0)),
            "status": pr.status or "सञ्चालनमा",
        }
        for pr in projects
    ]

    return {
        "items": items,
        "stats": {
            "totalPosts": len(all_posts),
            "budgetSuggestions": budget_count,
            "developmentSuggestions": dev_count,
            "wardIssues": issue_count,
            "activePolls": poll_count,
            "totalPollVotes": total_poll_votes,
            "totalLikes": total_likes,
            "totalComments": total_comments,
            "officialResponses": official_replies,
            "includedInPlanCount": included_in_plan,
        },
        "sectorBreakdown": [
            {"sector": k, "count": v}
            for k, v in sorted(sector_counts.items(), key=lambda x: x[1], reverse=True)
        ],
        "ongoingProjects": ongoing_projects,
    }


@router.post("/posts", status_code=status.HTTP_201_CREATED)
def create_civic_post(
    payload: Dict[str, Any] = Body(...),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
):
    """Create a persistent budget suggestion, development feedback, issue report, or official poll."""
    title = str(payload.get("title") or "").strip()
    content = str(payload.get("content") or "").strip()
    if len(title) < 3 or len(content) < 5:
        raise HTTPException(status_code=400, detail="शीर्षक र विस्तृत विवरण स्पष्ट रूपमा लेख्नुहोस्।")

    category = str(payload.get("category") or "विकास निर्माण सुझाव").strip()
    sector = str(payload.get("sector") or "पूर्वाधार विकास").strip()
    ward_no = int(payload.get("wardNo") or payload.get("ward_number") or 0)
    fy = str(payload.get("fiscalYear") or "").strip() or get_tenant_active_fiscal_year(db, ctx)

    user_role_val = getattr(current_user, "role", None)
    is_staff = bool(current_user and user_role_val in STAFF_ROLES)

    author_name = str(payload.get("authorName") or "").strip()
    if current_user and getattr(current_user, "full_name", None):
        author_name = str(current_user.full_name)
    if not author_name:
        author_name = f"नागरिक सदस्य (वडा {ward_no})" if ward_no > 0 else "नागरिक सदस्य"

    author_type = "official" if is_staff and category in ("आधिकारिक सूचना", "जनमत सर्वेक्षण") else "citizen"
    author_role = "पालिका कार्यपालिका / शाखा" if author_type == "official" else ("प्रमाणीकृत नागरिक" if current_user else "समुदाय सदस्य")

    poll_question = None
    poll_options_json = None
    raw_poll_opts = payload.get("pollOptions")
    if is_staff and category == "जनमत सर्वेक्षण" and isinstance(raw_poll_opts, list):
        clean_opts = [str(o).strip() for o in raw_poll_opts if str(o).strip()]
        if len(clean_opts) >= 2:
            poll_question = str(payload.get("pollQuestion") or title).strip()
            poll_options_json = [{"text": o, "votes": 0} for o in clean_opts[:6]]

    tags = [f"#{sector.replace(' ', '_')}"]
    if ward_no > 0:
        tags.insert(0, f"#वडा_{ward_no}")
    tags.append(f"#{category.replace(' ', '_')}")

    row = CivicPost(
        tenant_id=ctx.write_tenant_id,
        author_name=author_name,
        author_role=author_role,
        author_type=author_type,
        author_user_id=str(current_user.id) if current_user else None,
        ward_number=ward_no,
        title=title,
        content=content,
        category=category,
        sector=sector,
        fiscal_year=fy,
        estimated_budget_hint=str(payload.get("estimatedBudgetHint") or "").strip() or None,
        related_project_name=str(payload.get("relatedProjectName") or "").strip() or None,
        official_status="कार्यान्वयनमा" if author_type == "official" else "विचाराधीन",
        likes_count=0,
        poll_question=poll_question,
        poll_options_json=poll_options_json,
        tags_json=tags,
    )
    db.add(row)
    db.commit()
    db.refresh(row)

    out = row.to_dict()
    out["timeAgo"] = "भर्खरै"
    out["comments"] = []
    out["userLiked"] = False
    return {"success": True, "item": out}


@router.post("/posts/{post_id}/like")
def toggle_civic_post_like(
    post_id: str,
    request: Request,
    payload: Optional[Dict[str, Any]] = Body(default=None),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
):
    post = ctx.filter_query(db.query(CivicPost), CivicPost).filter(CivicPost.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="पोस्ट फेला परेन")

    vkey = _voter_key(request, current_user, str((payload or {}).get("visitorKey") or ""))
    existing = (
        ctx.filter_query(db.query(CivicPostVote), CivicPostVote)
        .filter(
            CivicPostVote.post_id == post_id,
            CivicPostVote.voter_key == vkey,
            CivicPostVote.vote_type == "like",
        )
        .first()
    )
    if existing:
        db.delete(existing)
        post.likes_count = max(0, int(post.likes_count or 0) - 1)
        user_liked = False
    else:
        db.add(
            CivicPostVote(
                tenant_id=ctx.write_tenant_id,
                post_id=post_id,
                voter_key=vkey,
                vote_type="like",
            )
        )
        post.likes_count = int(post.likes_count or 0) + 1
        user_liked = True

    db.commit()
    return {"success": True, "likesCount": post.likes_count, "userLiked": user_liked}


@router.post("/posts/{post_id}/vote")
def vote_civic_poll(
    post_id: str,
    request: Request,
    payload: Dict[str, Any] = Body(...),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
):
    post = ctx.filter_query(db.query(CivicPost), CivicPost).filter(CivicPost.id == post_id).first()
    if not post or not isinstance(post.poll_options_json, list):
        raise HTTPException(status_code=404, detail="जनमत सर्वेक्षण फेला परेन")

    option_idx = int(payload.get("optionIndex", -1))
    if option_idx < 0 or option_idx >= len(post.poll_options_json):
        raise HTTPException(status_code=400, detail="अमान्य विकल्प चयन गरियो")

    vkey = _voter_key(request, current_user, str(payload.get("visitorKey") or ""))
    existing = (
        ctx.filter_query(db.query(CivicPostVote), CivicPostVote)
        .filter(
            CivicPostVote.post_id == post_id,
            CivicPostVote.voter_key == vkey,
            CivicPostVote.vote_type == "poll",
        )
        .first()
    )
    if existing:
        raise HTTPException(status_code=409, detail="तपाईंले यस सर्वेक्षणमा पहिल्यै मतदान गरिसक्नुभएको छ।")

    next_options = [dict(opt) for opt in post.poll_options_json]
    next_options[option_idx]["votes"] = int(next_options[option_idx].get("votes", 0) or 0) + 1
    post.poll_options_json = next_options

    db.add(
        CivicPostVote(
            tenant_id=ctx.write_tenant_id,
            post_id=post_id,
            voter_key=vkey,
            vote_type="poll",
            option_index=option_idx,
        )
    )
    db.commit()
    db.refresh(post)
    return {"success": True, "pollData": post.to_dict().get("pollData"), "userVotedOption": option_idx}


@router.post("/posts/{post_id}/comments", status_code=status.HTTP_201_CREATED)
def add_civic_comment(
    post_id: str,
    payload: Dict[str, Any] = Body(...),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
):
    post = ctx.filter_query(db.query(CivicPost), CivicPost).filter(CivicPost.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="पोस्ट फेला परेन")

    text_val = str(payload.get("content") or payload.get("text") or "").strip()
    if not text_val:
        raise HTTPException(status_code=400, detail="टिप्पणी वा जवाफ खाली राख्न मिल्दैन।")

    user_role_val = getattr(current_user, "role", None)
    is_staff = bool(current_user and user_role_val in STAFF_ROLES)

    author_name = (
        getattr(current_user, "full_name", None)
        or str(payload.get("authorName") or "").strip()
        or "नागरिक प्रयोगकर्ता"
    )
    ward_no = int(payload.get("wardNo") or getattr(current_user, "ward_number", None) or 0)

    cm = CivicComment(
        tenant_id=ctx.write_tenant_id,
        post_id=post_id,
        author_name=author_name,
        author_role="पालिका अधिकारी" if is_staff else "नागरिक सदस्य",
        ward_number=ward_no,
        role_type="official" if is_staff else "citizen",
        content=text_val,
    )
    db.add(cm)

    if is_staff and post.official_status in (None, "", "विचाराधीन"):
        post.official_status = "जवाफ दिइयो"
        if not post.official_response:
            post.official_response = text_val[:400]
        post.reviewed_by = author_name
        post.reviewed_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(cm)
    d = cm.to_dict()
    d["timeAgo"] = "भर्खरै"
    return {"success": True, "comment": d, "officialStatus": post.official_status}


@router.patch("/posts/{post_id}/status")
def update_civic_post_status(
    post_id: str,
    payload: Dict[str, Any] = Body(...),
    current_user: User = Depends(require_staff_access),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Allow Palika officers/administrators to mark suggestion status (योजनामा समावेश, कार्यान्वयनमा, etc.)."""
    post = ctx.filter_query(db.query(CivicPost), CivicPost).filter(CivicPost.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="पोस्ट फेला परेन")

    new_status = str(payload.get("officialStatus") or "").strip()
    if new_status and new_status not in _ALLOWED_STATUSES:
        raise HTTPException(status_code=400, detail=f"Invalid status: {new_status}")

    if new_status:
        post.official_status = new_status
    if payload.get("officialResponse") is not None:
        post.official_response = str(payload.get("officialResponse") or "").strip()
    post.reviewed_by = getattr(current_user, "full_name", None) or getattr(current_user, "email", "अधिकारी")
    post.reviewed_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(post)
    return {"success": True, "item": post.to_dict()}


@router.delete("/posts/{post_id}")
def delete_civic_post(
    post_id: str,
    current_user: User = Depends(require_staff_access),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    post = ctx.filter_query(db.query(CivicPost), CivicPost).filter(CivicPost.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="पोस्ट फेला परेन")
    ctx.filter_query(db.query(CivicComment), CivicComment).filter(CivicComment.post_id == post_id).delete()
    ctx.filter_query(db.query(CivicPostVote), CivicPostVote).filter(CivicPostVote.post_id == post_id).delete()
    db.delete(post)
    db.commit()
    return {"success": True, "deletedId": post_id}
