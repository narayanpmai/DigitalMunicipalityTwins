from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Integer, Numeric, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.types import JSON

from core.database import Base

JsonType = JSONB().with_variant(JSON, "sqlite")


class ActionPlanItem(Base):
    __tablename__ = "action_plan_items"

    id = Column(String, primary_key=True, index=True)
    tenant_id = Column(String, index=True, nullable=False)
    fiscal_year = Column(String(40), index=True, nullable=False)
    branch_id = Column(String(80), nullable=True)
    branch_name = Column(String(140), index=True, nullable=False)
    budget_id = Column(String(80), index=True, nullable=True)
    sub_head_no = Column(String(64), nullable=True)
    activity_code = Column(String(32), nullable=True)
    is_heading = Column(Boolean, default=False)
    program_title = Column(Text, nullable=False)
    sector = Column(String(100), default="विविध")
    sub_sector = Column(String(140), nullable=True)
    source_of_fund = Column(String(180), index=True, nullable=True)
    cost_center = Column(String(220), nullable=True)
    ward_number = Column(Integer, default=0)

    # Result-oriented (Measurable) Indicators & 12-Month Official Schedule
    measurable_unit = Column(String(60), default="वटा")
    annual_physical_target = Column(Numeric(12, 2), default=0)
    annual_budget_npr = Column(Numeric(15, 2), default=0)
    schedule_months = Column(JsonType, nullable=True)  # List[int] 1..12 (1=श्रावण .. 12=आषाढ)
    responsible_person = Column(String(160), nullable=True)
    sort_order = Column(Integer, default=0)

    q1_physical_target = Column(Numeric(12, 2), default=0)
    q2_physical_target = Column(Numeric(12, 2), default=0)
    q3_physical_target = Column(Numeric(12, 2), default=0)
    q4_physical_target = Column(Numeric(12, 2), default=0)

    q1_financial_target = Column(Numeric(15, 2), default=0)
    q2_financial_target = Column(Numeric(15, 2), default=0)
    q3_financial_target = Column(Numeric(15, 2), default=0)
    q4_financial_target = Column(Numeric(15, 2), default=0)

    # Annual Procurement Plan (Public Procurement Act 2063 & PPR 2064 Rule 8(1) + e-GP)
    procurement_category = Column(String(40), nullable=True)  # works | goods | services | program_review | non_procurement
    procurement_inclusion = Column(String(30), nullable=True)  # included | pending_review | excluded
    is_egp = Column(Boolean, default=False)  # True => mandatory in APP regardless of amount
    package_no = Column(String(80), index=True, nullable=True)
    implementation_location = Column(String(160), nullable=True)
    procurement_decision_note = Column(Text, nullable=True)
    procurement_method = Column(String(40), default="users_committee")  # ncb | sq | direct | users_committee | consulting
    estimate_target_date_bs = Column(String(30), nullable=True)
    tender_publish_date_bs = Column(String(30), nullable=True)
    contract_target_date_bs = Column(String(30), nullable=True)
    completion_target_date_bs = Column(String(30), nullable=True)
    quarter_focus = Column(String(10), default="Q2")  # Q1 | Q2 | Q3 | Q4
    freeze_risk_flag = Column(Boolean, default=False)
    pushed_procurement_id = Column(String(80), nullable=True)
    status = Column(String(40), default="planned")
    remarks = Column(Text, nullable=True)
    created_at = Column("createdAt", DateTime, default=datetime.utcnow)
    updated_at = Column("updatedAt", DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "tenantId": self.tenant_id,
            "fiscalYear": self.fiscal_year,
            "branchId": self.branch_id,
            "branchName": self.branch_name,
            "budgetId": self.budget_id,
            "subHeadNo": self.sub_head_no,
            "activityCode": self.activity_code,
            "isHeading": bool(self.is_heading),
            "programTitle": self.program_title,
            "sector": self.sector,
            "subSector": self.sub_sector or "",
            "sourceOfFund": self.source_of_fund or "",
            "costCenter": self.cost_center or "",
            "wardNumber": self.ward_number or 0,
            "measurableUnit": self.measurable_unit or "वटा",
            "annualPhysicalTarget": float(self.annual_physical_target or 0),
            "annualBudgetNpr": float(self.annual_budget_npr or 0),
            "scheduleMonths": self.schedule_months if isinstance(self.schedule_months, list) else [],
            "responsiblePerson": self.responsible_person or "",
            "sortOrder": int(self.sort_order or 0),
            "q1PhysicalTarget": float(self.q1_physical_target or 0),
            "q2PhysicalTarget": float(self.q2_physical_target or 0),
            "q3PhysicalTarget": float(self.q3_physical_target or 0),
            "q4PhysicalTarget": float(self.q4_physical_target or 0),
            "q1FinancialTarget": float(self.q1_financial_target or 0),
            "q2FinancialTarget": float(self.q2_financial_target or 0),
            "q3FinancialTarget": float(self.q3_financial_target or 0),
            "q4FinancialTarget": float(self.q4_financial_target or 0),
            "procurementCategory": self.procurement_category or "",
            "procurementInclusion": self.procurement_inclusion or "",
            "isEgp": bool(self.is_egp),
            "packageNo": self.package_no or "",
            "implementationLocation": self.implementation_location or "",
            "procurementDecisionNote": self.procurement_decision_note or "",
            "procurementMethod": self.procurement_method or "users_committee",
            "estimateTargetDateBs": self.estimate_target_date_bs,
            "tenderPublishDateBs": self.tender_publish_date_bs,
            "contractTargetDateBs": self.contract_target_date_bs,
            "completionTargetDateBs": self.completion_target_date_bs,
            "quarterFocus": self.quarter_focus or "Q2",
            "freezeRiskFlag": bool(self.freeze_risk_flag),
            "pushedProcurementId": self.pushed_procurement_id,
            "status": self.status or "planned",
            "remarks": self.remarks,
            "createdAt": self.created_at.isoformat() if self.created_at else None,
            "updatedAt": self.updated_at.isoformat() if self.updated_at else None,
        }


