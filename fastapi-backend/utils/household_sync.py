"""Shared helpers for Nepal Government Household Matrix Codes, Open Location Codes (Google Plus Code),
individual family member rollups, serialization, and multi-sheet Kobo/Excel household synchronization.
"""
from __future__ import annotations

import io
import math
import re
import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple, Union

import openpyxl
from sqlalchemy.orm import Session

from models.demographics import Household

_OLC_ALPHABET = "23456789CFGHJMPQRVWX"
_OLC_PAIR_RESOLUTIONS = (20.0, 1.0, 0.05, 0.0025, 0.000125)
_NEP_TO_EN = str.maketrans("०१२३४५६७८९", "0123456789")


def encode_plus_code(lat: Optional[float], lon: Optional[float], code_length: int = 10) -> str:
    """Encodes GPS (lat, lon) into a standard Google Open Location Code (Plus Code)."""
    if lat is None or lon is None:
        return ""
    try:
        lat_f = float(lat)
        lon_f = float(lon)
    except (TypeError, ValueError):
        return ""
    if math.isnan(lat_f) or math.isnan(lon_f) or (lat_f == 0.0 and lon_f == 0.0):
        return ""

    lat_f = min(90.0 - 1e-12, max(-90.0, lat_f))
    lon_f = ((lon_f + 180.0) % 360.0) - 180.0

    adj_lat = lat_f + 90.0
    adj_lon = lon_f + 180.0

    chars: List[str] = []
    digit_count = 0
    for res in _OLC_PAIR_RESOLUTIONS:
        if digit_count >= code_length:
            break
        lat_digit = int(adj_lat / res) % 20
        lon_digit = int(adj_lon / res) % 20
        adj_lat -= int(adj_lat / res) * res
        adj_lon -= int(adj_lon / res) * res
        chars.append(_OLC_ALPHABET[lat_digit])
        chars.append(_OLC_ALPHABET[lon_digit])
        digit_count += 2
        if digit_count == 8:
            chars.append("+")

    code = "".join(chars)
    if "+" not in code:
        code += "+"
    return code


def to_english_digits(val: Any) -> str:
    if val is None:
        return ""
    return str(val).strip().translate(_NEP_TO_EN)


def parse_int_safe(val: Any) -> Optional[int]:
    if val is None or val == "":
        return None
    s = to_english_digits(val)
    m = re.search(r"-?\d+", s)
    if not m:
        return None
    try:
        return int(m.group(0))
    except ValueError:
        return None


def parse_float_safe(val: Any) -> Optional[float]:
    if val is None or val == "":
        return None
    s = to_english_digits(val)
    try:
        return float(s)
    except ValueError:
        return None


def parse_ward_number(val: Any) -> int:
    n = parse_int_safe(val)
    if n and 1 <= n <= 35:
        return n
    return 1


def normalize_gender(val: Any) -> str:
    s = str(val or "").strip().lower()
    if any(k in s for k in ("महिला", "female", "woman", "girl", "f")):
        return "महिला"
    if any(k in s for k in ("पुरुष", "male", "man", "boy", "m")):
        return "पुरुष"
    return "अन्य"


def normalize_member(raw: Dict[str, Any], idx: int = 0, house_head_name: str = "") -> Dict[str, Any]:
    name = str(raw.get("name") or raw.get("fullName") or "").strip()
    age = parse_int_safe(raw.get("age"))
    gender = normalize_gender(raw.get("gender"))
    relation = str(raw.get("relation") or "").strip()
    is_head = bool(raw.get("isHead", False))

    if not relation:
        if is_head or (house_head_name and name and name.lower() in house_head_name.lower()) or idx == 0:
            relation = "घरमूली"
            is_head = True
        else:
            relation = "परिवार सदस्य"
    elif "घरमूली" in relation or "head" in relation.lower() or "self" in relation.lower():
        is_head = True
        relation = "घरमूली"

    allowance = str(raw.get("socialSecurityAllowance") or raw.get("allowance") or "").strip()
    disability_status = str(raw.get("disabilityStatus") or "none").strip()
    disability_card = str(raw.get("disabilityCard") or "").strip()

    is_senior = bool(raw.get("isSeniorCitizen", False)) or (age is not None and age >= 68) or ("जेष्ठ" in allowance or "senior" in allowance.lower())
    if is_senior and not allowance:
        allowance = "जेष्ठ नागरिक भत्ता (६८ वर्ष भन्दा माथिकाले पाउने)"

    nid = str(raw.get("citizenshipNo") or raw.get("nid") or raw.get("nidOrCitizenship") or "").strip()
    return {
        "id": str(raw.get("id") or uuid.uuid4()),
        "name": name or "परिवार सदस्य",
        "relation": relation,
        "isHead": is_head,
        "gender": gender,
        "age": age,
        "education": str(raw.get("education") or "").strip(),
        "occupation": str(raw.get("occupation") or "").strip(),
        "nid": nid,
        "citizenshipNo": nid,
        "citizenshipDistrict": str(raw.get("citizenshipDistrict") or "").strip(),
        "disabilityStatus": disability_status or "none",
        "disabilityCard": disability_card,
        "hasChronicIllness": bool(raw.get("hasChronicIllness", False)),
        "chronicIllness": str(raw.get("chronicIllness") or "").strip(),
        "isSeniorCitizen": is_senior,
        "socialSecurityAllowance": allowance,
        "maritalStatus": str(raw.get("maritalStatus") or "").strip(),
    }


