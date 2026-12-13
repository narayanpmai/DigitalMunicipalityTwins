"""Veterinary Hospital Management tables (Animals, OPD, EHR, Pharmacy Pricing, Bills)

Revision ID: 0003_veterinary_hospital
Revises: 0002_hospital_hims_config
Create Date: 2026-12-13 00:00:00

Uses idempotent ``IF NOT EXISTS`` DDL for all newly added tables so upgrades stay safe
alongside ORM metadata bootstrap.
"""

from typing import Sequence, Union

from alembic import op

revision: str = "0003_veterinary_hospital"
down_revision: Union[str, Sequence[str], None] = "0002_hospital_hims_config"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


TABLES = {
    "vet_hospital_animals": """
        CREATE TABLE IF NOT EXISTS vet_hospital_animals (
            tenant_id VARCHAR,
            id VARCHAR PRIMARY KEY,
            registration_no VARCHAR(64) NOT NULL,
            tag_number VARCHAR(64),
            animal_name VARCHAR(120),
            species VARCHAR(80) NOT NULL,
            breed VARCHAR(120),
            age_display VARCHAR(80),
            age_months INTEGER DEFAULT 0,
            gender VARCHAR(40),
            color_markings VARCHAR(120),
            weight_kg NUMERIC(8, 2) DEFAULT 0,
            owner_name VARCHAR(140) NOT NULL,
            owner_phone VARCHAR(30),
            owner_citizenship_no VARCHAR(64),
            owner_ward INTEGER DEFAULT 1,
            owner_tole VARCHAR(120),
            owner_address VARCHAR(255),
            notes TEXT,
            is_active BOOLEAN DEFAULT TRUE,
            "createdAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            "updatedAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            deleted_at TIMESTAMP WITHOUT TIME ZONE
        )
    """,
    "vet_hospital_opd_visits": """
        CREATE TABLE IF NOT EXISTS vet_hospital_opd_visits (
            tenant_id VARCHAR,
            id VARCHAR PRIMARY KEY,
            opd_no VARCHAR(64) NOT NULL,
            token_number INTEGER NOT NULL DEFAULT 1,
            visit_date DATE NOT NULL DEFAULT CURRENT_DATE,
            visit_date_bs VARCHAR(40),
            animal_id VARCHAR,
            owner_name VARCHAR(140) NOT NULL,
            owner_phone VARCHAR(30),
            owner_ward INTEGER DEFAULT 1,
            animal_species VARCHAR(80) NOT NULL,
            animal_breed VARCHAR(120),
            animal_name_or_tag VARCHAR(120),
            chief_complaint TEXT NOT NULL,
            temperature_c VARCHAR(20),
            pulse_bpm VARCHAR(20),
            respiration_rpm VARCHAR(20),
            weight_kg NUMERIC(8, 2) DEFAULT 0,
            assigned_vet VARCHAR(140),
            consultation_fee NUMERIC(10, 2) DEFAULT 0,
            priority VARCHAR(20) DEFAULT 'normal',
            status VARCHAR(30) DEFAULT 'waiting',
            "createdAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            "updatedAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            deleted_at TIMESTAMP WITHOUT TIME ZONE
        )
    """,
    "vet_hospital_ehr_records": """
        CREATE TABLE IF NOT EXISTS vet_hospital_ehr_records (
            tenant_id VARCHAR,
            id VARCHAR PRIMARY KEY,
            record_no VARCHAR(64) NOT NULL,
            animal_id VARCHAR NOT NULL,
            opd_visit_id VARCHAR,
            visit_date_bs VARCHAR(40),
            chief_complaints TEXT,
            clinical_findings TEXT,
            past_illness_history TEXT,
            diagnosis VARCHAR(255) NOT NULL,
            differential_diagnosis VARCHAR(255),
            treatment_given TEXT NOT NULL,
            lab_tests_ordered TEXT,
            lab_results TEXT,
            prescriptions_json JSONB,
            vaccination_note TEXT,
            follow_up_date_bs VARCHAR(40),
            attending_vet VARCHAR(140),
            outcome VARCHAR(40) DEFAULT 'under_treatment',
            "createdAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            "updatedAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            deleted_at TIMESTAMP WITHOUT TIME ZONE
        )
    """,
    "vet_hospital_pharmacy_pricing": """
        CREATE TABLE IF NOT EXISTS vet_hospital_pharmacy_pricing (
            tenant_id VARCHAR,
            id VARCHAR PRIMARY KEY,
            medicine_id VARCHAR NOT NULL,
            unit_price_npr NUMERIC(10, 2) DEFAULT 0,
            tax_percent NUMERIC(5, 2) DEFAULT 0,
            reorder_level INTEGER DEFAULT 10,
            manufacturer VARCHAR(140),
            category VARCHAR(80) DEFAULT 'essential',
            is_free_municipal BOOLEAN DEFAULT FALSE,
            "updatedAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now()
        )
    """,
    "vet_hospital_bills": """
        CREATE TABLE IF NOT EXISTS vet_hospital_bills (
            tenant_id VARCHAR,
            id VARCHAR PRIMARY KEY,
            bill_no VARCHAR(64) NOT NULL,
            animal_id VARCHAR,
            opd_visit_id VARCHAR,
            owner_name VARCHAR(140) NOT NULL,
            owner_phone VARCHAR(30),
            owner_ward INTEGER DEFAULT 1,
            bill_date_bs VARCHAR(40),
            consultation_fee NUMERIC(10, 2) DEFAULT 0,
            lab_fee NUMERIC(10, 2) DEFAULT 0,
            procedure_fee NUMERIC(10, 2) DEFAULT 0,
            medicine_subtotal NUMERIC(10, 2) DEFAULT 0,
            discount_amount NUMERIC(10, 2) DEFAULT 0,
            total_amount NUMERIC(12, 2) DEFAULT 0,
            payment_method VARCHAR(40) DEFAULT 'cash',
            payment_status VARCHAR(30) DEFAULT 'paid',
            items_json JSONB,
            cashier_name VARCHAR(140),
            remarks TEXT,
            "createdAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            "updatedAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            deleted_at TIMESTAMP WITHOUT TIME ZONE
        )
    """,
}

