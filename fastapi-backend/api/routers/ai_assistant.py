"""AI Assistant, Knowledge Base, Prompt Logs, and Live-Database SSoT Chat API."""

from typing import List, Optional

from fastapi import APIRouter, Body, Depends, File, Form, HTTPException, Query, Request, UploadFile, status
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
    from core.permissions import is_central_admin
    if not is_central_admin(current_user) or not payload.get("tenant_id"):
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
    from core.permissions import is_central_admin
    if not is_central_admin(current_user) or not payload.get("tenant_id"):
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


@router.post("/documents/ingest", status_code=status.HTTP_201_CREATED)
async def ingest_knowledge_document(
    document_title: str = Form(...),
    document_type: str = Form("Guideline"),
    content_text: str = Form(""),
    file_url: str = Form(""),
    file: Optional[UploadFile] = File(None),
    current_user: User = Depends(require_tenant_roles(*_AI_ADMIN_ROLES)),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Ingest municipal acts/guidelines/text into chunked AI RAG storage."""
    from services.hybrid_ai_rag import chunk_text_segments, compute_gemini_embedding, extract_keywords

    raw_text = (content_text or "").strip()
    resolved_url = (file_url or "").strip() or "/app/security-audit"
    if file is not None:
        raw_bytes = await file.read()
        if not resolved_url or resolved_url == "/app/security-audit":
            resolved_url = file.filename or "uploaded_doc"
        decoded = ""
        if (file.filename or "").lower().endswith(".pdf"):
            try:
                import io
                from pypdf import PdfReader
                reader = PdfReader(io.BytesIO(raw_bytes))
                decoded = "\n".join(page.extract_text() or "" for page in reader.pages)
            except Exception:
                decoded = raw_bytes.decode("utf-8", errors="ignore")
        else:
            decoded = raw_bytes.decode("utf-8", errors="ignore")
        if decoded.strip():
            raw_text = f"{raw_text}\n{decoded}".strip() if raw_text else decoded.strip()

    if not raw_text:
        raise HTTPException(status_code=400, detail="दस्तावेजको पाठ (content_text) वा पाठयुक्त फाइल आवश्यक छ।")

    segments = chunk_text_segments(raw_text)
    doc = models.AIKnowledgeBaseDocument(
        tenant_id=ctx.write_tenant_id,
        document_title=document_title.strip(),
        file_url=resolved_url,
        document_type=document_type.strip() or "Guideline",
        indexing_status="Indexed",
        vector_reference_id=f"chunks:{len(segments)}",
        uploaded_by=getattr(current_user, "full_name", None) or getattr(current_user, "email", "Admin"),
    )
    db.add(doc)
    db.flush()

    for idx, seg in enumerate(segments):
        emb = compute_gemini_embedding(seg)
        chunk_row = models.AIKnowledgeChunk(
            tenant_id=ctx.write_tenant_id,
            document_id=doc.id,
            document_title=doc.document_title,
            document_type=doc.document_type,
            chunk_index=idx,
            chunk_text=seg,
            keywords=extract_keywords(seg),
            embedding_json=emb,
        )
        db.add(chunk_row)

    db.commit()
    db.refresh(doc)
    return {"success": True, "document": doc.to_dict(), "chunksIndexed": len(segments)}


@router.post("/logs/{log_id}/feedback")
def submit_ai_feedback(
    log_id: str,
    payload: dict = Body(...),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Record user thumbs-up/down feedback on a specific AI reply."""
    row = ctx.filter_query(db.query(models.AIPromptLog), models.AIPromptLog).filter(models.AIPromptLog.id == log_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Log entry not found")
    fb = str(payload.get("feedback") or "").strip().lower()
    if fb in ("positive", "up", "like", "good", "1", "true"):
        row.user_feedback = "Positive"
    elif fb in ("negative", "down", "dislike", "bad", "0", "false"):
        row.user_feedback = "Negative"
    else:
        raise HTTPException(status_code=400, detail="feedback must be Positive or Negative")
    db.commit()
    return {"success": True, "id": row.id, "userFeedback": row.user_feedback}


# ─── 4. AI CHAT / ASSISTANT INTERACTION (LIVE POSTGRESQL + HYBRID RAG) ──────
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

    history = data.get("messages") if isinstance(data.get("messages"), list) else data.get("history")
    prompt = data.get("prompt")
    if not prompt and isinstance(history, list) and len(history) > 0:
        last_msg = history[-1]
        if isinstance(last_msg, dict):
            prompt = last_msg.get("content") or last_msg.get("text", "")

    prompt = str(prompt or "").strip() or "नमस्ते"
    user_id = str(data.get("user_id", "public_user"))
    session_id = str(data.get("session_id") or data.get("sessionId") or "session_default")

    result = answer_municipal_query(db, ctx, prompt, history=history if isinstance(history, list) else None, session_id=session_id)
    intent_cat = f"{ctx.tenant_subdomain}_{result.get('mode', 'Live_DB')}"

    saved_log_id = None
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
        db.refresh(db_log)
        saved_log_id = db_log.id
    except Exception as e:
        db.rollback()
        print(f"[AI Assistant] Warning saving prompt log: {e}")

    return {
        "logId": saved_log_id,
        "reply": result["reply"],
        "answer": result["reply"],
        "sources": result["sources"],
        "actions": result["actions"],
        "navigationUrl": result.get("navigationUrl") or result.get("navigation_url"),
        "confidence": result.get("confidence", "high"),
        "mode": result.get("mode", "live_ssot_db"),
    }


chat_alias_router = APIRouter(prefix="/api/v1/chat", tags=["AI Chat Alias"])
chat_alias_router.add_api_route("/", ai_chat, methods=["POST"])
chat_alias_router.add_api_route("", ai_chat, methods=["POST"])
