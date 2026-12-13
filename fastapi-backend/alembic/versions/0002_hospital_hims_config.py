"""Hospital HIMS configuration, blood stock and immunization schedule

Revision ID: 0002_hospital_hims_config
Revises: 0001_baseline
Create Date: 2026-12-12 00:00:00

Adds PostgreSQL-backed master data that previously lived in static TypeScript
fallbacks / browser localStorage, plus blood bank and EPI schedule tables.

The app bootstrap (`core.db_init`) may create these tables from ORM metadata
before Alembic runs in some deployments, so idempotent ``IF NOT EXISTS`` DDL is
used to keep online upgrades safe.
"""

from typing import Sequence, Union

from alembic import op

revision: str = "0002_hospital_hims_config"
down_revision: Union[str, Sequence[str], None] = "0001_baseline"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


TABLES = {
    "health_departments": """
        CREATE TABLE IF NOT EXISTS health_departments (
            tenant_id VARCHAR,
            id VARCHAR PRIMARY KEY,
            name VARCHAR NOT NULL,
            room_no VARCHAR,
            fee NUMERIC DEFAULT 0,
            in_charge_name VARCHAR,
            description TEXT,
            is_active BOOLEAN DEFAULT TRUE,
            order_no INTEGER DEFAULT 0,
            "createdAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            "updatedAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            deleted_at TIMESTAMP WITHOUT TIME ZONE
        )
    """,
    "health_service_fees": """
        CREATE TABLE IF NOT EXISTS health_service_fees (
            tenant_id VARCHAR,
            id VARCHAR PRIMARY KEY,
            service_name VARCHAR NOT NULL,
            service_code VARCHAR,
            service_type VARCHAR DEFAULT 'consultation',
            amount NUMERIC DEFAULT 0,
            is_insurance_covered BOOLEAN DEFAULT FALSE,
            is_active BOOLEAN DEFAULT TRUE,
            order_no INTEGER DEFAULT 0,
            "createdAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            "updatedAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            deleted_at TIMESTAMP WITHOUT TIME ZONE
        )
    """,
    "health_wards": """
        CREATE TABLE IF NOT EXISTS health_wards (
            tenant_id VARCHAR,
            id VARCHAR PRIMARY KEY,
            ward_name VARCHAR NOT NULL,
            ward_type VARCHAR,
            bed_prefix VARCHAR DEFAULT 'Bed-',
            total_beds INTEGER DEFAULT 0,
            rate_per_day NUMERIC DEFAULT 0,
            is_active BOOLEAN DEFAULT TRUE,
            order_no INTEGER DEFAULT 0,
            "createdAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            "updatedAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            deleted_at TIMESTAMP WITHOUT TIME ZONE
        )
    """,
    "health_ward_beds": """
        CREATE TABLE IF NOT EXISTS health_ward_beds (
            tenant_id VARCHAR,
            id VARCHAR PRIMARY KEY,
            ward_id VARCHAR,
            bed_number VARCHAR NOT NULL,
            bed_type VARCHAR,
            status VARCHAR DEFAULT 'available',
            daily_rate NUMERIC DEFAULT 0,
            notes TEXT,
            "createdAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            "updatedAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            deleted_at TIMESTAMP WITHOUT TIME ZONE
        )
    """,
    "health_medicine_categories": """
        CREATE TABLE IF NOT EXISTS health_medicine_categories (
            tenant_id VARCHAR,
            id VARCHAR PRIMARY KEY,
            name VARCHAR NOT NULL,
            name_nepali VARCHAR NOT NULL,
            description TEXT,
            is_active BOOLEAN DEFAULT TRUE,
            order_no INTEGER DEFAULT 0,
            "createdAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            "updatedAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            deleted_at TIMESTAMP WITHOUT TIME ZONE
        )
    """,
    "health_medicine_units": """
        CREATE TABLE IF NOT EXISTS health_medicine_units (
            tenant_id VARCHAR,
            id VARCHAR PRIMARY KEY,
            name VARCHAR NOT NULL,
            name_nepali VARCHAR NOT NULL,
            description TEXT,
            is_active BOOLEAN DEFAULT TRUE,
            order_no INTEGER DEFAULT 0,
            "createdAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            "updatedAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            deleted_at TIMESTAMP WITHOUT TIME ZONE
        )
    """,
    "health_blood_stock": """
        CREATE TABLE IF NOT EXISTS health_blood_stock (
            tenant_id VARCHAR,
            id VARCHAR PRIMARY KEY,
            blood_group VARCHAR NOT NULL,
            component VARCHAR DEFAULT 'whole_blood',
            units_available INTEGER DEFAULT 0,
            units_reserved INTEGER DEFAULT 0,
            expiry_date VARCHAR,
            health_facility_name VARCHAR,
            ward_number INTEGER DEFAULT 0,
            status VARCHAR DEFAULT 'sufficient',
            notes TEXT,
            "createdAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            "updatedAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            deleted_at TIMESTAMP WITHOUT TIME ZONE
        )
    """,
    "health_immunization_schedule": """
        CREATE TABLE IF NOT EXISTS health_immunization_schedule (
            tenant_id VARCHAR,
            id VARCHAR PRIMARY KEY,
            vaccine_name VARCHAR NOT NULL,
            vaccine_code VARCHAR,
            target_group VARCHAR,
            scheduled_day VARCHAR,
            location VARCHAR,
            ward_number INTEGER DEFAULT 0,
            due_age_months INTEGER,
            dose_number INTEGER,
            schedule_type VARCHAR DEFAULT 'routine',
            description TEXT,
            is_active BOOLEAN DEFAULT TRUE,
            order_no INTEGER DEFAULT 0,
            "createdAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            "updatedAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            deleted_at TIMESTAMP WITHOUT TIME ZONE
        )
    """,
}

INDEXES = (
    "CREATE INDEX IF NOT EXISTS ix_health_departments_tenant_id ON health_departments (tenant_id)",
    "CREATE INDEX IF NOT EXISTS ix_health_service_fees_tenant_id ON health_service_fees (tenant_id)",
    "CREATE INDEX IF NOT EXISTS ix_health_wards_tenant_id ON health_wards (tenant_id)",
    "CREATE INDEX IF NOT EXISTS ix_health_ward_beds_tenant_id ON health_ward_beds (tenant_id)",
    "CREATE INDEX IF NOT EXISTS ix_health_ward_beds_ward_id ON health_ward_beds (ward_id)",
    "CREATE INDEX IF NOT EXISTS ix_health_medicine_categories_tenant_id ON health_medicine_categories (tenant_id)",
    "CREATE INDEX IF NOT EXISTS ix_health_medicine_units_tenant_id ON health_medicine_units (tenant_id)",
    "CREATE INDEX IF NOT EXISTS ix_health_blood_stock_tenant_id ON health_blood_stock (tenant_id)",
    "CREATE INDEX IF NOT EXISTS ix_health_immunization_schedule_tenant_id ON health_immunization_schedule (tenant_id)",
)


def upgrade() -> None:
    for ddl in TABLES.values():
        op.execute(ddl)
    for ddl in INDEXES:
        op.execute(ddl)


def downgrade() -> None:
    for table in reversed(list(TABLES.keys())):
        op.execute(f"DROP TABLE IF EXISTS {table}")
