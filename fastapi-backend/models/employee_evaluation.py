from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Integer, Numeric, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.types import JSON

from core.database import Base

JsonType = JSONB().with_variant(JSON, "sqlite")


class StaffPerformanceEvaluation(Base):
    """
    HRMS Staff Performance Evaluation (कार्यसम्पादन मूल्याङ्कन / कासमु) record.
    Combines:
      1) Auto-calculated Branch Monthly (7-Day SLA) & Quarterly Progress + Task Board metrics
      2) Regular Attendance, Dress Code (पोशाक) & Personal Conduct/Behavior (आचरण/चालचलन) (30 pts)
      3) Chief Administrative Officer (CAO) Evaluation & Final Approval (30 pts)
    """

    __tablename__ = "staff_performance_evaluations"

    id = Column(String, primary_key=True, index=True)
    tenant_id = Column(String, index=True, nullable=False)
    employee_id = Column(String(80), index=True, nullable=False)
    employee_code = Column(String(80), nullable=True)
    employee_name = Column(String(160), nullable=False)
    designation = Column(String(140), nullable=True)
    branch_name = Column(String(140), index=True, nullable=False)
    branch_code = Column(String(40), nullable=True)
    is_department_head = Column(Boolean, default=False)

    fiscal_year = Column(String(40), index=True, nullable=False)
    period_type = Column(String(20), default="quarterly")  # quarterly | annual
    quarter = Column(String(10), index=True, default="Q1")  # Q1 | Q2 | Q3 | Q4 | ALL

    # 1. Auto-calculated SLA, Branch Progress & Task Scores
    branch_max_score = Column(Numeric(5, 2), default=20)
    task_max_score = Column(Numeric(5, 2), default=20)
    sla_on_time_score = Column(Numeric(5, 2), default=0)
    branch_progress_score = Column(Numeric(5, 2), default=0)
    auto_branch_score = Column(Numeric(5, 2), default=0)
    auto_task_score = Column(Numeric(5, 2), default=0)
    metrics_snapshot = Column(JsonType, default=dict)

    # 2. Regular Attendance, Uniform/Dress Code & Personal Conduct (Max 30)
    working_days = Column(Integer, default=0)
    present_days = Column(Integer, default=0)
    late_days = Column(Integer, default=0)
    leave_days = Column(Integer, default=0)
    absent_days = Column(Integer, default=0)
    uniform_compliant_days = Column(Integer, default=0)

    attendance_score = Column(Numeric(5, 2), default=0)   # 0 - 10
    dress_code_score = Column(Numeric(5, 2), default=0)   # 0 - 10
    conduct_score = Column(Numeric(5, 2), default=0)      # 0 - 10

    is_always_in_uniform = Column(Boolean, default=True)
    is_punctual = Column(Boolean, default=True)
    citizen_friendly_behavior = Column(Boolean, default=True)
    conduct_remarks = Column(Text, nullable=True)
    conduct_evaluated_by = Column(String(140), nullable=True)
    conduct_evaluated_at = Column(DateTime, nullable=True)

    # 3. Self-Appraisal & ToR Highlights
    self_appraisal_notes = Column(Text, nullable=True)
    tor_highlights = Column(Text, nullable=True)
    self_submitted_at = Column(DateTime, nullable=True)

    # 4. Chief Administrative Officer (CAO) Scoring (Max 30) & Review
    cao_execution_score = Column(Numeric(5, 2), default=0)   # 0 - 10
    cao_discipline_score = Column(Numeric(5, 2), default=0)  # 0 - 10
    cao_special_score = Column(Numeric(5, 2), default=0)     # 0 - 10
    cao_total_score = Column(Numeric(5, 2), default=0)       # 0 - 30
    cao_remarks = Column(Text, nullable=True)
    cao_reviewer_user_id = Column(String(80), nullable=True)
    cao_reviewer_name = Column(String(140), nullable=True)
    cao_reviewed_at = Column(DateTime, nullable=True)

    # Summary & Workflow
    total_score = Column(Numeric(6, 2), default=0)
    grade = Column(String(40), default="मूल्याङ्कन बाँकी")
    status = Column(String(30), default="draft")  # draft | conduct_scored | cao_approved | revision_requested

    created_at = Column("createdAt", DateTime, default=datetime.utcnow)
    updated_at = Column("updatedAt", DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        att = float(self.attendance_score or 0)
        dress = float(self.dress_code_score or 0)
        cond = float(self.conduct_score or 0)
        return {
            "id": self.id,
            "tenantId": self.tenant_id,
            "employeeId": self.employee_id,
            "employeeCode": self.employee_code,
            "employeeName": self.employee_name,
            "designation": self.designation,
            "branchName": self.branch_name,
            "branchCode": self.branch_code,
            "isDepartmentHead": bool(self.is_department_head),
            "fiscalYear": self.fiscal_year,
            "periodType": self.period_type or "quarterly",
            "quarter": self.quarter or "Q1",
            "branchMaxScore": float(self.branch_max_score or 20),
            "taskMaxScore": float(self.task_max_score or 20),
            "slaOnTimeScore": float(self.sla_on_time_score or 0),
            "branchProgressScore": float(self.branch_progress_score or 0),
            "autoBranchScore": float(self.auto_branch_score or 0),
            "autoTaskScore": float(self.auto_task_score or 0),
            "metricsSnapshot": self.metrics_snapshot or {},
            "workingDays": int(self.working_days or 0),
            "presentDays": int(self.present_days or 0),
            "lateDays": int(self.late_days or 0),
            "leaveDays": int(self.leave_days or 0),
            "absentDays": int(self.absent_days or 0),
            "uniformCompliantDays": int(self.uniform_compliant_days or 0),
            "attendanceScore": att,
            "dressCodeScore": dress,
            "conductScore": cond,
            "conductTotalScore": round(att + dress + cond, 2),
            "isAlwaysInUniform": bool(self.is_always_in_uniform),
            "isPunctual": bool(self.is_punctual),
            "citizenFriendlyBehavior": bool(self.citizen_friendly_behavior),
            "conductRemarks": self.conduct_remarks,
            "conductEvaluatedBy": self.conduct_evaluated_by,
            "conductEvaluatedAt": self.conduct_evaluated_at.isoformat() if self.conduct_evaluated_at else None,
            "selfAppraisalNotes": self.self_appraisal_notes,
            "torHighlights": self.tor_highlights,
            "selfSubmittedAt": self.self_submitted_at.isoformat() if self.self_submitted_at else None,
            "caoExecutionScore": float(self.cao_execution_score or 0),
            "caoDisciplineScore": float(self.cao_discipline_score or 0),
            "caoSpecialScore": float(self.cao_special_score or 0),
            "caoTotalScore": float(self.cao_total_score or 0),
            "caoRemarks": self.cao_remarks,
            "caoReviewerUserId": self.cao_reviewer_user_id,
            "caoReviewerName": self.cao_reviewer_name,
            "caoReviewedAt": self.cao_reviewed_at.isoformat() if self.cao_reviewed_at else None,
            "totalScore": float(self.total_score or 0),
            "grade": self.grade or "मूल्याङ्कन बाँकी",
            "status": self.status or "draft",
            "createdAt": self.created_at.isoformat() if self.created_at else None,
            "updatedAt": self.updated_at.isoformat() if self.updated_at else None,
        }
