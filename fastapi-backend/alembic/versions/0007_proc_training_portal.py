"""Idempotent Alembic migration for Open e-Procurement, Consultancy Roster & Citizen Open Training Portal."""
from alembic import context, op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

revision = "0007_proc_training_portal"
down_revision = "0006_ap_title_text"
branch_labels = None
depends_on = None


def upgrade() -> None:
    if context.is_offline_mode():
        existing_tables = set()
    else:
        existing_tables = set(sa.inspect(op.get_bind()).get_table_names())

    if "vendor_rosters" not in existing_tables:
        op.create_table(
            "vendor_rosters",
            sa.Column("id", sa.String(), primary_key=True),
            sa.Column("tenant_id", sa.String(), nullable=False, index=True),
            sa.Column("firm_name", sa.String(220), nullable=False),
            sa.Column("contact_person", sa.String(140), nullable=True),
            sa.Column("pan_vat_no", sa.String(60), nullable=False, index=True),
            sa.Column("registration_no", sa.String(80), nullable=True),
            sa.Column("tax_clearance_fy", sa.String(40), nullable=True),
            sa.Column("tax_clearance_url", sa.String(300), nullable=True),
            sa.Column("registration_doc_url", sa.String(300), nullable=True),
            sa.Column("vendor_type", sa.String(40), server_default="supplier"),
            sa.Column("sector_category", sa.String(120), server_default="सामान्य आपूर्ति"),
            sa.Column("ward_no", sa.Integer(), server_default="0"),
            sa.Column("address", sa.String(220), nullable=True),
            sa.Column("phone", sa.String(40), nullable=True),
            sa.Column("email", sa.String(140), nullable=True),
            sa.Column("roster_token", sa.String(60), nullable=False, index=True),
            sa.Column("approval_status", sa.String(30), server_default="pending"),
            sa.Column("reviewed_by", sa.String(140), nullable=True),
            sa.Column("reviewed_at", sa.DateTime(), nullable=True),
            sa.Column("remarks", sa.Text(), nullable=True),
            sa.Column("createdAt", sa.DateTime(), server_default=sa.text("now()")),
            sa.Column("updatedAt", sa.DateTime(), server_default=sa.text("now()")),
        )

    if "procurement_notices" not in existing_tables:
        op.create_table(
            "procurement_notices",
            sa.Column("id", sa.String(), primary_key=True),
            sa.Column("tenant_id", sa.String(), nullable=False, index=True),
            sa.Column("fiscal_year", sa.String(40), nullable=False, index=True),
            sa.Column("notice_no", sa.String(80), nullable=False, index=True),
            sa.Column("title", sa.Text(), nullable=False),
            sa.Column("notice_type", sa.String(30), server_default="goods"),
            sa.Column("procurement_method", sa.String(40), server_default="sq"),
            sa.Column("estimated_amount_npr", sa.Numeric(15, 2), server_default="0"),
            sa.Column("boq_tor_summary", sa.Text(), nullable=True),
            sa.Column("boq_items_json", JSONB().with_variant(sa.JSON(), "sqlite"), server_default=sa.text("'[]'::jsonb")),
            sa.Column("tor_doc_url", sa.String(300), nullable=True),
            sa.Column("publish_date_bs", sa.String(30), nullable=True),
            sa.Column("deadline_date_bs", sa.String(30), nullable=True),
            sa.Column("deadline_at", sa.DateTime(), nullable=True),
            sa.Column("status", sa.String(30), server_default="open"),
            sa.Column("linked_procurement_id", sa.String(80), nullable=True),
            sa.Column("awarded_submission_id", sa.String(80), nullable=True),
            sa.Column("createdAt", sa.DateTime(), server_default=sa.text("now()")),
            sa.Column("updatedAt", sa.DateTime(), server_default=sa.text("now()")),
        )

    if "vendor_submissions" not in existing_tables:
        op.create_table(
            "vendor_submissions",
            sa.Column("id", sa.String(), primary_key=True),
            sa.Column("tenant_id", sa.String(), nullable=False, index=True),
            sa.Column("notice_id", sa.String(80), nullable=False, index=True),
            sa.Column("vendor_id", sa.String(80), nullable=True, index=True),
            sa.Column("vendor_name", sa.String(220), nullable=False),
            sa.Column("pan_vat_no", sa.String(60), nullable=False),
            sa.Column("phone", sa.String(40), nullable=True),
            sa.Column("email", sa.String(140), nullable=True),
            sa.Column("submission_code", sa.String(60), nullable=False, index=True),
            sa.Column("item_rates_json", JSONB().with_variant(sa.JSON(), "sqlite"), server_default=sa.text("'[]'::jsonb")),
            sa.Column("quoted_amount_npr", sa.Numeric(15, 2), server_default="0"),
            sa.Column("technical_proposal_summary", sa.Text(), nullable=True),
            sa.Column("technical_doc_url", sa.String(300), nullable=True),
            sa.Column("financial_doc_url", sa.String(300), nullable=True),
            sa.Column("sealed_lock_status", sa.String(30), server_default="sealed"),
            sa.Column("technical_score", sa.Numeric(6, 2), server_default="0"),
            sa.Column("financial_score", sa.Numeric(6, 2), server_default="0"),
            sa.Column("total_score", sa.Numeric(6, 2), server_default="0"),
            sa.Column("evaluation_rank", sa.Integer(), nullable=True),
            sa.Column("selection_result", sa.String(30), server_default="submitted"),
            sa.Column("evaluator_remarks", sa.Text(), nullable=True),
            sa.Column("submitted_at", sa.DateTime(), server_default=sa.text("now()")),
            sa.Column("createdAt", sa.DateTime(), server_default=sa.text("now()")),
            sa.Column("updatedAt", sa.DateTime(), server_default=sa.text("now()")),
        )

    if "training_programs" not in existing_tables:
        op.create_table(
            "training_programs",
            sa.Column("id", sa.String(), primary_key=True),
            sa.Column("tenant_id", sa.String(), nullable=False, index=True),
            sa.Column("fiscal_year", sa.String(40), nullable=False, index=True),
            sa.Column("program_code", sa.String(60), nullable=False, index=True),
            sa.Column("title", sa.Text(), nullable=False),
            sa.Column("sector_theme", sa.String(120), server_default="सीप विकास र स्वरोजगार"),
            sa.Column("trainer_or_institute", sa.String(180), nullable=False),
            sa.Column("quota_seats", sa.Integer(), server_default="30"),
            sa.Column("target_group", sa.String(140), server_default="बेरोजगार युवा, महिला तथा लक्षित वर्ग"),
            sa.Column("venue", sa.String(200), nullable=False),
            sa.Column("ward_no", sa.Integer(), server_default="0"),
            sa.Column("start_date_bs", sa.String(30), nullable=True),
            sa.Column("end_date_bs", sa.String(30), nullable=True),
            sa.Column("application_deadline_bs", sa.String(30), nullable=True),
            sa.Column("application_deadline_at", sa.DateTime(), nullable=True),
            sa.Column("duration_days", sa.Integer(), server_default="7"),
            sa.Column("description", sa.Text(), nullable=True),
            sa.Column("status", sa.String(30), server_default="open"),
            sa.Column("createdAt", sa.DateTime(), server_default=sa.text("now()")),
            sa.Column("updatedAt", sa.DateTime(), server_default=sa.text("now()")),
        )

    if "training_applications" not in existing_tables:
        op.create_table(
            "training_applications",
            sa.Column("id", sa.String(), primary_key=True),
            sa.Column("tenant_id", sa.String(), nullable=False, index=True),
            sa.Column("program_id", sa.String(80), nullable=False, index=True),
            sa.Column("registration_code", sa.String(60), nullable=False, index=True),
            sa.Column("applicant_name", sa.String(180), nullable=False),
            sa.Column("citizenship_no", sa.String(60), nullable=False, index=True),
            sa.Column("ward_no", sa.Integer(), server_default="1"),
            sa.Column("phone", sa.String(40), nullable=False),
            sa.Column("email", sa.String(140), nullable=True),
            sa.Column("target_category", sa.String(80), server_default="खुला"),
            sa.Column("qualification", sa.String(140), nullable=True),
            sa.Column("motivation", sa.Text(), nullable=True),
            sa.Column("supporting_doc_url", sa.String(300), nullable=True),
            sa.Column("selection_status", sa.String(30), server_default="applied"),
            sa.Column("attendance_percent", sa.Numeric(6, 2), server_default="0"),
            sa.Column("completion_result", sa.String(40), server_default="pending"),
            sa.Column("admin_remarks", sa.Text(), nullable=True),
            sa.Column("applied_at", sa.DateTime(), server_default=sa.text("now()")),
            sa.Column("createdAt", sa.DateTime(), server_default=sa.text("now()")),
            sa.Column("updatedAt", sa.DateTime(), server_default=sa.text("now()")),
        )

    if "training_certificates" not in existing_tables:
        op.create_table(
            "training_certificates",
            sa.Column("id", sa.String(), primary_key=True),
            sa.Column("tenant_id", sa.String(), nullable=False, index=True),
            sa.Column("program_id", sa.String(80), nullable=False, index=True),
            sa.Column("application_id", sa.String(80), nullable=False, index=True),
            sa.Column("certificate_no", sa.String(80), nullable=False, index=True),
            sa.Column("qr_token", sa.String(100), nullable=False, unique=True, index=True),
            sa.Column("participant_name", sa.String(180), nullable=False),
            sa.Column("citizenship_no", sa.String(60), nullable=False),
            sa.Column("ward_no", sa.Integer(), server_default="1"),
            sa.Column("training_title", sa.Text(), nullable=False),
            sa.Column("trainer_or_institute", sa.String(180), nullable=True),
            sa.Column("start_date_bs", sa.String(30), nullable=True),
            sa.Column("end_date_bs", sa.String(30), nullable=True),
            sa.Column("attendance_percent", sa.Numeric(6, 2), server_default="100"),
            sa.Column("grade_or_remark", sa.String(80), server_default="सफलतापूर्वक सम्पन्न"),
            sa.Column("issued_date_bs", sa.String(30), nullable=True),
            sa.Column("issued_by_name", sa.String(140), nullable=True),
            sa.Column("issued_at", sa.DateTime(), server_default=sa.text("now()")),
            sa.Column("is_revoked", sa.Boolean(), server_default=sa.text("false")),
        )


def downgrade() -> None:
    op.drop_table("training_certificates")
    op.drop_table("training_applications")
    op.drop_table("training_programs")
    op.drop_table("vendor_submissions")
    op.drop_table("procurement_notices")
    op.drop_table("vendor_rosters")
