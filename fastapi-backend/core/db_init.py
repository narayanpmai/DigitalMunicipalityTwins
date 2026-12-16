import pkgutil
import importlib
import logging
from sqlalchemy import inspect, text
from core.database import Base, engine
import models

logger = logging.getLogger("uvicorn.error")

def init_and_sync_db():
    """
    Dynamically loads all model modules, ensures all tables exist,
    and automatically synchronizes any missing columns on existing tables.
    """
    # 1. Discover and load all model files
    for _, module_name, _ in pkgutil.iter_modules(models.__path__):
        try:
            importlib.import_module(f"models.{module_name}")
        except Exception as e:
            logger.warning(f"Could not load models.{module_name}: {e}")

    # 2. Create any missing tables
    try:
        Base.metadata.create_all(bind=engine)
    except Exception as e:
        logger.error(f"Base.metadata.create_all failed: {e}")

    # 3. Add any missing columns on existing tables
    try:
        inspector = inspect(engine)
        existing_tables = set(inspector.get_table_names())
        with engine.begin() as conn:
            for table_name, table in Base.metadata.tables.items():
                if table_name in existing_tables:
                    existing_cols = {col['name'] for col in inspector.get_columns(table_name)}
                    for col in table.columns:
                        if col.name not in existing_cols:
                            col_type = col.type.compile(dialect=engine.dialect)
                            stmt = f'ALTER TABLE "{table_name}" ADD COLUMN IF NOT EXISTS "{col.name}" {col_type};'
                            try:
                                conn.execute(text(stmt))
                                logger.info(f"Auto-added missing column: {table_name}.{col.name}")
                            except Exception as col_err:
                                logger.warning(f"Could not auto-add column {table_name}.{col.name}: {col_err}")
    except Exception as e:
        logger.warning(f"Schema sync encountered error: {e}")

    # 4. Idempotent multi-tenant data backfill (DML only — safe under standard app DB user)
    try:
        with engine.begin() as conn:
            conn.execute(text("UPDATE emergency_broadcasts SET tenant_id = 'panchpokhari' WHERE tenant_id IS NULL"))
            conn.execute(text("UPDATE system_settings SET value = '९७४९३२६६०६' WHERE key = 'phone' AND value IN ('०११-६९०१२३', '011-690123')"))
            conn.execute(text("DELETE FROM system_settings WHERE key = 'fax' AND value IN ('०११-६९०१२४', '011-690124')"))
    except Exception as mig_err:
        logger.warning(f"Multi-tenant backfill skipped/warn: {mig_err}")

    # 5. Align legacy Panchpokhari seeded profile & ward counts with official NSO Census 2021 (२०७८)
    try:
        from sqlalchemy.orm import sessionmaker
        from models.municipality import MunicipalityProfile
        from models.ward import Ward

        _Session = sessionmaker(autocommit=False, autoflush=False, bind=engine)
        with _Session() as db:
            p_keys = ["panchpokhari", "f07c2bcc-81ad-4e27-aeff-1a65f04e9f06"]
            profiles = (
                db.query(MunicipalityProfile)
                .filter((MunicipalityProfile.tenant_id.in_(p_keys)) | (MunicipalityProfile.tenant_id.is_(None)))
                .all()
            )
            for prof in profiles:
                demo = dict(prof.demographics) if isinstance(prof.demographics, dict) else {}
                if (
                    prof.total_population == 20540
                    or prof.total_households == 5805
                    or demo.get("totalPopulation") == 20540
                    or demo.get("households") == 5805
                ):
                    prof.total_population = 20997
                    prof.total_households = 5914
                    demo.update({
                        "totalPopulation": 20997,
                        "male": 10614,
                        "female": 10383,
                        "households": 5914,
                        "averageFamilySize": 3.55,
                        "sexRatio": 102.22,
                        "density": 112.1,
                        "literacyRate": 57.7,
                        "maleLiteracyRate": 63.1,
                        "femaleLiteracyRate": 52.1,
                        "toiletPct": 99.4,
                        "disabilityRatePct": 2.4,
                    })
                    prof.demographics = demo
                    db.add(prof)

            nso_wards = {
                1: (2092, 1063, 1029, 589),
                2: (1696, 904, 792, 478),
                3: (3003, 1561, 1442, 846),
                4: (2687, 1372, 1315, 757),
                5: (2288, 1162, 1126, 644),
                6: (3236, 1622, 1614, 911),
                7: (3640, 1795, 1845, 1025),
                8: (2355, 1135, 1220, 664),
            }
            wards = (
                db.query(Ward)
                .filter((Ward.tenant_id.in_(p_keys)) | (Ward.tenant_id.is_(None)))
                .all()
            )
            if wards:
                pop_sum = sum(int(w.total_population or w.population or 0) for w in wards)
                hh_sum = sum(int(w.households or 0) for w in wards)
                if pop_sum in (0, 20540, 22000, 22415) or hh_sum in (0, 5805, 5295, 5230):
                    for w in wards:
                        stats = nso_wards.get(int(w.ward_number or 0))
                        if stats:
                            w.population = stats[0]
                            w.total_population = stats[0]
                            w.male_population = stats[1]
                            w.female_population = stats[2]
                            w.households = stats[3]
                            db.add(w)
            db.commit()
    except Exception as census_err:
        logger.warning(f"Census 2021 backfill skipped/warn: {census_err}")
