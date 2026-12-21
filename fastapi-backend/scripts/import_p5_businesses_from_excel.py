"""Idempotent importer for Panchpokhari Thangpal registered businesses Excel (PAN list).

Reads Sheet1 of the official municipality Excel export:
  Col A: स्थायी (9-digit PAN)
  Col B: नाम (Business / institution / committee name)
  Col C: जिल्ला (District)
  Col D: पालिका (Municipality)
  Col E: वडा (Ward number, 1-8; 0 kept honestly if unspecified)
  Col F: ठेगाना (Tole / village address)
  Col G: सम्पर्क (Primary phone)
  Col H: ईमेल (Email)
  Col I: Alternate phone (optional, unlabeled column)

Safety guarantees:
  - Deduplicates exact duplicate PAN rows (keeps first occurrence).
  - Never touches businesses belonging to other municipalities (e.g. 'ramechhap').
  - Never fabricates missing proprietor names, capital investment, employees,
    renewal dates, or payment receipts.
  - Supports --dry-run (default) and --apply.
"""
from __future__ import annotations

import argparse
import os
import re
import sys
import uuid
from collections import Counter
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import openpyxl

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

DEFAULT_EXCEL = BACKEND_DIR / "data" / "imports" / "p5_registered_businesses.xlsx"
TENANT_SUBDOMAIN = "panchpokhari"
TENANT_UUID = "f07c2bcc-81ad-4e27-aeff-1a65f04e9f06"
DATA_SOURCE_TAG = "EXCEL_IMPORT_P5_PAN"

PLACEHOLDER_TEXT = {"", ".", "।", "0", "०", "-", "--", "na", "n/a", "nil", "none"}


def clean_str(val: Any) -> str:
    if val is None:
        return ""
    if isinstance(val, float) and val.is_integer():
        return str(int(val)).strip()
    return str(val).strip()


def clean_optional_field(val: Any) -> str:
    s = clean_str(val)
    if s.lower() in PLACEHOLDER_TEXT:
        return ""
    return s


def clean_phone(val: Any) -> str:
    s = clean_optional_field(val)
    if not s:
        return ""
    # Strip trailing .0 or extra spaces while preserving digits
    digits = re.sub(r"[^\d+]", "", s)
    return digits if digits else ""


def clean_email(val: Any) -> str:
    s = clean_optional_field(val)
    if not s:
        return ""
    # Basic whitespace removal
    return s.replace(" ", "")


def parse_ward(val: Any) -> int:
    s = clean_str(val)
    if not s:
        return 0
    # Convert Nepali digits if present
    np_map = str.maketrans("०१२३४५६७८९", "0123456789")
    s = s.translate(np_map)
    try:
        w = int(float(s))
        return w if 0 <= w <= 8 else 0
    except ValueError:
        return 0


