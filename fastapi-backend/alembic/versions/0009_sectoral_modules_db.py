"""Idempotent Alembic migration for multi-tenant sectoral modules registry table."""
from alembic import context, op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

revision = "0009_sectoral_modules_db"
down_revision = "0008_public_notices_cms"
branch_labels = None
depends_on = None


def upgrade() -> None:
    if context.is_offline_mode():
        existing_tables = set()
    else:
        existing_tables = set(sa.inspect(op.get_bind()).get_table_names())

    if "municipal_sectoral_records" not in existing_tables:
        op.create_table(
            "municipal_sectoral_records",
            sa.Column("id", sa.String(), primary_key=True),
            sa.Column("tenant_id", sa.String(), nullable=False, index=True),
            sa.Column("module_key", sa.String(60), nullable=False, index=True),
            sa.Column("record_type", sa.String(60), nullable=False, index=True),
            sa.Column("ward_number", sa.Integer(), nullable=True),
            sa.Column("fiscal_year", sa.String(40), nullable=True),
            sa.Column("title", sa.Text(), nullable=True),
            sa.Column("status", sa.String(60), nullable=True),
            sa.Column("payload", JSONB().with_variant(sa.JSON(), "sqlite"), nullable=False, server_default=sa.text("'{}'::jsonb")),
            sa.Column("created_by", sa.String(140), nullable=True),
            sa.Column("createdAt", sa.DateTime(), server_default=sa.text("now()")),
            sa.Column("updatedAt", sa.DateTime(), server_default=sa.text("now()")),
            sa.Column("deletedAt", sa.DateTime(), nullable=True),
        )
        op.create_index(
            "ix_sectoral_tenant_mod_type",
            "municipal_sectoral_records",
            ["tenant_id", "module_key", "record_type"],
        )


def downgrade() -> None:
    op.drop_index("ix_sectoral_tenant_mod_type", table_name="municipal_sectoral_records")
    op.drop_table("municipal_sectoral_records")
