"""Idempotent Alembic migration adding tokenVersion column to users for immediate JWT revocation (AUTH-002)."""
from alembic import context, op
from sqlalchemy import text

revision = "0013_user_token_version"
down_revision = "0012_tenant_and_fk_indexes"
branch_labels = None
depends_on = None


def upgrade() -> None:
    if context.is_offline_mode():
        return
    conn = op.get_bind()
    conn.execute(text(
        'ALTER TABLE public.users ADD COLUMN IF NOT EXISTS "tokenVersion" INTEGER NOT NULL DEFAULT 1'
    ))


def downgrade() -> None:
    if context.is_offline_mode():
        return
    conn = op.get_bind()
    conn.execute(text(
        'ALTER TABLE public.users DROP COLUMN IF EXISTS "tokenVersion"'
    ))
