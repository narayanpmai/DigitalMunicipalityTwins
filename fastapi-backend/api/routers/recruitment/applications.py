"""Candidate application submission, document resubmission, admin verification, and HRMS onboarding."""

import datetime
import json
import logging
import os
import re
import time
from typing import List, Optional
import uuid

logger = logging.getLogger(__name__)

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import desc, or_
from sqlalchemy.orm import Session

from api.routers.auth import require_roles
from api.routers.recruitment.helpers import (
    _NEP_DIGIT_TRANS,
    RECRUITMENT_ADMIN_ROLES,
    require_recruitment_access,
    calculate_application_fee,
    find_application_by_id_or_no,
    get_or_create_recruitment_chalani,
    is_vacancy_deadline_expired,
    mark_application_paid_and_issue_receipt,
    record_audit,
)
from core.database import get_db
from core.tenant import TenantContext, get_tenant_context
from core.branch_ssot import resolve_official_branch
from models.employee import Employee
from models.recruitment import (
    JobApplication,
    RecruitmentApplicationSelection,
    RecruitmentSelectionDecision,
    VacancyAnnouncement,
)
from models.user import User
from schemas.recruitment import (
    ApplicationVerificationUpdate,
    CandidateDocumentResubmitRequest,
    JobApplicationCreate,
    JobApplicationSchema,
    JobApplicationUpdate,
    OnboardToHrmsRequest,
    RemoveFromHrmsRequest,
    ServiceContractUpdateRequest,
    VacancySelectionDecisionRequest,
)

router = APIRouter()

_SELECTION_ATTRS = (
    "written_score",
    "practical_score",
    "interview_score",
    "total_score",
    "merit_rank",
    "selection_status",
    "alternate_rank",
    "selection_decision_no",
    "selection_decision_date_bs",
    "selection_remarks",
    "contract_no",
    "contract_start_date_bs",
    "contract_end_date_bs",
    "contract_salary_npr",
    "contract_department",
    "contract_signed_date_bs",
    "contract_terms_json",
)


def _attach_selection_fields(db: Session, apps: List[JobApplication]) -> List[JobApplication]:
    """Batch-hydrates selection/merit/alternate/contract attributes onto JobApplication instances."""
    if not apps:
        return apps
    app_ids = [str(a.id) for a in apps]
    sel_rows = (
        db.query(RecruitmentApplicationSelection)
        .filter(RecruitmentApplicationSelection.application_id.in_(app_ids))
        .all()
    )
    by_app = {str(s.application_id): s for s in sel_rows}
    for a in apps:
        sel = by_app.get(str(a.id))
        for attr in _SELECTION_ATTRS:
            val = getattr(sel, attr, None) if sel is not None else None
            if val is not None and attr in ("written_score", "practical_score", "interview_score", "total_score", "contract_salary_npr"):
                val = float(val)
            setattr(a, attr, val)
    return apps


