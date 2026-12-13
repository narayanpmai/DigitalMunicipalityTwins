"""Action Plan, Procurement Plan & Branch Monthly/Quarterly M&E Reporting tables

Revision ID: 0005_action_plans_and_branch_reports
Revises: 0004_gon_sync_hub
Create Date: 2026-12-13 18:20:00

Uses idempotent ``IF NOT EXISTS`` DDL for all newly added tables.
"""

from typing import Sequence, Union
from alembic import op

revision: str = "0005_action_plans_me"
down_revision: Union[str, Sequence[str], None] = "0004_gon_sync_hub"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

TABLES = {
    "action_plan_items": """
        CREATE TABLE IF NOT EXISTS action_plan_items (
            id VARCHAR PRIMARY KEY,
            tenant_id VARCHAR NOT NULL,
            fiscal_year VARCHAR(40) NOT NULL,
            branch_id VARCHAR(80),
            branch_name VARCHAR(140) NOT NULL,
            budget_id VARCHAR(80),
            sub_head_no VARCHAR(64),
            program_title VARCHAR(255) NOT NULL,
            sector VARCHAR(100) DEFAULT 'विविध',
            ward_number INTEGER DEFAULT 0,
            measurable_unit VARCHAR(60) DEFAULT 'वटा',
            annual_physical_target NUMERIC(12, 2) DEFAULT 0,
            annual_budget_npr NUMERIC(15, 2) DEFAULT 0,
            q1_physical_target NUMERIC(12, 2) DEFAULT 0,
            q2_physical_target NUMERIC(12, 2) DEFAULT 0,
            q3_physical_target NUMERIC(12, 2) DEFAULT 0,
            q4_physical_target NUMERIC(12, 2) DEFAULT 0,
            q1_financial_target NUMERIC(15, 2) DEFAULT 0,
            q2_financial_target NUMERIC(15, 2) DEFAULT 0,
            q3_financial_target NUMERIC(15, 2) DEFAULT 0,
            q4_financial_target NUMERIC(15, 2) DEFAULT 0,
            procurement_method VARCHAR(40) DEFAULT 'users_committee',
            estimate_target_date_bs VARCHAR(30),
            tender_publish_date_bs VARCHAR(30),
            contract_target_date_bs VARCHAR(30),
            completion_target_date_bs VARCHAR(30),
            quarter_focus VARCHAR(10) DEFAULT 'Q2',
            freeze_risk_flag BOOLEAN DEFAULT FALSE,
            pushed_procurement_id VARCHAR(80),
            status VARCHAR(40) DEFAULT 'planned',
            remarks TEXT,
            "createdAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            "updatedAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now()
        )
    """,
    "branch_monthly_progress_reports": """
        CREATE TABLE IF NOT EXISTS branch_monthly_progress_reports (
            id VARCHAR PRIMARY KEY,
            tenant_id VARCHAR NOT NULL,
            action_plan_id VARCHAR(80),
            branch_name VARCHAR(140) NOT NULL,
            fiscal_year VARCHAR(40) NOT NULL,
            month_nepali VARCHAR(30) NOT NULL,
            quarter VARCHAR(10) NOT NULL,
            physical_achieved_qty NUMERIC(12, 2) DEFAULT 0,
            physical_progress_percent NUMERIC(6, 2) DEFAULT 0,
            monthly_expenditure_npr NUMERIC(15, 2) DEFAULT 0,
            cumulative_expenditure_npr NUMERIC(15, 2) DEFAULT 0,
            challenges_faced TEXT,
            corrective_actions TEXT,
            next_month_plan TEXT,
            submitted_by_user_id VARCHAR(80),
            submitted_by_name VARCHAR(140),
            submitted_at TIMESTAMP WITHOUT TIME ZONE,
            sla_due_date_ad TIMESTAMP WITHOUT TIME ZONE,
            is_on_time BOOLEAN,
            cao_review_status VARCHAR(40) DEFAULT 'draft',
            cao_remarks TEXT,
            reviewed_by_name VARCHAR(140),
            reviewed_at TIMESTAMP WITHOUT TIME ZONE,
            "createdAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            "updatedAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now()
        )
    """,
    "quarterly_executive_reports": """
        CREATE TABLE IF NOT EXISTS quarterly_executive_reports (
            id VARCHAR PRIMARY KEY,
            tenant_id VARCHAR NOT NULL,
            fiscal_year VARCHAR(40) NOT NULL,
            quarter VARCHAR(10) NOT NULL,
            branch_scope VARCHAR(140) DEFAULT 'समग्र पालिका',
            summary_json JSONB DEFAULT '{}'::jsonb,
            executive_decision TEXT,
            submitted_to_ministry_status VARCHAR(40) DEFAULT 'draft',
            published_at TIMESTAMP WITHOUT TIME ZONE,
            "createdAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
            "updatedAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT now()
        )
    """,
}

INDEXES = (
    "CREATE INDEX IF NOT EXISTS ix_action_plan_items_tenant_id ON action_plan_items (tenant_id)",
    "CREATE INDEX IF NOT EXISTS ix_action_plan_items_fiscal_year ON action_plan_items (fiscal_year)",
    "CREATE INDEX IF NOT EXISTS ix_action_plan_items_branch_name ON action_plan_items (branch_name)",
    "CREATE INDEX IF NOT EXISTS ix_action_plan_items_budget_id ON action_plan_items (budget_id)",
    "CREATE INDEX IF NOT EXISTS ix_branch_monthly_reports_tenant_id ON branch_monthly_progress_reports (tenant_id)",
    "CREATE INDEX IF NOT EXISTS ix_branch_monthly_reports_action_plan_id ON branch_monthly_progress_reports (action_plan_id)",
    "CREATE INDEX IF NOT EXISTS ix_branch_monthly_reports_quarter ON branch_monthly_progress_reports (quarter)",
    "CREATE INDEX IF NOT EXISTS ix_quarterly_executive_reports_tenant_id ON quarterly_executive_reports (tenant_id)",
)


def upgrade() -> None:
    for ddl in TABLES.values():
        op.execute(ddl)
    for ddl in INDEXES:
        op.execute(ddl)


def downgrade() -> None:
    for table in reversed(list(TABLES.keys())):
        op.execute(f"DROP TABLE IF EXISTS {table}")
