"""
Idempotent, deduplicated importer for Panchpokhari Thangpal Rural Municipality.

Combines:
1. Verified 4-Year Progress Report PDF dataset (२०७४/०७५–२०७७/०७८) -> `progress_indicator_records`
2. Official SuTRA Excel exports (`Budget appropriation in accordance with program / project`,
   २०७६/७७–२०८२/८३) -> ALL items to `budgets`, plus annual financial totals, capital works
   (`31xxx`), and non-admin development programs (`>= min_prog_alloc`) to
   `progress_indicator_records`.

Zero-duplicate guarantees:
- Deterministic `assetUniqueId` keys (`PANC-PDF-...`, `PANC-SUTRA-...`, `PANC-SUTRA-FIN-...`)
- Normalized `(fiscalYear, normalizedTitle)` and `(fiscalYear, moduleKey, normalizedTitle)` checks
  against existing database rows (including pre-seeded २०८१/०८२ Yojana budgets)
- Cross-source separation: FY २०७४/०७५–२०७५/०७६ financials come strictly from PDF;
  FY २०७६/०७७–२०८२/०८३ annual financials come strictly from authoritative SuTRA Grand Totals
- Does NOT touch `MunicipalityProfile` or `Ward` census population records.

Usage:
    python fastapi-backend/scripts/import_panchpokhari_sutra_and_pdf.py --dry-run
    python fastapi-backend/scripts/import_panchpokhari_sutra_and_pdf.py --apply
"""

import argparse
import glob
import hashlib
import json
import os
import re
import sys
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Set, Tuple

import openpyxl
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.dirname(SCRIPT_DIR)
PROJECT_ROOT = os.path.dirname(BACKEND_DIR)
sys.path.insert(0, BACKEND_DIR)

from core.config import get_settings  # noqa: E402
from models.budget import Budget  # noqa: E402
from models.report import ProgressIndicatorRecord  # noqa: E402

CANONICAL_TITLES: Dict[int, Tuple[str, str]] = {
    3: ("शिक्षा, साक्षरता र युवा तथा खेलकुद", "social"),
    4: ("स्वास्थ्य, अस्पताल (HIMS) तथा पोषण", "social"),
    5: ("कृषि, सिँचाइ र खाद्य सुरक्षा", "economic"),
    6: ("पशुपन्छी तथा भेटेरिनरी अस्पताल सेवा", "economic"),
    7: ("पर्यटन, संस्कृति, सम्पदा र स्थानीय पहिचान", "economic"),
    8: ("सडक, मोटरेबल/झोलुङ्गे पुल तथा यातायात", "infrastructure"),
    9: ("खानेपानी, सरसफाइ तथा स्वच्छता (WASH)", "social"),
    10: ("विद्युत, वैकल्पिक ऊर्जा तथा सूचना-सञ्चार (ICT)", "infrastructure"),
    11: ("वन, जलाधार, ताल-पोखरी र जलवायु अनुकूलन", "environment"),
    12: ("विपद् जोखिम न्यूनीकरण, पूर्वसूचना र प्रतिकार्य", "environment"),
    13: ("सामाजिक समावेशीकरण, लक्षित वर्ग र घटना दर्ता", "social"),
    14: ("वित्तीय प्रगति, आन्तरिक राजस्व र बेरुजु फस्र्यौट", "governance"),
    15: ("डिजिटल सुशासन, ई-सेवा र नागरिक सन्तुष्टि", "governance"),
    19: ("जनप्रतिनिधिको ५ वर्षे प्रतिबद्धता बनाम उपलब्धि र असल अभ्यास", "governance"),
    33: ("प्रशासनिक/सामुदायिक भवन, सहरी विकास र घरनक्सा", "infrastructure"),
    34: ("सहकारी, लघु-उद्यम, उद्योग र वाणिज्य", "economic"),
    35: ("रोजगारी (PMEP), सीप विकास र श्रम प्रवर्द्धन", "economic"),
    36: ("फोहोरमैला व्यवस्थापन तथा हरित स्वच्छता", "environment"),
    37: ("न्यायिक समिति, मेलमिलाप तथा कानुनी सुशासन", "governance"),
}

