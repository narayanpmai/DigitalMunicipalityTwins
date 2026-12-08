"""Baseline schema revision across all Municipal Digital Twins models

Revision ID: 0001_baseline
Revises:
Create Date: 2026-12-08 18:45:00
"""

from typing import Sequence, Union

from alembic import op
from core.database import Base


revision: str = "0001_baseline"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    is_offline = op.get_context().as_sql
    # Note: In offline SQL generation mode, emit full CREATE TABLE DDL; in online mode guard with checkfirst=True.
    if is_offline:
        Base.metadata.create_all(bind=bind, checkfirst=False)
    else:
        Base.metadata.create_all(bind=bind, checkfirst=True)


def downgrade() -> None:
    # Baseline revision is intentionally irreversible on populated production databases.
    pass
