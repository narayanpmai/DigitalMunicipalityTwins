"""Tests for Nepali Neural TTS router used by Digital Citizen Charter (/badapatra)."""
import os
import sys

from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from api.routers.tts import _prepare_nepali_broadcast_text
from main import app

client = TestClient(app)


def test_prepare_nepali_broadcast_text_normalization():
    raw = "१) नागरिकता प्रमाणपत्र (ना.प्र.प.)\n२) रु. ५०० दस्तुर लाग्ने / आ.व. २०८३/०८४"
    cleaned = _prepare_nepali_broadcast_text(raw)
    assert "रुपैयाँ" in cleaned
    assert "आर्थिक वर्ष" in cleaned
    assert "नागरिकता प्रमाणपत्र" in cleaned
    assert "अथवा" in cleaned
    assert cleaned.endswith("।")


def test_tts_voices_and_generate_endpoint():
    r_voices = client.get("/api/v1/tts/voices")
    assert r_voices.status_code == 200
    body = r_voices.json()
    assert body["defaultVoice"] == "female"
    assert any(v["neuralId"] == "ne-NP-HemkalaNeural" for v in body["voices"])

    payload = {
        "text": "नमस्कार। डिजिटल नागरिक वडापत्रमा स्वागत छ। सेवाको नाम: फरक जन्म मिति सिफारिस।",
        "voice": "female",
    }
    r1 = client.post("/api/v1/tts/generate", json=payload)
    assert r1.status_code == 200
    assert r1.headers["content-type"].startswith("audio/mpeg")
    assert len(r1.content) > 5000

    # Second call should return instantly from RAM/disk cache
    r2 = client.post("/api/v1/tts/generate", json=payload)
    assert r2.status_code == 200
    assert r2.content == r1.content
    assert r2.headers.get("x-tts-engine") in ("cache", "disk-cache")
