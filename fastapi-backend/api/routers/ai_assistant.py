"""AI Assistant, Knowledge Base, Prompt Logs, and Live-Database SSoT Chat API."""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import desc, func
from sqlalchemy.orm import Session

from core.database import get_db
from core.permissions import require_tenant_roles
from core.security import SlidingWindowRateLimiter
from core.tenant import TenantContext, get_tenant_context
import models.ai_assistant as models
from models.user import User, UserRole
import schemas.ai_assistant as schemas
from services.live_db_ai_engine import answer_municipal_query, get_live_ai_context

_AI_ADMIN_ROLES = (
    UserRole.SUPER_ADMIN,
    UserRole.ADMIN,
    UserRole.IT_ADMIN,
    UserRole.CAO,
    UserRole.PLANNING_OFFICER,
)
_chat_rate_limiter = SlidingWindowRateLimiter(max_attempts=40, window_seconds=60)

router = APIRouter(
    prefix="/api/v1/ai-assistant",
    tags=["AI Assistant and NLP Services"],
)


# ─── 1. AI STATS & LIVE CONTEXT TELEMETRY ──────────────────────────────────
@router.get("/live-context")
def get_ai_live_context(
    fiscalYear: Optional[str] = Query(None),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Real-time tenant-scoped municipal snapshot strictly from PostgreSQL."""
    return get_live_ai_context(db, ctx, fiscal_year=fiscalYear)


@router.get("/stats")
def get_ai_stats(
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Summary of AI Assistant usage, token consumption, intent breakdown, and satisfaction."""
    query = ctx.filter_query(db.query(models.AIPromptLog), models.AIPromptLog)
    total_logs = query.count()
    total_docs = (
        ctx.filter_query(db.query(models.AIKnowledgeBaseDocument), models.AIKnowledgeBaseDocument)
        .with_entities(func.count(models.AIKnowledgeBaseDocument.id))
        .scalar()
        or 0
    )
    total_tokens = query.with_entities(func.sum(models.AIPromptLog.tokens_used)).scalar() or 0

    positive_feedback = query.filter(models.AIPromptLog.user_feedback.ilike("%positive%")).count()
    feedback_rate = round((positive_feedback / total_logs * 100), 1) if total_logs > 0 else None

    intents_q = (
        query.with_entities(models.AIPromptLog.intent_category, func.count(models.AIPromptLog.id))
        .group_by(models.AIPromptLog.intent_category)
        .all()
    )
    intent_breakdown = {intent or "General": cnt for intent, cnt in intents_q}

    return {
        "totalPrompts": total_logs,
        "totalTokensConsumed": total_tokens,
        "avgTokensPerQuery": round(total_tokens / total_logs, 1) if total_logs > 0 else 0,
        "positiveFeedbackCount": positive_feedback,
        "satisfactionRate": feedback_rate,
        "indexedKnowledgeDocuments": total_docs,
        "intentBreakdown": intent_breakdown,
        "aiModel": f"{ctx.tenant_subdomain}-Live-SSoT-PostgreSQL",
    }


# ─── 2. AI PROMPT LOGS (NO DUMMY SEEDING) ───────────────────────────────────
@router.post("/logs/", response_model=schemas.AIPromptLogResponse, status_code=status.HTTP_201_CREATED)
def create_log(
    log_data: schemas.AIPromptLogCreate,
    current_user: User = Depends(require_tenant_roles(*_AI_ADMIN_ROLES)),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    payload = log_data.model_dump()
    if not payload.get("tenant_id"):
        payload["tenant_id"] = ctx.write_tenant_id
    db_log = models.AIPromptLog(**payload)
    db.add(db_log)
    try:
        db.commit()
        db.refresh(db_log)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))
    return db_log


