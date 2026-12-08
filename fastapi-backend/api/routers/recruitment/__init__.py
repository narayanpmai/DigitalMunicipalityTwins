"""Modular e-Recruit router package combining overview, vacancies, payments, and applications."""

from fastapi import APIRouter

from api.routers.recruitment import applications, overview, payments, vacancies
from api.routers.recruitment.helpers import (
    RECRUITMENT_ADMIN_ROLES,
    UPLOAD_DIR,
    calculate_application_fee,
    get_or_create_recruitment_chalani,
    get_today_bs_tuple,
    is_vacancy_deadline_expired,
    is_valid_uuid,
    parse_bs_date_tuple,
    record_audit,
    sync_expired_vacancies,
)

router = APIRouter(
    prefix="/api/v1/recruitment",
    tags=["Recruitment & Job Vacancy Portal"],
)

router.include_router(overview.router)
router.include_router(vacancies.router)
router.include_router(payments.router)
router.include_router(applications.router)

__all__ = [
    "router",
    "RECRUITMENT_ADMIN_ROLES",
    "UPLOAD_DIR",
    "calculate_application_fee",
    "get_or_create_recruitment_chalani",
    "get_today_bs_tuple",
    "is_vacancy_deadline_expired",
    "is_valid_uuid",
    "parse_bs_date_tuple",
    "record_audit",
    "sync_expired_vacancies",
]
