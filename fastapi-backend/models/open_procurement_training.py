"""SQLAlchemy models for Integrated Public e-Procurement, Consultancy & Open Training Portal."""
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Integer, Numeric, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.types import JSON

from core.database import Base

JsonType = JSONB().with_variant(JSON, "sqlite")


class VendorRoster(Base):
    __tablename__ = "vendor_rosters"

    id = Column(String, primary_key=True, index=True)
    tenant_id = Column(String, index=True, nullable=False)
    firm_name = Column(String(220), nullable=False)
    contact_person = Column(String(140), nullable=True)
    pan_vat_no = Column(String(60), index=True, nullable=False)
    registration_no = Column(String(80), nullable=True)
    tax_clearance_fy = Column(String(40), nullable=True)
    tax_clearance_url = Column(String(300), nullable=True)
    registration_doc_url = Column(String(300), nullable=True)
    vendor_type = Column(String(40), default="supplier")  # supplier | contractor | consultant
    sector_category = Column(String(120), default="सामान्य आपूर्ति")
    ward_no = Column(Integer, default=0)
    address = Column(String(220), nullable=True)
    phone = Column(String(40), nullable=True)
    email = Column(String(140), nullable=True)
    roster_token = Column(String(60), index=True, nullable=False)
    approval_status = Column(String(30), default="pending")  # pending | approved | rejected
    reviewed_by = Column(String(140), nullable=True)
    reviewed_at = Column(DateTime, nullable=True)
    remarks = Column(Text, nullable=True)
    created_at = Column("createdAt", DateTime, default=datetime.utcnow)
    updated_at = Column("updatedAt", DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_public_dict(self):
        return {
            "id": self.id,
            "firmName": self.firm_name,
            "vendorType": self.vendor_type,
            "sectorCategory": self.sector_category,
            "wardNo": int(self.ward_no or 0),
            "address": self.address or "",
            "rosterToken": self.roster_token,
            "approvalStatus": self.approval_status,
        }

    def to_dict(self):
        return {
            "id": self.id,
            "tenantId": self.tenant_id,
            "firmName": self.firm_name,
            "contactPerson": self.contact_person or "",
            "panVatNo": self.pan_vat_no,
            "registrationNo": self.registration_no or "",
            "taxClearanceFy": self.tax_clearance_fy or "",
            "taxClearanceUrl": self.tax_clearance_url,
            "registrationDocUrl": self.registration_doc_url,
            "vendorType": self.vendor_type,
            "sectorCategory": self.sector_category,
            "wardNo": int(self.ward_no or 0),
            "address": self.address or "",
            "phone": self.phone or "",
            "email": self.email or "",
            "rosterToken": self.roster_token,
            "approvalStatus": self.approval_status,
            "reviewedBy": self.reviewed_by or "",
            "reviewedAt": self.reviewed_at.isoformat() if self.reviewed_at else None,
            "remarks": self.remarks or "",
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }


class ProcurementNotice(Base):
    __tablename__ = "procurement_notices"

    id = Column(String, primary_key=True, index=True)
    tenant_id = Column(String, index=True, nullable=False)
    fiscal_year = Column(String(40), index=True, nullable=False)
    notice_no = Column(String(80), index=True, nullable=False)
    title = Column(Text, nullable=False)
    notice_type = Column(String(30), default="goods")  # goods | works | consulting
    procurement_method = Column(String(40), default="sq")  # sq | ncb | direct | consulting
    estimated_amount_npr = Column(Numeric(15, 2), default=0)
    boq_tor_summary = Column(Text, nullable=True)
    boq_items_json = Column(JsonType, default=list)
    tor_doc_url = Column(String(300), nullable=True)
    publish_date_bs = Column(String(30), nullable=True)
    deadline_date_bs = Column(String(30), nullable=True)
    deadline_at = Column(DateTime, nullable=True)
    status = Column(String(30), default="open")  # draft | open | evaluation | awarded | closed
    linked_procurement_id = Column(String(80), nullable=True)
    awarded_submission_id = Column(String(80), nullable=True)
    created_at = Column("createdAt", DateTime, default=datetime.utcnow)
    updated_at = Column("updatedAt", DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def is_deadline_passed(self) -> bool:
        if self.status not in ("open", "advertised"):
            return True
        if self.deadline_at and datetime.utcnow() > self.deadline_at:
            return True
        return False

    def to_dict(self):
        return {
            "id": self.id,
            "tenantId": self.tenant_id,
            "fiscalYear": self.fiscal_year,
            "noticeNo": self.notice_no,
            "title": self.title,
            "noticeType": self.notice_type,
            "procurementMethod": self.procurement_method,
            "estimatedAmountNpr": float(self.estimated_amount_npr or 0),
            "boqTorSummary": self.boq_tor_summary or "",
            "boqItems": self.boq_items_json or [],
            "torDocUrl": self.tor_doc_url,
            "publishDateBs": self.publish_date_bs or "",
            "deadlineDateBs": self.deadline_date_bs or "",
            "deadlineAt": self.deadline_at.isoformat() if self.deadline_at else None,
            "isAcceptingSubmissions": not self.is_deadline_passed(),
            "status": self.status,
            "linkedProcurementId": self.linked_procurement_id,
            "awardedSubmissionId": self.awarded_submission_id,
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }


class VendorSubmission(Base):
    __tablename__ = "vendor_submissions"

    id = Column(String, primary_key=True, index=True)
    tenant_id = Column(String, index=True, nullable=False)
    notice_id = Column(String(80), index=True, nullable=False)
    vendor_id = Column(String(80), index=True, nullable=True)
    vendor_name = Column(String(220), nullable=False)
    pan_vat_no = Column(String(60), nullable=False)
    phone = Column(String(40), nullable=True)
    email = Column(String(140), nullable=True)
    submission_code = Column(String(60), index=True, nullable=False)
    item_rates_json = Column(JsonType, default=list)
    quoted_amount_npr = Column(Numeric(15, 2), default=0)
    technical_proposal_summary = Column(Text, nullable=True)
    technical_doc_url = Column(String(300), nullable=True)
    financial_doc_url = Column(String(300), nullable=True)
    sealed_lock_status = Column(String(30), default="sealed")  # sealed | opened
    technical_score = Column(Numeric(6, 2), default=0)
    financial_score = Column(Numeric(6, 2), default=0)
    total_score = Column(Numeric(6, 2), default=0)
    evaluation_rank = Column(Integer, nullable=True)
    selection_result = Column(String(30), default="submitted")  # submitted | qualified | disqualified | selected | rejected
    evaluator_remarks = Column(Text, nullable=True)
    submitted_at = Column(DateTime, default=datetime.utcnow)
    created_at = Column("createdAt", DateTime, default=datetime.utcnow)
    updated_at = Column("updatedAt", DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_public_track_dict(self):
        return {
            "submissionCode": self.submission_code,
            "noticeId": self.notice_id,
            "vendorName": self.vendor_name,
            "sealedLockStatus": self.sealed_lock_status,
            "selectionResult": self.selection_result,
            "evaluationRank": self.evaluation_rank,
            "submittedAt": self.submitted_at.isoformat() if self.submitted_at else None,
        }

    def to_dict(self):
        return {
            "id": self.id,
            "tenantId": self.tenant_id,
            "noticeId": self.notice_id,
            "vendorId": self.vendor_id,
            "vendorName": self.vendor_name,
            "panVatNo": self.pan_vat_no,
            "phone": self.phone or "",
            "email": self.email or "",
            "submissionCode": self.submission_code,
            "itemRates": self.item_rates_json or [],
            "quotedAmountNpr": float(self.quoted_amount_npr or 0),
            "technicalProposalSummary": self.technical_proposal_summary or "",
            "technicalDocUrl": self.technical_doc_url,
            "financialDocUrl": self.financial_doc_url,
            "sealedLockStatus": self.sealed_lock_status,
            "technicalScore": float(self.technical_score or 0),
            "financialScore": float(self.financial_score or 0),
            "totalScore": float(self.total_score or 0),
            "evaluationRank": self.evaluation_rank,
            "selectionResult": self.selection_result,
            "evaluatorRemarks": self.evaluator_remarks or "",
            "submittedAt": self.submitted_at.isoformat() if self.submitted_at else None,
        }


class TrainingProgram(Base):
    __tablename__ = "training_programs"

    id = Column(String, primary_key=True, index=True)
    tenant_id = Column(String, index=True, nullable=False)
    fiscal_year = Column(String(40), index=True, nullable=False)
    program_code = Column(String(60), index=True, nullable=False)
    title = Column(Text, nullable=False)
    sector_theme = Column(String(120), default="सीप विकास र स्वरोजगार")
    trainer_or_institute = Column(String(180), nullable=False)
    quota_seats = Column(Integer, default=30)
    target_group = Column(String(140), default="बेरोजगार युवा, महिला तथा लक्षित वर्ग")
    venue = Column(String(200), nullable=False)
    ward_no = Column(Integer, default=0)
    start_date_bs = Column(String(30), nullable=True)
    end_date_bs = Column(String(30), nullable=True)
    application_deadline_bs = Column(String(30), nullable=True)
    application_deadline_at = Column(DateTime, nullable=True)
    duration_days = Column(Integer, default=7)
    description = Column(Text, nullable=True)
    status = Column(String(30), default="open")  # open | ongoing | completed | closed
    created_at = Column("createdAt", DateTime, default=datetime.utcnow)
    updated_at = Column("updatedAt", DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def is_accepting_applications(self) -> bool:
        if self.status != "open":
            return False
        if self.application_deadline_at and datetime.utcnow() > self.application_deadline_at:
            return False
        return True

    def to_dict(self):
        return {
            "id": self.id,
            "tenantId": self.tenant_id,
            "fiscalYear": self.fiscal_year,
            "programCode": self.program_code,
            "title": self.title,
            "sectorTheme": self.sector_theme,
            "trainerOrInstitute": self.trainer_or_institute,
            "quotaSeats": int(self.quota_seats or 0),
            "targetGroup": self.target_group,
            "venue": self.venue,
            "wardNo": int(self.ward_no or 0),
            "startDateBs": self.start_date_bs or "",
            "endDateBs": self.end_date_bs or "",
            "applicationDeadlineBs": self.application_deadline_bs or "",
            "applicationDeadlineAt": self.application_deadline_at.isoformat() if self.application_deadline_at else None,
            "isAcceptingApplications": self.is_accepting_applications(),
            "durationDays": int(self.duration_days or 0),
            "description": self.description or "",
            "status": self.status,
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }


class TrainingApplication(Base):
    __tablename__ = "training_applications"

    id = Column(String, primary_key=True, index=True)
    tenant_id = Column(String, index=True, nullable=False)
    program_id = Column(String(80), index=True, nullable=False)
    registration_code = Column(String(60), index=True, nullable=False)
    applicant_name = Column(String(180), nullable=False)
    citizenship_no = Column(String(60), index=True, nullable=False)
    ward_no = Column(Integer, default=1)
    phone = Column(String(40), nullable=False)
    email = Column(String(140), nullable=True)
    target_category = Column(String(80), default="खुला")
    qualification = Column(String(140), nullable=True)
    motivation = Column(Text, nullable=True)
    supporting_doc_url = Column(String(300), nullable=True)
    selection_status = Column(String(30), default="applied")  # applied | shortlisted | selected | rejected
    attendance_percent = Column(Numeric(6, 2), default=0)
    completion_result = Column(String(40), default="pending")  # pending | completed | incomplete
    admin_remarks = Column(Text, nullable=True)
    applied_at = Column(DateTime, default=datetime.utcnow)
    created_at = Column("createdAt", DateTime, default=datetime.utcnow)
    updated_at = Column("updatedAt", DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_public_track_dict(self):
        return {
            "registrationCode": self.registration_code,
            "programId": self.program_id,
            "applicantName": self.applicant_name,
            "wardNo": int(self.ward_no or 0),
            "targetCategory": self.target_category,
            "selectionStatus": self.selection_status,
            "attendancePercent": float(self.attendance_percent or 0),
            "completionResult": self.completion_result,
            "appliedAt": self.applied_at.isoformat() if self.applied_at else None,
        }

    def to_dict(self):
        return {
            "id": self.id,
            "tenantId": self.tenant_id,
            "programId": self.program_id,
            "registrationCode": self.registration_code,
            "applicantName": self.applicant_name,
            "citizenshipNo": self.citizenship_no,
            "wardNo": int(self.ward_no or 0),
            "phone": self.phone,
            "email": self.email or "",
            "targetCategory": self.target_category,
            "qualification": self.qualification or "",
            "motivation": self.motivation or "",
            "supportingDocUrl": self.supporting_doc_url,
            "selectionStatus": self.selection_status,
            "attendancePercent": float(self.attendance_percent or 0),
            "completionResult": self.completion_result,
            "adminRemarks": self.admin_remarks or "",
            "appliedAt": self.applied_at.isoformat() if self.applied_at else None,
        }


class TrainingCertificate(Base):
    __tablename__ = "training_certificates"

    id = Column(String, primary_key=True, index=True)
    tenant_id = Column(String, index=True, nullable=False)
    program_id = Column(String(80), index=True, nullable=False)
    application_id = Column(String(80), index=True, nullable=False)
    certificate_no = Column(String(80), index=True, nullable=False)
    qr_token = Column(String(100), unique=True, index=True, nullable=False)
    participant_name = Column(String(180), nullable=False)
    citizenship_no = Column(String(60), nullable=False)
    ward_no = Column(Integer, default=1)
    training_title = Column(Text, nullable=False)
    trainer_or_institute = Column(String(180), nullable=True)
    start_date_bs = Column(String(30), nullable=True)
    end_date_bs = Column(String(30), nullable=True)
    attendance_percent = Column(Numeric(6, 2), default=100)
    grade_or_remark = Column(String(80), default="सफलतापूर्वक सम्पन्न")
    issued_date_bs = Column(String(30), nullable=True)
    issued_by_name = Column(String(140), nullable=True)
    issued_at = Column(DateTime, default=datetime.utcnow)
    is_revoked = Column(Boolean, default=False)

    def to_dict(self, mask_citizenship: bool = False):
        cit = self.citizenship_no or ""
        if mask_citizenship and len(cit) > 4:
            cit = f"{'*' * (len(cit) - 4)}{cit[-4:]}"
        return {
            "id": self.id,
            "tenantId": self.tenant_id,
            "programId": self.program_id,
            "applicationId": self.application_id,
            "certificateNo": self.certificate_no,
            "qrToken": self.qr_token,
            "participantName": self.participant_name,
            "citizenshipNo": cit,
            "wardNo": int(self.ward_no or 0),
            "trainingTitle": self.training_title,
            "trainerOrInstitute": self.trainer_or_institute or "",
            "startDateBs": self.start_date_bs or "",
            "endDateBs": self.end_date_bs or "",
            "attendancePercent": float(self.attendance_percent or 0),
            "gradeOrRemark": self.grade_or_remark,
            "issuedDateBs": self.issued_date_bs or "",
            "issuedByName": self.issued_by_name or "",
            "issuedAt": self.issued_at.isoformat() if self.issued_at else None,
            "isRevoked": bool(self.is_revoked),
        }
