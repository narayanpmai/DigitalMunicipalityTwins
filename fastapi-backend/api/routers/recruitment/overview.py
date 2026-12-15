"""Summary analytics, Excel report export, digital admit card lookup, and candidate document upload."""

import datetime
from io import BytesIO
import os
import re
import time
from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import StreamingResponse
import openpyxl
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from sqlalchemy import desc, or_
from sqlalchemy.orm import Session

from api.routers.auth import require_roles
from api.routers.recruitment.helpers import (
    RECRUITMENT_ADMIN_ROLES,
    require_recruitment_access,
    UPLOAD_DIR,
    get_or_create_recruitment_chalani,
    sync_expired_vacancies,
)
from core.database import get_db
from core.tenant import TenantContext, get_tenant_context
from models.recruitment import JobApplication, VacancyAnnouncement
from models.user import User
from schemas.recruitment import JobApplicationSchema, VacancyAnnouncementSchema

router = APIRouter()


@router.get("/summary")
def get_recruitment_summary(
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    sync_expired_vacancies(db, ctx)
    vac_query = ctx.filter_query(db.query(VacancyAnnouncement), VacancyAnnouncement)
    app_query = ctx.filter_query(db.query(JobApplication), JobApplication)

    total_vacancies = vac_query.count()
    active_vacancies = vac_query.filter(VacancyAnnouncement.status == "खुला (Active)").count()

    total_applications = app_query.count()
    pending_applications = app_query.filter(JobApplication.status.like("%विचाराधीन%")).count()
    approved_applications = app_query.filter(JobApplication.status.like("%स्वीकृत%")).count()
    rejected_applications = app_query.filter(JobApplication.status.like("%अस्वीकृत%")).count()

    paid_applications = app_query.filter(
        JobApplication.status.like("%स्वीकृत%"),
        or_(
            JobApplication.payment_status == "PAID",
            JobApplication.receipt_no.isnot(None),
            JobApplication.paid_amount > 0,
        ),
    ).count()

    unpaid_applications = app_query.filter(
        or_(
            JobApplication.payment_status == "UNPAID",
            JobApplication.payment_status == "FAILED",
        )
    ).count()

    approved_paid_apps = app_query.filter(
        JobApplication.status.like("%स्वीकृत%"),
        or_(
            JobApplication.payment_status == "PAID",
            JobApplication.receipt_no.isnot(None),
            JobApplication.paid_amount > 0,
        ),
    ).all()
    total_revenue = sum(float(a.paid_amount or 0.0) for a in approved_paid_apps)

    pending_paid_apps = app_query.filter(
        ~JobApplication.status.like("%स्वीकृत%"),
        or_(
            JobApplication.payment_status == "PAID",
            JobApplication.payment_status == "PENDING_VERIFICATION",
            JobApplication.receipt_no.isnot(None),
            JobApplication.paid_amount > 0,
        ),
    ).all()
    pending_revenue = sum(float(a.paid_amount or 0.0) for a in pending_paid_apps)

    total_openings = vac_query.with_entities(VacancyAnnouncement.openings_count).all()
    sum_openings = sum(o[0] for o in total_openings if o[0])

    return {
        "total_vacancies": total_vacancies,
        "active_vacancies": active_vacancies,
        "total_openings": sum_openings,
        "total_applications": total_applications,
        "pending_applications": pending_applications,
        "approved_applications": approved_applications,
        "rejected_applications": rejected_applications,
        "paid_applications": paid_applications,
        "unpaid_applications": unpaid_applications,
        "total_revenue": float(total_revenue),
        "pending_revenue": float(pending_revenue),
    }


@router.get("/export-excel")
def export_recruitment_excel(
    current_user: User = Depends(require_recruitment_access),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    vacancies = (
        ctx.filter_query(db.query(VacancyAnnouncement), VacancyAnnouncement)
        .order_by(desc(VacancyAnnouncement.created_at))
        .all()
    )
    applications = (
        ctx.filter_query(db.query(JobApplication), JobApplication)
        .order_by(desc(JobApplication.created_at))
        .all()
    )

    from core.tenant import get_tenant_identity
    ident = get_tenant_identity(db, ctx)
    wb = openpyxl.Workbook()

    ws1 = wb.active
    ws1.title = "दरखास्त_फारम_विवरण"
    ws1.merge_cells("A1:P1")
    t1 = ws1["A1"]
    t1.value = f"{ident['name_np']} — अनलाइन दरखास्त, भुक्तानी तथा कर्मचारी पदपूर्ति विवरण"
    t1.font = Font(name="Kalimati", size=13, bold=True, color="FFFFFF")
    t1.fill = PatternFill(start_color="1E3A8A", end_color="1E3A8A", fill_type="solid")
    t1.alignment = Alignment(horizontal="center", vertical="center")

    headers1 = [
        "क्र.सं.", "दरखास्त नं", "विज्ञापन नं", "पद", "उम्मेदवारको नाम",
        "लिङ्ग", "सम्पर्क फोन", "नागरिकता नं", "ठेगाना", "न्यूनतम योग्यता",
        "भुक्तानी अवस्था", "रसिद नं", "दाखिला रकम (रु.)", "निर्णय अवस्था", "रोल नम्बर", "परीक्षा केन्द्र",
    ]
    ws1.append([])
    ws1.append(headers1)

    h_fill = PatternFill(start_color="1E40AF", end_color="1E40AF", fill_type="solid")
    for col in range(1, len(headers1) + 1):
        c = ws1.cell(row=3, column=col)
        c.font = Font(name="Kalimati", size=10, bold=True, color="FFFFFF")
        c.fill = h_fill
        c.alignment = Alignment(horizontal="center", vertical="center")

    thin_border = Border(
        left=Side(style="thin", color="D1D5DB"),
        right=Side(style="thin", color="D1D5DB"),
        top=Side(style="thin", color="D1D5DB"),
        bottom=Side(style="thin", color="D1D5DB"),
    )

    for idx, a in enumerate(applications, start=1):
        is_app_approved = "स्वीकृत" in (a.status or "")
        has_deposit = a.payment_status == "PAID" or float(a.paid_amount or 0) > 0 or a.receipt_no is not None
        if is_app_approved and has_deposit:
            payment_status_disp = "सदर भुक्तानी (PAID)"
            receipt_disp = a.receipt_no or "-"
        elif "कागजात अपूरो" in (a.status or "") and has_deposit:
            payment_status_disp = "दाखिला भएको (रोक्का/अपूरो)"
            receipt_disp = f"{a.receipt_no} (रोक्का)" if a.receipt_no else "रोक्का"
        elif "पुनः पेश" in (a.status or "") and has_deposit:
            payment_status_disp = "दाखिला भएको (पुनः रुजु बाँकी)"
            receipt_disp = f"{a.receipt_no} (पुनः रुजु)" if a.receipt_no else "रुजुमा"
        elif has_deposit:
            payment_status_disp = "दाखिला भएको (रुजु बाँकी)"
            receipt_disp = "रुजु बाँकी"
        else:
            payment_status_disp = "दाखिला बाँकी (UNPAID)"
            receipt_disp = "-"

        row = [
            idx,
            a.application_no,
            a.vacancy_no,
            a.post_title,
            a.full_name_np,
            a.gender or "पुरुष",
            a.contact_phone,
            f"{a.citizenship_no or ''} ({a.citizenship_district or ''})",
            a.permanent_address,
            f"{a.qualification_title or ''} - {a.board_university or ''}",
            payment_status_disp,
            receipt_disp,
            float(a.paid_amount or 0),
            a.status or "विचाराधीन (Pending)",
            a.admit_card_roll_no or "-",
            a.exam_center or "-",
        ]
        ws1.append(row)
        curr_row = ws1.max_row
        for col_idx in range(1, len(row) + 1):
            cell = ws1.cell(row=curr_row, column=col_idx)
            cell.border = thin_border
            cell.font = Font(name="Kalimati", size=9)

    for col in ws1.columns:
        max_len = max(len(str(cell.value or "")) for cell in col)
        col_letter = openpyxl.utils.get_column_letter(col[0].column)
        ws1.column_dimensions[col_letter].width = max(max_len + 3, 13)

    ws2 = wb.create_sheet(title="विज्ञापनहरू")
    ws2.merge_cells("A1:J1")
    t2 = ws2["A1"]
    t2.value = "खुला विज्ञापन तथा पदपूर्ति माग सूची"
    t2.font = Font(name="Kalimati", size=13, bold=True, color="FFFFFF")
    t2.fill = PatternFill(start_color="1E3A8A", end_color="1E3A8A", fill_type="solid")
    t2.alignment = Alignment(horizontal="center", vertical="center")

    headers2 = [
        "क्र.सं.", "विज्ञापन नं", "पद", "सेवा/समूह", "तह/श्रेणी",
        "माग पद संख्या", "रोजगार प्रकार", "दरखास्त शुल्क (रु.)", "समावेशी शुल्क (रु.)", "अन्तिम मिति",
    ]
    ws2.append([])
    ws2.append(headers2)

    for col in range(1, len(headers2) + 1):
        c = ws2.cell(row=3, column=col)
        c.font = Font(name="Kalimati", size=10, bold=True, color="FFFFFF")
        c.fill = h_fill
        c.alignment = Alignment(horizontal="center", vertical="center")

    for idx, v in enumerate(vacancies, start=1):
        row2 = [
            idx,
            v.vacancy_no,
            v.title,
            v.service_group,
            v.level,
            v.openings_count,
            v.employment_type,
            float(v.application_fee or 0),
            float(v.inclusive_group_fee if v.inclusive_group_fee is not None else 0.0),
            v.deadline_date_bs,
        ]
        ws2.append(row2)
        curr_row = ws2.max_row
        for col_idx in range(1, len(row2) + 1):
            cell = ws2.cell(row=curr_row, column=col_idx)
            cell.border = thin_border
            cell.font = Font(name="Kalimati", size=9)

    for col in ws2.columns:
        max_len = max(len(str(cell.value or "")) for cell in col)
        col_letter = openpyxl.utils.get_column_letter(col[0].column)
        ws2.column_dimensions[col_letter].width = max(max_len + 3, 13)

    stream = BytesIO()
    wb.save(stream)
    stream.seek(0)

    filename = f"Paanchpokhari_eRecruitment_Report_{datetime.datetime.now().strftime('%Y%m%d')}.xlsx"
    return StreamingResponse(
        stream,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@router.get("/admit-card")
def get_admit_card(
    application_no: Optional[str] = None,
    phone_or_citizenship: Optional[str] = None,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    query = ctx.filter_query(db.query(JobApplication), JobApplication)
    if application_no:
        app = query.filter(JobApplication.application_no == application_no.strip()).first()
    elif phone_or_citizenship:
        q_val = phone_or_citizenship.strip()
        app = query.filter(
            or_(
                JobApplication.contact_phone == q_val,
                JobApplication.citizenship_no == q_val,
                JobApplication.application_no == q_val,
            )
        ).first()
    else:
        raise HTTPException(status_code=400, detail="दरखास्त नं वा नागरिकता/फोन नम्बर प्रदान गर्नुहोस्।")

    if not app:
        raise HTTPException(status_code=404, detail="उल्लेखित विवरण अनुसार कुनै दरखास्त फेला परेन।")

    vacancy = db.query(VacancyAnnouncement).filter(
        or_(
            VacancyAnnouncement.id == app.vacancy_id,
            VacancyAnnouncement.vacancy_no == app.vacancy_no,
        )
    ).first()

    need_commit = False
    if vacancy:
        if vacancy.exam_date_bs and app.exam_date_time != vacancy.exam_date_bs:
            app.exam_date_time = vacancy.exam_date_bs
            need_commit = True
        elif not vacancy.exam_date_bs and app.exam_date_time:
            app.exam_date_time = None
            need_commit = True

        if vacancy.exam_center and app.exam_center != vacancy.exam_center:
            app.exam_center = vacancy.exam_center
            need_commit = True
        elif not vacancy.exam_center and app.exam_center:
            app.exam_center = None
            need_commit = True

    if not app.chalani_no and (app.status == "स्वीकृत (Approved)" or bool(app.admit_card_roll_no)):
        fy = "२०८३/०८४"
        if vacancy and vacancy.vacancy_no and "२०" in vacancy.vacancy_no:
            m = re.search(r"(२०\d{2}/\d{3})", vacancy.vacancy_no)
            if m:
                fy = m.group(1)
        app.chalani_no = get_or_create_recruitment_chalani(
            db=db, app=app, fiscal_year=fy, tenant_id=app.tenant_id
        )
        need_commit = True

    if need_commit:
        try:
            db.commit()
            db.refresh(app)
        except Exception:
            db.rollback()

    is_ready = app.status == "स्वीकृत (Approved)" or bool(app.admit_card_roll_no)

    return {
        "application": JobApplicationSchema.from_orm(app),
        "vacancy": VacancyAnnouncementSchema.from_orm(vacancy) if vacancy else None,
        "is_admit_card_ready": is_ready,
        "payment_status": app.payment_status or "UNPAID",
        "receipt_no": app.receipt_no,
    }


@router.post("/upload-document")
async def upload_recruitment_document(file: UploadFile = File(...)):
    raw_name = file.filename or "document.jpg"
    _, ext = os.path.splitext(raw_name)
    ext_lower = ext.lower()

    allowed = {".jpg", ".jpeg", ".png", ".webp", ".pdf", ".doc", ".docx"}
    if ext_lower not in allowed:
        raise HTTPException(
            status_code=400,
            detail="अमान्य फाइल ढाँचा! कृपया तस्बिर (.jpg, .jpeg, .png) वा (.pdf) फाइल मात्र छनोट गर्नुहोस्।",
        )

    if ext_lower == ".svg" or (file.content_type and "svg" in file.content_type.lower()):
        raise HTTPException(
            status_code=400,
            detail="सुरक्षा कारणले SVG ढाँचाका फाइलहरू अपलोड गर्न निषेध गरिएको छ। कृपया JPG, PNG वा PDF फाइल छनोट गर्नुहोस्।",
        )

    contents = await file.read()
    if len(contents) > 15 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="फाइलको आकार १५ MB भन्दा बढी हुन सक्दैन।")

    unique_suffix = f"{int(time.time() * 1000)}-{os.urandom(4).hex()}"
    filename = f"recruitment-{unique_suffix}{ext_lower}"
    file_path = os.path.join(UPLOAD_DIR, filename)

    with open(file_path, "wb") as f:
        f.write(contents)

    return {
        "url": f"/uploads/{filename}",
        "filename": filename,
        "original_name": raw_name,
        "size": len(contents),
        "content_type": file.content_type,
    }
