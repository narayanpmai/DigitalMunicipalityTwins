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
    implementation_stage = Column(String(40), default="not_started")  # not_started | estimate_design | procurement_contract | ongoing | completed | stalled
    actual_expenditure_npr = Column(Numeric(15, 2), default=0)
    physical_progress_percent = Column(Numeric(6, 2), default=0)
    last_progress_note = Column(Text, nullable=True)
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
            "implementationStage": self.implementation_stage or ("completed" if (self.status or "").lower() == "completed" else ("ongoing" if (self.status or "").lower() in ("in_progress", "ongoing") else "not_started")),
            "actualExpenditureNpr": float(self.actual_expenditure_npr or 0),
            "physicalProgressPercent": float(self.physical_progress_percent or 0),
            "lastProgressNote": self.last_progress_note or "",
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
    unit_type = Column(String(30), default="branch")  # branch | ward | health
    program_updates_json = Column(JsonType, default=list)
    unit_indicators_json = Column(JsonType, default=dict)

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
            "unitType": self.unit_type or "branch",
            "programUpdates": self.program_updates_json if isinstance(self.program_updates_json, list) else [],
            "unitIndicators": self.unit_indicators_json if isinstance(self.unit_indicators_json, dict) else {},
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


class BranchQuarterlyProgressReport(Base):
    """
    Branch-level Quarterly Progress Report (Q1-Q4) aligned with Nepal's Fiscal Year:
      - Q1: साउन, भदौ र असोज
      - Q2: कात्तिक, मङ्सिर र पुस
      - Q3: माघ, फागुन र चैत
      - Q4: वैशाख, जेठ र असार
    Feeds directly into the municipality's quarterly Proactive Disclosure (स्वतः प्रकाशन).
    """
    __tablename__ = "branch_quarterly_progress_reports"

    id = Column(String, primary_key=True, index=True)
    tenant_id = Column(String, index=True, nullable=False)
    branch_id = Column(String(80), index=True, nullable=True)
    branch_name = Column(String(140), index=True, nullable=False)
    fiscal_year = Column(String(40), index=True, nullable=False)
    quarter = Column(String(10), index=True, nullable=False)  # Q1 | Q2 | Q3 | Q4
    period_label_np = Column(String(120), nullable=True)

    major_activities_summary = Column(Text, nullable=True)
    services_delivered_summary = Column(Text, nullable=True)
    beneficiaries_count = Column(Integer, default=0)
    allocated_budget_npr = Column(Numeric(15, 2), default=0)
    expenditure_npr = Column(Numeric(15, 2), default=0)
    physical_progress_percent = Column(Numeric(6, 2), default=0)
    completed_programs_count = Column(Integer, default=0)
    ongoing_programs_count = Column(Integer, default=0)
    procurement_contracts_summary = Column(Text, nullable=True)
    decisions_and_policies_summary = Column(Text, nullable=True)
    challenges_faced = Column(Text, nullable=True)
    next_quarter_plan = Column(Text, nullable=True)
    branch_head_name = Column(String(140), nullable=True)

    submitted_by_user_id = Column(String(80), nullable=True)
    submitted_by_name = Column(String(140), nullable=True)
    submitted_at = Column(DateTime, nullable=True)

    review_status = Column(String(40), index=True, default="draft")  # draft | submitted | approved | revision_requested
    review_remarks = Column(Text, nullable=True)
    reviewed_by_name = Column(String(140), nullable=True)
    reviewed_at = Column(DateTime, nullable=True)
    include_in_proactive_disclosure = Column(Boolean, default=True)
    unit_type = Column(String(30), default="branch")  # branch | ward | health
    program_updates_json = Column(JsonType, default=list)
    unit_indicators_json = Column(JsonType, default=dict)

    created_at = Column("createdAt", DateTime, default=datetime.utcnow)
    updated_at = Column("updatedAt", DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        alloc = float(self.allocated_budget_npr or 0)
        exp = float(self.expenditure_npr or 0)
        fin_pct = round((exp / alloc) * 100.0, 1) if alloc > 0 else 0.0
        return {
            "id": self.id,
            "tenantId": self.tenant_id,
            "branchId": self.branch_id,
            "branchName": self.branch_name,
            "fiscalYear": self.fiscal_year,
            "quarter": self.quarter,
            "periodLabelNp": self.period_label_np or "",
            "majorActivitiesSummary": self.major_activities_summary or "",
            "servicesDeliveredSummary": self.services_delivered_summary or "",
            "beneficiariesCount": int(self.beneficiaries_count or 0),
            "allocatedBudgetNpr": alloc,
            "expenditureNpr": exp,
            "financialProgressPercent": fin_pct,
            "physicalProgressPercent": float(self.physical_progress_percent or 0),
            "completedProgramsCount": int(self.completed_programs_count or 0),
            "ongoingProgramsCount": int(self.ongoing_programs_count or 0),
            "procurementContractsSummary": self.procurement_contracts_summary or "",
            "decisionsAndPoliciesSummary": self.decisions_and_policies_summary or "",
            "challengesFaced": self.challenges_faced or "",
            "nextQuarterPlan": self.next_quarter_plan or "",
            "branchHeadName": self.branch_head_name or "",
            "submittedByUserId": self.submitted_by_user_id,
            "submittedByName": self.submitted_by_name or "",
            "submittedAt": self.submitted_at.isoformat() if self.submitted_at else None,
            "reviewStatus": self.review_status or "draft",
            "reviewRemarks": self.review_remarks or "",
            "reviewedByName": self.reviewed_by_name or "",
            "reviewedAt": self.reviewed_at.isoformat() if self.reviewed_at else None,
            "includeInProactiveDisclosure": bool(
                True if self.include_in_proactive_disclosure is None else self.include_in_proactive_disclosure
            ),
            "unitType": self.unit_type or "branch",
            "programUpdates": self.program_updates_json if isinstance(self.program_updates_json, list) else [],
            "unitIndicators": self.unit_indicators_json if isinstance(self.unit_indicators_json, dict) else {},
            "createdAt": self.created_at.isoformat() if self.created_at else None,
            "updatedAt": self.updated_at.isoformat() if self.updated_at else None,
        }


class ProactiveDisclosureReport(Base):
    """
    Nepal Right to Information Act, 2064 (Section 5) Quarterly Proactive Disclosure (स्वतः प्रकाशन).
    Aggregates all branch quarterly reports + live municipal budget, plans, procurement, services,
    and 20-point statutory disclosure items for public publication every 3 months (Q1-Q4).
    """
    __tablename__ = "proactive_disclosure_reports"

    id = Column(String, primary_key=True, index=True)
    tenant_id = Column(String, index=True, nullable=False)
    fiscal_year = Column(String(40), index=True, nullable=False)
    quarter = Column(String(10), index=True, nullable=False)  # Q1 | Q2 | Q3 | Q4
    period_label_np = Column(String(120), nullable=True)

    title = Column(Text, nullable=False)
    legal_basis = Column(Text, nullable=True)
    executive_summary = Column(Text, nullable=True)

    information_officer_name = Column(String(140), nullable=True)
    information_officer_designation = Column(String(140), nullable=True)
    information_officer_phone = Column(String(60), nullable=True)
    information_officer_email = Column(String(140), nullable=True)
    cao_name = Column(String(140), nullable=True)

    disclosure_items_json = Column(JsonType, default=list)
    branch_reports_json = Column(JsonType, default=list)
    financial_summary_json = Column(JsonType, default=dict)
    service_governance_json = Column(JsonType, default=dict)

    publish_status = Column(String(30), index=True, default="draft")  # draft | published | archived
    published_date_bs = Column(String(30), nullable=True)
    published_at = Column(DateTime, nullable=True)
    published_by_name = Column(String(140), nullable=True)
    public_notice_id = Column(String(80), nullable=True)
    view_count = Column(Integer, default=0)

    created_at = Column("createdAt", DateTime, default=datetime.utcnow)
    updated_at = Column("updatedAt", DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "tenantId": self.tenant_id,
            "fiscalYear": self.fiscal_year,
            "quarter": self.quarter,
            "periodLabelNp": self.period_label_np or "",
            "title": self.title,
            "legalBasis": self.legal_basis or "",
            "executiveSummary": self.executive_summary or "",
            "informationOfficerName": self.information_officer_name or "",
            "informationOfficerDesignation": self.information_officer_designation or "",
            "informationOfficerPhone": self.information_officer_phone or "",
            "informationOfficerEmail": self.information_officer_email or "",
            "caoName": self.cao_name or "",
            "disclosureItems": self.disclosure_items_json or [],
            "branchReports": self.branch_reports_json or [],
            "financialSummary": self.financial_summary_json or {},
            "serviceGovernance": self.service_governance_json or {},
            "publishStatus": self.publish_status or "draft",
            "publishedDateBs": self.published_date_bs or "",
            "publishedAt": self.published_at.isoformat() if self.published_at else None,
            "publishedByName": self.published_by_name or "",
            "publicNoticeId": self.public_notice_id,
            "viewCount": int(self.view_count or 0),
            "createdAt": self.created_at.isoformat() if self.created_at else None,
            "updatedAt": self.updated_at.isoformat() if self.updated_at else None,
        }
