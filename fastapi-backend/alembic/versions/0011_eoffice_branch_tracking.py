"""Idempotent Alembic migration adding eoffice_branch_routes table for branch-level file tracking."""
from alembic import context, op
import sqlalchemy as sa

revision = "0011_eoffice_branch_tracking"
down_revision = "0010_employee_evaluations"
branch_labels = None
depends_on = None


def upgrade() -> None:
    if context.is_offline_mode():
        existing_tables = set()
    else:
        existing_tables = set(sa.inspect(op.get_bind()).get_table_names())

    if "eoffice_branch_routes" not in existing_tables:
        op.create_table(
            "eoffice_branch_routes",
            sa.Column("id", sa.String(), primary_key=True),
            sa.Column("tenant_id", sa.String(), nullable=True, index=True),
            sa.Column("file_id", sa.String(), nullable=False, index=True),
            sa.Column("movement_id", sa.String(), nullable=True, index=True),
            sa.Column("from_branch", sa.String(), nullable=True),
            sa.Column("to_branch", sa.String(), nullable=False),
            sa.Column("is_latest", sa.Boolean(), server_default=sa.text("true")),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
            sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        )


def downgrade() -> None:
    op.drop_table("eoffice_branch_routes")
