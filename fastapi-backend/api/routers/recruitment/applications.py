"""Candidate application submission, document resubmission, admin verification, and HRMS onboarding."""

import datetime
import json
import os
import re
import time
from typing import List, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import desc, or_
from sqlalchemy.orm import Session

from api.routers.auth import require_roles
from api.routers.recruitment.helpers import (
    _NEP_DIGIT_TRANS,
    RECRUITMENT_ADMIN_ROLES,
    calculate_application_fee,
    find_application_by_id_or_no,
    get_or_create_recruitment_chalani,
    is_vacancy_deadline_expired,
    mark_application_paid_and_issue_receipt,
    record_audit,
)
from core.database import get_db
from core.tenant import TenantContext, get_tenant_context
from models.employee import Employee
from models.recruitment import JobApplication, VacancyAnnouncement
from models.user import User
from schemas.recruitment import (
    ApplicationVerificationUpdate,
    CandidateDocumentResubmitRequest,
    JobApplicationCreate,
    JobApplicationSchema,
    JobApplicationUpdate,
    OnboardToHrmsRequest,
)

router = APIRouter()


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
        else (ctx.tenant_subdomain if (ctx.tenant_subdomain and ctx.tenant_subdomain != "all") else "panchpokhari")
    )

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
    current_user: User = Depends(require_roles(*RECRUITMENT_ADMIN_ROLES)),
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
    return query.order_by(desc(JobApplication.created_at)).all()


@router.put("/applications/{application_id}/verify", response_model=JobApplicationSchema)
def verify_job_application(
    application_id: str,
    data: ApplicationVerificationUpdate,
    request: Request,
    current_user: User = Depends(require_roles(*RECRUITMENT_ADMIN_ROLES)),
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
    current_user: User = Depends(require_roles(*RECRUITMENT_ADMIN_ROLES)),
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
    except Exception:
        pass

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
    current_user: User = Depends(require_roles(*RECRUITMENT_ADMIN_ROLES)),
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
    current_user: User = Depends(require_roles(*RECRUITMENT_ADMIN_ROLES)),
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
    current_user: User = Depends(require_roles(*RECRUITMENT_ADMIN_ROLES)),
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

    emp_tenant = app.tenant_id or (ctx.tenant_subdomain if ctx.tenant_subdomain != "all" else "panchpokhari")

    new_emp = Employee(
        id=str(uuid.uuid4()),
        employee_id=emp_id,
        full_name=app.full_name_np,
        department=data.department or "प्रशासन शाखा",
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
