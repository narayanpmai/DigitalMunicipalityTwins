"""Idempotent Alembic migration for HRMS Staff Performance Evaluations."""
from alembic import context, op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

revision = "0010_employee_evaluations"
down_revision = "0009_sectoral_modules_db"
branch_labels = None
depends_on = None


def upgrade() -> None:
    if context.is_offline_mode():
        existing_tables = set()
    else:
        existing_tables = set(sa.inspect(op.get_bind()).get_table_names())

    if "staff_performance_evaluations" not in existing_tables:
        op.create_table(
            "staff_performance_evaluations",
            sa.Column("id", sa.String(), primary_key=True),
            sa.Column("tenant_id", sa.String(), nullable=False, index=True),
            sa.Column("employee_id", sa.String(80), nullable=False, index=True),
            sa.Column("employee_code", sa.String(80), nullable=True),
            sa.Column("employee_name", sa.String(160), nullable=False),
            sa.Column("designation", sa.String(140), nullable=True),
            sa.Column("branch_name", sa.String(140), nullable=False, index=True),
            sa.Column("branch_code", sa.String(40), nullable=True),
            sa.Column("is_department_head", sa.Boolean(), server_default=sa.text("false")),
            sa.Column("fiscal_year", sa.String(40), nullable=False, index=True),
            sa.Column("period_type", sa.String(20), server_default="quarterly"),
            sa.Column("quarter", sa.String(10), nullable=False, index=True, server_default="Q1"),
            sa.Column("branch_max_score", sa.Numeric(5, 2), server_default="20"),
            sa.Column("task_max_score", sa.Numeric(5, 2), server_default="20"),
            sa.Column("sla_on_time_score", sa.Numeric(5, 2), server_default="0"),
            sa.Column("branch_progress_score", sa.Numeric(5, 2), server_default="0"),
            sa.Column("auto_branch_score", sa.Numeric(5, 2), server_default="0"),
            sa.Column("auto_task_score", sa.Numeric(5, 2), server_default="0"),
            sa.Column(
                "metrics_snapshot",
                JSONB().with_variant(sa.JSON(), "sqlite"),
                nullable=False,
                server_default=sa.text("'{}'::jsonb"),
            ),
            sa.Column("working_days", sa.Integer(), server_default="0"),
            sa.Column("present_days", sa.Integer(), server_default="0"),
            sa.Column("late_days", sa.Integer(), server_default="0"),
            sa.Column("leave_days", sa.Integer(), server_default="0"),
            sa.Column("absent_days", sa.Integer(), server_default="0"),
            sa.Column("uniform_compliant_days", sa.Integer(), server_default="0"),
            sa.Column("attendance_score", sa.Numeric(5, 2), server_default="0"),
            sa.Column("dress_code_score", sa.Numeric(5, 2), server_default="0"),
            sa.Column("conduct_score", sa.Numeric(5, 2), server_default="0"),
            sa.Column("is_always_in_uniform", sa.Boolean(), server_default=sa.text("true")),
            sa.Column("is_punctual", sa.Boolean(), server_default=sa.text("true")),
            sa.Column("citizen_friendly_behavior", sa.Boolean(), server_default=sa.text("true")),
            sa.Column("conduct_remarks", sa.Text(), nullable=True),
            sa.Column("conduct_evaluated_by", sa.String(140), nullable=True),
            sa.Column("conduct_evaluated_at", sa.DateTime(), nullable=True),
            sa.Column("self_appraisal_notes", sa.Text(), nullable=True),
            sa.Column("tor_highlights", sa.Text(), nullable=True),
            sa.Column("self_submitted_at", sa.DateTime(), nullable=True),
            sa.Column("cao_execution_score", sa.Numeric(5, 2), server_default="0"),
            sa.Column("cao_discipline_score", sa.Numeric(5, 2), server_default="0"),
            sa.Column("cao_special_score", sa.Numeric(5, 2), server_default="0"),
            sa.Column("cao_total_score", sa.Numeric(5, 2), server_default="0"),
            sa.Column("cao_remarks", sa.Text(), nullable=True),
            sa.Column("cao_reviewer_user_id", sa.String(80), nullable=True),
            sa.Column("cao_reviewer_name", sa.String(140), nullable=True),
            sa.Column("cao_reviewed_at", sa.DateTime(), nullable=True),
            sa.Column("total_score", sa.Numeric(6, 2), server_default="0"),
            sa.Column("grade", sa.String(40), server_default="मूल्याङ्कन बाँकी"),
            sa.Column("status", sa.String(30), server_default="draft"),
            sa.Column("createdAt", sa.DateTime(), server_default=sa.text("now()")),
            sa.Column("updatedAt", sa.DateTime(), server_default=sa.text("now()")),
        )
        op.create_index(
            "ix_staff_eval_tenant_emp_period",
            "staff_performance_evaluations",
            ["tenant_id", "employee_id", "fiscal_year", "quarter"],
        )


def downgrade() -> None:
    op.drop_index("ix_staff_eval_tenant_emp_period", table_name="staff_performance_evaluations")
    op.drop_table("staff_performance_evaluations")
