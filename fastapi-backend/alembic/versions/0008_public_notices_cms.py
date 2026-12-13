"""Idempotent Alembic migration for Public Notices, News & Activities CMS."""
from alembic import context, op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

revision = "0008_public_notices_cms"
down_revision = "0007_proc_training_portal"
branch_labels = None
depends_on = None


def upgrade() -> None:
    if context.is_offline_mode():
        existing_tables = set()
    else:
        existing_tables = set(sa.inspect(op.get_bind()).get_table_names())

    if "public_notices_news" not in existing_tables:
        op.create_table(
            "public_notices_news",
            sa.Column("id", sa.String(), primary_key=True),
            sa.Column("tenant_id", sa.String(), nullable=False, index=True),
            sa.Column("category", sa.String(40), nullable=False, server_default="notice", index=True),
            sa.Column("reference_no", sa.String(80), nullable=True),
            sa.Column("title", sa.Text(), nullable=False),
            sa.Column("summary", sa.Text(), nullable=True),
            sa.Column("body_content", sa.Text(), nullable=True),
            sa.Column("ward_no", sa.Integer(), server_default="0"),
            sa.Column("branch_name", sa.String(140), nullable=True),
            sa.Column("published_date_bs", sa.String(30), nullable=True),
            sa.Column("expiry_date_ad", sa.DateTime(), nullable=True),
            sa.Column("attachment_url", sa.String(300), nullable=True),
            sa.Column("cover_image_url", sa.String(300), nullable=True),
            sa.Column("gallery_images_json", JSONB().with_variant(sa.JSON(), "sqlite"), server_default=sa.text("'[]'::jsonb")),
            sa.Column("is_breaking_ticker", sa.Boolean(), server_default=sa.text("false")),
            sa.Column("is_pinned", sa.Boolean(), server_default=sa.text("false")),
            sa.Column("publish_status", sa.String(30), nullable=False, server_default="published", index=True),
            sa.Column("view_count", sa.Integer(), server_default="0"),
            sa.Column("published_by", sa.String(140), nullable=True),
            sa.Column("published_at", sa.DateTime(), server_default=sa.text("now()")),
            sa.Column("createdAt", sa.DateTime(), server_default=sa.text("now()")),
            sa.Column("updatedAt", sa.DateTime(), server_default=sa.text("now()")),
        )


def downgrade() -> None:
    op.drop_table("public_notices_news")