def recompute_household_rollups(hh: Household, force_size_from_members: bool = False) -> Dict[str, int]:
    """Recomputes household member counts, disability, senior citizen, and social security rollups."""
    raw_members = hh.family_members if isinstance(hh.family_members, list) else []
    members = [normalize_member(m, idx=i, house_head_name=hh.household_name or "") for i, m in enumerate(raw_members) if isinstance(m, dict)]
    hh.family_members = members

    meta = dict(hh.meta_data) if isinstance(hh.meta_data, dict) else {}
    existing_meta_size = parse_int_safe(meta.get("familySize")) or 0
    if members:
        male_cnt = sum(1 for m in members if normalize_gender(m.get("gender")) == "पुरुष")
        female_cnt = sum(1 for m in members if normalize_gender(m.get("gender")) == "महिला")
        fam_size = len(members) if (force_size_from_members or len(members) > 1 or existing_meta_size <= 1) else existing_meta_size
        senior_cnt = sum(1 for m in members if m.get("isSeniorCitizen"))
        disab_cnt = sum(
            1
            for m in members
            if (m.get("disabilityCard") and m["disabilityCard"] not in ("none", "छैन", ""))
            or (m.get("disabilityStatus") and m["disabilityStatus"] not in ("none", "no_disability", "छैन", ""))
        )
        ss_cnt = sum(1 for m in members if m.get("socialSecurityAllowance") or m.get("isSeniorCitizen"))
    else:
        fam_size = existing_meta_size or 1
        male_cnt = parse_int_safe(meta.get("maleCount")) or 0
        female_cnt = parse_int_safe(meta.get("femaleCount")) or 0
        senior_cnt = parse_int_safe(meta.get("seniorCitizenCount")) or 0
        disab_cnt = hh.disability_count or 0
        ss_cnt = hh.social_security_count or 0

    meta["familySize"] = fam_size
    meta["maleCount"] = male_cnt
    meta["femaleCount"] = female_cnt
    meta["seniorCitizenCount"] = senior_cnt
    if hh.gps_lat is not None and hh.gps_lon is not None:
        meta["googlePlusCode"] = meta.get("googlePlusCode") or encode_plus_code(float(hh.gps_lat), float(hh.gps_lon))
    hh.meta_data = meta
    hh.disability_count = disab_cnt
    hh.social_security_count = ss_cnt

    return {
        "familySize": fam_size,
        "maleCount": male_cnt,
        "femaleCount": female_cnt,
        "seniorCitizenCount": senior_cnt,
        "disabilityCount": disab_cnt,
        "socialSecurityCount": ss_cnt,
    }


