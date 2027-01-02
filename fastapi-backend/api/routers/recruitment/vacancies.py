"""Vacancy announcements CRUD and cascading application fee/schedule synchronization."""

from typing import List, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import desc, or_
from sqlalchemy.orm import Session

from api.routers.auth import require_roles
from api.routers.recruitment.helpers import (
    _ENG_TO_NEP_TRANS,
    RECRUITMENT_ADMIN_ROLES,
    require_recruitment_access,
    calculate_application_fee,
    find_vacancy_by_id_or_no,
    is_vacancy_deadline_expired,
    record_audit,
    sync_expired_vacancies,
)
from core.database import get_db
from core.tenant import TenantContext, get_tenant_context
from models.recruitment import JobApplication, RecruitmentPayment, VacancyAnnouncement
from models.user import User
from schemas.recruitment import (
    VacancyAnnouncementCreate,
    VacancyAnnouncementSchema,
    VacancyAnnouncementUpdate,
)

router = APIRouter()


@router.get("/vacancies", response_model=List[VacancyAnnouncementSchema])
def list_vacancies(
    status: Optional[str] = None,
    search: Optional[str] = None,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    sync_expired_vacancies(db, ctx)
    query = ctx.filter_query(db.query(VacancyAnnouncement), VacancyAnnouncement)
    if status and status != "all":
        query = query.filter(VacancyAnnouncement.status == status)
    if search:
        s = f"%{search}%"
        query = query.filter(
            or_(
                VacancyAnnouncement.title.ilike(s),
                VacancyAnnouncement.vacancy_no.ilike(s),
                VacancyAnnouncement.service_group.ilike(s),
            )
        )
    return query.order_by(desc(VacancyAnnouncement.created_at)).all()


@router.post("/vacancies", response_model=VacancyAnnouncementSchema)
def create_vacancy(
    data: VacancyAnnouncementCreate,
    request: Request,
    current_user: User = Depends(require_recruitment_access),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    eff_tenant = (
        ctx.tenant_subdomain
        if (ctx.tenant_subdomain and ctx.tenant_subdomain not in ("all", "*"))
        else (current_user.tenant_id or "").strip()
    )
    if not eff_tenant or eff_tenant in ("all", "*"):
        raise HTTPException(status_code=400, detail="पालिका पहिचान (tenant_id) स्पष्ट नभएकोले विज्ञापन सिर्जना गर्न सकिएन।")
    if not data.vacancy_no:
        count = ctx.filter_query(db.query(VacancyAnnouncement), VacancyAnnouncement).count() + 1
        count_nepali = str(count).translate(_ENG_TO_NEP_TRANS)
        data.vacancy_no = f"०{count_nepali}/२०८३/०८४"

    new_vac = VacancyAnnouncement(
        id=str(uuid.uuid4()),
        tenant_id=eff_tenant,
        vacancy_no=data.vacancy_no,
        title=data.title,
        service_group=data.service_group,
        level=data.level,
        openings_count=data.openings_count or 1,
        employment_type=data.employment_type or "करार सेवा (Contract)",
        application_fee=data.application_fee or 500.0,
        inclusive_group_fee=data.inclusive_group_fee if data.inclusive_group_fee is not None else 0.0,
        min_qualification=data.min_qualification,
        publish_date_bs=data.publish_date_bs,
        deadline_date_bs=data.deadline_date_bs,
        exam_date_bs=data.exam_date_bs.strip() if (data.exam_date_bs and data.exam_date_bs.strip()) else None,
        exam_center=data.exam_center.strip() if (data.exam_center and data.exam_center.strip()) else None,
        status=data.status or "खुला (Active)",
        description=data.description,
    )
    db.add(new_vac)
    db.commit()
    db.refresh(new_vac)

    record_audit(
        db=db,
        entity_type="VACANCY",
        entity_id=new_vac.id,
        action="CREATE",
        performed_by=f"ADMIN:{current_user.email}",
        details=f"Created vacancy: {new_vac.vacancy_no} - {new_vac.title} for palika: {eff_tenant}",
        ip_address=request.client.host if request.client else None,
        tenant_id=eff_tenant,
    )

    return new_vac


@router.get("/vacancies/{vacancy_id}", response_model=VacancyAnnouncementSchema)
def get_vacancy(
    vacancy_id: str,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    sync_expired_vacancies(db, ctx)
    vac = find_vacancy_by_id_or_no(db, vacancy_id, ctx)
    if not vac:
        raise HTTPException(status_code=404, detail="विज्ञापन फेला परेन।")
    return vac


@router.put("/vacancies/{vacancy_id}", response_model=VacancyAnnouncementSchema)
def update_vacancy(
    vacancy_id: str,
    data: VacancyAnnouncementUpdate,
    request: Request,
    current_user: User = Depends(require_recruitment_access),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    vac = find_vacancy_by_id_or_no(db, vacancy_id, ctx)
    if not vac:
        raise HTTPException(status_code=404, detail="विज्ञापन फेला परेन।")

    update_dict = data.dict(exclude_unset=True)
    for key, value in update_dict.items():
        if hasattr(vac, key):
            if key in ("exam_date_bs", "exam_center", "description"):
                clean_str = value.strip() if isinstance(value, str) else value
                setattr(vac, key, clean_str if clean_str else None)
            elif value is not None:
                setattr(vac, key, value)

    if "खुला" in (vac.status or "") and is_vacancy_deadline_expired(vac):
        raise HTTPException(
            status_code=400,
            detail=f"अन्तिम मिति ({vac.deadline_date_bs}) बितिसकेको विज्ञापनलाई 'खुला (Active)' राख्न म्याद (अन्तिम मिति) थप गर्नुहोस्।",
        )

    app_sync = {}
    if "title" in update_dict and update_dict["title"]:
        app_sync[JobApplication.post_title] = update_dict["title"]
    if "vacancy_no" in update_dict and update_dict["vacancy_no"]:
        app_sync[JobApplication.vacancy_no] = update_dict["vacancy_no"]
    if "exam_date_bs" in update_dict:
        val = update_dict["exam_date_bs"]
        clean_val = val.strip() if isinstance(val, str) else val
        app_sync[JobApplication.exam_date_time] = clean_val if clean_val else None
    if "exam_center" in update_dict:
        val = update_dict["exam_center"]
        clean_val = val.strip() if isinstance(val, str) else val
        app_sync[JobApplication.exam_center] = clean_val if clean_val else None

    if app_sync:
        db.query(JobApplication).filter(
            or_(
                JobApplication.vacancy_id == vac.id,
                JobApplication.vacancy_no == vac.vacancy_no,
            )
        ).update(app_sync, synchronize_session=False)

    if "application_fee" in update_dict or "inclusive_group_fee" in update_dict:
        unpaid_apps = db.query(JobApplication).filter(
            or_(
                JobApplication.vacancy_id == vac.id,
                JobApplication.vacancy_no == vac.vacancy_no,
            ),
            JobApplication.payment_status != "PAID",
        ).all()
        for u_app in unpaid_apps:
            new_total = calculate_application_fee(vac, u_app.inclusive_categories)
            u_app.paid_amount = new_total
            db.query(RecruitmentPayment).filter(
                RecruitmentPayment.application_no == u_app.application_no,
                RecruitmentPayment.status.in_(["INITIATED", "PENDING_VERIFICATION"]),
            ).update({"amount": new_total}, synchronize_session=False)

    db.commit()
    db.refresh(vac)

    record_audit(
        db=db,
        entity_type="VACANCY",
        entity_id=vac.id,
        action="UPDATE",
        performed_by=f"ADMIN:{current_user.email}",
        details=f"Updated vacancy: {vac.vacancy_no} - {vac.title}, Exam: {vac.exam_date_bs}, Fee: {vac.application_fee}",
        ip_address=request.client.host if request.client else None,
        tenant_id=vac.tenant_id,
    )

    return vac


@router.delete("/vacancies/{vacancy_id}")
def delete_vacancy(
    vacancy_id: str,
    request: Request,
    current_user: User = Depends(require_recruitment_access),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    vac = find_vacancy_by_id_or_no(db, vacancy_id, ctx)
    if not vac:
        raise HTTPException(status_code=404, detail="विज्ञापन फेला परेन।")

    vac_tenant = vac.tenant_id
    db.delete(vac)
    db.commit()

    record_audit(
        db=db,
        entity_type="VACANCY",
        entity_id=vacancy_id,
        action="DELETE",
        performed_by=f"ADMIN:{current_user.email}",
        details=f"Deleted vacancy: {vacancy_id}",
        ip_address=request.client.host if request.client else None,
        tenant_id=vac_tenant,
    )

    return {"message": "विज्ञापन सफलतापूर्वक हटाइयो।", "success": True}
