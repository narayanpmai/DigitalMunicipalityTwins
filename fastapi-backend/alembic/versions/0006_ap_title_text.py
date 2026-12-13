"""Widen action_plan_items.program_title to Text for long SuTRA program descriptions."""
from alembic import context, op
import sqlalchemy as sa

revision = "0006_ap_title_text"
down_revision = "0005_action_plans_me"
branch_labels = None
depends_on = None


def upgrade() -> None:
    if context.is_offline_mode():
        op.alter_column(
            "action_plan_items",
            "program_title",
            existing_type=sa.String(length=255),
            type_=sa.Text(),
            existing_nullable=False,
        )
        return
    bind = op.get_bind()
    insp = sa.inspect(bind)
    if "action_plan_items" in insp.get_table_names():
        op.alter_column(
            "action_plan_items",
            "program_title",
            existing_type=sa.String(length=255),
            type_=sa.Text(),
            existing_nullable=False,
        )


def downgrade() -> None:
    if context.is_offline_mode():
        op.alter_column(
            "action_plan_items",
            "program_title",
            existing_type=sa.Text(),
            type_=sa.String(length=255),
            existing_nullable=False,
        )
        return
    bind = op.get_bind()
    insp = sa.inspect(bind)
    if "action_plan_items" in insp.get_table_names():
        op.alter_column(
            "action_plan_items",
            "program_title",
            existing_type=sa.Text(),
            type_=sa.String(length=255),
            existing_nullable=False,
        )