class BranchMonthlyProgressReport(Base):
    __tablename__ = "branch_monthly_progress_reports"

    id = Column(String, primary_key=True, index=True)
    tenant_id = Column(String, index=True, nullable=False)
    action_plan_id = Column(String(80), index=True, nullable=True)
    branch_name = Column(String(140), index=True, nullable=False)
    fiscal_year = Column(String(40), index=True, nullable=False)
    month_nepali = Column(String(30), index=True, nullable=False)
    quarter = Column(String(10), index=True, nullable=False)

    physical_achieved_qty = Column(Numeric(12, 2), default=0)
    physical_progress_percent = Column(Numeric(6, 2), default=0)
    monthly_expenditure_npr = Column(Numeric(15, 2), default=0)
    cumulative_expenditure_npr = Column(Numeric(15, 2), default=0)
    challenges_faced = Column(Text, nullable=True)
    corrective_actions = Column(Text, nullable=True)
    next_month_plan = Column(Text, nullable=True)

    submitted_by_user_id = Column(String(80), nullable=True)
    submitted_by_name = Column(String(140), nullable=True)
    submitted_at = Column(DateTime, nullable=True)
    sla_due_date_ad = Column(DateTime, nullable=True)
    is_on_time = Column(Boolean, nullable=True)

    cao_review_status = Column(String(40), default="draft")  # draft | submitted | approved | revision_requested
    cao_remarks = Column(Text, nullable=True)
    reviewed_by_name = Column(String(140), nullable=True)
    reviewed_at = Column(DateTime, nullable=True)
    created_at = Column("createdAt", DateTime, default=datetime.utcnow)
    updated_at = Column("updatedAt", DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "tenantId": self.tenant_id,
            "actionPlanId": self.action_plan_id,
            "branchName": self.branch_name,
            "fiscalYear": self.fiscal_year,
            "monthNepali": self.month_nepali,
            "quarter": self.quarter,
            "physicalAchievedQty": float(self.physical_achieved_qty or 0),
            "physicalProgressPercent": float(self.physical_progress_percent or 0),
            "monthlyExpenditureNpr": float(self.monthly_expenditure_npr or 0),
            "cumulativeExpenditureNpr": float(self.cumulative_expenditure_npr or 0),
            "challengesFaced": self.challenges_faced,
            "correctiveActions": self.corrective_actions,
            "nextMonthPlan": self.next_month_plan,
            "submittedByUserId": self.submitted_by_user_id,
            "submittedByName": self.submitted_by_name,
            "submittedAt": self.submitted_at.isoformat() if self.submitted_at else None,
            "slaDueDateAd": self.sla_due_date_ad.isoformat() if self.sla_due_date_ad else None,
            "isOnTime": self.is_on_time,
            "caoReviewStatus": self.cao_review_status or "draft",
            "caoRemarks": self.cao_remarks,
            "reviewedByName": self.reviewed_by_name,
            "reviewedAt": self.reviewed_at.isoformat() if self.reviewed_at else None,
            "createdAt": self.created_at.isoformat() if self.created_at else None,
            "updatedAt": self.updated_at.isoformat() if self.updated_at else None,
        }


class QuarterlyExecutiveReport(Base):
    __tablename__ = "quarterly_executive_reports"

    id = Column(String, primary_key=True, index=True)
    tenant_id = Column(String, index=True, nullable=False)
    fiscal_year = Column(String(40), index=True, nullable=False)
    quarter = Column(String(10), index=True, nullable=False)
    branch_scope = Column(String(140), default="समग्र पालिका")
    summary_json = Column(JsonType, default=dict)
    executive_decision = Column(Text, nullable=True)
    submitted_to_ministry_status = Column(String(40), default="draft")
    published_at = Column(DateTime, nullable=True)
    created_at = Column("createdAt", DateTime, default=datetime.utcnow)
    updated_at = Column("updatedAt", DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "tenantId": self.tenant_id,
            "fiscalYear": self.fiscal_year,
            "quarter": self.quarter,
            "branchScope": self.branch_scope,
            "summaryJson": self.summary_json or {},
            "executiveDecision": self.executive_decision,
            "submittedToMinistryStatus": self.submitted_to_ministry_status or "draft",
            "publishedAt": self.published_at.isoformat() if self.published_at else None,
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }
