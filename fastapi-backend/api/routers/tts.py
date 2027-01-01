"""Nepali Neural Text-to-Speech (TTS) Router for Citizen Charter (Badapatra) & Public Portal."""
from __future__ import annotations

import hashlib
import io
import logging
import os
import re

logger = logging.getLogger(__name__)
from collections import OrderedDict
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel, Field
from core.permissions import rate_limit_public

router = APIRouter(prefix="/api/v1/tts", tags=["Nepali Voice & TTS"])

VOICE_MAP = {
    "female": "ne-NP-HemkalaNeural",
    "hemkala": "ne-NP-HemkalaNeural",
    "newsreader": "ne-NP-HemkalaNeural",
    "male": "ne-NP-SagarNeural",
    "sagar": "ne-NP-SagarNeural",
}

_MEMORY_CACHE: "OrderedDict[str, bytes]" = OrderedDict()
_MAX_MEM_ITEMS = 120
_CACHE_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
    "uploads",
    "tts_cache",
)


class TtsRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=3500)
    voice: Optional[str] = Field(default="female", description="female (ne-NP-HemkalaNeural) or male (ne-NP-SagarNeural)")
    rate: Optional[str] = Field(default="-5%", description="Newsreader cadence adjustment, e.g. -5% or +0%")
    pitch: Optional[str] = Field(default="-1Hz", description="Natural broadcast pitch adjustment")


def _prepare_nepali_broadcast_text(raw: str) -> str:
    """Normalizes Nepali punctuation, abbreviations, and numbered lists for natural newsreader cadence."""
    text = str(raw or "").strip()
    if not text:
        return ""

    # Convert numbered list prefixes like "1)" or "१)" into natural spoken pauses
    text = re.sub(r"(?:^|\n)\s*[०-९0-9]+\s*[\)\.]\s*", "। ", text)
    text = text.replace("\n", "। ")

    # Expand common Nepali abbreviations so they aren't spelled or clipped awkwardly
    replacements = [
        ("आ.व.", "आर्थिक वर्ष"),
        ("वि.सं.", "विक्रम संवत्"),
        ("ना.प्र.प.", "नागरिकता प्रमाणपत्र"),
        ("नं.", "नम्बर"),
        ("रु.", "रुपैयाँ "),
        ("जि.प्र.का.", "जिल्ला प्रशासन कार्यालय"),
        ("गा.पा.", "गाउँपालिका"),
        ("न.पा.", "नगरपालिका"),
        ("व.अ.", "वडा अध्यक्ष"),
        ("प्र.प्र.अ.", "प्रमुख प्रशासकीय अधिकृत"),
        ("/", " अथवा "),
        ("&", " तथा "),
        ("|", "। "),
        (":", " — "),
        (";", "। "),
    ]
    for src, dst in replacements:
        text = text.replace(src, dst)

    # Collapse spaces & duplicate danda
    text = re.sub(r"[।\.]{2,}", "।", text)
    text = re.sub(r"\s+", " ", text).strip()
    if not text.endswith(("।", ".", "?", "!")):
        text += "।"
    return text


async def _synthesize_edge_tts(text: str, voice_name: str, rate: str, pitch: str) -> bytes:
    import edge_tts

    communicate = edge_tts.Communicate(text=text, voice=voice_name, rate=rate, pitch=pitch)
    chunks = []
    async for msg in communicate.stream():
        if msg.get("type") == "audio" and msg.get("data"):
            chunks.append(msg["data"])
    audio_bytes = b"".join(chunks)
    if len(audio_bytes) < 256:
        raise RuntimeError("Empty audio returned from edge-tts")
    return audio_bytes


def _synthesize_gtts_fallback(text: str) -> bytes:
    from gtts import gTTS

    buf = io.BytesIO()
    tts = gTTS(text=text, lang="ne", slow=False)
    tts.write_to_fp(buf)
    data = buf.getvalue()
    if len(data) < 256:
        raise RuntimeError("Empty audio returned from gTTS")
    return data


async def _synthesize_optional_elevenlabs(text: str) -> Optional[bytes]:
    api_key = os.getenv("ELEVENLABS_API_KEY", "").strip()
    voice_id = os.getenv("ELEVENLABS_VOICE_ID", "").strip()
    if not api_key or not voice_id:
        return None
    import httpx

    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"
    headers = {
        "xi-api-key": api_key,
        "Content-Type": "application/json",
        "Accept": "audio/mpeg",
    }
    payload = {
        "text": text,
        "model_id": "eleven_multilingual_v2",
        "voice_settings": {"stability": 0.62, "similarity_boost": 0.78, "style": 0.25},
    }
    async with httpx.AsyncClient(timeout=20.0) as client:
        resp = await client.post(url, headers=headers, json=payload)
        if resp.status_code == 200 and len(resp.content) > 256:
            return resp.content
    return None


@router.get("/voices")
def list_nepali_voices():
    return {
        "defaultVoice": "female",
        "voices": [
            {
                "id": "female",
                "neuralId": "ne-NP-HemkalaNeural",
                "label": "नेपाली महिला समाचार वाचिका स्वर (स्पष्ट Neural)",
            },
            {
                "id": "male",
                "neuralId": "ne-NP-SagarNeural",
                "label": "नेपाली पुरुष उद्घोषक स्वर (सागर Neural)",
            },
        ],
    }


@router.post(
    "/generate",
    dependencies=[Depends(rate_limit_public("tts_generate", max_attempts=20, window_seconds=300))],
)
async def generate_nepali_tts(payload: TtsRequest):
    spoken_text = _prepare_nepali_broadcast_text(payload.text)
    if not spoken_text:
        raise HTTPException(status_code=400, detail="अडियो बनाउने पाठ खाली छ।")
    if len(spoken_text) > 2000:
        raise HTTPException(status_code=400, detail="अडियो बनाउने पाठ अधिकतम २००० अक्षरसम्म मात्र हुन सक्छ।")

    voice_key = (payload.voice or "female").strip().lower()
    voice_name = VOICE_MAP.get(voice_key, "ne-NP-HemkalaNeural")
    rate = (payload.rate or "-5%").strip()
    pitch = (payload.pitch or "-1Hz").strip()

    cache_key = hashlib.sha256(f"{voice_name}|{rate}|{pitch}|{spoken_text}".encode("utf-8")).hexdigest()

    # 1. Check RAM cache
    if cache_key in _MEMORY_CACHE:
        _MEMORY_CACHE.move_to_end(cache_key)
        return Response(content=_MEMORY_CACHE[cache_key], media_type="audio/mpeg", headers={"X-TTS-Engine": "cache"})

    # 2. Check Disk cache
    os.makedirs(_CACHE_DIR, exist_ok=True)
    cache_file = os.path.join(_CACHE_DIR, f"{cache_key}.mp3")
    if os.path.exists(cache_file) and os.path.getsize(cache_file) > 256:
        with open(cache_file, "rb") as f:
            audio_bytes = f.read()
        _MEMORY_CACHE[cache_key] = audio_bytes
        if len(_MEMORY_CACHE) > _MAX_MEM_ITEMS:
            _MEMORY_CACHE.popitem(last=False)
        return Response(content=audio_bytes, media_type="audio/mpeg", headers={"X-TTS-Engine": "disk-cache"})

    # 3. Synthesize: Optional authorized ElevenLabs -> Primary Edge Neural Nepali -> gTTS fallback
    audio_bytes: Optional[bytes] = None
    engine_used = "edge-neural"

    try:
        el_bytes = await _synthesize_optional_elevenlabs(spoken_text)
        if el_bytes:
            audio_bytes = el_bytes
            engine_used = "elevenlabs"
    except Exception:
        audio_bytes = None

    if audio_bytes is None:
        try:
            audio_bytes = await _synthesize_edge_tts(spoken_text, voice_name, rate, pitch)
            engine_used = voice_name
        except Exception:
            try:
                audio_bytes = _synthesize_gtts_fallback(spoken_text)
                engine_used = "gtts-ne"
            except Exception as exc:
                raise HTTPException(status_code=503, detail=f"नेपाली अडियो सेवा उपलब्ध हुन सकेन: {exc}")

    # Persist caches
    try:
        with open(cache_file, "wb") as f:
            f.write(audio_bytes)
    except Exception as exc:
        logger.warning("Failed to write TTS audio cache %s: %s", cache_file, exc)
    _MEMORY_CACHE[cache_key] = audio_bytes
    if len(_MEMORY_CACHE) > _MAX_MEM_ITEMS:
        _MEMORY_CACHE.popitem(last=False)

    return Response(content=audio_bytes, media_type="audio/mpeg", headers={"X-TTS-Engine": engine_used})