def serialize_household(hh: Household) -> Dict[str, Any]:
    """Serializes a Household SQLAlchemy row into a complete camelCase dictionary for the UI."""
    members = hh.family_members if isinstance(hh.family_members, list) else []
    meta = hh.meta_data if isinstance(hh.meta_data, dict) else {}
    meta_size = parse_int_safe(meta.get("familySize")) or 0
    fam_size = len(members) if (len(members) > 1 or meta_size <= 1) and len(members) > 0 else (meta_size or 1)
    male_cnt = sum(1 for m in members if normalize_gender(m.get("gender")) == "पुरुष") if len(members) > 1 or meta_size <= 1 else (parse_int_safe(meta.get("maleCount")) or 0)
    female_cnt = sum(1 for m in members if normalize_gender(m.get("gender")) == "महिला") if len(members) > 1 or meta_size <= 1 else (parse_int_safe(meta.get("femaleCount")) or 0)

    lat = float(hh.gps_lat) if hh.gps_lat is not None else None
    lon = float(hh.gps_lon) if hh.gps_lon is not None else None
    plus_code = str(meta.get("googlePlusCode") or "") or (encode_plus_code(lat, lon) if lat is not None and lon is not None else "")
    senior_cnt = (
        sum(1 for m in members if isinstance(m, dict) and m.get("isSeniorCitizen"))
        if members
        else (parse_int_safe(meta.get("seniorCitizenCount")) or 0)
    )

    return {
        "id": str(hh.id),
        "tenantId": hh.tenant_id,
        "matrixHouseNo": hh.matrix_house_no or "",
        "legacyHouseNo": hh.legacy_house_no,
        "formerVdc": hh.former_vdc,
        "wardNumber": int(hh.ward_number or 1),
        "sequence": int(hh.sequence or 1),
        "tole": hh.tole or "",
        "householdName": hh.household_name or "निजी घरधुरी",
        "contactPhone": hh.contact_phone or "",
        "headGender": hh.head_gender or "male",
        "ethnicity": hh.ethnicity,
        "citizenshipNo": hh.citizenship_no,
        "familySize": fam_size,
        "maleCount": male_cnt,
        "femaleCount": female_cnt,
        "familyMembers": members,
        "houseType": hh.house_type or "अर्ध-पक्की (जस्ता छाना)",
        "storeys": hh.storeys,
        "drinkingWaterSource": hh.drinking_water_source,
        "waterPurification": hh.water_purification,
        "toiletType": hh.toilet_type,
        "cookingFuel": hh.cooking_fuel,
        "cadastralParcelNo": hh.cadastral_parcel_no,
        "landOwnership": hh.land_ownership,
        "buildingPermitStatus": hh.building_permit_status,
        "reconstructionStatus": hh.reconstruction_status,
        "safeShelterDistanceMins": hh.safe_shelter_distance_mins,
        "disabilityCount": int(hh.disability_count or 0),
        "disabilityCardType": hh.disability_card_type,
        "socialSecurityCount": int(hh.social_security_count or 0),
        "seniorCitizenCount": senior_cnt,
        "foreignMigrantsCount": int(hh.foreign_migrants_count or 0),
        "gpsLat": lat,
        "gpsLon": lon,
        "googlePlusCode": plus_code,
        "address": hh.address or "पाँचपोखरी थाङपाल गाउँपालिका",
        "isAtRisk": bool(hh.is_at_risk),
        "isRiverbankHouse": bool(hh.is_riverbank_house),
        "riskScore": int(hh.risk_score or 1),
        "riskLevel": hh.risk_level or "low",
        "riskDetails": hh.risk_details,
        "qrToken": hh.qr_token or "",
        "verificationStatus": hh.verification_status or "approved",
        "verificationRemarks": hh.verification_remarks,
        "submittedByPublic": bool(hh.submitted_by_public),
        "meta": meta,
        "createdAt": hh.created_at.isoformat() if hh.created_at else None,
        "updatedAt": hh.updated_at.isoformat() if hh.updated_at else None,
    }


def parse_matrix_prefix_for_tenant(tenant_id: Optional[str]) -> str:
    raw = (tenant_id or "panchpokhari").lower()
    if any(k in raw for k in ("gaushala", "7c9f1805")):
        return "P02-D20-M210"
    if any(k in raw for k in ("melamchi", "e4a22081")):
        return "P03-D35-M387"
    if any(k in raw for k in ("helambu", "a18b3cde")):
        return "P03-D35-M386"
    if any(k in raw for k in ("ramechhap", "c65f1379")):
        return "P03-D31-M340"
    return "P03-D35-M388"


