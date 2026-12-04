"""Shared helper for Nepal's 753 Local Levels Master Dataset and dynamic role/domain resolution."""
from difflib import get_close_matches
import json
import os
import re
from typing import Any, Dict, List, Optional

DATA_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data"))
MASTER_PATH = os.path.join(DATA_DIR, "nepal_753_master.json")

_MASTER_CACHE: Optional[List[Dict[str, Any]]] = None
_DIST_NP_CACHE: Optional[Dict[str, str]] = None


def load_nepal_master() -> List[Dict[str, Any]]:
    global _MASTER_CACHE
    if _MASTER_CACHE is None:
        if os.path.exists(MASTER_PATH):
            with open(MASTER_PATH, "r", encoding="utf-8") as f:
                _MASTER_CACHE = json.load(f)
        else:
            _MASTER_CACHE = []
    return _MASTER_CACHE


def _get_dist_np_cache() -> Dict[str, str]:
    global _DIST_NP_CACHE
    if _DIST_NP_CACHE is None:
        m: Dict[str, str] = {}
        for row in load_nepal_master():
            k = _norm_np_phonetic(row.get("district") or "")
            if k:
                m[k] = re.sub(r"[^a-z0-9]+", "", (row.get("districtEn") or "").lower())
        _DIST_NP_CACHE = m
    return _DIST_NP_CACHE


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


def resolve_unique_subdomain(
    master_entry: Optional[Dict[str, Any]],
    raw_subdomain: str,
    name_en: str,
    existing_subdomains: Optional[set] = None,
) -> str:
    """Resolve a clean URL-safe subdomain, disambiguating duplicate palika slugs via district."""
    taken = {str(s).lower() for s in (existing_subdomains or set()) if s}
    raw = (raw_subdomain or "").strip().lower()
    if raw:
        cleaned = re.sub(r"[^a-z0-9-]+", "-", raw).strip("-")
        if cleaned:
            return cleaned

    if master_entry:
        base_slug = str(master_entry.get("slug") or "").strip().lower()
        unique_key = str(master_entry.get("uniqueKey") or "").strip().lower().replace("_", "-")
        if base_slug and base_slug not in taken:
            return base_slug
        if unique_key and unique_key not in taken:
            return unique_key
        candidate = unique_key or base_slug or "palika"
        idx = 2
        while f"{candidate}-{idx}" in taken:
            idx += 1
        return f"{candidate}-{idx}"

    fallback = clean_palika_slug(name_en)
    if fallback:
        if fallback not in taken:
            return fallback
        idx = 2
        while f"{fallback}-{idx}" in taken:
            idx += 1
        return f"{fallback}-{idx}"
    return ""


def load_census_summary_for_slug(slug: str, district_hint: str = "") -> Optional[Dict[str, Any]]:
    """Load available NSO 2021 (2078 BS) census summary & ward breakdown for a palika slug."""
    s = (slug or "").strip().lower()
    if not s:
        return None
    alias_map = {
        "benighatrorang": "benighat",
        "benighat": "benighat",
        "khadadevi": "khadadevi",
        "khandadevi": "khadadevi",
        "gaushala": "gaushala",
        "ramechhap": "ramechhap",
        "panchpokhari": "panchpokhari",
    }
    stem = alias_map.get(s, s.split("-")[0])
    census_path = os.path.join(DATA_DIR, f"{stem}_nso_census_2021.json")
    if not os.path.exists(census_path):
        return None
    try:
        with open(census_path, "r", encoding="utf-8") as cf:
            data = json.load(cf)
        if district_hint and isinstance(data.get("overview"), dict):
            c_dist = str(data["overview"].get("district") or "")
            if c_dist and canonical_district_key(district_hint) not in canonical_district_key(c_dist):
                return None
        return data
    except Exception:
        return None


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
    for suf in ("उपमहानगरपालिका", "महानगरपालिका", "नगरपालिका", "गाउँपालिका"):
        val = val.replace(suf, "")
    return re.sub(r"[\s\-_]+", "", val)


def _norm_np_phonetic(val: str) -> str:
    s = _strip_nepali_type(val)
    repl = [
        ("्", ""),
        ("ँ", "न"), ("ं", "न"), ("ङ", "न"), ("ञ", "न"), ("ण", "न"),
        ("व", "ब"),
        ("श", "स"), ("ष", "स"),
        ("ई", "इ"), ("ी", "ि"), ("इ", "ि"),
        ("ऊ", "उ"), ("ू", "ु"), ("उ", "ु"),
        ("ऐ", "ए"), ("ै", "े"), ("ए", "े"),
        ("औ", "ओ"), ("ौ", "ो"), ("ओ", "ो"),
        ("ट", "त"), ("ठ", "थ"), ("ड", "द"), ("ढ", "ध"),
        ("ृ", "रि"), ("ऋ", "रि"),
        ("य", "ज"),
    ]
    for a, b in repl:
        s = s.replace(a, b)
    s = re.sub(r"न+", "न", s)
    s = re.sub(r"ा+", "ा", s)
    return s


