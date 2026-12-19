"""
Hybrid Municipal AI RAG, Badapatra Service Lookup, Privacy-Safe Token Tracking,
Multi-turn Context Resolution, and Optional LLM Synthesis (Gemini / OpenAI / Ollama).
"""

import logging
import math
import os
import re
from typing import Any, Dict, List, Optional, Tuple

import httpx
from sqlalchemy import desc
from sqlalchemy.orm import Session

from core.tenant import TenantContext
from models.ai_assistant import AIKnowledgeChunk, AIPromptLog
from models.citizen_services import CitizenService
from models.complaint import Complaint

logger = logging.getLogger(__name__)

_NEP_DIGIT_TRANS = str.maketrans("०१२३४५६७८९", "0123456789")
_ENG_TO_NEP_TRANS = str.maketrans("0123456789", "०१२३४५६७८९")

_STOP_WORDS = {
    "को", "का", "की", "मा", "र", "तथा", "अनि", "वा", "छ", "छन्", "हो", "हुन्",
    "के", "कति", "कहाँ", "कहिले", "कसरी", "दिनुहोस्", "भन्नुहोस्", "बारे", "सम्बन्धी",
    "the", "is", "are", "of", "in", "to", "for", "and", "how", "what", "where",
}


def chunk_text_segments(text: str, chunk_size: int = 650, overlap: int = 90) -> List[str]:
    """Split municipal act/guideline text into clean overlapping chunks for RAG."""
    normalized = re.sub(r"\s+", " ", (text or "")).strip()
    if not normalized:
        return []
    if len(normalized) <= chunk_size:
        return [normalized]

    chunks: List[str] = []
    start = 0
    while start < len(normalized):
        end = min(len(normalized), start + chunk_size)
        if end < len(normalized):
            # Prefer breaking on sentence boundary (। or .)
            sep = max(normalized.rfind("।", start, end), normalized.rfind(". ", start, end))
            if sep > start + int(chunk_size * 0.45):
                end = sep + 1
        part = normalized[start:end].strip()
        if part:
            chunks.append(part)
        if end >= len(normalized):
            break
        start = max(end - overlap, start + 1)
    return chunks


def extract_keywords(text: str) -> str:
    tokens = re.findall(r"[\w\u0900-\u097F]{2,}", (text or "").lower())
    seen: List[str] = []
    for tok in tokens:
        if tok not in _STOP_WORDS and tok not in seen:
            seen.append(tok)
        if len(seen) >= 40:
            break
    return " ".join(seen)


def compute_gemini_embedding(text: str) -> Optional[List[float]]:
    """Compute vector embedding via Gemini API when GEMINI_API_KEY is configured."""
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key or not text.strip():
        return None
    model = os.getenv("GEMINI_EMBEDDING_MODEL", "text-embedding-004").strip()
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:embedContent?key={api_key}"
    try:
        resp = httpx.post(
            url,
            json={"content": {"parts": [{"text": text[:4000]}]}},
            timeout=10.0,
        )
        if resp.status_code == 200:
            values = resp.json().get("embedding", {}).get("values")
            if isinstance(values, list) and values:
                return [float(v) for v in values]
    except Exception as exc:
        logger.debug("Gemini embedding skipped: %s", exc)
    return None