def next_available_matrix_code(
    db: Session,
    tenant_id: str,
    ward_number: int,
    mode: str = "even",
    after_house_no: Optional[str] = None,
) -> Dict[str, Any]:
    """Find next available odd or even Government Matrix code (P03-D35-M388-Wxx-Hxxxx) for a ward."""
    prefix = parse_matrix_prefix_for_tenant(tenant_id)
    w = max(1, int(ward_number or 1))
    ward_prefix = f"{prefix}-W{w:02d}-H"
    pattern = re.compile(rf"^{re.escape(ward_prefix)}(\d{{1,}})$", re.IGNORECASE)

    existing_rows = (
        db.query(Household.matrix_house_no)
        .filter(Household.tenant_id == tenant_id, Household.ward_number == w)
        .all()
    )
    used_nums = set()
    for (code_val,) in existing_rows:
        if not code_val:
            continue
        m = pattern.match(str(code_val).strip())
        if m:
            used_nums.add(int(m.group(1)))

    norm_mode = "odd" if str(mode).lower() == "odd" else "even"
    start_seq = 1 if norm_mode == "odd" else 2

    if after_house_no:
        m_after = re.search(r"-H(\d+)$", str(after_house_no).strip(), re.IGNORECASE)
        if m_after:
            base_n = int(m_after.group(1))
            if norm_mode == "even":
                start_seq = base_n + 1 if base_n % 2 == 1 else base_n + 2
            else:
                start_seq = base_n + 2 if base_n % 2 == 1 else base_n + 1
    elif norm_mode == "odd":
        odd_nums = [n for n in used_nums if n % 2 == 1]
        start_seq = (max(odd_nums) + 2) if odd_nums else 1

    seq = start_seq
    while seq in used_nums:
        seq += 2

    return {
        "matrixHouseNo": f"{ward_prefix}{seq:04d}",
        "sequence": seq,
        "parity": norm_mode,
        "wardNumber": w,
    }


def standardize_household_codes(
    db: Session,
    households: List[Household],
    tenant_id: str,
    force_all: bool = False,
    numbering_mode: str = "odd",
) -> Dict[str, int]:
    """Converts TMP-* / legacy house numbers into standardized Nepal Govt Matrix codes.

    Uses odd integers (1, 3, 5, ...) by default so future infill houses can receive adjacent even codes (2, 4, 6, ...).
    """
    prefix = parse_matrix_prefix_for_tenant(tenant_id)
    ward_seqs: Dict[int, int] = {}
    use_odd = str(numbering_mode or "odd").lower() != "sequential"
    step = 2 if use_odd else 1

    pattern = re.compile(rf"^{re.escape(prefix)}-W(\d{{2}})-H(\d{{4,}})$")
    used_codes = set()
    pre_seq_map: Dict[str, int] = {}
    if force_all:
        # Preserve existing ward order before staging temporary SWAP keys
        for hh in households:
            m_no = hh.matrix_house_no or ""
            m = pattern.match(m_no)
            if m:
                pre_seq_map[str(hh.id)] = int(m.group(2))
            elif hh.sequence is not None:
                pre_seq_map[str(hh.id)] = int(hh.sequence)
            if m_no and not m_no.startswith("TMP-") and not pattern.match(m_no) and not hh.legacy_house_no:
                hh.legacy_house_no = m_no
            hh.matrix_house_no = f"SWAP-{uuid.uuid4().hex[:12]}"
        db.flush()
    else:
        for hh in households:
            m_no = hh.matrix_house_no or ""
            m = pattern.match(m_no)
            if m:
                w = int(m.group(1))
                seq = int(m.group(2))
                if not use_odd or seq % 2 == 1:
                    ward_seqs[w] = max(ward_seqs.get(w, 0), seq)
                used_codes.add(m_no)

    # Sort deterministically per ward (put any Ward 1 'इरमान ब्लोन' first, preserve existing sequence, then createdAt / id)
    ordered = sorted(
        households,
        key=lambda h: (
            int(h.ward_number or 1),
            0 if "इरमान" in (h.household_name or "") else 1,
            pre_seq_map.get(str(h.id), int(h.sequence) if h.sequence is not None else 999999),
            h.created_at or datetime.min,
            str(h.id),
        ),
    )

    updated = 0
    for hh in ordered:
        w = int(hh.ward_number or 1)
        m_no = hh.matrix_house_no or ""
        needs_code = force_all or not pattern.match(m_no)

        if needs_code:
            if m_no and not m_no.startswith("TMP-") and not m_no.startswith("SWAP-") and not hh.legacy_house_no:
                hh.legacy_house_no = m_no
            if use_odd:
                prev = ward_seqs.get(w)
                seq = 1 if prev is None else (prev + 2 if prev % 2 == 1 else prev + 1)
            else:
                seq = ward_seqs.get(w, 0) + 1
            while f"{prefix}-W{w:02d}-H{seq:04d}" in used_codes:
                seq += step
            ward_seqs[w] = seq
            new_code = f"{prefix}-W{w:02d}-H{seq:04d}"
            used_codes.add(new_code)
            hh.matrix_house_no = new_code
            hh.sequence = seq
            updated += 1

        if not hh.qr_token:
            hh.qr_token = uuid.uuid4().hex[:16]
            updated += 1

        if hh.gps_lat is not None and hh.gps_lon is not None:
            meta = dict(hh.meta_data) if isinstance(hh.meta_data, dict) else {}
            if not meta.get("googlePlusCode"):
                meta["googlePlusCode"] = encode_plus_code(float(hh.gps_lat), float(hh.gps_lon))
                hh.meta_data = meta
                updated += 1

        db.add(hh)

    db.commit()
    return {"updated": updated, "total": len(households)}


