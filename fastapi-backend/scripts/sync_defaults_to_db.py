"""
Idempotent PostgreSQL backfill/migration of initial municipality defaults.

Loads seed definitions from data/legacy_seed_defaults.json and populates ONLY
missing rows/keys in Postgres without overwriting any administrator customizations.
Safe to re-run repeatedly under standard application DB privileges (DML only).
"""

import json
import os
import sys
import uuid
from typing import Any, Dict

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from core.database import SessionLocal
from core.nepal_master import lookup_nepal_master
from models.land_classification import LandClassification
from models.municipality import MunicipalityProfile, SectorProfile
from models.setting import SystemSetting
from models.social_inclusion import SocialInclusionRecord
from models.tenant import Tenant
from models.tourism import Destination, Hotel, LocalProduct, Reservation, TourPackage, TouristLog


SEED_PATH = os.path.join(BACKEND_DIR, "data", "legacy_seed_defaults.json")


def _upsert_missing_setting(db, seen_keys: set, tenant_id, key: str, value: str, counts: Dict[str, int]) -> None:
    if value is None or (tenant_id, key) in seen_keys:
        return
    seen_keys.add((tenant_id, key))
    db.add(SystemSetting(id=str(uuid.uuid4()), tenant_id=tenant_id, key=key, value=str(value)))
    counts["settings_inserted"] += 1