@router.get("/logs/", response_model=List[schemas.AIPromptLogResponse])
def read_logs(
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(require_tenant_roles(*_AI_ADMIN_ROLES)),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Return real persisted prompt logs for this tenant without seeding dummy FAQs."""
    query = ctx.filter_query(db.query(models.AIPromptLog), models.AIPromptLog)
    return (
        query.order_by(desc(models.AIPromptLog.timestamp))
        .offset(skip)
        .limit(limit)
        .all()
    )


@router.get("/logs-detailed")
def read_logs_detailed(
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(require_tenant_roles(*_AI_ADMIN_ROLES)),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    query = ctx.filter_query(db.query(models.AIPromptLog), models.AIPromptLog)
    logs = query.order_by(desc(models.AIPromptLog.timestamp)).offset(skip).limit(limit).all()
    return [l.to_dict() for l in logs]


# ─── 3. AI KNOWLEDGE BASE DOCUMENTS ─────────────────────────────────────────
@router.post("/documents/", response_model=schemas.AIKnowledgeBaseDocumentResponse, status_code=status.HTTP_201_CREATED)
def create_document(
    document: schemas.AIKnowledgeBaseDocumentCreate,
    current_user: User = Depends(require_tenant_roles(*_AI_ADMIN_ROLES)),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    payload = document.model_dump()
    if not payload.get("tenant_id"):
        payload["tenant_id"] = ctx.write_tenant_id
    db_doc = models.AIKnowledgeBaseDocument(**payload)
    db.add(db_doc)
    try:
        db.commit()
        db.refresh(db_doc)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))
    return db_doc


@router.get("/documents/", response_model=List[schemas.AIKnowledgeBaseDocumentResponse])
def read_documents(
    skip: int = 0,
    limit: int = 100,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    return (
        ctx.filter_query(db.query(models.AIKnowledgeBaseDocument), models.AIKnowledgeBaseDocument)
        .order_by(desc(models.AIKnowledgeBaseDocument.timestamp))
        .offset(skip)
        .limit(limit)
        .all()
    )


@router.get("/knowledge-base")
def get_knowledge_base_list(
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    docs = (
        ctx.filter_query(db.query(models.AIKnowledgeBaseDocument), models.AIKnowledgeBaseDocument)
        .order_by(desc(models.AIKnowledgeBaseDocument.timestamp))
        .all()
    )
    return [d.to_dict() for d in docs]


# ─── 4. AI CHAT / ASSISTANT INTERACTION (LIVE POSTGRESQL ENGINE) ────────────
@router.post("/chat/")
@router.post("/chat")
def ai_chat(
    data: dict,
    request: Request,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    client_ip = request.client.host if request.client else "unknown"
    _chat_rate_limiter.hit_or_raise(
        f"chat:{client_ip}",
        "AI च्याट अनुरोध अत्यधिक भयो। कृपया केही सेकेन्डपछि प्रयास गर्नुहोस्।",
    )

    prompt = data.get("prompt")
    if not prompt and "messages" in data and isinstance(data["messages"], list) and len(data["messages"]) > 0:
        last_msg = data["messages"][-1]
        prompt = last_msg.get("content") or last_msg.get("text", "")

    prompt = str(prompt or "").strip() or "नमस्ते"
    user_id = str(data.get("user_id", "public_user"))
    session_id = str(data.get("session_id", "session_default"))

    result = answer_municipal_query(db, ctx, prompt)
    intent_cat = f"{ctx.tenant_subdomain}_Live_DB"

    try:
        token_count = max(15, (len(prompt) + len(result["reply"])) // 3)
        db_log = models.AIPromptLog(
            user_id=user_id,
            session_id=session_id,
            user_prompt=prompt,
            ai_response=result["reply"],
            intent_category=intent_cat,
            tokens_used=token_count,
            tenant_id=ctx.write_tenant_id,
        )
        db.add(db_log)
        db.commit()
    except Exception as e:
        db.rollback()
        print(f"[AI Assistant] Warning saving prompt log: {e}")

    return {
        "reply": result["reply"],
        "answer": result["reply"],
        "sources": result["sources"],
        "actions": result["actions"],
        "navigationUrl": result.get("navigationUrl") or result.get("navigation_url"),
        "confidence": result.get("confidence", "high"),
    }


chat_alias_router = APIRouter(prefix="/api/v1/chat", tags=["AI Chat Alias"])
chat_alias_router.add_api_route("/", ai_chat, methods=["POST"])
chat_alias_router.add_api_route("", ai_chat, methods=["POST"])
