"""Idempotent sync script importing all 3 Panchpokhari Kobo Excel surveys
(households + 18,473 individual family members), computing Google Plus Codes,
and standardizing official Matrix House Numbers (P03-D35-M388-Wxx-Hxxxx).
"""
import os
import sys

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO_ROOT = os.path.dirname(BASE_DIR)
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from dotenv import load_dotenv
load_dotenv(os.path.join(BASE_DIR, ".env"))

from core.database import SessionLocal
from models.demographics import Household
from utils.household_sync import import_kobo_excel_source, standardize_household_codes

PANCHPOKHARI_TENANT_IDS = (
    "panchpokhari",
    "f07c2bcc-81ad-4e27-aeff-1a65f04e9f06",
)
CANONICAL_TENANT_ID = "f07c2bcc-81ad-4e27-aeff-1a65f04e9f06"

EXCEL_FILES = [
    os.path.join(REPO_ROOT, "Household_Survey_-_Panchpokhari_-_latest_version_-_labels_-_2023-08-16-04-55-03 (1).xlsx"),
    os.path.join(REPO_ROOT, "Latest_Panchpokhari_Landslide_Early_Warning_System_Baseline_Survey_Ward_tR1URb7 (1).xlsx"),
    os.path.join(REPO_ROOT, "Integrated_Digital_Household_Baseline_Survey-2081082_-_all_versions_-_Nepali_2_-_2026-07-07-05-18-26.xlsx"),
]


def main():
    db = SessionLocal()
    try:
        existing = db.query(Household).filter(
            (Household.tenant_id.in_(PANCHPOKHARI_TENANT_IDS)) | (Household.tenant_id.is_(None))
        ).all()
        print(f"Loaded {len(existing)} existing households for Panchpokhari.")

        for path in EXCEL_FILES:
            if not os.path.exists(path):
                print(f"SKIP missing file: {path}")
                continue
            print(f"Importing: {os.path.basename(path)} ...")
            res = import_kobo_excel_source(db, path, CANONICAL_TENANT_ID, existing_households=existing)
            print(f"  Result: {res}")

        all_hh = db.query(Household).filter(
            (Household.tenant_id.in_(PANCHPOKHARI_TENANT_IDS)) | (Household.tenant_id.is_(None))
        ).all()
        std_res = standardize_household_codes(db, all_hh, CANONICAL_TENANT_ID, force_all=True)
        print(f"Standardized Matrix Codes & Plus Codes: {std_res}")

        # Print verification summary
        with_members = sum(1 for h in all_hh if isinstance(h.family_members, list) and len(h.family_members) > 0)
        total_members = sum(len(h.family_members) for h in all_hh if isinstance(h.family_members, list))
        total_seniors = sum(int((h.meta_data or {}).get("seniorCitizenCount") or 0) for h in all_hh)
        total_disab = sum(int(h.disability_count or 0) for h in all_hh)
        total_ss = sum(int(h.social_security_count or 0) for h in all_hh)
        print(
            f"FINAL_SUMMARY: households={len(all_hh)}, with_members={with_members}, "
            f"total_members={total_members}, seniors={total_seniors}, disability={total_disab}, social_security={total_ss}"
        )
    finally:
        db.close()


if __name__ == "__main__":
    main()