ADMIN_OVERHEAD_RE = re.compile(
    r"(पारिश्रमिक|तलब|भत्ता|मसलन्द|इन्धन|विद्युत महशुल|टेलिफोन|सञ्चार|पत्रपत्रिका|"
    r"घर\s*भाडा|गाडी\s*भाडा|सवारी\s*मर्मत|दैनिक\s*भ्रमण|बैठक\s*खर्च|विविध\s*खर्च|"
    r"आतिथ्यता|अतिथि\s*सत्कार|सेवा\s*शुल्क|करार\s*सेवा|बोनस|पोशाक|महंगी|औषधी\s*उपचार\s*खर्च)"
)

NP_TO_EN = str.maketrans("०१२३४५६७८९", "0123456789")
EN_TO_NP = str.maketrans("0123456789", "०१२३४५६७८९")


def np2en(val: Any) -> str:
    return str(val or "").translate(NP_TO_EN)


def en2np(val: Any) -> str:
    return str(val or "").translate(EN_TO_NP)


def parse_number(val: Any) -> float:
    cleaned = re.sub(r"[^\d.]", "", np2en(val))
    if not cleaned:
        return 0.0
    try:
        return float(cleaned)
    except ValueError:
        return 0.0


def normalize_sutra_fy(raw_fy: str) -> str:
    """Normalize '२०७६/७७' or '2076/77' -> '२०७६/०७७' matching portal TEN_YEAR_FISCAL_YEARS."""
    m = re.search(r"(\d{4})\s*/\s*(\d{2,3})", np2en(raw_fy))
    if not m:
        return raw_fy.strip()
    y1, y2 = m.group(1), m.group(2)
    if len(y2) == 2:
        y2 = f"0{y2}"
    return en2np(f"{y1}/{y2}")


def normalize_title(title: str) -> str:
    s = np2en(title or "").strip().lower()
    s = re.sub(r"[,।.\-–—/()\[\]\s]+", " ", s)
    return s.strip()


def extract_ward_number(cost_center: str, title: str) -> int:
    cc_en = np2en(cost_center)
    m_cc = re.search(r"8032750420([1-8])", cc_en)
    if m_cc:
        return int(m_cc.group(1))

    txt = np2en(f"{cost_center} {title}")
    for pat in (
        r"वडा\s*(?:नं\.?|न\.?|न)?\s*[-–.]?\s*([1-8])(?![0-9])",
        r"(?:पा\s*\.?\s*था\s*\.?\s*गा\s*\.?\s*पा|पाँचपोखरी(?:\s*थाङपाल)?)\s*[-–.]?\s*([1-8])(?![0-9])",
    ):
        m = re.search(pat, txt)
        if m:
            return int(m.group(1))
    return 0


def classify_budget_sector(title: str, cost_center: str, module_key: int) -> str:
    if module_key in (8, 33, 10):
        return "पूर्वाधार विकास"
    if module_key in (3, 4, 9, 13):
        return "सामाजिक विकास"
    if module_key in (5, 6, 7, 34, 35):
        return "आर्थिक विकास"
    if module_key in (11, 12, 36):
        return "वन, वातावरण तथा विपद्"
    return "सुशासन तथा संस्थागत विकास"