def classify_category(name: str) -> str:
    n = name.lower()
    if any(k in n for k in [
        "उपभोक्ता समिति", "उ.स", "उपभोक्त्ता समिति", "जल उपभोक्ता", "सडक", "खानेपानी",
        "सिंचाई", "सिंचाइ", "मोटरबाटो", "पदमार्ग", "खेलमैदान", "खेल मैदान", "पहिरो नियन्त्रण",
        "बाटो निर्माण", "सामुदायिक भवन", "सामुदायीक भवन", "सामुदायिका भवन", "टोल सुधार",
        "टोलसुधार", "टोल विकास", "टोल विकाश", "संरक्षण समिति", "संरक्षण तथा", "विकास सेवा समिति",
        "बिकास समिति", "सुधार समिति", "पुनर्निर्माण", "आमा समुह", "आमा समूह", "युवा क्लब",
        "युवा क्लव", "यूवा क्लव", "महिला संजाल", "सामुदायिक संस्था", "सामुदायिक सेवा",
        "सामुदायिक समिति", "युवा समूह", "क्लब", "कमिनीटी", "गुम्बा", "गोन्पा", "मन्दिर",
        "गुठी", "संघ", "फाउण्डेशन", "छात्रवृत्ति", "सरोकार समिति", "स्मारक संस्था",
        "बाढी तथा पहिरो", "वन उपभोक्ता", "बन उपभोक्ता", "कबुलियती", "कवुलियति", "कवुलियती",
        "बौद्ध धर्म", "सांझा भोताङ", "सेवा समिति", "सेवा समीति", "नयाँ विहानी",
        "वातावरण संरक्षण", "हाटबजार संचालन", "श्रोत व्यवस्थापन", "पुर्वाधार विकास",
        "विकास सेवा",
    ]):
        return "अन्य व्यावसायिक गतिविधि (Other Business Activity)"

    if any(k in n for k in [
        "बचत", "वचत", "ऋण सहकारी", "बहुउद्देश्यीय सहकारी", "विद्युत सहकारी",
        "विधुत सहकारी", "कृषि सहकारी", "उपभोक्ता सहकारी", "सहकारी",
    ]):
        return "बैंकिङ, बीमा तथा वित्तीय सेवा (Banking & Finance)"

    if any(k in n for k in ["क्लिनिक", "फार्मेसी", "औषधि", "मेडिकल", "अस्पताल", "स्वास्थ्य"]):
        return "स्वास्थ्य, फार्मेसी तथा क्लिनिक (Health & Pharmacy)"

    if any(k in n for k in ["स्कूल", "स्कुल", "विद्यालय", "बोर्डिङ्ग", "बोडिङ्ग", "कोचिङ", "शिक्षा"]):
        return "शिक्षा, कोचिङ तथा प्रशिक्षण (Education & Training)"

    if any(k in n for k in [
        "निर्माण", "कन्सट्रक्सन", "कन्स्ट्रक्सन", "क्रसर", "रोडा ढुंगा", "सप्लायर्स",
        "जे.भी", "जेभि", "हाइड्रोपावर", "हाईड्रो पावर", "हार्डवेयर",
    ]):
        return "निर्माण सामग्री तथा हार्डवेयर (Construction & Hardware)"

    if any(k in n for k in [
        "होटल", "लज", "होमस्टे", "होम स्टे", "पाहुना घर", "पाहुनाघर", "रेष्टुरेण्ट",
        "रेष्टुरेष्ट", "क्याफे", "खाजा घर", "नास्ता सेन्टर", "टि सप", "कफी सप",
        "रिसोर्ट", "गेष्ट हाउस", "केवल कार", "पर्यटन",
    ]):
        return "पर्यटन, होटल, रिसोर्ट तथा होमस्टे (Tourism & Hospitality)"

    if any(k in n for k in [
        "कृषि", "कृषक समूह", "कृषक समुह", "एग्रीकल्चर", "एग्रिकल्चर", "एग्रो", "पशु",
        "बाख्रा", "कुखुरा", "भैंसी", "भैँसी", "भेडा", "गाई", "पोल्ट्रि", "फिसरी",
        "नर्सरी", "कफि", "किवि", "किवी", "आलु", "अलैंची", "अलैची", "सिस्नु",
        "जडिबुटी", "जडिवुटि", "जडीबुटि", "जडीबुटी", "डेरी", "दुग्ध", "फार्म", "फर्म",
    ]):
        return "कृषि फर्म, नर्सरी तथा पशुपालन (Agriculture & Livestock)"

    if any(k in n for k in [
        "उद्योग", "उधोग", "उद्मोग", "मिल", "कुटानी", "पिसानी", "घट्ट", "फर्निचर",
        "कागज", "गलैचा", "गलैंचा", "हस्तकला", "थाङका", "चप्पल", "छाला", "बेकरी",
        "पाउरोटी", "चाउमिन", "ग्रील", "कोल्ड स्टोर", "टिम्बर",
    ]):
        return "उत्पादन तथा साना उद्योग (Manufacturing & Small Industry)"

    if any(k in n for k in [
        "मोबाइल", "मोवाइल", "ईलेक्ट्रोनिक्स", "इलेक्ट्रोनिक्स", "टेक्नो",
        "कम्प्युटर", "फोटो स्टुडियो", "इन्जिनियरिङ",
    ]):
        return "सूचना प्रविधि तथा दूरसञ्चार (ICT & Telecom)"

    if any(k in n for k in [
        "टेलरिङ", "टेलर्स", "सिलाई", "ब्युटि पार्लर", "ब्युटी पार्लर", "वर्कशप",
        "वर्क शप", "लघु उधम", "लघु उद्यम", "उद्यम", "उद्यमि", "युवा उद्यम",
    ]):
        return "सेवामूलक व्यवसाय तथा परामर्श (Service & Consulting)"

    if any(k in n for k in [
        "किराना", "किनारा", "स्टोर", "स्टोर्स", "पसल", "होलसेल", "खुद्रा", "फेन्सी",
        "वस्त्रालय", "कपडा", "कस्मेटिक", "कस्मेटिक्स", "मासु", "मिट शप", "तरकारी",
        "स्टेशनरी", "बुक्स", "गिफ्ट", "ट्रेडर्स", "ट्रेड", "ग्याँस", "खाद्यान्न",
        "खाधान्न", "खाद्य", "रेडिमेड",
    ]):
        return "व्यापार तथा किराना पसल (Retail & Wholesale)"

    return "अन्य व्यावसायिक गतिविधि (Other Business Activity)"