def _map_edu_en(val: str) -> str:
    m = {
        "slc": "एस.एल.सी. / एस.ई.ई.",
        "plus2": "+२ / प्रविणता प्रमाणपत्र",
        "bachelor": "स्नातक तह",
        "master": "स्नातकोत्तर तह",
        "literate": "साक्षर (औपचारिक शिक्षा छैन तर पढ्न र लेख्न सक्ने)",
        "illiterate": "निरक्षर",
        "primary": "प्राथमिक तह (१-५)",
        "basic": "८ कक्षासम्म (आधारभूत तह)",
        "adult_education": "प्रौढ शिक्षा",
    }
    low = val.strip().lower()
    return m.get(low, val.strip())


def _map_occ_en(val: str) -> str:
    m = {
        "agriculture": "कृषि",
        "business_self_employed": "व्यापार / स्वरोजगार",
        "service_private": "निजी क्षेत्र सेवा",
        "service_govt": "सरकारी सेवा",
        "foreign_employment": "वैदेशिक रोजगार",
        "student": "विद्यार्थी",
        "housewife": "गृहिणी",
        "labor": "ज्याला मजदुरी",
        "unemployed": "बेरोजगार / घरमै",
    }
    low = val.strip().lower()
    return m.get(low, val.strip())


def _build_header_index(headers: List[Any]) -> Dict[str, int]:
    idx_map: Dict[str, int] = {}
    for i, h in enumerate(headers):
        hs = str(h or "").strip()
        if hs:
            idx_map[hs.lower()] = i
    return idx_map


def _get_cell(row: Tuple[Any, ...], idx: Optional[int]) -> Any:
    if idx is None or idx >= len(row):
        return None
    return row[idx]