def canonical_district_key(val: str) -> str:
    raw = (val or "").strip()
    if not raw:
        return ""
    en = re.sub(r"[^a-z0-9]+", "", raw.lower())
    en_aliases = {
        "nawalparasieast": "nawalparasie",
        "nawalpur": "nawalparasie",
        "nawalparasiw": "nawalparasiw",
        "nawalparasiwest": "nawalparasiw",
        "parasi": "nawalparasiw",
        "rukumeast": "rukume",
        "rukumwest": "rukumw",
        "kavrepalanchok": "kabhrepalanchok",
        "kavrepalanchowk": "kabhrepalanchok",
        "chitwan": "chitawan",
        "tanahun": "tanahu",
        "kapilvastu": "kapilbastu",
        "tehrathum": "terhathum",
        "makwanpur": "makawanpur",
        "sindhupalchowk": "sindhupalchok",
        "illam": "ilam",
        "ramechap": "ramechhap",
    }
    if en:
        return en_aliases.get(en, en)

    np_norm = _norm_np_phonetic(raw.replace("जिल्ला", ""))
    np_aliases = {
        "सन्खुबासभा": "sankhuwasabha",
        "सन्खुबासभ": "sankhuwasabha",
        "काथमानदो": "kathmandu",
        "काथमानदोन": "kathmandu",
        "गोरखा": "gorkha",
        "लनजुङ": "lamjung",
        "लनजुन": "lamjung",
        "नबलपरासिपुर्ब": "nawalparasie",
        "पुर्बिनबलपरासि": "nawalparasie",
        "नबलपुर": "nawalparasie",
        "नबलपरासिपस्चिम": "nawalparasiw",
        "पस्चिमिनबलपरासि": "nawalparasiw",
        "परासि": "nawalparasiw",
        "बाग्लुङ": "baglung",
        "बागलुन": "baglung",
        "बाग्लुन": "baglung",
        "प्युथान": "pyuthan",
        "रुकुमपुर्ब": "rukume",
        "पुर्बिरुकुम": "rukume",
        "रुकुमपस्चिम": "rukumw",
        "पस्चिमिरुकुम": "rukumw",
        "काब्रेपलान्चोक": "kabhrepalanchok",
        "काभ्रेपलान्चोक": "kabhrepalanchok",
        "धनुसा": "dhanusha",
        "इलाम": "ilam",
        "तेह्रथुम": "terhathum",
        "तेहरथुम": "terhathum",
        "ओखलदुनगा": "okhaldhunga",
        "सिन्दुपाल्चोक": "sindhupalchok",
    }
    if np_norm in np_aliases:
        return np_aliases[np_norm]
    return _get_dist_np_cache().get(np_norm, np_norm)


def _row_dist_key(row: Dict[str, Any]) -> str:
    return canonical_district_key(row.get("districtEn") or "")


def _matches_district(row: Dict[str, Any], dist_hint: str) -> bool:
    if not dist_hint:
        return True
    hint_key = canonical_district_key(dist_hint)
    if hint_key and (_row_dist_key(row) == hint_key or canonical_district_key(row.get("district") or "") == hint_key):
        return True
    if _norm_np_phonetic(row.get("district") or "") == _norm_np_phonetic(dist_hint):
        return True
    # Keyword partial district overlap (e.g., रुकुम पूर्व vs पूर्वी रुकुम, नवलपरासी पूर्व vs नवलपरासी बर्दघाट सुस्ता पूर्व)
    np_h = _norm_np_phonetic(dist_hint)
    np_r = _norm_np_phonetic(row.get("district") or "")
    if np_h and np_r and (np_h in np_r or np_r in np_h):
        return True
    if "रुकुम" in dist_hint and "रुकुम" in (row.get("district") or ""):
        if ("पूर्व" in dist_hint and "पूर्व" in (row.get("district") or "")) or ("पश्चिम" in dist_hint and "पश्चिम" in (row.get("district") or "")):
            return True
    if "नवलपरासी" in dist_hint and "नवलपरासी" in (row.get("district") or ""):
        if ("पूर्व" in dist_hint and "पूर्व" in (row.get("district") or "")) or ("पश्चिम" in dist_hint and "पश्चिम" in (row.get("district") or "")):
            return True
    return False


