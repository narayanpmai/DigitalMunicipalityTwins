"""Shared helper for Nepal's 753 Local Levels Master Dataset and dynamic role/domain resolution."""
import json
import os
import re
from typing import Any, Dict, List, Optional

DATA_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data"))
MASTER_PATH = os.path.join(DATA_DIR, "nepal_753_master.json")

_MASTER_CACHE: Optional[List[Dict[str, Any]]] = None


def load_nepal_master() -> List[Dict[str, Any]]:
    global _MASTER_CACHE
    if _MASTER_CACHE is None:
        if os.path.exists(MASTER_PATH):
            with open(MASTER_PATH, "r", encoding="utf-8") as f:
                _MASTER_CACHE = json.load(f)
        else:
            _MASTER_CACHE = []
    return _MASTER_CACHE


def clean_palika_slug(val: str) -> str:
    s = (val or "").strip().lower()
    if any(k in s for k in ("panchpokhari", "p5digital", "पाँचपोखरी")):
        return "panchpokhari"
    for suffix in (
        "rural municipality",
        "sub-metropolitan",
        "metropolitan",
        "municipality",
        "gaunpalika",
        "nagarpalika",
    ):
        s = s.replace(suffix, "")
    return re.sub(r"[^a-z0-9]+", "", s)


def is_urban_municipality(
    palika_type: str = "",
    name_np: str = "",
    name_en: str = "",
) -> bool:
    """True for नगरपालिका / उपमहानगरपालिका / महानगरपालिका, False for गाउँपालिका."""
    np_text = f"{palika_type} {name_np}".strip()
    if "गाउँपालिका" in np_text:
        return False
    if any(k in np_text for k in ("महानगरपालिका", "उपमहानगरपालिका", "नगरपालिका")):
        return True
    en_low = f"{palika_type} {name_en}".lower()
    if "rural" in en_low or "gaunpalika" in en_low:
        return False
    return any(k in en_low for k in ("municipality", "metropolitan", "nagarpalika"))


def official_domain_for(slug: str) -> str:
    clean = clean_palika_slug(slug) or "palika"
    overrides = {
        "panchpokhari": "panchpokharimun.gov.np",
        "benighatrorang": "benighatrorangmun.gov.np",
        "khadadevi": "khandadevimun.gov.np",
    }
    return overrides.get(clean, f"{clean}mun.gov.np")


def get_executive_role_labels(is_urban: bool) -> Dict[str, str]:
    if is_urban:
        return {
            "officeTitle": "नगर कार्यपालिकाको कार्यालय",
            "boardTitle": "नगर कार्यपालिका नेतृत्व तथा सम्पर्क म्याट्रिक्स",
            "mayorRole": "नगर प्रमुख",
            "deputyRole": "नगर उपप्रमुख",
            "spokespersonRole": "नगर प्रवक्ता",
            "mayorEmailPrefix": "mayor",
            "deputyEmailPrefix": "deputymayor",
        }
    return {
        "officeTitle": "गाउँ कार्यपालिकाको कार्यालय",
        "boardTitle": "गाउँ कार्यपालिका नेतृत्व तथा सम्पर्क म्याट्रिक्स",
        "mayorRole": "गाउँपालिका अध्यक्ष",
        "deputyRole": "गाउँपालिका उपाध्यक्ष",
        "spokespersonRole": "प्रवक्ता",
        "mayorEmailPrefix": "chairperson",
        "deputyEmailPrefix": "vicechair",
    }


def _strip_nepali_type(name_np: str) -> str:
    val = (name_np or "").strip()
    for suf in ("महानगरपालिका", "उपमहानगरपालिका", "नगरपालिका", "गाउँपालिका"):
        val = val.replace(suf, "")
    return val.strip()


def lookup_nepal_master(query: str, district_hint: str = "") -> Optional[Dict[str, Any]]:
    rows = load_nepal_master()
    if not rows or not query:
        return None
    q_clean = clean_palika_slug(query)
    q_np = _strip_nepali_type(query)
    dist_clean = clean_palika_slug(district_hint) if district_hint else ""
    dist_np = (district_hint or "").strip()

    # Exact pass
    for r in rows:
        if dist_clean and clean_palika_slug(r.get("districtEn", "")) != dist_clean and r.get("district", "") != dist_np:
            continue
        if q_clean and (r["slug"] == q_clean or r["uniqueKey"] == q_clean):
            return r
        if q_np and _strip_nepali_type(r.get("nameNp", "")) == q_np:
            return r

    # Alias / prefix pass without district filter (or with fuzzy match)
    if q_clean == "panchpokhari":
        for r in rows:
            if "panchpokhari" in r["slug"]:
                return r
    if q_clean == "galchhi":
        for r in rows:
            if r["slug"] == "galchi":
                return r
    if q_clean == "khadadevi":
        for r in rows:
            if "khandadevi" in r["slug"]:
                return r

    for r in rows:
        if q_clean and (r["slug"] == q_clean or r["slug"].startswith(q_clean)):
            return r
        if q_np and q_np in r.get("nameNp", ""):
            return r
    return None