def _cosine_similarity(a: List[float], b: List[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    if na == 0 or nb == 0:
        return 0.0
    return dot / (na * nb)


def retrieve_rag_chunks(
    db: Session,
    ctx: TenantContext,
    query: str,
    top_k: int = 4,
) -> List[Dict[str, Any]]:
    """Retrieve the most relevant Knowledge Base chunks using hybrid lexical + optional embedding score."""
    chunks = ctx.filter_query(db.query(AIKnowledgeChunk), AIKnowledgeChunk).limit(500).all()
    if not chunks:
        return []

    q_tokens = set(extract_keywords(query).split())
    query_vec = compute_gemini_embedding(query) if any(c.embedding_json for c in chunks) else None

    scored: List[Tuple[float, AIKnowledgeChunk]] = []
    for ch in chunks:
        haystack = f"{ch.document_title or ''} {ch.keywords or ''} {ch.chunk_text or ''}".lower()
        overlap = sum(2.0 if t in (ch.document_title or "").lower() else 1.0 for t in q_tokens if t in haystack)
        vec_score = 0.0
        if query_vec and isinstance(ch.embedding_json, list):
            vec_score = max(0.0, _cosine_similarity(query_vec, ch.embedding_json)) * 6.0
        score = overlap + vec_score
        if score > 0:
            scored.append((score, ch))

    scored.sort(key=lambda pair: pair[0], reverse=True)
    return [
        {
            "documentTitle": ch.document_title,
            "documentType": ch.document_type or "दस्तावेज",
            "chunkText": ch.chunk_text,
            "score": round(sc, 2),
        }
        for sc, ch in scored[:top_k]
    ]


def lookup_badapatra_service(query: str, palika_name: str) -> Optional[Dict[str, Any]]:
    """Search real Badapatra service fees, processing time, room, and documents."""
    tokens = [t for t in extract_keywords(query).split() if len(t) >= 2]
    if not tokens:
        return None
    try:
        from api.routers.badapatra import get_data_bundle
        bundle = get_data_bundle()
    except Exception:
        return None

    all_services = (bundle.get("wardServices") or []) + (bundle.get("palikaServices") or [])
    if not all_services:
        return None

    best_matches: List[Tuple[int, Dict[str, Any]]] = []
    for svc in all_services:
        title = str(svc.get("title") or "").lower()
        cat = str(svc.get("category") or "").lower()
        provider = str(svc.get("provider") or "").lower()
        score = 0
        for tok in tokens:
            if tok in title:
                score += 3
            elif tok in cat or tok in provider:
                score += 1
        if score >= 3:
            best_matches.append((score, svc))

    if not best_matches:
        return None
    best_matches.sort(key=lambda x: x[0], reverse=True)

    lines = []
    for _, svc in best_matches[:3]:
        docs = svc.get("requiredDocuments") or []
        doc_preview = ", ".join(str(d) for d in docs[:4]) if docs else "वडा/शाखाबाट प्राप्त विवरण"
        lines.append(
            f"• **{svc.get('title')}** ({svc.get('provider', 'पालिका/वडा')})\n"
            f"  - दस्तुर: {svc.get('fee', 'निःशुल्क')} | समय: {svc.get('serviceTime', 'सोही दिन')} | जिम्मेवार: {svc.get('official', '-')}\n"
            f"  - आवश्यक कागजात: {doc_preview}"
        )

    return {
        "reply": f"**{palika_name} — नागरिक बडापत्र सेवा विवरण:**\n" + "\n".join(lines),
        "sources": [f"{palika_name} आधिकारिक नागरिक बडापत्र"],
        "actions": ["नागरिक बडापत्र हेर्नुहोस्", "अनलाइन ई-सिफारिस"],
        "navigation_url": "/badapatra",
        "confidence": "high",
    }


def lookup_token_status(
    db: Session,
    ctx: TenantContext,
    query: str,
    palika_name: str,
) -> Optional[Dict[str, Any]]:
    """
    Privacy-safe lookup for complaint or citizen-service application token codes
    (e.g., CMP-2083-0001, PPK-G-..., APP-..., TRK-...). Never exposes phone/PII.
    """
    eng = str(query or "").translate(_NEP_DIGIT_TRANS)
    m = re.search(r"\b((?:CMP|PPK|APP|TRK|ESRV|RTI)-[A-Z0-9\-]{3,})\b", eng, re.IGNORECASE)
    if not m:
        return None
    token = m.group(1).strip().upper()

    comp = (
        ctx.filter_query(db.query(Complaint), Complaint)
        .filter(
            (Complaint.complaint_no.ilike(token)) | (Complaint.tracking_token.ilike(token))
        )
        .first()
    )
    if comp:
        status_map = {
            "pending": "दर्ता / समीक्षा बाँकी (Pending)",
            "in_progress": "कारबाही प्रक्रियामा (In Progress)",
            "resolved": "समाधान सम्पन्न (Resolved)",
            "closed": "बन्द (Closed)",
        }
        st_label = status_map.get(str(comp.status or "").lower(), str(comp.status or "Pending"))
        return {
            "reply": (
                f"**जनगुनासो टोकन `{comp.complaint_no or token}` को हालको अवस्था ({palika_name}):**\n"
                f"• **स्थिति:** {st_label}\n"
                f"• **वडा / शाखा:** वडा नं. {str(comp.ward_number or '-').translate(_ENG_TO_NEP_TRANS)} | {comp.assigned_department or 'गुनासो व्यवस्थापन इकाइ'}\n"
                f"• **अध्यावधिक टिप्पणी:** {comp.resolution or comp.action_taken_notes or 'सम्बन्धित शाखाबाट कारबाही हुँदैछ।'}\n"
                "*(नोट: गोपनीयता सुरक्षाका लागि निवेदकको व्यक्तिगत फोन वा विवरण सार्वजनिक च्याटमा देखाइँदैन।)*"
            ),
            "sources": [f"{palika_name} जनगुनासो व्यवस्थापन प्रणाली"],
            "actions": ["गुनासो स्थिति हेर्नुहोस्", "नागरिक सेवा पोर्टल"],
            "navigation_url": "/complaints",
            "confidence": "high",
        }

    svc = (
        ctx.filter_query(db.query(CitizenService), CitizenService)
        .filter(CitizenService.application_no.ilike(token))
        .first()
    )
    if svc:
        return {
            "reply": (
                f"**ई-सिफारिस / सेवा आवेदन `{svc.application_no}` को हालको अवस्था ({palika_name}):**\n"
                f"• **सेवा प्रकार:** {svc.service_type or '-'}\n"
                f"• **अवस्था:** {svc.status or 'applied'} | **वडा नं.:** {str(svc.ward_number or '-').translate(_ENG_TO_NEP_TRANS)}\n"
                f"• **चलानी / प्रमाणपत्र नं.:** {svc.dispatch_no or svc.certificate_no or 'प्रक्रियामा'}"
            ),
            "sources": [f"{palika_name} डिजिटल ई-सेवा प्रणाली"],
            "actions": ["आवेदन ट्र्याक गर्नुहोस्", "नागरिक बडापत्र"],
            "navigation_url": "/citizen-services",
            "confidence": "high",
        }

    return {
        "reply": f"**{palika_name}:** टोकन/दर्ता नं. `{token}` प्रणालीमा फेला परेन। कृपया सही दर्ता नं. पुनः जाँच गर्नुहोस् वा सम्बन्धित वडा/कार्यालयमा सम्पर्क गर्नुहोस्।",
        "sources": [f"{palika_name} टोकन ट्र्याकिङ प्रणाली"],
        "actions": ["गुनासो ट्र्याक गर्नुहोस्", "सिफारिस ट्र्याक गर्नुहोस्"],
        "navigation_url": "/citizen-services",
        "confidence": "medium",
    }


def resolve_followup_query(
    db: Session,
    ctx: TenantContext,
    query: str,
    history: Optional[List[Dict[str, str]]] = None,
    session_id: Optional[str] = None,
) -> Tuple[str, List[Dict[str, str]]]:
    """
    Build normalized recent history (from payload or AIPromptLog by session_id)
    and enrich short follow-up questions with previous turn context.
    """
    hist_turns: List[Dict[str, str]] = []
    if history and isinstance(history, list):
        for item in history[-8:]:
            role = str(item.get("role") or item.get("sender") or "user").lower()
            content = str(item.get("content") or item.get("text") or "").strip()
            if content:
                hist_turns.append(
                    {"role": "assistant" if role in ("ai", "assistant", "model") else "user", "content": content}
                )
    elif session_id and session_id != "session_default":
        past_logs = (
            ctx.filter_query(db.query(AIPromptLog), AIPromptLog)
            .filter(AIPromptLog.session_id == session_id)
            .order_by(desc(AIPromptLog.timestamp))
            .limit(4)
            .all()
        )
        for lg in reversed(past_logs):
            if lg.user_prompt:
                hist_turns.append({"role": "user", "content": lg.user_prompt})
            if lg.ai_response:
                hist_turns.append({"role": "assistant", "content": lg.ai_response[:400]})

    q = (query or "").strip()
    followup_markers = ("त्यसको", "यसको", "उक्त", "अनि", "त्यहाँ", "को नि", "उसको", "शुल्क कति", "कागजात के")
    prev_user_msgs = [h["content"] for h in hist_turns if h["role"] == "user" and h["content"] != q]
    if prev_user_msgs and (len(q) < 40 or any(m in q.lower() for m in followup_markers)):
        # Carry previous topic forward when query looks like a short follow-up
        effective_query = f"{prev_user_msgs[-1]} — {q}"
        return effective_query, hist_turns
    return q, hist_turns


def synthesize_with_llm(
    query: str,
    palika_name: str,
    db_answer_text: str,
    summary: Dict[str, Any],
    rag_chunks: List[Dict[str, Any]],
    history: List[Dict[str, str]],
) -> Optional[str]:
    """
    Optional Hybrid LLM refinement using GEMINI_API_KEY, OPENAI_API_KEY, or OLLAMA_BASE_URL.
    Strictly grounded in verified PostgreSQL facts and retrieved RAG chunks (Zero-Hallucination).
    """
    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()
    openai_key = os.getenv("OPENAI_API_KEY", "").strip()
    ollama_url = os.getenv("OLLAMA_BASE_URL", "").strip()

    if not (gemini_key or openai_key or ollama_url):
        return None

    rag_block = ""
    if rag_chunks:
        rag_block = "\n\n[ज्ञान भण्डारबाट प्राप्त सम्बन्धित दस्तावेज अंशहरू]:\n" + "\n".join(
            f"- ({c['documentTitle']}): {c['chunkText']}" for c in rag_chunks
        )

    history_block = ""
    if history:
        history_block = "\n[अघिल्लो संवाद सन्दर्भ]:\n" + "\n".join(
            f"{'प्रयोगकर्ता' if h['role'] == 'user' else 'सहायक'}: {h['content'][:250]}"
            for h in history[-6:]
        )

    system_prompt = (
        f"तपाईं {palika_name} को आधिकारिक 'एआई डिजिटल सहायक (Municipal AI Copilot)' हुनुहुन्छ। "
        "तपाईंले केवल तल दिइएका प्रमाणित PostgreSQL डाटाबेस तथ्य र ज्ञान भण्डार दस्तावेजमा आधारित भई "
        "सरल, विनम्र र सटीक नेपाली भाषामा उत्तर दिनुपर्छ।\n"
        "कठोर नियमहरू:\n"
        "१. तल नदिइएका कुनै पनि संख्या, फोन नम्बर, नाम, बजेट वा कानुनी दफा अनुमान (hallucinate) नगर्नुहोस्।\n"
        "२. व्यक्तिगत गोप्य विवरण (नागरिकता नं., व्यक्तिगत फोन) सार्वजनिक च्याटमा नदिनुहोस्।\n"
        "३. उत्तर सफा बुलेट र स्पष्ट शीर्षकमा दिनुहोस्।"
    )

    user_content = (
        f"[आधिकारिक प्रणाली सारांश]: पालिका={palika_name}, आ.व.={summary.get('activeFiscalYear')}, "
        f"वडा={summary.get('totalWards')}, जनसंख्या={summary.get('totalPopulation')}, "
        f"कार्यालय फोन={summary.get('officePhone')}\n\n"
        f"[डाटाबेसबाट प्राप्त प्राथमिक उत्तर]:\n{db_answer_text}"
        f"{rag_block}"
        f"{history_block}\n\n"
        f"[हालको प्रयोगकर्ताको प्रश्न]: {query}"
    )

    # 1. Google Gemini API
    if gemini_key:
        model = os.getenv("GEMINI_MODEL", "gemini-2.0-flash").strip()
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={gemini_key}"
        try:
            resp = httpx.post(
                url,
                json={
                    "systemInstruction": {"parts": [{"text": system_prompt}]},
                    "contents": [{"role": "user", "parts": [{"text": user_content}]}],
                    "generationConfig": {"temperature": 0.2, "maxOutputTokens": 900},
                },
                timeout=15.0,
            )
            if resp.status_code == 200:
                candidates = resp.json().get("candidates") or []
                if candidates:
                    parts = candidates[0].get("content", {}).get("parts") or []
                    text = "".join(str(p.get("text", "")) for p in parts).strip()
                    if text:
                        return text
        except Exception as exc:
            logger.warning("Gemini synthesis fallback to Live-DB: %s", exc)

    # 2. OpenAI-compatible or local Ollama (/v1/chat/completions or /api/chat)
    if openai_key:
        base_url = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1").rstrip("/")
        model = os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip()
        try:
            resp = httpx.post(
                f"{base_url}/chat/completions",
                headers={"Authorization": f"Bearer {openai_key}"},
                json={
                    "model": model,
                    "temperature": 0.2,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_content},
                    ],
                },
                timeout=15.0,
            )
            if resp.status_code == 200:
                text = (
                    resp.json()
                    .get("choices", [{}])[0]
                    .get("message", {})
                    .get("content", "")
                    .strip()
                )
                if text:
                    return text
        except Exception as exc:
            logger.warning("OpenAI synthesis fallback to Live-DB: %s", exc)

    if ollama_url:
        model = os.getenv("OLLAMA_MODEL", "qwen2.5:7b").strip()
        try:
            resp = httpx.post(
                f"{ollama_url.rstrip('/')}/api/chat",
                json={
                    "model": model,
                    "stream": False,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_content},
                    ],
                },
                timeout=20.0,
            )
            if resp.status_code == 200:
                text = resp.json().get("message", {}).get("content", "").strip()
                if text:
                    return text
        except Exception as exc:
            logger.warning("Ollama synthesis fallback to Live-DB: %s", exc)

    return None