def classify_sutra_module(title: str, cost_center: str, expense_head: str) -> int:
    cc = np2en(cost_center)
    t = title or ""

    cc_map = {
        "80327504104": 6,   # पशु
        "80327504301": 3,   # शिक्षा
        "80327504106": 3,   # शिक्षा
        "80327504122": 3,   # खेलकुद
        "80327504302": 4,   # स्वास्थ्य
        "80327504140": 4,   # पाँचपोखरी प्राथमिक अस्पताल
        "80327504141": 4,   # मनोसामाजिक स्वास्थ्य
        "80327504303": 5,   # कृषि
        "80327504136": 9,   # जलस्रोत समिति
        "80327504107": 37,  # न्यायिक समिति
        "80327504108": 37,  # मेलमिलाप
        "80327504133": 37,  # लेखा तथा विधायन समिति
        "80327504109": 14,  # राजस्व शाखा
        "80327504110": 35,  # रोजगार सेवा केन्द्र
        "80327504132": 35,  # सामी परियोजना
        "80327504111": 13,  # बालबालिका
        "80327504112": 13,  # महिला
        "80327504113": 13,  # अपाङ्ग
        "80327504114": 13,  # दलित
        "80327504115": 13,  # आदिवासी जनजाति
        "80327504116": 13,  # ज्येष्ठ नागरिक
        "80327504128": 13,  # सामाजिक सुरक्षा तथा पञ्जिकरण
        "80327504118": 7,   # संस्कृति तथा पर्यटन
        "80327504120": 15,  # सूचना प्रविधि तथा सञ्चार
        "80327504134": 15,  # सुशासन समिति
        "80327504137": 15,  # सूचना केन्द्र खाङ्डेखोला
        "80327504121": 34,  # सहकारी
        "80327504129": 34,  # लघु उद्यम
        "80327504135": 34,  # बजार अनुगमन
        "80327504105": 12,  # वन वातावरण तथा विपद्
    }

    # Keyword override for physical capital construction inside branch/ward budgets
    if any(k in t for k in ("सडक", "सढक", "मोटरबाटो", "बाटा", "बाह्रै", "ढलान", "ग्राभेल", "नाली", "पुल", "कल्भर्ट", "ट्र्याक", "प्रतिक्षालय", "मोटरवाटो")):
        return 8
    if any(k in t for k in ("खानेपानी", "खानेपानि", "ट्याङ्की", "पाइप", "मुहान संरक्षण", "धारा", "शौचालय")):
        return 9
    if any(k in t for k in ("सिँचाइ", "सिचाइ", "सिचाई", "कुलो", "पकेट", "कृषि", "बीउ", "विरुवा", "किबी", "अलैँची")):
        return 5
    if any(k in t for k in ("पशु", "दुध", "डेरी", "भकारो", "बाख्रा", "गाई", "माछा", "भेटेरिनरी", "खोप", "घाँस")):
        return 6
    if any(k in t for k in ("विद्यालय", "मा.वि", "मा.वी", "आ.वि", "आ.वी", "बालविकास", "खेलमैदान", "खेलकुद", "कवर्ड हल", "स्टेडियम")):
        return 3
    if any(k in t for k in ("अस्पताल", "स्वास्थ्य", "बर्थिङ", "पोषण", "औषधि", "कोभिड", "खोप")):
        return 4
    if any(k in t for k in ("गुम्बा", "मन्दिर", "मूर्ति", "मुर्ति", "पदमार्ग", "पर्यटन", "झरना", "पोखरी", "होमस्टे", "पाँचपोखरी")):
        return 7
    if any(k in t for k in ("विद्युत", "सोलार", "ट्रान्समिटर", "पोल", "केबल", "सौर्य", "इन्टरनेट", "लघुजलविद्युत")):
        return 10
    if any(k in t for k in ("पहिरो", "तटबन्ध", "ग्याबियन", "बाढी", "विपद्", "भूकम्प", "नदी नियन्त्रण")):
        return 12
    if any(k in t for k in ("वृक्षारोपण", "बन", "वन", "हरियाली", "जलवायु", "सिमसार")):
        return 11
    if any(k in t for k in ("फोहोर", "डस्टबिन", "सरसफाइ", "ल्यान्डफिल")):
        return 36
    if any(k in t for k in ("भवन", "कार्यालय", "सभाहल", "पर्खाल", "घेराबार", "मसानघाट", "कम्पाउण्ड")):
        return 33

    for code, mkey in cc_map.items():
        if code in cc:
            return mkey

    return 33 if expense_head.startswith("31") else 19


