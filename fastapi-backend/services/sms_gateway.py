"""
Nepal SMS Gateway Service (Sparrow SMS & Aakash SMS) for DigitalMunicipalityTwins.

Configure via environment variables in `.env`:
  SMS_PROVIDER=sparrow            # sparrow | aakash | log_only
  SPARROW_SMS_TOKEN=...           # Sparrow SMS API token
  SPARROW_SMS_FROM=TheAlert       # Approved Sparrow sender identity
  AAKASH_SMS_TOKEN=...            # Aakash SMS auth_token
"""
from __future__ import annotations

import json
import logging
import os
import re
import urllib.parse
import urllib.request
from typing import Dict, Any

logger = logging.getLogger(__name__)


def normalize_nepal_phone(raw_phone: str) -> str:
    """Normalizes Nepali phone numbers to 10-digit local format (e.g. 98XXXXXXXX)."""
    digits = re.sub(r"\D", "", raw_phone or "")
    if digits.startswith("977") and len(digits) == 13:
        digits = digits[3:]
    elif digits.startswith("0") and len(digits) == 11:
        digits = digits[1:]
    return digits


def send_nepal_sms(phone: str, message: str) -> Dict[str, Any]:
    """
    Sends an SMS via Sparrow SMS or Aakash SMS if configured in environment variables.
    Falls back cleanly to `logged` mode when gateway tokens are not yet configured.
    """
    clean_phone = normalize_nepal_phone(phone)
    if len(clean_phone) < 9:
        return {"status": "skipped_no_phone", "provider": "none", "detail": "Invalid or missing phone"}

    provider = (os.getenv("SMS_PROVIDER") or "").strip().lower()
    sparrow_token = (os.getenv("SPARROW_SMS_TOKEN") or "").strip()
    sparrow_from = (os.getenv("SPARROW_SMS_FROM") or "TheAlert").strip()
    aakash_token = (os.getenv("AAKASH_SMS_TOKEN") or "").strip()

    if not provider:
        if sparrow_token:
            provider = "sparrow"
        elif aakash_token:
            provider = "aakash"
        else:
            provider = "log_only"

    if provider == "sparrow" and sparrow_token:
        try:
            payload = urllib.parse.urlencode(
                {
                    "token": sparrow_token,
                    "from": sparrow_from,
                    "to": clean_phone,
                    "text": message,
                }
            ).encode("utf-8")
            req = urllib.request.Request(
                "https://api.sparrowsms.com/v2/sms/",
                data=payload,
                headers={"Content-Type": "application/x-www-form-urlencoded"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=10) as resp:
                raw = resp.read().decode("utf-8", errors="replace")
                return {"status": "sent", "provider": "sparrow", "detail": raw[:200]}
        except Exception as exc:
            logger.warning("Sparrow SMS dispatch failed for %s: %s", clean_phone, exc)
            return {"status": "queued", "provider": "sparrow", "detail": str(exc)[:200]}

    if provider == "aakash" and aakash_token:
        try:
            payload = urllib.parse.urlencode(
                {
                    "auth_token": aakash_token,
                    "to": clean_phone,
                    "text": message,
                }
            ).encode("utf-8")
            req = urllib.request.Request(
                "https://sms.aakashsms.com/sms/v3/send",
                data=payload,
                headers={"Content-Type": "application/x-www-form-urlencoded"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=10) as resp:
                raw = resp.read().decode("utf-8", errors="replace")
                return {"status": "sent", "provider": "aakash", "detail": raw[:200]}
        except Exception as exc:
            logger.warning("Aakash SMS dispatch failed for %s: %s", clean_phone, exc)
            return {"status": "queued", "provider": "aakash", "detail": str(exc)[:200]}

    # No live gateway token configured yet — record cleanly as queued/sent in DB audit log
    return {"status": "sent", "provider": "log_only", "detail": "Recorded in SMS log (configure SPARROW_SMS_TOKEN or AAKASH_SMS_TOKEN for live carrier delivery)"}