def import_kobo_excel_source(
    db: Session,
    source: Union[str, bytes],
    tenant_id: str,
    existing_households: Optional[List[Household]] = None,
) -> Dict[str, int]:
    """Parses any of the 3 Kobo survey .xlsx formats (including 2-sheet family_members_details)
    and merges/upserts households + real family members into `household_registries`.
    """
    wb = (
        openpyxl.load_workbook(io.BytesIO(source), read_only=True, data_only=True)
        if isinstance(source, (bytes, bytearray))
        else openpyxl.load_workbook(source, read_only=True, data_only=True)
    )

    if existing_households is None:
        existing_households = db.query(Household).filter(Household.tenant_id == tenant_id).all()

    by_gps5: Dict[Tuple[float, float], Household] = {}
    by_ward_name: Dict[Tuple[int, str], Household] = {}
    by_legacy: Dict[str, Household] = {}
    by_matrix: Dict[str, Household] = {}

    for hh in existing_households:
        if hh.matrix_house_no:
            by_matrix[hh.matrix_house_no.strip().lower()] = hh
        if hh.legacy_house_no:
            by_legacy[hh.legacy_house_no.strip().lower()] = hh
        if hh.gps_lat is not None and hh.gps_lon is not None:
            by_gps5[(round(float(hh.gps_lat), 5), round(float(hh.gps_lon), 5))] = hh
        if hh.household_name:
            by_ward_name[(int(hh.ward_number or 1), hh.household_name.strip().lower())] = hh

    sheet_names = wb.sheetnames
    main_ws = wb[sheet_names[0]]
    member_ws = wb["family_members_details"] if "family_members_details" in sheet_names else None

    # Parse Sheet 2 (family_members_details) first keyed by (_submission__uuid, _parent_index)
    members_by_uuid: Dict[str, List[Dict[str, Any]]] = {}
    members_by_pindex: Dict[str, List[Dict[str, Any]]] = {}

    if member_ws is not None:
        m_headers: List[str] = []
        col_name = col_age = col_gender = col_edu = col_occ = col_occ_oth = None
        col_cit1 = col_cit2 = col_dist = col_disab = col_dcard = col_ss_type = col_ss_yn = None
        col_marital = col_pidx = col_uuid = None

        for r_i, row in enumerate(member_ws.iter_rows(values_only=True)):
            if r_i == 0:
                m_headers = [str(x or "").strip() for x in row]
                for ci, h in enumerate(m_headers):
                    hl = h.lower()
                    if col_name is None and (h == "सदस्यको नाम" or hl == "family_member_na" or "member_na" in hl or h == "name"):
                        col_name = ci
                    elif col_age is None and (h == "उमेर" or hl == "age_002" or hl == "age"):
                        col_age = ci
                    elif col_gender is None and (h == "लिंग" or hl == "hh_sex" or hl == "gender"):
                        col_gender = ci
                    elif col_edu is None and (h == "शैक्षिक तह" or hl == "edu_level" or hl == "education"):
                        col_edu = ci
                    elif col_occ is None and (h == "मुख्य पेशा" or hl == "main_occup" or hl == "occupation"):
                        col_occ = ci
                    elif col_occ_oth is None and ("others_specify_occ" in hl or "अन्य पेशा" in h):
                        col_occ_oth = ci
                    elif "नागरिकता नम्बर" in h or hl == "no_citizenship":
                        if col_cit1 is None:
                            col_cit1 = ci
                        else:
                            col_cit2 = ci
                    elif col_dist is None and ("नागरिकता जारी" in h or hl == "district_citizenship"):
                        col_dist = ci
                    elif col_disab is None and ("अशक्तता" in h or hl == "any_disabil"):
                        col_disab = ci
                    elif col_dcard is None and ("अपांगता पत्र" in h or hl == "disability_card"):
                        col_dcard = ci
                    elif col_ss_yn is None and ("benefitted_by_the_social_security" in hl):
                        col_ss_yn = ci
                    elif col_ss_type is None and (h.startswith("कुन प्रकारको सामाजिक सुरक्षा भत्ता पाईराख्नु भएको छ ?") and "/" not in h) or hl == "type_of_social_security_allowa":
                        col_ss_type = ci
                    elif col_marital is None and ("वैवाहिक" in h or hl == "marital_status"):
                        col_marital = ci
                    elif hl == "_parent_index":
                        col_pidx = ci
                    elif hl == "_submission__uuid":
                        col_uuid = ci
                continue

            m_name = str(_get_cell(row, col_name) or "").strip()
            if not m_name:
                continue
            cit_val = str(_get_cell(row, col_cit2) or _get_cell(row, col_cit1) or "").strip()
            occ_val = str(_get_cell(row, col_occ) or _get_cell(row, col_occ_oth) or "").strip()
            edu_val = str(_get_cell(row, col_edu) or "").strip()
            dis_val = str(_get_cell(row, col_disab) or "").strip()
            dcard_val = str(_get_cell(row, col_dcard) or "").strip()
            ss_val = str(_get_cell(row, col_ss_type) or "").strip()
            age_val = parse_int_safe(_get_cell(row, col_age))
            gender_val = normalize_gender(_get_cell(row, col_gender))
            marital_val = str(_get_cell(row, col_marital) or "").strip()

            dis_norm = "none" if dis_val.lower() in ("", "छैन", "no_disability", "no") else dis_val
            ss_norm = ss_val if ss_val else ("सामाजिक सुरक्षा लाभग्राही" if str(_get_cell(row, col_ss_yn) or "").lower() == "yes" else "")

            mem_dict = {
                "id": str(uuid.uuid4()),
                "name": m_name,
                "gender": gender_val,
                "age": age_val,
                "education": _map_edu_en(edu_val),
                "occupation": _map_occ_en(occ_val),
                "citizenshipNo": cit_val,
                "nid": cit_val,
                "citizenshipDistrict": str(_get_cell(row, col_dist) or "").strip(),
                "disabilityStatus": dis_norm,
                "disabilityCard": dcard_val,
                "socialSecurityAllowance": ss_norm,
                "maritalStatus": marital_val,
            }

            sub_uuid = str(_get_cell(row, col_uuid) or "").strip()
            pidx_raw = _get_cell(row, col_pidx)
            pidx_key = str(parse_int_safe(pidx_raw) or pidx_raw or "").strip()

            if sub_uuid:
                members_by_uuid.setdefault(sub_uuid, []).append(mem_dict)
            if pidx_key:
                members_by_pindex.setdefault(pidx_key, []).append(mem_dict)

    # Parse Sheet 1 (Households)
    matched = 0
    created = 0
    members_attached = 0

    h_headers: List[str] = []
    c_ward = c_tole = c_head = c_phone = c_lat = c_lon = c_gps = None
    c_legacy = c_uuid = c_index = c_site = c_evac = c_landslide_yes = c_risk_loc = None
    c_head_age = c_head_gender = c_eth = c_total_mem = c_house_type = None

    for r_i, row in enumerate(main_ws.iter_rows(values_only=True)):
        if r_i == 0:
            h_headers = [str(x or "").strip() for x in row]
            for ci, h in enumerate(h_headers):
                hl = h.lower()
                if c_ward is None and ("वडा छनोट" in h or "ward number" in hl or hl == "ward"):
                    c_ward = ci
                elif c_tole is None and ("टोल / बस्ती" in h or "name of the tole" in hl or hl == "name_of_the_place" or hl == "tole"):
                    c_tole = ci
                elif c_head is None and ("घरमुलीको नाम,थर" in h or "name of the house owner" in hl or hl == "household_owner" or "household head" in hl):
                    c_head = ci
                elif c_phone is None and ("contact_no" in hl or "फोन" in h or "मोबाइल" in h or "phone" in hl):
                    c_phone = ci
                elif c_lat is None and ("_latitude" in hl or "gpslat" in hl):
                    c_lat = ci
                elif c_lon is None and ("_longitude" in hl or "gpslon" in hl):
                    c_lon = ci
                elif c_gps is None and ("gps लोकेसन" in h or hl == "gps_location" or hl == "gps coordinates"):
                    c_gps = ci
                elif c_legacy is None and ("house no." in hl or "matrix house no" in hl or "घर नं" in h):
                    c_legacy = ci
                elif hl == "_uuid":
                    c_uuid = ci
                elif hl == "_index":
                    c_index = ci
                elif hl == "site_name":
                    c_site = ci
                elif hl == "evacuated_in_past":
                    c_evac = ci
                elif "exp_landsli" in hl and hl.endswith("yes"):
                    c_landslide_yes = ci
                elif h.startswith("पहिरो गएको स्थानको नाम") and "/" not in h:
                    c_risk_loc = ci
                elif c_head_age is None and ("घरमुलीको उमेर" in h or "age of the house owner" in hl):
                    c_head_age = ci
                elif c_head_gender is None and ("घरमुलीको बिवरण" in h or "head_of_the_family_leadership" in hl or "gender" in hl):
                    c_head_gender = ci
                elif c_eth is None and ("जातिमा पर्नुहुन्छ" in h or hl == "ethnicity_of_household_head"):
                    c_eth = ci
                elif c_total_mem is None and (hl == "number_of_family_001" or "कुल परिवार संख्या" in h):
                    c_total_mem = ci
            continue

        head_name = str(_get_cell(row, c_head) or "").strip()
        if not head_name:
            continue

        ward_num = parse_ward_number(_get_cell(row, c_ward))
        if c_ward is None and c_site is not None:
            site_val = str(_get_cell(row, c_site) or "")
            m_site = re.search(r"-W-(\d+)-", site_val, re.I)
            if m_site:
                ward_num = parse_ward_number(m_site.group(1))

        lat = parse_float_safe(_get_cell(row, c_lat))
        lon = parse_float_safe(_get_cell(row, c_lon))
        if (lat is None or lon is None) and c_gps is not None:
            gps_raw = str(_get_cell(row, c_gps) or "").strip().split()
            if len(gps_raw) >= 2:
                lat = parse_float_safe(gps_raw[0])
                lon = parse_float_safe(gps_raw[1])

        tole = str(_get_cell(row, c_tole) or "").strip()
        phone = str(_get_cell(row, c_phone) or "").strip()
        legacy_no = str(_get_cell(row, c_legacy) or "").strip()

        sub_uuid = str(_get_cell(row, c_uuid) or "").strip()
        row_idx_val = str(parse_int_safe(_get_cell(row, c_index)) or _get_cell(row, c_index) or "").strip()

        raw_mems = []
        if sub_uuid and sub_uuid in members_by_uuid:
            raw_mems = members_by_uuid[sub_uuid]
        elif row_idx_val and row_idx_val in members_by_pindex:
            raw_mems = members_by_pindex[row_idx_val]

        norm_mems = [normalize_member(m, idx=i, house_head_name=head_name) for i, m in enumerate(raw_mems)]

        # Match existing Household
        hh = None
        if legacy_no:
            hh = by_matrix.get(legacy_no.lower()) or by_legacy.get(legacy_no.lower())
        if hh is None and lat is not None and lon is not None:
            hh = by_gps5.get((round(lat, 5), round(lon, 5)))
        if hh is None:
            hh = by_ward_name.get((ward_num, head_name.lower()))

        if hh is None:
            hh = Household(
                id=str(uuid.uuid4()),
                tenant_id=tenant_id,
                matrix_house_no=legacy_no or f"TMP-{uuid.uuid4().hex[:8]}",
                legacy_house_no=legacy_no or None,
                ward_number=ward_num,
                household_name=head_name,
                contact_phone=phone or None,
                tole=tole or None,
                gps_lat=lat,
                gps_lon=lon,
                verification_status="approved",
                qr_token=uuid.uuid4().hex[:16],
            )
            db.add(hh)
            existing_households.append(hh)
            if lat is not None and lon is not None:
                by_gps5[(round(lat, 5), round(lon, 5))] = hh
            by_ward_name[(ward_num, head_name.lower())] = hh
            created += 1
        else:
            matched += 1

        if head_name and (not hh.household_name or hh.household_name == "Unknown"):
            hh.household_name = head_name
        if phone and not hh.contact_phone:
            hh.contact_phone = phone
        if tole and not hh.tole:
            hh.tole = tole
        if lat is not None and lon is not None and (hh.gps_lat is None or hh.gps_lon is None):
            hh.gps_lat = lat
            hh.gps_lon = lon
        if legacy_no and not hh.legacy_house_no and not str(hh.matrix_house_no or "").startswith("P"):
            hh.legacy_house_no = legacy_no

        # Enrich Risk / Evacuated flags
        evac_flag = str(_get_cell(row, c_evac) or "").strip().lower() == "yes"
        landslide_flag = str(_get_cell(row, c_landslide_yes) or "").strip() == "1"
        risk_loc = str(_get_cell(row, c_risk_loc) or "").strip()
        if evac_flag or landslide_flag:
            hh.is_at_risk = True
            hh.risk_level = "high"
            hh.risk_details = "पहिरो जोखिमक्षेत्र / पहिरो (Evacuated)" if evac_flag else "पहिरो जोखिम संवेदनशील क्षेत्र"
        elif risk_loc and risk_loc not in ("छैन", "0", "none"):
            hh.is_at_risk = True
            if hh.risk_level == "low":
                hh.risk_level = "medium"
            hh.risk_details = f"पहिरो प्रभाव: {risk_loc}"

        # Attach full family members when present
        if norm_mems:
            hh.family_members = norm_mems
            members_attached += len(norm_mems)
        elif not hh.family_members:
            # File 1 fallback: store at least head member if head info exists
            h_age = parse_int_safe(_get_cell(row, c_head_age))
            h_gen = normalize_gender(_get_cell(row, c_head_gender))
            if h_age is not None or head_name:
                hh.family_members = [
                    normalize_member(
                        {
                            "name": head_name,
                            "relation": "घरमूली",
                            "isHead": True,
                            "gender": h_gen,
                            "age": h_age,
                        },
                        idx=0,
                        house_head_name=head_name,
                    )
                ]
                members_attached += 1

        if c_total_mem is not None:
            explicit_size = parse_int_safe(_get_cell(row, c_total_mem))
            if explicit_size and not norm_mems:
                meta = dict(hh.meta_data) if isinstance(hh.meta_data, dict) else {}
                meta["familySize"] = explicit_size
                hh.meta_data = meta

        recompute_household_rollups(hh)
        db.add(hh)

    wb.close()
    db.commit()
    return {
        "matchedHouseholds": matched,
        "createdHouseholds": created,
        "membersAttached": members_attached,
    }