def parse_sutra_excel(filepath: str) -> Dict[str, Any]:
    wb = openpyxl.load_workbook(filepath, read_only=True, data_only=True)
    ws = wb[wb.sheetnames[0]]

    fiscal_year = ""
    current_center = ""
    items: List[Dict[str, Any]] = []
    grand_total: Dict[str, float] = {"allocation": 0.0, "spent": 0.0, "spent_pct": 0.0, "balance": 0.0}

    for row in ws.iter_rows(values_only=True):
        cells = [str(c).strip() if c is not None else "" for c in row[:11]]
        c0 = cells[0] if len(cells) > 0 else ""
        c1 = cells[1] if len(cells) > 1 else ""
        c2 = cells[2] if len(cells) > 2 else ""

        if "FY" in c0 and not fiscal_year:
            fiscal_year = normalize_sutra_fy(c0)
            continue

        if "Grand Total" in c0:
            grand_total = {
                "allocation": parse_number(cells[7]),
                "spent": parse_number(cells[8]),
                "spent_pct": parse_number(cells[9]),
                "balance": parse_number(cells[10]),
            }
            continue

        if c0 == "क्र.सं." or "Budget appropriation" in c0 or "Office Code" in c0 or "अवधी" in c0:
            continue

        # Cost-center group banner row (only when no title & no allocation/head)
        if c0 and not c1 and not c2:
            if len(c0) > 4 and not np2en(c0).isdigit():
                current_center = c0
            continue

        if not c2 or (not c1 and not cells[3] and not cells[7]):
            continue

        expense_head = np2en(cells[3]).strip()
        code_val = np2en(c1).strip() or f"SN{np2en(c0).strip()}"
        source = cells[4].strip()
        target = parse_number(cells[5])
        unit = cells[6].strip()
        allocation = parse_number(cells[7])
        spent = parse_number(cells[8])
        spent_pct = parse_number(cells[9])
        balance = parse_number(cells[10])

        items.append(
            {
                "sn": c0,
                "code": code_val,
                "title": re.sub(r"\s+", " ", c2).strip(),
                "expenseHead": expense_head,
                "source": source,
                "target": target,
                "unit": unit,
                "allocation": allocation,
                "spent": spent,
                "spentPct": spent_pct,
                "balance": balance,
                "costCenter": current_center,
                "fiscalYear": fiscal_year,
                "wardNumber": extract_ward_number(current_center, c2),
                "isCapital": expense_head.startswith("31"),
                "sourceFile": os.path.basename(filepath),
            }
        )

    wb.close()
    return {"fiscalYear": fiscal_year, "items": items, "grandTotal": grand_total, "file": os.path.basename(filepath)}


def resolve_db_url(cli_db_url: Optional[str]) -> str:
    if cli_db_url:
        return cli_db_url
    if os.environ.get("DATABASE_URL"):
        url = os.environ["DATABASE_URL"].strip()
        if url.startswith("postgresql://"):
            return "postgresql+psycopg://" + url[len("postgresql://") :]
        return url
    settings = get_settings()
    # If running outside Docker container (host Windows/Mac) and host defaults to 'db', use 127.0.0.1:5433
    if settings.DB_HOST == "db" and not os.path.exists("/.dockerenv"):
        return f"postgresql+psycopg://{settings.DB_USER}:{settings.DB_PASSWORD}@127.0.0.1:5433/{settings.DB_NAME}"
    return settings.get_database_url


def load_pdf_records() -> List[Dict[str, Any]]:
    json_path = os.path.join(SCRIPT_DIR, "data", "panchpokhari_pdf_2074_2078_progress.json")
    if not os.path.exists(json_path):
        raise FileNotFoundError(f"Missing PDF dataset: {json_path}")
    with open(json_path, "r", encoding="utf-8") as f:
        return json.load(f)


def deterministic_sutra_uid(
    fy: str, sn: str, code: str, title: str, expense_head: str, source: str, alloc: float
) -> str:
    fy_ascii = np2en(fy).replace("/", "")
    sn_ascii = re.sub(r"[^0-9A-Za-z]", "", np2en(sn)) or "0"
    payload = f"{fy_ascii}|{sn_ascii}|{code}|{expense_head}|{source}|{alloc:.2f}|{title}"
    digest = hashlib.sha1(payload.encode("utf-8")).hexdigest()[:10].upper()
    return f"PANC-SUTRA-{fy_ascii}-SN{sn_ascii}-{digest}"