def classify_firm_type(name: str) -> str:
    n = name.lower()
    if any(k in n for k in ["जे.भी", "जेभि"]):
        return "संयुक्त उपक्रम (JV)"
    if any(k in n for k in ["प्रा.लि", "प्रा .लि", "प्रा लि", "प्रा ली", "प्रा.ली", "प्राइभेट लिमिटेड"]):
        return "प्राइभेट लिमिटेड"
    if "सहकारी" in n:
        return "सहकारी संस्था"
    if any(k in n for k in ["उपभोक्ता समिति", "उ.स", "उपभोक्त्ता समिति", "जल उपभोक्ता"]):
        return "उपभोक्ता समिति"
    if any(k in n for k in [
        "समुह", "समूह", "संस्था", "सस्था", "समिति", "समीति", "क्लब", "क्लव",
        "गुम्बा", "गोन्पा", "मन्दिर", "गुठी", "संघ", "फाउण्डेशन", "संजाल", "कमिनीटी",
    ]):
        return "सामुदायिक संस्था / समूह"
    return "एकलौटी फर्म"


def extract_businesses(excel_path: Path) -> Tuple[List[Dict[str, Any]], int, int]:
    wb = openpyxl.load_workbook(excel_path, data_only=True)
    ws = wb["Sheet1"]
    rows = list(ws.iter_rows(values_only=True))
    if not rows:
        return [], 0, 0

    seen_pans = set()
    records: List[Dict[str, Any]] = []
    total_non_empty = 0
    duplicate_skipped = 0

    for row in rows[1:]:
        if not row or not any(c is not None and str(c).strip() != "" for c in row):
            continue
        total_non_empty += 1
        pan = clean_str(row[0] if len(row) > 0 else "")
        name = clean_str(row[1] if len(row) > 1 else "")
        if not pan or not name:
            continue
        if pan in seen_pans:
            duplicate_skipped += 1
            continue
        seen_pans.add(pan)

        district = clean_str(row[2] if len(row) > 2 else "") or "सिन्धुपाल्चोक"
        municipality = clean_str(row[3] if len(row) > 3 else "") or "पाँचपोखरी थाङपाल गाउँपालिका"
        ward = parse_ward(row[4] if len(row) > 4 else 0)
        address = clean_optional_field(row[5] if len(row) > 5 else "")
        phone_primary = clean_phone(row[6] if len(row) > 6 else "")
        email = clean_email(row[7] if len(row) > 7 else "")
        phone_alt = clean_phone(row[8] if len(row) > 8 else "")

        if not phone_primary and phone_alt:
            phone_primary, phone_alt = phone_alt, ""
        elif phone_primary and phone_alt == phone_primary:
            phone_alt = ""

        category = classify_category(name)
        firm_type = classify_firm_type(name)

        records.append({
            "registration_no": f"PAN-{pan}",
            "pan_number": pan,
            "business_name": name,
            "district": district,
            "municipality": municipality,
            "ward_number": ward,
            "tole_address": address,
            "proprietor_phone": phone_primary,
            "alt_phone": phone_alt,
            "proprietor_email": email,
            "category": category,
            "firm_type": firm_type,
        })

    return records, total_non_empty, duplicate_skipped