@router.post("/apply-draft", response_model=JobApplicationSchema)
@router.post("/apply", response_model=JobApplicationSchema)
def submit_or_draft_application(
    data: JobApplicationCreate,
    request: Request,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """
    Creates an application in UNPAID / DRAFT status with exact fee calculation.
    Application is only CONFIRMED once payment is verified.
    """
    vac = None
    if data.vacancy_id:
        cond = [VacancyAnnouncement.id == data.vacancy_id, VacancyAnnouncement.vacancy_no == data.vacancy_id]
        vac = db.query(VacancyAnnouncement).filter(or_(*cond)).first()
    elif data.vacancy_no:
        vac = db.query(VacancyAnnouncement).filter(VacancyAnnouncement.vacancy_no == data.vacancy_no).first()

    if vac:
        if is_vacancy_deadline_expired(vac):
            if "खुला" in (vac.status or ""):
                vac.status = "म्याद सकिएको (Closed)"
                db.add(vac)
                db.commit()
            raise HTTPException(
                status_code=400,
                detail=f"माफ गर्नुहोस्, '{vac.title}' (विज्ञापन नं: {vac.vacancy_no}) को दरखास्त दिने अन्तिम मिति ({vac.deadline_date_bs}) समाप्त भइसकेकोले अनलाइन आवेदन बन्द गरिएको छ।",
            )
        if "खुला" not in (vac.status or ""):
            raise HTTPException(
                status_code=400,
                detail=f"माफ गर्नुहोस्, '{vac.title}' विज्ञापन हाल '{vac.status}' अवस्थामा रहेकोले अनलाइन दरखास्त दिन मिल्दैन।",
            )

    vacancy_no = data.vacancy_no or (vac.vacancy_no if vac else "२०८३/०८४")
    post_title = data.post_title or (vac.title if vac else "पद")

    app_tenant = (
        vac.tenant_id
        if (vac and vac.tenant_id)
        else (ctx.effective_tenant_id if (ctx.effective_tenant_id and ctx.effective_tenant_id not in ("all", "*")) else "")
    )
    if not app_tenant:
        raise HTTPException(status_code=400, detail="पालिका पहिचान (tenant_id) स्पष्ट नभएकोले दरखास्त दर्ता गर्न सकिएन।")

    if data.citizenship_no:
        existing = db.query(JobApplication).filter(
            JobApplication.vacancy_no == vacancy_no,
            JobApplication.citizenship_no == data.citizenship_no.strip(),
            JobApplication.payment_status == "PAID",
            JobApplication.tenant_id == app_tenant,
        ).first()
        if existing:
            raise HTTPException(
                status_code=400,
                detail=f"उल्लेखित नागरिकता नं ({data.citizenship_no}) बाट यो विज्ञापनमा पहिले नै दरखास्त पेश भई दस्तुर भुक्तानी भइसकेको छ (दरखास्त नं: {existing.application_no})।",
            )

    fy_year = "2083"
    if vac and vac.vacancy_no:
        m = re.search(r"(२०\d{2})", vac.vacancy_no)
        if m:
            fy_year = m.group(1).translate(_NEP_DIGIT_TRANS)

    prefix = "PTRM" if (app_tenant == "panchpokhari" or not app_tenant) else f"APP-{app_tenant.upper()}"
    count = db.query(JobApplication).filter(JobApplication.tenant_id == app_tenant).count() + 1
    application_no = f"{prefix}-{fy_year}-{count:04d}"

    total_fee = calculate_application_fee(vac, data.inclusive_categories)

    new_app = JobApplication(
        id=str(uuid.uuid4()),
        tenant_id=app_tenant,
        application_no=application_no,
        vacancy_id=vac.id if vac else data.vacancy_id,
        vacancy_no=vacancy_no,
        post_title=post_title,
        exam_center=vac.exam_center if vac else None,
        exam_date_time=vac.exam_date_bs if vac else None,
        full_name_np=data.full_name_np,
        full_name_en=data.full_name_en,
        dob_bs=data.dob_bs,
        gender=data.gender or "पुरुष",
        citizenship_no=data.citizenship_no,
        citizenship_district=data.citizenship_district,
        contact_phone=data.contact_phone,
        email=data.email,
        permanent_address=data.permanent_address,
        temporary_address=data.temporary_address,
        qualification_title=data.qualification_title,
        board_university=data.board_university,
        passed_year_bs=data.passed_year_bs,
        division_gpa=data.division_gpa,
        council_reg_no=data.council_reg_no,
        teaching_license_no=data.teaching_license_no,
        experience_years=data.experience_years or 0,
        inclusive_categories=data.inclusive_categories,
        payment_method=data.payment_method or "Fonepay QR / ConnectIPS / eSewa",
        payment_voucher_no=data.payment_voucher_no or f"TXN-{uuid.uuid4().hex[:8].upper()}",
        payment_status="UNPAID",
        application_status="DRAFT",
        paid_amount=total_fee,
        photo_url=data.photo_url,
        signature_url=data.signature_url,
        citizenship_doc_url=data.citizenship_doc_url,
        qualification_doc_url=data.qualification_doc_url,
        application_letter_doc_url=data.application_letter_doc_url,
        teaching_license_doc_url=data.teaching_license_doc_url,
        council_doc_url=data.council_doc_url,
        experience_doc_url=data.experience_doc_url,
        payment_voucher_doc_url=data.payment_voucher_doc_url,
        documents_json=data.documents_json,
        status="शुल्क भुक्तानी हुन बाँकी (Unpaid)",
    )
    db.add(new_app)
    db.commit()
    db.refresh(new_app)

    record_audit(
        db=db,
        entity_type="APPLICATION",
        entity_id=new_app.application_no,
        action="DRAFT_CREATED",
        performed_by="CANDIDATE",
        details=f"Draft application created for {new_app.full_name_np}, fee: Rs. {total_fee}",
        ip_address=request.client.host if request.client else None,
        tenant_id=app_tenant,
    )

    return new_app


@router.get("/applications", response_model=List[JobApplicationSchema])
def list_applications(
    vacancy_id: Optional[str] = None,
    status: Optional[str] = None,
    payment_status: Optional[str] = None,
    search: Optional[str] = None,
    current_user: User = Depends(require_recruitment_access),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    query = ctx.filter_query(db.query(JobApplication), JobApplication)
    if vacancy_id and vacancy_id != "all":
        query = query.filter(
            or_(
                JobApplication.vacancy_id == vacancy_id,
                JobApplication.vacancy_no == vacancy_id,
            )
        )
    if status and status != "all":
        query = query.filter(JobApplication.status.like(f"%{status}%"))
    if payment_status and payment_status != "all":
        query = query.filter(JobApplication.payment_status == payment_status)
    if search:
        s = f"%{search}%"
        query = query.filter(
            or_(
                JobApplication.full_name_np.ilike(s),
                JobApplication.application_no.ilike(s),
                JobApplication.contact_phone.ilike(s),
                JobApplication.citizenship_no.ilike(s),
                JobApplication.post_title.ilike(s),
                JobApplication.receipt_no.ilike(s),
            )
        )
    apps = query.order_by(desc(JobApplication.created_at)).all()
    return _attach_selection_fields(db, apps)


@router.put("/applications/{application_id}/verify", response_model=JobApplicationSchema)
def verify_job_application(
    application_id: str,
    data: ApplicationVerificationUpdate,
    request: Request,
    current_user: User = Depends(require_recruitment_access),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    app = find_application_by_id_or_no(db, application_id, ctx)
    if not app:
        raise HTTPException(status_code=404, detail="दरखास्त फेला परेन।")

    app.status = data.status
    if data.rejection_reason is not None:
        app.rejection_reason = data.rejection_reason

    if "स्वीकृत" in data.status:
        if not app.approved_at:
            app.approved_at = datetime.datetime.utcnow()
        vac = db.query(VacancyAnnouncement).filter(
            or_(
                VacancyAnnouncement.id == app.vacancy_id,
                VacancyAnnouncement.vacancy_no == app.vacancy_no,
            )
        ).first()

        fy_year = "2083"
        if vac and vac.vacancy_no:
            m = re.search(r"(२०\d{2})", vac.vacancy_no)
            if m:
                fy_year = m.group(1).translate(_NEP_DIGIT_TRANS)

        if data.admit_card_roll_no:
            app.admit_card_roll_no = data.admit_card_roll_no
        elif not app.admit_card_roll_no:
            count = ctx.filter_query(
                db.query(JobApplication).filter(JobApplication.admit_card_roll_no.isnot(None)),
                JobApplication,
            ).count() + 1
            app.admit_card_roll_no = f"{fy_year}-ROLL-{count:03d}"

        if data.chalani_no:
            app.chalani_no = data.chalani_no
        elif not app.chalani_no:
            fy = "२०८३/०८४"
            if vac and vac.vacancy_no:
                m = re.search(r"(२०\d{2}/\d{3})", vac.vacancy_no)
                if m:
                    fy = m.group(1)
            app.chalani_no = get_or_create_recruitment_chalani(
                db=db, app=app, fiscal_year=fy, tenant_id=app.tenant_id
            )

        app.exam_center = data.exam_center or (vac.exam_center if vac and vac.exam_center else None) or app.exam_center
        app.exam_date_time = data.exam_date_time or (vac.exam_date_bs if vac and vac.exam_date_bs else None) or app.exam_date_time
    elif "अस्वीकृत" in data.status:
        app.admit_card_roll_no = None

    if data.confirm_payment or ("स्वीकृत" in data.status and app.payment_status != "PAID"):
        mark_application_paid_and_issue_receipt(
            db=db, app=app, ctx=ctx, gateway_ref_prefix="OFFICE-VERIFY"
        )

    db.commit()
    db.refresh(app)

    record_audit(
        db=db,
        entity_type="APPLICATION",
        entity_id=app.application_no,
        action="DECISION_" + ("APPROVED" if "स्वीकृत" in data.status else "REJECTED"),
        performed_by=f"ADMIN:{current_user.email}",
        details=f"Verification decision: {data.status}, Roll: {app.admit_card_roll_no}, Payment: {app.payment_status}",
        ip_address=request.client.host if request.client else None,
        tenant_id=app.tenant_id,
    )

    return app


@router.post("/applications/{application_id}/confirm-payment")
def confirm_application_payment(
    application_id: str,
    request: Request,
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_recruitment_access),
    db: Session = Depends(get_db),
):
    """Verify payment in one click from applications table or review modal."""
    app = find_application_by_id_or_no(db, application_id, ctx)
    if not app:
        raise HTTPException(status_code=404, detail="दरखास्त फेला परेन।")

    mark_application_paid_and_issue_receipt(
        db=db, app=app, ctx=ctx, gateway_ref_prefix="OFFICE-CONFIRM"
    )

    db.commit()
    db.refresh(app)

    record_audit(
        db=db,
        entity_type="APPLICATION",
        entity_id=app.application_no,
        action="PAYMENT_CONFIRMED",
        performed_by=f"ADMIN:{current_user.email}",
        details=f"Payment manually verified and marked PAID by admin {current_user.email}, receipt: {app.receipt_no}",
        ip_address=request.client.host if request.client else None,
        tenant_id=app.tenant_id,
    )

    return {
        "success": True,
        "message": f"दरखास्त नं {app.application_no} को भुक्तानी प्रमाणित भई रसिद नं {app.receipt_no} जारी भयो।",
        "receiptNo": app.receipt_no,
        "paymentStatus": "PAID",
        "paidAmount": float(app.paid_amount or 0),
    }


_DOC_RESUBMIT_FIELD_MAP = {
    "teaching_license": ("teaching_license_doc_url", "अध्यापन अनुमति पत्र"),
    "teaching_license_doc_url": ("teaching_license_doc_url", "अध्यापन अनुमति पत्र"),
    "application_letter": ("application_letter_doc_url", "निवेदन"),
    "application_letter_doc_url": ("application_letter_doc_url", "निवेदन"),
    "qualification": ("qualification_doc_url", "शैक्षिक योग्यता"),
    "qualification_doc_url": ("qualification_doc_url", "शैक्षिक योग्यता"),
    "citizenship_front": ("citizenship_doc_url", "नागरिकता (अगाडि)"),
    "citizenship_doc_url": ("citizenship_doc_url", "नागरिकता (अगाडि)"),
    "voucher": ("payment_voucher_doc_url", "राजस्व भौचर"),
    "payment_voucher_doc_url": ("payment_voucher_doc_url", "राजस्व भौचर"),
    "payment_voucher_url": ("payment_voucher_doc_url", "राजस्व भौचर"),
    "photo": ("photo_url", "पासपोर्ट फोटो"),
    "photo_url": ("photo_url", "पासपोर्ट फोटो"),
    "photo_doc_url": ("photo_url", "पासपोर्ट फोटो"),
    "council": ("council_doc_url", "काउन्सिल दर्ता प्रमाणपत्र"),
    "council_doc_url": ("council_doc_url", "काउन्सिल दर्ता प्रमाणपत्र"),
    "experience": ("experience_doc_url", "अनुभव / तालिम प्रमाणपत्र"),
    "experience_doc_url": ("experience_doc_url", "अनुभव / तालिम प्रमाणपत्र"),
}


@router.post("/applications/{application_id}/resubmit-document")
def resubmit_candidate_document(
    application_id: str,
    payload: CandidateDocumentResubmitRequest,
    request: Request,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """
    उम्मेदवारद्वारा अपूरो कागजात मात्र सुरक्षित रूपमा पुनः अपलोड गर्ने सुविधा (Correction Window).
    व्यक्तिगत विवरण, पद र आवेदन शुल्क अपरिवर्तनीय रहन्छ।
    """
    app = find_application_by_id_or_no(db, application_id, ctx)
    if not app:
        raise HTTPException(status_code=404, detail="दरखास्त फेला परेन।")

    auth_input = (payload.phone_or_citizenship or "").strip()
    cand_phone = (app.contact_phone or "").strip()
    cand_cit = (app.citizenship_no or "").strip()
    if auth_input != cand_phone and auth_input != cand_cit:
        raise HTTPException(
            status_code=403,
            detail="सुरक्षा प्रमाणीकरण असफल: दरखास्तमा दर्ता भएको फोन वा नागरिकता नम्बर प्रविष्ट गर्नुहोस्।",
        )

    dt = payload.doc_type
    if dt in ("citizenship_back", "citizenship_back_doc_url"):
        if not app.citizenship_doc_url:
            app.citizenship_doc_url = payload.new_doc_url
        doc_label = "नागरिकता (पछाडि)"
    elif dt in _DOC_RESUBMIT_FIELD_MAP:
        attr_name, doc_label = _DOC_RESUBMIT_FIELD_MAP[dt]
        setattr(app, attr_name, payload.new_doc_url)
    else:
        app.qualification_doc_url = payload.new_doc_url
        doc_label = dt

    try:
        docs_dict = json.loads(app.documents_json) if app.documents_json else {}
        docs_dict[dt] = payload.new_doc_url
        app.documents_json = json.dumps(docs_dict, ensure_ascii=False)
    except Exception as exc:
        logger.warning("Failed to update documents_json for application %s: %s", app.id, exc)

    app.status = "पुनः पेश (Resubmitted / Pending Review)"
    prev_notes = app.rejection_reason or ""
    correction_note = f"[उम्मेदवारद्वारा {doc_label} पुनः पेश गरिएको: {payload.candidate_remarks or 'सच्याइएको कागजात संलग्न'}]"
    app.rejection_reason = f"{prev_notes}\n{correction_note}".strip()

    db.commit()
    db.refresh(app)

    record_audit(
        db=db,
        entity_type="APPLICATION",
        entity_id=app.application_no,
        action="DOC_RESUBMITTED",
        performed_by=f"CANDIDATE:{app.application_no}",
        details=f"Document re-uploaded: {doc_label}. Status set to Resubmitted.",
        ip_address=request.client.host if request.client else None,
        tenant_id=app.tenant_id,
    )

    return {
        "success": True,
        "message": f"{doc_label} सफलतापूर्वक पुनः पेश भयो। प्रशासनबाट रुजु गरिनेछ।",
        "applicationNo": app.application_no,
        "status": app.status,
        "updatedDocUrl": payload.new_doc_url,
    }


@router.put("/applications/{application_id}", response_model=JobApplicationSchema)
def update_job_application(
    application_id: str,
    data: JobApplicationUpdate,
    request: Request,
    current_user: User = Depends(require_recruitment_access),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    app = find_application_by_id_or_no(db, application_id, ctx)
    if not app:
        raise HTTPException(status_code=404, detail="दरखास्त फेला परेन।")

    update_dict = data.dict(exclude_unset=True)
    for key, value in update_dict.items():
        if value is not None and hasattr(app, key):
            setattr(app, key, value)

    db.commit()
    db.refresh(app)

    record_audit(
        db=db,
        entity_type="APPLICATION",
        entity_id=app.application_no,
        action="UPDATE",
        performed_by=f"ADMIN:{current_user.email}",
        details=f"Application updated: {app.application_no}",
        ip_address=request.client.host if request.client else None,
        tenant_id=app.tenant_id,
    )

    return app


@router.delete("/applications/{application_id}")
def delete_job_application(
    application_id: str,
    request: Request,
    current_user: User = Depends(require_recruitment_access),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    app = find_application_by_id_or_no(db, application_id, ctx)
    if not app:
        raise HTTPException(status_code=404, detail="दरखास्त फेला परेन।")

    app_no = app.application_no
    app_tenant = app.tenant_id
    db.delete(app)
    db.commit()

    record_audit(
        db=db,
        entity_type="APPLICATION",
        entity_id=app_no,
        action="DELETE",
        performed_by=f"ADMIN:{current_user.email}",
        details=f"Application deleted: {app_no}",
        ip_address=request.client.host if request.client else None,
        tenant_id=app_tenant,
    )

    return {"message": "दरखास्त आवेदन सफलतापूर्वक हटाइयो।", "success": True}


@router.post("/applications/{application_id}/onboard-to-hrms")
def onboard_candidate_to_hrms(
    application_id: str,
    data: OnboardToHrmsRequest,
    request: Request,
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_recruitment_access),
    db: Session = Depends(get_db),
):
    """Onboard selected candidate from recruitment application into HRMS (employees table)."""
    app = find_application_by_id_or_no(db, application_id, ctx)
    if not app:
        raise HTTPException(status_code=404, detail="दरखास्त आवेदन फेला परेन।")

    emp_id = (data.employee_id or "").strip()
    if not emp_id:
        total_emp_count = ctx.filter_query(db.query(Employee), Employee).count()
        emp_id = f"EMP-2081-{total_emp_count + 1:04d}"

    existing = ctx.filter_query(db.query(Employee).filter(Employee.employee_id == emp_id), Employee).first()
    if existing:
        if app.onboarded_employee_id == emp_id:
            return {
                "success": True,
                "message": f"उम्मेदवार पहिले नै कर्मचारी संकेत नं {emp_id} मा दर्ता भइसकेको छ।",
                "employeeId": emp_id,
                "alreadyOnboarded": True,
            }
        emp_id = f"{emp_id}-{int(time.time()) % 1000}"

    uploaded_at = data.appointment_date_bs or "२०८१-०८-०१"
    doc_specs = [
        (app.citizenship_doc_url, "नागरिकता प्रमाणपत्र (Citizenship)", "citizenship", "citizenship.pdf", f"दरखास्त आवेदन {app.application_no} बाट स्वतः आयात गरिएको"),
        (app.qualification_doc_url, f"शैक्षिक योग्यता ({app.qualification_title or 'प्रमाणपत्र'})", "academic", "academic.pdf", f"बोर्ड/विश्वविद्यालय: {app.board_university or '-'}, श्रेणी: {app.division_gpa or '-'}"),
        (app.application_letter_doc_url, "निवेदन (Application Letter)", "other", "nivedan.pdf", "हस्तलिखित/टाइप निवेदन"),
        (app.teaching_license_doc_url, "अध्यापन अनुमति पत्र (Teaching License)", "tor", "teaching_license.pdf", f"अध्यापन अनुमति पत्र नं: {app.teaching_license_no or '-'}"),
        (app.council_doc_url, "काउन्सिल दर्ता प्रमाणपत्र (Council Registration)", "tor", "council.pdf", f"काउन्सिल दर्ता नं: {app.council_reg_no or '-'}"),
        (app.experience_doc_url, "अनुभव तथा तालिम प्रमाणपत्र", "training", "experience.pdf", f"अनुभव: {app.experience_years or 0} वर्ष"),
    ]
    docs_list = [
        {
            "id": str(uuid.uuid4()),
            "title": title,
            "type": doc_type,
            "fileName": os.path.basename(file_url) if "/" in file_url else fallback_name,
            "fileUrl": file_url,
            "uploadedAtBs": uploaded_at,
            "remarks": remarks,
        }
        for file_url, title, doc_type, fallback_name, remarks in doc_specs
        if file_url
    ]

    emp_tenant = app.tenant_id or (ctx.effective_tenant_id if ctx.effective_tenant_id not in ("all", "*") else "")
    if not emp_tenant:
        raise HTTPException(status_code=400, detail="पालिका पहिचान (tenant_id) स्पष्ट छैन।")
    official_br = resolve_official_branch(db, ctx, raw_name=data.department, fallback_default=True)
    resolved_department = official_br.name if official_br else (data.department or "प्रशासन शाखा")

    new_emp = Employee(
        id=str(uuid.uuid4()),
        employee_id=emp_id,
        full_name=app.full_name_np,
        department=resolved_department,
        designation=data.designation or app.post_title,
        employment_type=data.employment_type or "करार सेवा (Contract)",
        level_grade=data.level_grade or "सहायक पाँचौं (Assistant 5th)",
        service_group=data.service_group or "प्रशासन / प्राविधिक",
        contact_phone=app.contact_phone,
        email=app.email,
        citizenship_no=app.citizenship_no,
        dob_bs=app.dob_bs,
        gender=app.gender or "पुरुष",
        permanent_address=app.permanent_address,
        temporary_address=app.temporary_address,
        appointment_date_bs=uploaded_at,
        join_date_bs=data.join_date_bs or "२०८१-०८-०१",
        service_status="कार्यरत (Active)",
        status="Active",
        photo_url=app.photo_url,
        documents=docs_list,
        tenant_id=emp_tenant,
    )
    db.add(new_emp)

    app.onboarded_employee_id = emp_id
    app.onboarded_at = datetime.datetime.utcnow()
    app.status = "छनोट / पदस्थापन (Onboarded)"

    db.commit()
    db.refresh(new_emp)
    db.refresh(app)

    record_audit(
        db=db,
        entity_type="HRMS_ONBOARDING",
        entity_id=app.application_no,
        action="ONBOARD_TO_HRMS",
        performed_by=f"ADMIN:{current_user.email}",
        details=f"उम्मेदवार {app.full_name_np} (आवेदन: {app.application_no}) लाई नयाँ कर्मचारी संकेत नं {emp_id} मा पदस्थापन/दर्ता गरियो।",
        ip_address=request.client.host if request.client else None,
        tenant_id=emp_tenant,
    )

    return {
        "success": True,
        "message": f"उम्मेदवार {app.full_name_np} लाई कर्मचारी अभिलेख तथा व्यक्तिगत विवरण (HRMS) मा सफलतापूर्वक दर्ता गरियो।",
        "employeeId": emp_id,
        "employee": {
            "id": new_emp.id,
            "employeeId": new_emp.employee_id,
            "fullName": new_emp.full_name,
            "department": new_emp.department,
            "designation": new_emp.designation,
            "employmentType": new_emp.employment_type,
            "levelGrade": new_emp.level_grade,
            "joinDateBs": new_emp.join_date_bs,
        },
    }


def _do_remove_from_hrms(
    db: Session,
    ctx: TenantContext,
    current_user: User,
    request: Request,
    application_id: str,
    delete_employee_record: bool = True,
    reason: str = "",
):
    app = find_application_by_id_or_no(db, application_id, ctx)
    if not app:
        raise HTTPException(status_code=404, detail="दरखास्त आवेदन फेला परेन।")

    prev_emp_id = app.onboarded_employee_id
    if not prev_emp_id:
        raise HTTPException(status_code=400, detail="यो उम्मेदवार HRMS मा दर्ता भएको छैन।")

    emp_deleted = False
    emp_deactivated = False
    emp_row = ctx.filter_query(db.query(Employee).filter(Employee.employee_id == prev_emp_id), Employee).first()
    if emp_row:
        if delete_employee_record:
            db.delete(emp_row)
            emp_deleted = True
        else:
            emp_row.status = "Inactive"
            emp_row.service_status = "सेवा समाप्त / रद्द (Removed)"
            emp_deactivated = True

    app.onboarded_employee_id = None
    app.onboarded_at = None

    # Restore appropriate application status based on selection state
    sel = (
        db.query(RecruitmentApplicationSelection)
        .filter(RecruitmentApplicationSelection.application_id == str(app.id))
        .first()
    )
    if sel and sel.selection_status == "MAIN":
        app.status = "मुख्य छनोट (Selected)"
    elif sel and sel.selection_status == "ALTERNATE":
        app.status = f"वैकल्पिक नं. {sel.alternate_rank or 1} (Alternate)"
    else:
        app.status = "स्वीकृत (Approved)"

    db.commit()
    db.refresh(app)

    emp_tenant = app.tenant_id or (ctx.effective_tenant_id if ctx.effective_tenant_id not in ("all", "*") else "")
    if not emp_tenant:
        raise HTTPException(status_code=400, detail="पालिका पहिचान (tenant_id) स्पष्ट छैन।")
    action_note = "HRMS कर्मचारी अभिलेखसमेत हटाइयो" if emp_deleted else ("HRMS कर्मचारी निष्क्रिय गरियो" if emp_deactivated else "HRMS लिङ्क मात्र हटाइयो")
    record_audit(
        db=db,
        entity_type="HRMS_ONBOARDING",
        entity_id=app.application_no,
        action="REMOVE_FROM_HRMS",
        performed_by=f"ADMIN:{current_user.email}",
        details=f"उम्मेदवार {app.full_name_np} ({prev_emp_id}) लाई HRMS पदस्थापनबाट हटाइयो ({action_note})। कारण: {reason or 'उल्लेख नगरिएको'}",
        ip_address=request.client.host if request.client else None,
        tenant_id=emp_tenant,
    )

    return {
        "success": True,
        "message": f"उम्मेदवार {app.full_name_np} ({prev_emp_id}) को HRMS पदस्थापन सफलतापूर्वक हटाइयो ({action_note})।",
        "removedEmployeeId": prev_emp_id,
        "employeeDeleted": emp_deleted,
        "employeeDeactivated": emp_deactivated,
    }


@router.delete("/applications/{application_id}/onboard-to-hrms")
def delete_onboard_from_hrms(
    application_id: str,
    deleteEmployeeRecord: bool = True,
    reason: str = "",
    request: Request = None,
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_recruitment_access),
    db: Session = Depends(get_db),
):
    return _do_remove_from_hrms(db, ctx, current_user, request, application_id, deleteEmployeeRecord, reason)


@router.post("/applications/{application_id}/remove-from-hrms")
def post_remove_from_hrms(
    application_id: str,
    data: RemoveFromHrmsRequest,
    request: Request,
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_recruitment_access),
    db: Session = Depends(get_db),
):
    return _do_remove_from_hrms(
        db, ctx, current_user, request, application_id, data.delete_employee_record, data.reason or ""
    )


@router.get("/vacancies/{vacancy_id}/selection-decision")
def get_vacancy_selection_decision(
    vacancy_id: str,
    current_user: User = Depends(require_recruitment_access),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Returns per-vacancy Recruitment Committee decision metadata & merit-ordered applications."""
    vac = (
        ctx.filter_query(db.query(VacancyAnnouncement), VacancyAnnouncement)
        .filter(or_(VacancyAnnouncement.id == vacancy_id, VacancyAnnouncement.vacancy_no == vacancy_id))
        .first()
    )
    if not vac:
        raise HTTPException(status_code=404, detail="विज्ञापन फेला परेन।")

    decision = (
        ctx.filter_query(db.query(RecruitmentSelectionDecision), RecruitmentSelectionDecision)
        .filter(RecruitmentSelectionDecision.vacancy_id == str(vac.id))
        .first()
    )

    committee_members: List[dict] = []
    if decision and decision.committee_members_json:
        try:
            parsed = json.loads(decision.committee_members_json)
            if isinstance(parsed, list):
                committee_members = parsed
        except Exception:
            committee_members = []

    apps = (
        ctx.filter_query(db.query(JobApplication), JobApplication)
        .filter(or_(JobApplication.vacancy_id == str(vac.id), JobApplication.vacancy_no == vac.vacancy_no))
        .all()
    )
    _attach_selection_fields(db, apps)
    apps.sort(
        key=lambda a: (
            0 if getattr(a, "selection_status", None) == "MAIN" else (1 if getattr(a, "selection_status", None) == "ALTERNATE" else 2),
            getattr(a, "merit_rank", None) or 9999,
            -(getattr(a, "total_score", None) or 0.0),
            a.application_no or "",
        )
    )

    return {
        "vacancy": {
            "id": str(vac.id),
            "vacancyNo": vac.vacancy_no,
            "title": vac.title,
            "level": vac.level,
            "serviceGroup": vac.service_group,
            "openingsCount": vac.openings_count or 1,
            "employmentType": vac.employment_type,
            "publishDateBs": vac.publish_date_bs,
            "examDateBs": vac.exam_date_bs,
        },
        "decision": {
            "id": str(decision.id) if decision else None,
            "decisionNo": decision.decision_no if decision else "",
            "decisionDateBs": decision.decision_date_bs if decision else "",
            "joiningDeadlineDays": decision.joining_deadline_days if decision else 7,
            "committeeMembers": committee_members,
            "noticeRemarks": decision.notice_remarks if decision else "",
            "publishedStatus": decision.published_status if decision else "DRAFT",
        },
        "candidates": [JobApplicationSchema.model_validate(a).model_dump(by_alias=True) for a in apps],
    }


@router.post("/vacancies/{vacancy_id}/selection-decision")
def save_vacancy_selection_decision(
    vacancy_id: str,
    data: VacancySelectionDecisionRequest,
    request: Request,
    current_user: User = Depends(require_recruitment_access),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Saves Merit List scores, Main/Alternate selection statuses, and Committee Decision metadata."""
    vac = (
        ctx.filter_query(db.query(VacancyAnnouncement), VacancyAnnouncement)
        .filter(or_(VacancyAnnouncement.id == vacancy_id, VacancyAnnouncement.vacancy_no == vacancy_id))
        .first()
    )
    if not vac:
        raise HTTPException(status_code=404, detail="विज्ञापन फेला परेन।")

    eff_tenant = vac.tenant_id or ctx.write_tenant_id

    decision = (
        ctx.filter_query(db.query(RecruitmentSelectionDecision), RecruitmentSelectionDecision)
        .filter(RecruitmentSelectionDecision.vacancy_id == str(vac.id))
        .first()
    )
    if not decision:
        decision = RecruitmentSelectionDecision(
            id=str(uuid.uuid4()),
            tenant_id=eff_tenant,
            vacancy_id=str(vac.id),
            vacancy_no=vac.vacancy_no,
        )
        db.add(decision)

    decision.decision_no = (data.decision_no or "").strip() or decision.decision_no
    decision.decision_date_bs = (data.decision_date_bs or "").strip() or decision.decision_date_bs
    decision.joining_deadline_days = data.joining_deadline_days or 7
    if data.committee_members is not None:
        decision.committee_members_json = json.dumps(data.committee_members, ensure_ascii=False)
    decision.notice_remarks = data.notice_remarks
    decision.published_status = data.published_status or "PUBLISHED"

    # Sort candidates by total_score descending to auto-compute merit_rank if omitted
    scored_rows = []
    for c in data.candidates:
        w = float(c.written_score) if c.written_score is not None else None
        p = float(c.practical_score) if c.practical_score is not None else None
        iv = float(c.interview_score) if c.interview_score is not None else None
        if c.total_score is not None:
            tot = float(c.total_score)
        elif any(x is not None for x in (w, p, iv)):
            tot = round((w or 0.0) + (p or 0.0) + (iv or 0.0), 2)
        else:
            tot = None
        scored_rows.append((c, w, p, iv, tot))

    ranked = sorted(
        [(idx, tot) for idx, (_, _, _, _, tot) in enumerate(scored_rows) if tot is not None],
        key=lambda x: -x[1],
    )
    auto_rank_map = {idx: rank for rank, (idx, _) in enumerate(ranked, start=1)}

    updated_count = 0
    main_count = 0
    alt_count = 0
    for idx, (c, w, p, iv, tot) in enumerate(scored_rows):
        app = find_application_by_id_or_no(db, c.application_id, ctx)
        if not app:
            continue
        sel = (
            db.query(RecruitmentApplicationSelection)
            .filter(RecruitmentApplicationSelection.application_id == str(app.id))
            .first()
        )
        if not sel:
            sel = RecruitmentApplicationSelection(
                id=str(uuid.uuid4()),
                tenant_id=eff_tenant,
                application_id=str(app.id),
                vacancy_id=str(vac.id),
            )
            db.add(sel)

        sel.written_score = w
        sel.practical_score = p
        sel.interview_score = iv
        sel.total_score = tot
        sel.merit_rank = c.merit_rank if c.merit_rank is not None else auto_rank_map.get(idx)
        sel.selection_status = (c.selection_status or "").strip().upper() or None
        sel.alternate_rank = c.alternate_rank if sel.selection_status == "ALTERNATE" else None
        sel.selection_decision_no = decision.decision_no
        sel.selection_decision_date_bs = decision.decision_date_bs
        sel.selection_remarks = c.selection_remarks

        # Update human-readable status unless already onboarded to HRMS
        if not app.onboarded_employee_id:
            if sel.selection_status == "MAIN":
                app.status = "मुख्य छनोट (Selected)"
            elif sel.selection_status == "ALTERNATE":
                app.status = f"वैकल्पिक नं. {sel.alternate_rank or 1} (Alternate)"
            elif sel.selection_status == "ABSENT":
                app.status = "अनुपस्थित (Absent)"
            elif sel.selection_status == "NOT_SELECTED":
                app.status = "स्वीकृत (Approved)"

        if sel.selection_status == "MAIN":
            main_count += 1
        elif sel.selection_status == "ALTERNATE":
            alt_count += 1
        updated_count += 1

    db.commit()

    record_audit(
        db=db,
        entity_type="SELECTION_DECISION",
        entity_id=vac.vacancy_no or str(vac.id),
        action="SAVE_SELECTION_DECISION",
        performed_by=f"ADMIN:{current_user.email}",
        details=f"विज्ञापन {vac.vacancy_no} ({vac.title}) को छनौट निर्णय सुरक्षित: मुख्य={main_count}, वैकल्पिक={alt_count}, निर्णय नं={decision.decision_no or '-'}",
        ip_address=request.client.host if request.client else None,
        tenant_id=eff_tenant,
    )

    return {
        "success": True,
        "message": f"छनौट निर्णय सफलतापूर्वक सुरक्षित भयो (मुख्य: {main_count} जना, वैकल्पिक: {alt_count} जना)।",
        "updatedCount": updated_count,
        "mainCount": main_count,
        "alternateCount": alt_count,
    }


@router.post("/applications/{application_id}/promote-alternate")
def promote_alternate_candidate(
    application_id: str,
    payload: dict,
    request: Request,
    current_user: User = Depends(require_recruitment_access),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Promotes an ALTERNATE candidate to MAIN selection when primary candidate doesn't join/cancels."""
    app = find_application_by_id_or_no(db, application_id, ctx)
    if not app:
        raise HTTPException(status_code=404, detail="दरखास्त आवेदन फेला परेन।")

    eff_tenant = app.tenant_id or ctx.write_tenant_id
    sel = (
        db.query(RecruitmentApplicationSelection)
        .filter(RecruitmentApplicationSelection.application_id == str(app.id))
        .first()
    )
    if not sel:
        sel = RecruitmentApplicationSelection(
            id=str(uuid.uuid4()),
            tenant_id=eff_tenant,
            application_id=str(app.id),
            vacancy_id=str(app.vacancy_id),
        )
        db.add(sel)

    prev_alt_rank = sel.alternate_rank or 1
    reason = str((payload or {}).get("reason") or "मुख्य उम्मेदवार तोकिएको म्यादभित्र सम्पर्कमा नआएकोले वैकल्पिक सूचीबाट सिफारिस").strip()
    sel.selection_status = "MAIN"
    sel.alternate_rank = None
    sel.selection_remarks = f"वैकल्पिक नं. {prev_alt_rank} बाट मुख्यमा पदोन्नति: {reason}"
    if not app.onboarded_employee_id:
        app.status = "मुख्य छनोट (Selected)"

    db.commit()

    record_audit(
        db=db,
        entity_type="SELECTION_DECISION",
        entity_id=app.application_no,
        action="PROMOTE_ALTERNATE_TO_MAIN",
        performed_by=f"ADMIN:{current_user.email}",
        details=f"उम्मेदवार {app.full_name_np} लाई वैकल्पिक नं. {prev_alt_rank} बाट मुख्य छनोटमा सिफारिस गरियो। कारण: {reason}",
        ip_address=request.client.host if request.client else None,
        tenant_id=eff_tenant,
    )

    return {
        "success": True,
        "message": f"उम्मेदवार {app.full_name_np} लाई वैकल्पिक सूचीबाट मुख्य छनोटमा सफलतापूर्वक सिफारिस गरियो।",
    }


@router.put("/applications/{application_id}/service-contract")
def save_service_contract(
    application_id: str,
    data: ServiceContractUpdateRequest,
    request: Request,
    current_user: User = Depends(require_recruitment_access),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Saves/updates Service Contract Agreement (सेवा करार सम्झौता) details for a selected candidate."""
    app = find_application_by_id_or_no(db, application_id, ctx)
    if not app:
        raise HTTPException(status_code=404, detail="दरखास्त आवेदन फेला परेन।")

    eff_tenant = app.tenant_id or ctx.write_tenant_id
    sel = (
        db.query(RecruitmentApplicationSelection)
        .filter(RecruitmentApplicationSelection.application_id == str(app.id))
        .first()
    )
    if not sel:
        sel = RecruitmentApplicationSelection(
            id=str(uuid.uuid4()),
            tenant_id=eff_tenant,
            application_id=str(app.id),
            vacancy_id=str(app.vacancy_id),
        )
        db.add(sel)

    official_br = resolve_official_branch(db, ctx, raw_name=data.contract_department, fallback_default=True)
    resolved_dept = official_br.name if official_br else (data.contract_department or "प्रशासन शाखा")

    sel.contract_no = (data.contract_no or "").strip() or sel.contract_no or f"SC-{app.application_no}"
    sel.contract_start_date_bs = (data.contract_start_date_bs or "").strip() or sel.contract_start_date_bs
    sel.contract_end_date_bs = (data.contract_end_date_bs or "").strip() or sel.contract_end_date_bs
    sel.contract_salary_npr = data.contract_salary_npr if data.contract_salary_npr is not None else sel.contract_salary_npr
    sel.contract_department = resolved_dept
    sel.contract_signed_date_bs = (data.contract_signed_date_bs or "").strip() or sel.contract_signed_date_bs
    if data.contract_terms is not None:
        sel.contract_terms_json = json.dumps(data.contract_terms, ensure_ascii=False)

    if not sel.selection_status:
        sel.selection_status = "MAIN"

    db.commit()

    record_audit(
        db=db,
        entity_type="SERVICE_CONTRACT",
        entity_id=app.application_no,
        action="SAVE_SERVICE_CONTRACT",
        performed_by=f"ADMIN:{current_user.email}",
        details=f"उम्मेदवार {app.full_name_np} को सेवा करार सम्झौता ({sel.contract_no}) सुरक्षित: अवधि {sel.contract_start_date_bs}–{sel.contract_end_date_bs}, शाखा: {resolved_dept}",
        ip_address=request.client.host if request.client else None,
        tenant_id=eff_tenant,
    )

    return {
        "success": True,
        "message": f"उम्मेदवार {app.full_name_np} को सेवा करार सम्झौता सफलतापूर्वक सुरक्षित भयो।",
        "contractNo": sel.contract_no,
        "contractDepartment": resolved_dept,
    }


@router.get("/public/results")
def list_public_selection_results(
    vacancy_id: Optional[str] = None,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """
    Public read-only endpoint for `/recruitment` showing ONLY published Final Selection Decisions
    (Main & Alternate lists) for the active municipality. Strips private PII (phone, email,
    citizenship no., unsuccessful candidates, and internal contract salary).
    """
    dec_q = (
        ctx.filter_query(db.query(RecruitmentSelectionDecision), RecruitmentSelectionDecision)
        .filter(RecruitmentSelectionDecision.published_status == "PUBLISHED")
    )
    if vacancy_id and vacancy_id != "all":
        dec_q = dec_q.filter(
            or_(
                RecruitmentSelectionDecision.vacancy_id == vacancy_id,
                RecruitmentSelectionDecision.vacancy_no == vacancy_id,
            )
        )
    decisions = dec_q.order_by(desc(RecruitmentSelectionDecision.updated_at)).all()

    results = []
    for dec in decisions:
        vac = (
            ctx.filter_query(db.query(VacancyAnnouncement), VacancyAnnouncement)
            .filter(VacancyAnnouncement.id == dec.vacancy_id)
            .first()
        )
        if not vac:
            continue

        sel_rows = (
            db.query(RecruitmentApplicationSelection)
            .filter(
                RecruitmentApplicationSelection.vacancy_id == str(vac.id),
                RecruitmentApplicationSelection.selection_status.in_(["MAIN", "ALTERNATE"]),
            )
            .all()
        )
        if not sel_rows:
            continue

        app_ids = [str(s.application_id) for s in sel_rows]
        app_map = {
            str(a.id): a
            for a in db.query(JobApplication).filter(JobApplication.id.in_(app_ids)).all()
        }

        main_list = []
        alt_list = []
        for s in sel_rows:
            a = app_map.get(str(s.application_id))
            if not a:
                continue
            item = {
                "rollNo": a.admit_card_roll_no or a.application_no or "-",
                "fullNameNp": a.full_name_np,
                "permanentAddress": a.permanent_address or "-",
                "inclusiveCategories": a.inclusive_categories or "खुला",
                "meritRank": s.merit_rank,
                "alternateRank": s.alternate_rank,
                "remarks": s.selection_remarks or "",
            }
            if s.selection_status == "MAIN":
                main_list.append(item)
            elif s.selection_status == "ALTERNATE":
                alt_list.append(item)

        main_list.sort(key=lambda x: (x["meritRank"] or 9999, x["rollNo"]))
        alt_list.sort(key=lambda x: (x["alternateRank"] or 9999, x["meritRank"] or 9999, x["rollNo"]))

        committee_members: List[dict] = []
        if dec.committee_members_json:
            try:
                parsed = json.loads(dec.committee_members_json)
                if isinstance(parsed, list):
                    committee_members = parsed
            except Exception:
                committee_members = []

        results.append(
            {
                "vacancy": {
                    "id": str(vac.id),
                    "vacancyNo": vac.vacancy_no,
                    "title": vac.title,
                    "level": vac.level,
                    "serviceGroup": vac.service_group,
                    "openingsCount": vac.openings_count or 1,
                    "employmentType": vac.employment_type,
                },
                "decision": {
                    "decisionNo": dec.decision_no or "",
                    "decisionDateBs": dec.decision_date_bs or "",
                    "joiningDeadlineDays": dec.joining_deadline_days or 7,
                    "committeeMembers": committee_members,
                    "noticeRemarks": dec.notice_remarks or "",
                    "publishedStatus": dec.published_status,
                },
                "mainCandidates": main_list,
                "alternateCandidates": alt_list,
            }
        )

    return results


@router.post("/vacancies/{vacancy_id}/publish-to-notice-portal")
def publish_selection_result_to_notice_portal(
    vacancy_id: str,
    request: Request,
    current_user: User = Depends(require_recruitment_access),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """
    One-Door Publishing: Publishes/updates the vacancy's Final Selection Decision
    (Main & Alternate lists) directly into the unified Public Notices & News CMS
    (`public_notices_news`) with Breaking Ticker & Pin enabled.
    """
    from models.public_notice import PublicNoticeNews
    from core.branch_ssot import get_default_branch

    vac = (
        ctx.filter_query(db.query(VacancyAnnouncement), VacancyAnnouncement)
        .filter(or_(VacancyAnnouncement.id == vacancy_id, VacancyAnnouncement.vacancy_no == vacancy_id))
        .first()
    )
    if not vac:
        raise HTTPException(status_code=404, detail="विज्ञापन फेला परेन।")

    dec = (
        ctx.filter_query(db.query(RecruitmentSelectionDecision), RecruitmentSelectionDecision)
        .filter(RecruitmentSelectionDecision.vacancy_id == str(vac.id))
        .first()
    )
    if not dec:
        raise HTTPException(status_code=400, detail="पहिले छनौट निर्णय सुरक्षित गर्नुहोस्।")

    sel_rows = (
        db.query(RecruitmentApplicationSelection)
        .filter(
            RecruitmentApplicationSelection.vacancy_id == str(vac.id),
            RecruitmentApplicationSelection.selection_status.in_(["MAIN", "ALTERNATE"]),
        )
        .all()
    )
    if not sel_rows:
        raise HTTPException(status_code=400, detail="प्रकाशित गर्न कम्तीमा एक मुख्य वा वैकल्पिक उम्मेदवार छनोट हुनुपर्दछ।")

    app_map = {
        str(a.id): a
        for a in db.query(JobApplication)
        .filter(JobApplication.id.in_([str(s.application_id) for s in sel_rows]))
        .all()
    }
    mains = sorted(
        [s for s in sel_rows if s.selection_status == "MAIN" and str(s.application_id) in app_map],
        key=lambda s: s.merit_rank or 9999,
    )
    alts = sorted(
        [s for s in sel_rows if s.selection_status == "ALTERNATE" and str(s.application_id) in app_map],
        key=lambda s: s.alternate_rank or 9999,
    )

    main_lines = [
        f"{i}. {app_map[str(s.application_id)].full_name_np} — रोल नं.: {app_map[str(s.application_id)].admit_card_roll_no or app_map[str(s.application_id)].application_no} ({app_map[str(s.application_id)].inclusive_categories or 'खुला'})"
        for i, s in enumerate(mains, start=1)
    ]
    alt_lines = [
        f"वैकल्पिक {s.alternate_rank or i}: {app_map[str(s.application_id)].full_name_np} — रोल नं.: {app_map[str(s.application_id)].admit_card_roll_no or app_map[str(s.application_id)].application_no} ({app_map[str(s.application_id)].inclusive_categories or 'खुला'})"
        for i, s in enumerate(alts, start=1)
    ]

    ref_no = (dec.decision_no or f"RES-{vac.vacancy_no}").strip()
    title = f"अन्तिम नतिजा प्रकाशन तथा छनौट निर्णय — {vac.title} (विज्ञापन नं. {vac.vacancy_no})"
    summary = f"विज्ञापन नं. {vac.vacancy_no} ({vac.title}, {vac.level or '-'}) को मुख्य छनोट ({len(mains)} जना) र वैकल्पिक सूची ({len(alts)} जना) सहितको अन्तिम नतिजा प्रकाशित। करार म्याद: {dec.joining_deadline_days or 7} दिन।"
    body_sections = [
        f"कर्मचारी पदपूर्ति समितिको मिति {dec.decision_date_bs or '-'} को निर्णय (निर्णय नं. {ref_no}) अनुसार देहायबमोजिमको अन्तिम नतिजा प्रकाशित गरिएको छ:",
        "१. मुख्य छनोटमा सिफारिस भएका उम्मेदवारहरू:\n" + ("\n".join(main_lines) if main_lines else "कुनै सूचीकृत छैन"),
    ]
    if alt_lines:
        body_sections.append("२. वैकल्पिक (प्रतीक्षा) सूचीमा रहेका उम्मेदवारहरू:\n" + "\n".join(alt_lines))
    if dec.notice_remarks:
        body_sections.append(f"पुनश्च / निर्देशन (म्याद: {dec.joining_deadline_days or 7} दिन):\n{dec.notice_remarks}")
    body_text = "\n\n".join(body_sections)

    eff_tenant = vac.tenant_id or ctx.write_tenant_id
    default_br = get_default_branch(db, ctx)
    br_name = default_br.name if default_br else "प्रशासन शाखा"

    # Also ensure selection decision is marked PUBLISHED
    dec.published_status = "PUBLISHED"

    existing = (
        ctx.filter_query(db.query(PublicNoticeNews), PublicNoticeNews)
        .filter(PublicNoticeNews.reference_no == ref_no)
        .first()
    )
    if existing:
        existing.title = title
        existing.summary = summary
        existing.body_content = body_text
        existing.category = "recruitment"
        existing.branch_name = br_name
        existing.published_date_bs = dec.decision_date_bs or existing.published_date_bs
        existing.is_breaking_ticker = True
        existing.is_pinned = True
        existing.publish_status = "published"
        existing.published_by = f"पदपूर्ति समिति ({current_user.email})"
        notice_obj = existing
        created = False
    else:
        notice_obj = PublicNoticeNews(
            id=str(uuid.uuid4()),
            tenant_id=eff_tenant,
            category="recruitment",
            reference_no=ref_no,
            title=title,
            summary=summary,
            body_content=body_text,
            ward_no=0,
            branch_name=br_name,
            published_date_bs=dec.decision_date_bs or "",
            is_breaking_ticker=True,
            is_pinned=True,
            publish_status="published",
            published_by=f"पदपूर्ति समिति ({current_user.email})",
        )
        db.add(notice_obj)
        created = True

    db.commit()
    db.refresh(notice_obj)

    record_audit(
        db=db,
        entity_type="SELECTION_DECISION",
        entity_id=vac.vacancy_no or str(vac.id),
        action="PUBLISH_TO_NOTICE_PORTAL",
        performed_by=f"ADMIN:{current_user.email}",
        details=f"अन्तिम नतिजा ({vac.title}) एकीकृत सूचना पोर्टल (/notices) मा प्रकाशित गरियो (Notice ID: {notice_obj.id})।",
        ip_address=request.client.host if request.client else None,
        tenant_id=eff_tenant,
    )

    return {
        "success": True,
        "created": created,
        "noticeId": notice_obj.id,
        "message": "अन्तिम नतिजा तथा वैकल्पिक छनौट निर्णय सफलतापूर्वक एकीकृत सूचना पोर्टल (/notices र ताजा सूचना Ticker) मा प्रकाशित भयो!",
    }