def utc_now_naive() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def build_progress_record(
    tenant_id: str,
    asset_unique_id: str,
    fiscal_year: str,
    period_type: str,
    module_key: int,
    asset_name: str,
    ward_number: int,
    tole_basti: str,
    cost: float,
    spent: float,
    progress_pct: int,
    responsible_agency: str,
    thematic_data: Dict[str, Any],
    plan_code: Optional[str] = None,
    beneficiary_hhs: int = 0,
    beneficiary_pop: int = 0,
    condition: str = "good",
) -> ProgressIndicatorRecord:
    mod_title, domain = CANONICAL_TITLES.get(module_key, (CANONICAL_TITLES[19][0], "governance"))
    enriched_data = {**thematic_data, "lgoaDomain": domain}
    now = utc_now_naive()
    return ProgressIndicatorRecord(
        id=uuid.uuid4(),
        tenant_id=tenant_id,
        asset_unique_id=asset_unique_id,
        plan_code=plan_code,
        fiscal_year=fiscal_year,
        period_type=period_type,
        module_key=module_key,
        module_title_nepali=mod_title,
        asset_name=asset_name[:250],
        ward_number=ward_number,
        tole_basti=tole_basti[:200] if tole_basti else "गाउँपालिकास्तरीय",
        construction_cost=round(cost, 2),
        expenditure_amount=round(spent, 2),
        physical_progress_percent=max(0, min(100, int(progress_pct))),
        beneficiary_households=beneficiary_hhs,
        beneficiary_population=beneficiary_pop,
        condition=condition,
        responsible_agency=responsible_agency[:200],
        thematic_data=enriched_data,
        is_verified=True,
        created_at=now,
        updated_at=now,
    )