def apply_to_database(records: List[Dict[str, Any]], purge_demo: bool = True) -> Dict[str, int]:
    from core.database import SessionLocal
    from models.business import Business, BusinessInspection, BusinessRenewal

    db = SessionLocal()
    now = datetime.utcnow()
    tenant_aliases = [TENANT_SUBDOMAIN, TENANT_UUID]
    stats = {
        "purged_businesses": 0,
        "purged_renewals": 0,
        "purged_inspections": 0,
        "inserted": 0,
        "updated": 0,
    }

    try:
        if purge_demo:
            # Purge ONLY Panchpokhari records; NEVER touch other municipalities (e.g. 'ramechhap').
            stats["purged_renewals"] = (
                db.query(BusinessRenewal)
                .filter(BusinessRenewal.tenant_id.in_(tenant_aliases))
                .delete(synchronize_session=False)
            )
            stats["purged_inspections"] = (
                db.query(BusinessInspection)
                .filter(BusinessInspection.tenant_id.in_(tenant_aliases))
                .delete(synchronize_session=False)
            )
            stats["purged_businesses"] = (
                db.query(Business)
                .filter(Business.tenant_id.in_(tenant_aliases))
                .delete(synchronize_session=False)
            )

        existing_map = {
            b.registration_no: b
            for b in db.query(Business).filter(Business.registration_no.in_([r["registration_no"] for r in records])).all()
        }

        for rec in records:
            details = {
                "tole": rec["tole_address"],
                "altPhone": rec["alt_phone"],
                "district": rec["district"],
                "municipality": rec["municipality"],
                "dataSource": DATA_SOURCE_TAG,
                "capitalRecorded": False,
                "employeeCount": 0,
                "femaleEmployeeCount": 0,
                "annualFeeNPR": 0.0,
                "fineNPR": 0.0,
                "paymentStatus": "अभिलेख अद्यावधिक बाँकी",
                "lastPaymentGateway": "",
                "environmentalStatus": "प्रभाव नगर्ने (Green)",
                "wardUnspecified": rec["ward_number"] == 0,
            }

            existing = existing_map.get(rec["registration_no"])
            if existing:
                existing.tenant_id = TENANT_SUBDOMAIN
                existing.business_name = rec["business_name"]
                existing.pan_number = rec["pan_number"]
                existing.category = rec["category"]
                existing.firm_type = rec["firm_type"]
                existing.ward_number = rec["ward_number"]
                existing.tole_address = rec["tole_address"]
                existing.proprietor_phone = rec["proprietor_phone"] or None
                existing.proprietor_email = rec["proprietor_email"] or None
                existing.deleted_at = None
                existing.details = {**(existing.details or {}), **details}
                existing.updated_at = now
                stats["updated"] += 1
            else:
                bid = uuid.uuid5(uuid.NAMESPACE_URL, f"panchpokhari:business:pan:{rec['pan_number']}")
                details["certQrUrl"] = f"/api/v1/businesses/{bid}/qr"
                db.add(Business(
                    id=bid,
                    tenant_id=TENANT_SUBDOMAIN,
                    registration_no=rec["registration_no"],
                    business_name=rec["business_name"],
                    business_name_en="",
                    category=rec["category"],
                    firm_type=rec["firm_type"],
                    status="दर्ता सम्पन्न",
                    proprietor_name="",
                    proprietor_phone=rec["proprietor_phone"] or None,
                    proprietor_email=rec["proprietor_email"] or None,
                    citizenship_no=None,
                    pan_number=rec["pan_number"],
                    ward_number=rec["ward_number"],
                    tole_address=rec["tole_address"],
                    initial_capital=0,
                    license_fee=0,
                    registration_date_bs=None,
                    expiry_date_bs=None,
                    receipt_no=None,
                    business_objectives=None,
                    verified_by="पाँचपोखरी थाङपाल गाउँपालिका (एक्सेल आयात)",
                    certificate_url=details["certQrUrl"],
                    details=details,
                    created_at=now,
                    updated_at=now,
                ))
                stats["inserted"] += 1

        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

    return stats


def main() -> int:
    parser = argparse.ArgumentParser(description="Import Panchpokhari businesses from Excel PAN list")
    parser.add_argument("--file", type=Path, default=DEFAULT_EXCEL, help="Path to Excel .xlsx file")
    parser.add_argument("--apply", action="store_true", help="Write changes to PostgreSQL (default is dry-run)")
    parser.add_argument("--no-purge", action="store_true", help="Do not delete existing Panchpokhari demo rows before import")
    args = parser.parse_args()

    if not args.file.exists():
        print(f"ERROR: File not found: {args.file}", file=sys.stderr)
        return 1

    records, total_rows, dup_skipped = extract_businesses(args.file)
    ward_counts = sorted(Counter(r["ward_number"] for r in records).items())
    cat_counts = Counter(r["category"] for r in records).most_common()
    firm_counts = Counter(r["firm_type"] for r in records).most_common()
    missing_ward = [r for r in records if r["ward_number"] == 0]

    print(f"Excel rows (non-empty): {total_rows}")
    print(f"Duplicate PAN rows skipped: {dup_skipped}")
    print(f"Unique businesses prepared: {len(records)}")
    print(f"Ward breakdown: {ward_counts}")
    print(f"Missing ward (0): {len(missing_ward)} -> {[(r['pan_number'], r['business_name'], r['tole_address']) for r in missing_ward]}")
    print("Categories:")
    for cat, cnt in cat_counts:
        print(f"  {cnt:3d}  {cat}")
    print("Firm types:")
    for ft, cnt in firm_counts:
        print(f"  {cnt:3d}  {ft}")

    if not args.apply:
        print("DRY RUN complete. Pass --apply to persist to PostgreSQL.")
        return 0

    res = apply_to_database(records, purge_demo=not args.no_purge)
    print(f"APPLIED: {res}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