def sync_all_defaults() -> Dict[str, int]:
    if not os.path.exists(SEED_PATH):
        raise FileNotFoundError(f"Seed file missing: {SEED_PATH}")

    with open(SEED_PATH, "r", encoding="utf-8") as f:
        seed: Dict[str, Any] = json.load(f)

    counts = {
        "aliases_inserted": 0,
        "settings_inserted": 0,
        "profiles_updated": 0,
        "sectors_inserted": 0,
        "tourism_inserted": 0,
        "social_inclusion_inserted": 0,
        "land_zones_inserted": 0,
    }

    db = SessionLocal()
    try:
        seen_keys = {(s.tenant_id, s.key) for s in db.query(SystemSetting.tenant_id, SystemSetting.key).all()}

        # 1. Global defaults under tenant_id=None
        for k, v in (seed.get("global_setting_defaults") or {}).items():
            _upsert_missing_setting(db, seen_keys, None, k, v, counts)

        # 2. Tenant aliases in system_settings (key='tenant_aliases')
        tenants = db.query(Tenant).all()
        alias_map: Dict[str, list] = seed.get("tenant_aliases") or {}
        for t in tenants:
            sub = str(t.subdomain).lower()
            merged_aliases = list(dict.fromkeys([sub, str(t.id), *(alias_map.get(sub) or [])]))
            if (sub, "tenant_aliases") not in seen_keys:
                seen_keys.add((sub, "tenant_aliases"))
                db.add(
                    SystemSetting(
                        id=str(uuid.uuid4()),
                        tenant_id=sub,
                        key="tenant_aliases",
                        value=json.dumps(merged_aliases, ensure_ascii=False),
                    )
                )
                counts["aliases_inserted"] += 1

        # 3. Per-tenant initial system_settings (only missing keys, never overwrite existing)
        setting_defaults: Dict[str, Dict[str, str]] = seed.get("setting_defaults") or {}
        for sub, kv in setting_defaults.items():
            target_sub = sub
            # Normalize legacy alias keys onto canonical tenant subdomain if present
            if sub == "gaushalamun":
                target_sub = "gaushala"
            elif sub == "ramechhapmun":
                target_sub = "ramechhap"
            for k, v in kv.items():
                _upsert_missing_setting(db, seen_keys, target_sub, k, v, counts)

        # Fill basic settings from Tenant + MunicipalityProfile + nepal_master for any remaining tenants
        for t in tenants:
            sub = str(t.subdomain).lower()
            prof = db.query(MunicipalityProfile).filter(
                MunicipalityProfile.tenant_id.in_([sub, str(t.id)])
            ).first()
            master = lookup_nepal_master(t.name_np or sub, prof.district if prof else "")
            palika_np = (prof.name_np if prof else None) or t.name_np
            is_mun = "नगरपालिका" in palika_np and "गाउँपालिका" not in palika_np
            fallback_kv = {
                "palika_name": palika_np,
                "palika_name_en": (prof.name_en if prof else None) or t.name_en,
                "office_title": "नगर कार्यपालिकाको कार्यालय" if is_mun else "गाउँकार्यपालिकाको कार्यालय",
                "province": (prof.province if prof and prof.province else None) or (master.get("province") if master else ""),
                "district": (prof.district if prof and prof.district else None) or (master.get("district") if master else ""),
                "headquarters": (prof.headquarters if prof and prof.headquarters else None) or palika_np,
                "total_wards": str((prof.ward_count if prof and prof.ward_count else None) or (master.get("wardCount") if master else 0) or 7),
                "logo_url": t.logo_url or "/emblem-of-nepal.png",
            }
            for k, v in fallback_kv.items():
                if v:
                    _upsert_missing_setting(db, seen_keys, sub, k, v, counts)

        # 4. Backfill missing municipality_profile fields for Panchpokhari + center coordinates for all profiles
        pp_defaults = seed.get("panchpokhari_profile_defaults") or {}
        pp_prof = db.query(MunicipalityProfile).filter(MunicipalityProfile.tenant_id == "panchpokhari").first()
        if pp_prof:
            changed = False
            if not pp_prof.boundaries:
                pp_prof.boundaries = pp_defaults.get("boundaries")
                changed = True
            if not pp_prof.cultural_identity:
                pp_prof.cultural_identity = pp_defaults.get("cultural_identity")
                changed = True
            if not pp_prof.good_practices:
                pp_prof.good_practices = pp_defaults.get("good_practices")
                changed = True
            cur_demo = dict(pp_prof.demographics or {})
            for dk, dv in (pp_defaults.get("demographics") or {}).items():
                if dk not in cur_demo or cur_demo[dk] is None:
                    cur_demo[dk] = dv
                    changed = True
            if changed:
                pp_prof.demographics = cur_demo
                db.add(pp_prof)
                counts["profiles_updated"] += 1

        known_coords = {
            "panchpokhari": (27.9736, 85.6425),
            "ramechhap": (27.3256, 86.0875),
            "gaushala": (26.9667, 85.8333),
            "khadadevi": (27.5458, 85.9872),
            "benighatrorang": (27.8182, 84.7645),
        }
        for prof in db.query(MunicipalityProfile).all():
            tid_low = (prof.tenant_id or "").lower()
            master = lookup_nepal_master(prof.name_en or prof.name_np or tid_low, prof.district or "")
            lat_val = known_coords.get(tid_low, (None, None))[0] or (master.get("centerLat") if master else None)
            lon_val = known_coords.get(tid_low, (None, None))[1] or (master.get("centerLon") if master else None)
            cur_demo = dict(prof.demographics or {})
            updated = False
            if lat_val and "centerLat" not in cur_demo:
                cur_demo["centerLat"] = lat_val
                updated = True
            if lon_val and "centerLon" not in cur_demo:
                cur_demo["centerLon"] = lon_val
                updated = True
            if updated:
                prof.demographics = cur_demo
                db.add(prof)
                counts["profiles_updated"] += 1

        # 5. Seed initial SectorProfile rows for Panchpokhari if empty
        if db.query(SectorProfile).filter(SectorProfile.tenant_id == "panchpokhari").count() == 0:
            for s in (pp_defaults.get("sectors") or []):
                db.add(
                    SectorProfile(
                        id=str(uuid.uuid4()),
                        tenant_id="panchpokhari",
                        sector_name=s["sector_name"],
                        description=s.get("description"),
                        stats=s.get("stats"),
                        highlights=s.get("highlights"),
                    )
                )
                counts["sectors_inserted"] += 1

        # 6. Seed Panchpokhari Tourism tables if empty
        tourism = seed.get("tourism") or {}
        if db.query(Destination).filter(Destination.tenant_id == "panchpokhari").count() == 0:
            for d in tourism.get("destinations") or []:
                db.add(
                    Destination(
                        id=d["id"],
                        tenant_id="panchpokhari",
                        name=d["name"],
                        name_en=d.get("nameEn"),
                        ward_no=d.get("wardNo"),
                        altitude_meters=d.get("altitudeMeters"),
                        category=d.get("category"),
                        description=d.get("description"),
                        best_season=d.get("bestSeason"),
                        trek_duration=d.get("trekDuration"),
                        highlights=d.get("highlights"),
                        image_url=d.get("imageUrl"),
                        lat=d.get("lat"),
                        lng=d.get("lng"),
                    )
                )
                counts["tourism_inserted"] += 1

        if db.query(Hotel).filter(Hotel.tenant_id == "panchpokhari").count() == 0:
            for h in tourism.get("hotels") or []:
                db.add(
                    Hotel(
                        id=h["id"],
                        tenant_id="panchpokhari",
                        name=h["name"],
                        type=h.get("type", "homestay"),
                        homestay_type=h.get("homestayType"),
                        classification=h.get("classification"),
                        ward_no=h.get("wardNo"),
                        owner_name=h.get("ownerName"),
                        proprietor_name=h.get("proprietorName") or h.get("ownerName"),
                        contact_number=h.get("contactNumber"),
                        phone=h.get("phone") or h.get("contactNumber"),
                        palika_reg_no=h.get("palikaRegNo"),
                        total_rooms=h.get("totalRooms", 5),
                        bed_capacity=h.get("bedCapacity", 10),
                        capacity=h.get("capacity") or h.get("bedCapacity", 10),
                        price_per_night=h.get("pricePerNight"),
                        amenities=h.get("amenities"),
                        status=h.get("status", "active"),
                        image_url=h.get("imageUrl"),
                    )
                )
                counts["tourism_inserted"] += 1

        if db.query(TouristLog).filter(TouristLog.tenant_id == "panchpokhari").count() == 0:
            for lg in tourism.get("tourist_logs") or []:
                db.add(
                    TouristLog(
                        id=lg["id"],
                        tenant_id="panchpokhari",
                        tourist_name=lg["touristName"],
                        country=lg.get("country", "Nepal"),
                        gender=lg.get("gender"),
                        age_group=lg.get("ageGroup"),
                        purpose=lg.get("purpose", "Trekking"),
                        entry_date=lg.get("entryDate"),
                        exit_date=lg.get("exitDate"),
                        destination=lg.get("destination"),
                        permit_number=lg.get("permitNumber"),
                        guide_name=lg.get("guideName"),
                        guide_license_no=lg.get("guideLicenseNo"),
                        guide_phone=lg.get("guidePhone"),
                        emergency_contact=lg.get("emergencyContact"),
                        entry_fee_npr=float(lg.get("entryFeeNpr") or 100.0),
                        entry_fee_status=lg.get("entryFeeStatus", "paid"),
                    )
                )
                counts["tourism_inserted"] += 1

        if db.query(TourPackage).filter(TourPackage.tenant_id == "panchpokhari").count() == 0:
            for pk in tourism.get("packages") or []:
                db.add(
                    TourPackage(
                        id=pk["id"],
                        tenant_id="panchpokhari",
                        title=pk["title"],
                        title_en=pk.get("titleEn"),
                        duration_days=pk.get("durationDays", 3),
                        cost_per_person=pk.get("costPerPerson"),
                        difficulty=pk.get("difficulty", "मध्यम"),
                        destinations=pk.get("destinations"),
                        inclusions=pk.get("inclusions"),
                        guide_available=pk.get("guideAvailable", True),
                        image_url=pk.get("imageUrl"),
                        description=pk.get("description"),
                        is_active=pk.get("isActive", True),
                    )
                )
                counts["tourism_inserted"] += 1

        if db.query(LocalProduct).filter(LocalProduct.tenant_id == "panchpokhari").count() == 0:
            for pr in tourism.get("local_products") or []:
                db.add(
                    LocalProduct(
                        id=pr["id"],
                        tenant_id="panchpokhari",
                        name=pr["name"],
                        name_en=pr.get("nameEn"),
                        category=pr.get("category", "हस्तकला"),
                        price=pr.get("price"),
                        vendor_name=pr.get("vendorName", "स्थानीय उद्यमी"),
                        ward_no=pr.get("wardNo"),
                        contact_number=pr.get("contactNumber"),
                        in_stock=pr.get("inStock", True),
                        image_url=pr.get("imageUrl"),
                        description=pr.get("description"),
                    )
                )
                counts["tourism_inserted"] += 1

        if db.query(Reservation).filter(Reservation.tenant_id == "panchpokhari").count() == 0:
            for rv in tourism.get("reservations") or []:
                db.add(
                    Reservation(
                        id=rv["id"],
                        tenant_id="panchpokhari",
                        guest_name=rv["guestName"],
                        phone=rv.get("phone", ""),
                        email=rv.get("email"),
                        booking_type=rv.get("bookingType", "hotel"),
                        reference_id=rv.get("referenceId", "ht-01"),
                        check_in_date=rv.get("checkInDate"),
                        pax=int(rv.get("pax") or 1),
                        total_amount=rv.get("totalAmount"),
                        status=rv.get("status", "pending"),
                        special_requests=rv.get("specialRequests"),
                    )
                )
                counts["tourism_inserted"] += 1

        # 7. Seed Panchpokhari Social Inclusion records if empty
        if db.query(SocialInclusionRecord).filter(SocialInclusionRecord.tenant_id == "panchpokhari").count() == 0:
            for si in seed.get("social_inclusion") or []:
                db.add(
                    SocialInclusionRecord(
                        id=si["id"],
                        tenant_id="panchpokhari",
                        category=si.get("category", "women_children"),
                        ward_number=int(si.get("wardNumber") or si.get("ward_number") or 1),
                        fiscal_year=str(si.get("fiscalYear") or si.get("fiscal_year") or "२०८१/०८२"),
                        title=si.get("title", ""),
                        service_type=si.get("serviceType") or si.get("service_type"),
                        sub_category=si.get("subCategory") or si.get("sub_category"),
                        beneficiaries_count=int(si.get("beneficiariesCount") or si.get("beneficiaries_count") or 0),
                        female_beneficiaries=int(si.get("femaleBeneficiaries") or si.get("female_beneficiaries") or 0),
                        male_beneficiaries=int(si.get("maleBeneficiaries") or si.get("male_beneficiaries") or 0),
                        disability_card_type=si.get("disabilityCardType") or si.get("disability_card_type"),
                        target_group=si.get("targetGroup") or si.get("target_group"),
                        budget_allocated=float(si.get("budgetAllocated") or si.get("budget_allocated") or 0.0),
                        budget_spent=float(si.get("budgetSpent") or si.get("budget_spent") or 0.0),
                        coordinator_name=si.get("coordinatorName") or si.get("coordinator_name"),
                        coordinator_phone=si.get("coordinatorPhone") or si.get("coordinator_phone"),
                        location=si.get("location"),
                        address=si.get("address"),
                        latitude=si.get("latitude"),
                        longitude=si.get("longitude"),
                        status=si.get("status", "regular"),
                        remarks=si.get("remarks"),
                        details=si.get("details"),
                    )
                )
                counts["social_inclusion_inserted"] += 1

        # 8. Seed Ramechhap land classification zone summary into DB if empty
        if db.query(LandClassification).filter(LandClassification.tenant_id == "ramechhap").count() == 0:
            for z in seed.get("ramechhap_land_zones") or []:
                db.add(
                    LandClassification(
                        id=f"rm-zone-{z['zone_code'].lower()}",
                        tenant_id="ramechhap",
                        ward_no=0,
                        zone_code=z["zone_code"],
                        zone_name_np=z["zone_name_np"],
                        zone_name_en=z["zone_name_en"],
                        color=z["color"],
                        area_sqm=float(z["total_area_sqm"]),
                        area_hectare=float(z["total_area_ha"]),
                        remarks=f"polygon_count:{z['polygon_count']}",
                        rules_np=z.get("rules_np"),
                        geojson_geometry={"type": "GeometryCollection", "geometries": []},
                    )
                )
                counts["land_zones_inserted"] += 1

        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

    return counts


if __name__ == "__main__":
    res = sync_all_defaults()
    print("SYNC_DEFAULTS_RESULT:", json.dumps(res, ensure_ascii=False))