def run_import(
    tenant_id: str,
    excel_dir: str,
    min_prog_alloc: float,
    db_url: str,
    apply: bool,
) -> None:
    excel_files = sorted(glob.glob(os.path.join(excel_dir, "100602250444861990*.xlsx")))
    if not excel_files:
        print(f"ERROR: No SuTRA Excel files found in {excel_dir}")
        sys.exit(1)

    parsed_excels = [parse_sutra_excel(p) for p in excel_files]
    pdf_records = load_pdf_records()

    engine = create_engine(db_url, pool_pre_ping=True)
    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    db: Session = SessionLocal()

    try:
        # Load existing DB keys BEFORE this run for strict deduplication
        existing_budgets = (
            db.query(Budget)
            .filter(Budget.tenant_id == tenant_id, Budget.deleted_at.is_(None))
            .all()
        )
        # Pre-existing SuTRA items match by exact signature (fy, subHeadNo, normTitle, source, alloc);
        # legacy Yojana items match by (fy, normTitle)
        db_budget_exact: Dict[Tuple[str, str, str, str, float], Budget] = {}
        legacy_budget_by_fy_title: Dict[Tuple[str, str], Budget] = {}
        for b in existing_budgets:
            fy_b = str(b.fiscal_year or "")
            nt_b = normalize_title(b.title or "")
            sh_b = str(b.sub_head_no or "").strip()
            src_b = str(b.source_of_fund or "").strip()
            alloc_b = round(float(b.allocated_amount or 0), 2)
            db_budget_exact[(fy_b, sh_b, nt_b, src_b, alloc_b)] = b
            if "SuTRA" not in str(b.description or ""):
                legacy_budget_by_fy_title[(fy_b, nt_b)] = b

        existing_prog = (
            db.query(ProgressIndicatorRecord)
            .filter(ProgressIndicatorRecord.tenant_id == tenant_id)
            .all()
        )
        seen_prog_uids: Set[str] = {str(r.asset_unique_id) for r in existing_prog if r.asset_unique_id}
        legacy_prog_titles: Set[Tuple[str, int, str]] = {
            (str(r.fiscal_year or ""), int(r.module_key or 0), normalize_title(r.asset_name or ""))
            for r in existing_prog
            if not str(r.asset_unique_id or "").startswith("PANC-")
        }

        stats = {
            "budgets_inserted": 0,
            "budgets_enriched": 0,
            "budgets_skipped_dup": 0,
            "pdf_inserted": 0,
            "pdf_skipped_dup": 0,
            "sutra_fin_inserted": 0,
            "sutra_fin_skipped_dup": 0,
            "sutra_prog_inserted": 0,
            "sutra_prog_skipped_dup": 0,
            "sutra_prog_filtered_admin_or_small": 0,
        }

        # 1. Import ALL SuTRA line items into `budgets`, plus FY summaries & dev projects into `progress_indicator_records`
        for sheet in parsed_excels:
            fy = sheet["fiscalYear"]
            gt = sheet["grandTotal"]
            fy_cap_alloc = sum(i["allocation"] for i in sheet["items"] if i["isCapital"])
            fy_cap_spent = sum(i["spent"] for i in sheet["items"] if i["isCapital"])

            # 1A. Authoritative SuTRA annual financial summary in Module 14 (२०७६/०७७–२०८२/०८३)
            fin_uid = f"PANC-SUTRA-FIN-{np2en(fy).replace('/', '')}"
            fin_title = f"आ.व. {fy} वार्षिक बजेट विनियोजन तथा खर्च प्रगति (SuTRA प्रमाणित)"
            fin_legacy_key = (fy, 14, normalize_title(fin_title))
            if fin_uid in seen_prog_uids or fin_legacy_key in legacy_prog_titles:
                stats["sutra_fin_skipped_dup"] += 1
            else:
                cap_pct = round((fy_cap_spent / fy_cap_alloc) * 100.0, 1) if fy_cap_alloc > 0 else 0.0
                rec = build_progress_record(
                    tenant_id=tenant_id,
                    asset_unique_id=fin_uid,
                    fiscal_year=fy,
                    period_type="1_year",
                    module_key=14,
                    asset_name=fin_title,
                    ward_number=0,
                    tole_basti="गाउँ कार्यपालिकाको कार्यालय (SuTRA एकीकृत लेखा)",
                    cost=gt["allocation"],
                    spent=gt["spent"],
                    progress_pct=round(gt["spent_pct"]),
                    responsible_agency="आर्थिक प्रशासन शाखा (SuTRA)",
                    thematic_data={
                        "allocatedBudgetRs": round(gt["allocation"], 2),
                        "capitalExpPercent": cap_pct,
                        "auditArrearReductionPct": round(gt["spent_pct"], 1),
                        "baselineStatus": f"विनियोजित रु. {gt['allocation']:,.2f} (पुँजीगत रु. {fy_cap_alloc:,.2f})",
                        "achievedMilestone": f"खर्च रु. {gt['spent']:,.2f} ({gt['spent_pct']:.2f}%), पुँजीगत खर्च {cap_pct}%",
                        "sourceDocument": f"SUTRA_EXCEL:{sheet['file']}",
                        "totalLineItems": len(sheet["items"]),
                        "narrativeHighlight": f"SuTRA आधिकारिक प्रतिवेदन अनुसार आ.व. {fy} मा {len(sheet['items'])} कार्यक्रम/आयोजनामा {gt['spent_pct']:.2f}% वित्तीय प्रगति हासिल।",
                    },
                    condition="excellent" if gt["spent_pct"] >= 82 else "good",
                )
                db.add(rec)
                seen_prog_uids.add(fin_uid)
                stats["sutra_fin_inserted"] += 1

            # 1B. Individual SuTRA line items
            for idx, item in enumerate(sheet["items"], start=1):
                norm_t = normalize_title(item["title"])
                mod_key = classify_sutra_module(item["title"], item["costCenter"], item["expenseHead"])
                sector = classify_budget_sector(item["title"], item["costCenter"], mod_key)
                ward_no = item["wardNumber"]
                sub_head_str = f"{item['code']} ({item['expenseHead']}) #{np2en(item['sn'])}"[:80]
                src_fund = item["source"] or "आन्तरिक स्रोत"
                alloc_rounded = round(item["allocation"], 2)

                # --- Budget table (ALL 4,361 rows with dedupe) ---
                exact_sig = (fy, sub_head_str, norm_t, src_fund, alloc_rounded)
                db_match = db_budget_exact.get(exact_sig)
                if db_match is None and (fy, norm_t) in legacy_budget_by_fy_title:
                    db_match = legacy_budget_by_fy_title.pop((fy, norm_t))

                if db_match is not None:
                    if float(db_match.spent_amount or 0) == 0 and item["spent"] > 0:
                        db_match.spent_amount = round(item["spent"], 2)
                        db_match.updated_at = utc_now_naive()
                        stats["budgets_enriched"] += 1
                    else:
                        stats["budgets_skipped_dup"] += 1
                else:
                    now = utc_now_naive()
                    b_obj = Budget(
                        id=uuid.uuid4(),
                        tenant_id=tenant_id,
                        title=item["title"],
                        sub_head_no=sub_head_str,
                        level="वडा स्तरिय" if ward_no > 0 else "नगर स्तरिय",
                        expense_type="पुँजीगत खर्च" if item["isCapital"] else "चालु खर्च",
                        approval_state="स्विकृत भएको",
                        fiscal_year=fy,
                        type="capital" if item["isCapital"] else "recurrent",
                        status="completed" if item["spentPct"] >= 90 else "approved",
                        sector=sector,
                        ward_number=ward_no if ward_no > 0 else None,
                        allocated_amount=alloc_rounded,
                        released_amount=alloc_rounded,
                        spent_amount=round(item["spent"], 2),
                        source_of_fund=src_fund,
                        description=f"SuTRA Cost Center: {item['costCenter'] or 'पालिका'} | Target: {item['target']} {item['unit']}",
                        approved_by="गाउँसभा / SuTRA प्रणाली",
                        approved_at=now,
                        created_at=now,
                        updated_at=now,
                    )
                    db.add(b_obj)
                    db_budget_exact[exact_sig] = b_obj
                    stats["budgets_inserted"] += 1

                # --- ProgressIndicatorRecord (Capital works + major development programs, excluding admin overhead) ---
                is_prog_head = item["expenseHead"].startswith(("225", "253", "272"))
                eligible = item["allocation"] > 0 and (
                    item["isCapital"]
                    or (is_prog_head and item["allocation"] >= min_prog_alloc and not ADMIN_OVERHEAD_RE.search(item["title"]))
                )
                if not eligible:
                    stats["sutra_prog_filtered_admin_or_small"] += 1
                    continue

                uid = deterministic_sutra_uid(
                    fy, item["sn"], item["code"], item["title"], item["expenseHead"], src_fund, alloc_rounded
                )
                if uid in seen_prog_uids or (fy, mod_key, norm_t) in legacy_prog_titles:
                    stats["sutra_prog_skipped_dup"] += 1
                    continue

                pct = round(item["spentPct"]) if item["spentPct"] > 0 else (100 if item["spent"] >= item["allocation"] else 0)
                cond = "excellent" if pct >= 90 else ("good" if pct >= 60 else ("fair" if pct > 0 else "needs_repair"))
                p_rec = build_progress_record(
                    tenant_id=tenant_id,
                    asset_unique_id=uid,
                    fiscal_year=fy,
                    period_type="1_year",
                    module_key=mod_key,
                    asset_name=item["title"],
                    ward_number=ward_no,
                    tole_basti=f"वडा नं. {en2np(ward_no)}" if ward_no > 0 else (item["costCenter"] or "गाउँपालिकास्तरीय"),
                    cost=item["allocation"],
                    spent=item["spent"],
                    progress_pct=pct,
                    plan_code=item["code"],
                    responsible_agency=item["costCenter"] or "पाँचपोखरी थाङपाल गाउँपालिका",
                    thematic_data={
                        "expenseHead": item["expenseHead"],
                        "sourceOfFund": src_fund,
                        "baselineStatus": f"लक्ष्य: {item['target']} {item['unit']} | विनियोजन रु. {item['allocation']:,.0f}",
                        "achievedMilestone": f"खर्च रु. {item['spent']:,.0f} ({item['spentPct']:.1f}%)",
                        "isBestPractice": bool(item["isCapital"] and item["allocation"] >= 5000000 and pct >= 85),
                        "sourceDocument": f"SUTRA_EXCEL:{sheet['file']}",
                        "narrativeHighlight": f"आ.व. {fy} अन्तर्गत {src_fund} स्रोतबाट संचालित योजनामा {item['spentPct']:.1f}% वित्तीय प्रगति।",
                    },
                    condition=cond,
                )
                db.add(p_rec)
                seen_prog_uids.add(uid)
                stats["sutra_prog_inserted"] += 1

        # 2. Import verified 4-year PDF Progress Report records (२०७४/०७५–२०७७/०७८)
        for pitem in pdf_records:
            uid = f"PANC-{pitem['pdfId']}"
            fy = pitem["fiscalYear"]
            mkey = int(pitem["moduleKey"])
            ward_no = int(pitem.get("wardNumber", 0))
            norm_t = normalize_title(pitem["assetName"])
            if uid in seen_prog_uids or (fy, mkey, norm_t) in legacy_prog_titles:
                stats["pdf_skipped_dup"] += 1
                continue

            rec = build_progress_record(
                tenant_id=tenant_id,
                asset_unique_id=uid,
                fiscal_year=fy,
                period_type=pitem.get("periodType", "10_year"),
                module_key=mkey,
                asset_name=pitem["assetName"],
                ward_number=ward_no,
                tole_basti=pitem.get("toleBasti", "गाउँपालिकास्तरीय"),
                cost=float(pitem.get("constructionCost", 0)),
                spent=float(pitem.get("expenditureAmount", 0)),
                progress_pct=int(pitem.get("physicalProgressPercent", 90)),
                responsible_agency=pitem.get("responsibleAgency", "पाँचपोखरी थाङपाल गाउँपालिका"),
                thematic_data=pitem.get("thematicData", {}),
                beneficiary_hhs=int(pitem.get("beneficiaryHouseholds", 0)),
                beneficiary_pop=int(pitem.get("beneficiaryPopulation", 0)),
                condition=pitem.get("condition", "good"),
            )
            db.add(rec)
            seen_prog_uids.add(uid)
            stats["pdf_inserted"] += 1

        print("\n=== Panchpokhari PDF + SuTRA Deduplicated Import Summary ===")
        print(f"Tenant ID            : {tenant_id}")
        print(f"Mode                 : {'APPLY (COMMITTED TO DB)' if apply else 'DRY-RUN (NO DB WRITES)'}")
        print(f"SuTRA Excel files    : {len(parsed_excels)}")
        for s in parsed_excels:
            print(f"  - {s['file']} | FY {s['fiscalYear']} | items={len(s['items'])} | alloc={s['grandTotal']['allocation']:,.2f} | spent={s['grandTotal']['spent']:,.2f}")
        print(f"PDF records loaded   : {len(pdf_records)}")
        print("--- Budgets Table ---")
        print(f"  Inserted new       : {stats['budgets_inserted']}")
        print(f"  Enriched existing  : {stats['budgets_enriched']}")
        print(f"  Skipped duplicates : {stats['budgets_skipped_dup']}")
        print("--- Progress Indicator Records Table (/app/progress-reports) ---")
        print(f"  PDF inserted       : {stats['pdf_inserted']} (skipped dup: {stats['pdf_skipped_dup']})")
        print(f"  SuTRA FY summaries : {stats['sutra_fin_inserted']} (skipped dup: {stats['sutra_fin_skipped_dup']})")
        print(f"  SuTRA Dev projects : {stats['sutra_prog_inserted']} (skipped dup: {stats['sutra_prog_skipped_dup']})")
        print(f"  Filtered overhead  : {stats['sutra_prog_filtered_admin_or_small']} (salary/allowance/small ops kept in Budgets only)")
        total_prog_to_add = stats["pdf_inserted"] + stats["sutra_fin_inserted"] + stats["sutra_prog_inserted"]
        print(f"  TOTAL NEW PROGRESS : {total_prog_to_add}")

        if apply:
            db.commit()
            print("\nSUCCESS: Database transaction committed cleanly.")
        else:
            db.rollback()
            print("\nDRY-RUN COMPLETE: Rolled back cleanly. Pass --apply to persist.")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def main() -> None:
    parser = argparse.ArgumentParser(description="Import Panchpokhari 4-year PDF and 7 SuTRA Excels without duplicates.")
    parser.add_argument("--tenant-id", default="panchpokhari", help="Target tenant ID (default: panchpokhari)")
    parser.add_argument("--excel-dir", default=PROJECT_ROOT, help="Directory containing 100602250444861990*.xlsx")
    parser.add_argument("--min-prog-alloc", type=float, default=500000.0, help="Min allocation (NPR) for non-capital 225xx/253xx/272xx items to promote to /app/progress-reports")
    parser.add_argument("--db-url", default=None, help="Optional SQLAlchemy database URL override")
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--dry-run", action="store_true", help="Simulate import without writing (default)")
    group.add_argument("--apply", action="store_true", help="Persist records to database")
    args = parser.parse_args()

    run_import(
        tenant_id=args.tenant_id,
        excel_dir=args.excel_dir,
        min_prog_alloc=args.min_prog_alloc,
        db_url=resolve_db_url(args.db_url),
        apply=bool(args.apply),
    )


if __name__ == "__main__":
    main()
