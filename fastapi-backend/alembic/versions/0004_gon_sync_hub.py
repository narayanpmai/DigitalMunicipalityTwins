"""Government of Nepal (GoN) Data Sync Hub tables (Connectors & Sync Audit Logs)

Revision ID: 0004_gon_sync_hub
Revises: 0003_veterinary_hospital
Create Date: 2026-12-13 12:00:00

Uses idempotent ``IF NOT EXISTS`` DDL for all newly added tables.
"""

from typing import Sequence, Union
from alembic import op

revision: str = "0004_gon_sync_hub"
down_revision: Union[str, Sequence[str], None] = "0003_veterinary_hospital"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

TABLES = {
    "gon_connector_configs": """
        CREATE TABLE IF NOT EXISTS gon_connector_configs (
            id VARCHAR PRIMARY KEY,
            tenant_id VARCHAR NOT NULL,
            system_code VARCHAR(40) NOT NULL,
            system_name_np VARCHAR(160) NOT NULL,
            system_name_en VARCHAR(160) NOT NULL,
            sync_mode VARCHAR(30) DEFAULT 'dual',
            api_base_url VARCHAR(255),
            org_unit_or_palika_code VARCHAR(120),
            auth_type VARCHAR(30) DEFAULT 'none',
            auth_username VARCHAR(120),
            secret_token_encrypted TEXT,
            field_mappings JSONB DEFAULT '{}'::jsonb,
            is_enabled BOOLEAN DEFAULT TRUE,
            last_synced_at TIMESTAMP WITHOUT TIME ZONE,
            last_sync_status VARCHAR(40),
            last_sync_message TEXT,
            "createdAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            "updatedAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now()
        )
    """,
    "gon_sync_logs": """
        CREATE TABLE IF NOT EXISTS gon_sync_logs (
            id VARCHAR PRIMARY KEY,
            tenant_id VARCHAR NOT NULL,
            system_code VARCHAR(40) NOT NULL,
            direction VARCHAR(30) DEFAULT 'import',
            channel VARCHAR(20) DEFAULT 'excel',
            fiscal_year VARCHAR(40),
            file_name VARCHAR(255),
            total_rows INTEGER DEFAULT 0,
            inserted_count INTEGER DEFAULT 0,
            updated_count INTEGER DEFAULT 0,
            skipped_count INTEGER DEFAULT 0,
            error_count INTEGER DEFAULT 0,
            status VARCHAR(30) DEFAULT 'success',
            summary_message TEXT,
            error_details JSONB DEFAULT '[]'::jsonb,
            executed_by_user_id VARCHAR(80),
            executed_by_name VARCHAR(140),
            "createdAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now()
        )
    """,
}

INDEXES = (
    "CREATE INDEX IF NOT EXISTS ix_gon_connector_configs_tenant_id ON gon_connector_configs (tenant_id)",
    "CREATE INDEX IF NOT EXISTS ix_gon_connector_configs_system_code ON gon_connector_configs (system_code)",
    "CREATE INDEX IF NOT EXISTS ix_gon_sync_logs_tenant_id ON gon_sync_logs (tenant_id)",
    "CREATE INDEX IF NOT EXISTS ix_gon_sync_logs_system_code ON gon_sync_logs (system_code)",
)


def upgrade() -> None:
    for ddl in TABLES.values():
        op.execute(ddl)
    for ddl in INDEXES:
        op.execute(ddl)


def downgrade() -> None:
    for table in reversed(list(TABLES.keys())):
        op.execute(f"DROP TABLE IF EXISTS {table}")