RENAMED_LOCAL_LEVEL_SLUGS = {
    ("taplejung", "माइवाखोला"): "maiwakhola",
    ("khotang", "रवाबेसी"): "lamidanda",
    ("khotang", "रावाबेसी"): "lamidanda",
    ("solukhumbu", "थुलुङदुधकोशी"): "dudhkaushika",
    ("solukhumbu", "माप्यादुधकोशी"): "dudhkoshi",
    ("udayapur", "लिम्चुङबुङ"): "sunkoshi",
    ("udayapur", "लिम्चुङ्बुङ"): "sunkoshi",
    ("saptari", "राजगढ"): "belhichapena",
    ("ramechhap", "लिखुतामाकोशी"): "likhu",
    ("rasuwa", "अमाकोडिङमो"): "parbatikunda",
    ("rasuwa", "आमाछोदिङमो"): "parbatikunda",
    ("manang", "नरपाभूमि"): "narphu",
    ("manang", "नार्पाभूमि"): "narphu",
    ("mustang", "लोघेकरदामोदरकुण्ड"): "dalome",
    ("rolpa", "गंगादेव"): "sukidaha",
    ("rolpa", "परिवर्तन"): "duikholi",
    ("rolpa", "सुनिलस्मृति"): "suwarnabati",
    ("jajarkot", "नालागड"): "tribeninalagad",
    ("jajarkot", "नलगाड"): "tribeninalagad",
    ("salyan", "सिद्धकुमाख"): "dhorchaur",
    ("salyan", "बांगड"): "bangadkupinde",
    ("bajura", "जगन्नाथ"): "pandavgupha",
    ("bajhang", "साइपाल"): "kanda",
    ("doti", "bogtanfoodsil"): "bogtan",
    ("doti", "bogtanphudsil"): "bogtan",
    ("doti", "बोगटानफुड्सिल"): "bogtan",
}


def lookup_nepal_master(query: str, district_hint: str = "") -> Optional[Dict[str, Any]]:
    rows = load_nepal_master()
    if not rows or not query:
        return None
    q_clean = clean_palika_slug(query)
    q_np = _strip_nepali_type(query)
    q_phon = _norm_np_phonetic(query)

    candidates = [r for r in rows if _matches_district(r, district_hint)] if district_hint else rows
    if not candidates and district_hint:
        candidates = rows

    # Pass 0: renamed local level aliases within canonical district
    d_key = canonical_district_key(district_hint) if district_hint else ""
    if d_key:
        alias_slug = RENAMED_LOCAL_LEVEL_SLUGS.get((d_key, q_np)) or RENAMED_LOCAL_LEVEL_SLUGS.get((d_key, q_clean))
        if alias_slug:
            for r in candidates:
                if r["slug"] == alias_slug:
                    return r

    # Pass 1: exact slug / uniqueKey / hyphenated uniqueKey / Nepali name within district
    q_hyphen = re.sub(r"[^a-z0-9-]+", "-", (query or "").strip().lower()).strip("-")
    for r in candidates:
        u_hyph = str(r.get("uniqueKey", "")).lower().replace("_", "-")
        if q_clean and (r["slug"] == q_clean or r["uniqueKey"] == q_clean or r.get("officialSlug") == q_clean):
            return r
        if q_hyphen and u_hyph == q_hyphen:
            return r
        if q_np and _strip_nepali_type(r.get("nameNp", "")) == q_np:
            return r

    # Pass 2: Nepali phonetic exact match within candidates
    if q_phon:
        for r in candidates:
            if _norm_np_phonetic(r.get("nameNp", "")) == q_phon:
                return r

    # Pass 3: known slug aliases
    if q_clean == "panchpokhari":
        for r in rows:
            if "panchpokhari" in r["slug"]:
                return r
    if q_clean in ("galchhi", "galchi"):
        for r in rows:
            if r["slug"] in ("galchhi", "galchi"):
                return r
    if q_clean in ("khadadevi", "khandadevi"):
        for r in rows:
            if r["slug"] in ("khadadevi", "khandadevi"):
                return r

    # Pass 4: fuzzy Nepali phonetic match strictly inside the same district
    if district_hint and q_phon and len(candidates) <= 35:
        phon_map = {_norm_np_phonetic(r.get("nameNp", "")): r for r in candidates}
        hits = get_close_matches(q_phon, list(phon_map.keys()), n=1, cutoff=0.52)
        if hits:
            return phon_map[hits[0]]

    # Pass 5: English prefix/substring fallback when no district or unnarrowed
    for r in candidates:
        if q_clean and (r["slug"] == q_clean or r["slug"].startswith(q_clean)):
            return r
        if q_np and q_np in _strip_nepali_type(r.get("nameNp", "")):
            return r
    return None