INDEXES = (
    "CREATE INDEX IF NOT EXISTS ix_vet_hospital_animals_tenant_id ON vet_hospital_animals (tenant_id)",
    "CREATE INDEX IF NOT EXISTS ix_vet_hospital_opd_visits_tenant_id ON vet_hospital_opd_visits (tenant_id)",
    "CREATE INDEX IF NOT EXISTS ix_vet_hospital_opd_visits_animal_id ON vet_hospital_opd_visits (animal_id)",
    "CREATE INDEX IF NOT EXISTS ix_vet_hospital_ehr_records_tenant_id ON vet_hospital_ehr_records (tenant_id)",
    "CREATE INDEX IF NOT EXISTS ix_vet_hospital_ehr_records_animal_id ON vet_hospital_ehr_records (animal_id)",
    "CREATE INDEX IF NOT EXISTS ix_vet_hospital_pharmacy_pricing_tenant_id ON vet_hospital_pharmacy_pricing (tenant_id)",
    "CREATE INDEX IF NOT EXISTS ix_vet_hospital_pharmacy_pricing_medicine_id ON vet_hospital_pharmacy_pricing (medicine_id)",
    "CREATE INDEX IF NOT EXISTS ix_vet_hospital_bills_tenant_id ON vet_hospital_bills (tenant_id)",
    "CREATE INDEX IF NOT EXISTS ix_vet_hospital_bills_animal_id ON vet_hospital_bills (animal_id)",
)


def upgrade() -> None:
    for ddl in TABLES.values():
        op.execute(ddl)
    for ddl in INDEXES:
        op.execute(ddl)


def downgrade() -> None:
    for table in reversed(list(TABLES.keys())):
        op.execute(f"DROP TABLE IF EXISTS {table}")
