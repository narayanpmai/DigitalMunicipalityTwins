"""Shared constants, Bikram Sambat date utilities, fee calculation, and DB lookup helpers for recruitment."""

import datetime
import os
import re
import uuid
from typing import Dict, List, Optional

from sqlalchemy import desc, or_
from sqlalchemy.orm import Session

from core.tenant import TenantContext
from models.darta_chalani import Chalani
from models.recruitment import (
    JobApplication,
    RecruitmentAuditLog,
    RecruitmentPayment,
    VacancyAnnouncement,
)
from core.permissions import require_tenant_roles_or_feature
from models.user import UserRole

FASTAPI_BACKEND_DIR = os.path.dirname(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
)
UPLOAD_DIR = os.path.join(FASTAPI_BACKEND_DIR, "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

RECRUITMENT_ADMIN_ROLES = (
    UserRole.SUPER_ADMIN,
    UserRole.ADMIN,
    UserRole.CAO,
    UserRole.IT_ADMIN,
    UserRole.REVENUE_OFFICER,
    UserRole.EDUCATION_OFFICER,
)

require_recruitment_access = require_tenant_roles_or_feature("f_recruitment", *RECRUITMENT_ADMIN_ROLES)

_BS_MONTH_DAYS: Dict[int, List[int]] = {
    2075: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
    2076: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
    2077: [31, 32, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
    2078: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
    2079: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
    2080: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
    2081: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
    2082: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
    2083: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
    2084: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
    2085: [31, 32, 31, 32, 30, 31, 30, 30, 29, 30, 30, 30],
    2086: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
    2087: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
    2088: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
    2089: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
    2090: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
}
_DEFAULT_BS_MONTHS = [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30]
_NEP_DIGIT_TRANS = str.maketrans("०१२३४५६७८९", "0123456789")
_ENG_TO_NEP_TRANS = str.maketrans("0123456789", "०१२३४५६७८९")


def is_valid_uuid(val: str) -> bool:
    """Return True when the given string parses cleanly as a UUID."""
    try:
        uuid.UUID(str(val))
        return True
    except (ValueError, TypeError, AttributeError):
        return False


def get_today_bs_tuple() -> tuple:
    """Compute today's Bikram Sambat (Y, M, D) in Nepal Standard Time (UTC+5:45)."""
    nst_date = (datetime.datetime.utcnow() + datetime.timedelta(hours=5, minutes=45)).date()
    ref_ad = datetime.date(2024, 4, 13)  # 2081-01-01 BS
    diff_days = (nst_date - ref_ad).days
    y, m, d = 2081, 1, 1

    if diff_days >= 0:
        while diff_days > 0:
            month_days = _BS_MONTH_DAYS.get(y, _DEFAULT_BS_MONTHS)
            year_days = sum(month_days)
            if diff_days >= year_days and (y + 1) in _BS_MONTH_DAYS:
                diff_days -= year_days
                y += 1
            else:
                days_in_month = month_days[m - 1]
                if diff_days >= days_in_month:
                    diff_days -= days_in_month
                    m += 1
                    if m > 12:
                        m = 1
                        y += 1
                else:
                    d += diff_days
                    diff_days = 0
    return (y, m, d)


def parse_bs_date_tuple(bs_str: Optional[str]) -> Optional[tuple]:
    """Parse BS date strings like '२०८३-०८-१६' or '2083/08/16' into (Y, M, D)."""
    if not bs_str:
        return None
    eng = str(bs_str).strip().translate(_NEP_DIGIT_TRANS)
    m = re.search(r"(20\d{2})[-/](\d{1,2})[-/](\d{1,2})", eng)
    if not m:
        return None
    yr, mo, dy = int(m.group(1)), int(m.group(2)), int(m.group(3))
    if not (1 <= mo <= 12 and 1 <= dy <= 32):
        return None
    return (yr, mo, dy)


def is_vacancy_deadline_expired(vac: Optional[VacancyAnnouncement]) -> bool:
    """Return True when the vacancy's BS deadline date is strictly before today (NST)."""
    if not vac or not vac.deadline_date_bs:
        return False
    dl = parse_bs_date_tuple(vac.deadline_date_bs)
    if not dl:
        return False
    return dl < get_today_bs_tuple()


def sync_expired_vacancies(db: Session, ctx: Optional[TenantContext] = None) -> int:
    """Auto-close active vacancies whose BS deadline has passed."""
    q = db.query(VacancyAnnouncement).filter(VacancyAnnouncement.status.like("%खुला%"))
    if ctx is not None:
        q = ctx.filter_query(q, VacancyAnnouncement)
    changed = 0
    for vac in q.all():
        if is_vacancy_deadline_expired(vac):
            vac.status = "म्याद सकिएको (Closed)"
            db.add(vac)
            changed += 1
    if changed:
        db.commit()
    return changed


def record_audit(
    db: Session,
    entity_type: str,
    entity_id: str,
    action: str,
    performed_by: str,
    details: Optional[str] = None,
    ip_address: Optional[str] = None,
    tenant_id: Optional[str] = None,
):
    """Persist an audit log entry for recruitment actions without breaking caller transactions."""
    try:
        log = RecruitmentAuditLog(
            id=str(uuid.uuid4()),
            tenant_id=tenant_id or "default",
            entity_type=entity_type,
            entity_id=entity_id,
            action=action,
            performed_by=performed_by,
            details=details,
            ip_address=ip_address,
            created_at=datetime.datetime.utcnow(),
        )
        db.add(log)
        db.commit()
    except Exception as e:
        db.rollback()
        print(f"Error recording audit log: {e}")


def get_or_create_recruitment_chalani(
    db: Session,
    app: JobApplication,
    fiscal_year: str = "२०८३/०८४",
    tenant_id: Optional[str] = None,
) -> str:
    """
    डिजिटल दर्ता तथा चलानी व्यवस्थापन प्रणाली (Darta-Chalani) सँग सिधै लिङ्क गरी
    चालू आ.व. को आधिकारिक बहिर्गमन चलानी (Chalani) नम्बर स्वतः दाबी गर्ने र
    चलानी किताबमा दर्ता गर्ने।
    """
    from datetime import datetime as _dt

    def parse_nep_num(val) -> int:
        if not val:
            return 0
        s = "".join(ch for ch in str(val).translate(_NEP_DIGIT_TRANS) if ch.isdigit())
        return int(s) if s else 0

    eff_tenant = (tenant_id or app.tenant_id or "").strip()
    if not eff_tenant or eff_tenant in ("all", "*"):
        raise ValueError("Cannot generate recruitment chalani without an explicit tenant_id.")

    if app.application_no:
        existing = (
            db.query(Chalani)
            .filter(Chalani.tenant_id == eff_tenant, Chalani.letter_ref_no == app.application_no)
            .first()
        )
        if existing and existing.dispatch_no:
            return existing.dispatch_no

    all_in_fy = (
        db.query(Chalani)
        .filter(Chalani.tenant_id == eff_tenant, Chalani.fiscal_year == fiscal_year)
        .all()
    )
    max_num = max([parse_nep_num(c.dispatch_no) for c in all_in_fy if c.dispatch_no] + [0])
    next_chalani_no = str(max_num + 1).translate(_ENG_TO_NEP_TRANS)

    verify_prefix = "PTRM" if eff_tenant.lower() == "panchpokhari" else re.sub(r"[^A-Z0-9]+", "", eff_tenant.upper())[:10] or "PALIKA"
    now_ad = _dt.utcnow()
    new_chalani = Chalani(
        id=str(uuid.uuid4()),
        tenant_id=eff_tenant,
        dispatch_no=str(next_chalani_no),
        fiscal_year=fiscal_year,
        dispatch_date=app.exam_date_time or "२०८३-०८-०५",
        dispatch_date_ad=now_ad.strftime("%Y-%m-%d"),
        letter_ref_no=app.application_no,
        receiver_name=app.full_name_np or "उम्मेदवार",
        receiver_address=f"{app.permanent_address or ''} (ना.नं: {app.citizenship_no or ''})".strip(),
        receiver_contact=app.contact_phone,
        receiver_email=app.email,
        subject=f"प्रवेशपत्र तथा दरखास्त स्वीकृति — विज्ञापन नं: {app.vacancy_no or ''}, पद: {app.post_title or ''}",
        department="कर्मचारी पदपूर्ति तथा आन्तरिक परीक्षा सञ्चालन समिति",
        signed_by="प्रमुख प्रशासकीय अधिकृत",
        classification="प्रशासनिक / पदपूर्ति",
        priority="जरुरी",
        delivery_method="अनलाइन प्रणाली स्वतः जारी (Digital Auto Dispatch)",
        verification_code=f"{verify_prefix}-CHALANI-{fiscal_year.replace('/', '-')}-{next_chalani_no}",
        status="चलानी भएको",
        approval_status="approved",
        approved_by="SYSTEM:RECRUITMENT_AUTO",
        approved_at=now_ad,
        remarks=f"Recruitment Application Approved - Roll: {app.admit_card_roll_no or 'N/A'}",
    )
    db.add(new_chalani)
    return str(next_chalani_no)


def calculate_application_fee(
    vac: Optional[VacancyAnnouncement],
    inclusive_categories: Optional[str],
    fallback_amount: float = 500.0,
) -> float:
    """Compute total application fee from base vacancy fee plus additional inclusive categories."""
    if not vac:
        return float(fallback_amount)
    base_fee = float(vac.application_fee if vac.application_fee is not None else fallback_amount)
    inc_fee = float(vac.inclusive_group_fee if vac.inclusive_group_fee is not None else 0.0)
    cats = [c.strip() for c in (inclusive_categories or "").split(",") if c.strip()]
    inclusive_count = max(0, len(cats) - 1) if "खुला" in cats else len(cats)
    return base_fee + (inclusive_count * inc_fee)


def find_vacancy_by_id_or_no(
    db: Session,
    vacancy_id: str,
    ctx: Optional[TenantContext] = None,
) -> Optional[VacancyAnnouncement]:
    """Look up a vacancy by vacancy_no or UUID/long id, optionally scoped to the tenant context."""
    cond = [VacancyAnnouncement.vacancy_no == vacancy_id]
    if is_valid_uuid(vacancy_id) or len(vacancy_id) > 10:
        cond.append(VacancyAnnouncement.id == vacancy_id)
    query = db.query(VacancyAnnouncement).filter(or_(*cond))
    if ctx is not None:
        query = ctx.filter_query(query, VacancyAnnouncement)
    return query.first()


def find_application_by_id_or_no(
    db: Session,
    application_id: str,
    ctx: Optional[TenantContext] = None,
) -> Optional[JobApplication]:
    """Look up a job application by application_no or UUID/long id, scoped to tenant when given."""
    cond = [JobApplication.application_no == application_id]
    if is_valid_uuid(application_id) or len(application_id) > 10:
        cond.append(JobApplication.id == application_id)
    query = db.query(JobApplication).filter(or_(*cond))
    if ctx is not None:
        query = ctx.filter_query(query, JobApplication)
    return query.first()


def mark_application_paid_and_issue_receipt(
    db: Session,
    app: JobApplication,
    ctx: TenantContext,
    gateway_ref_prefix: str = "OFFICE-CONFIRM",
    receipt_prefix: str = "RCPT-2083",
) -> str:
    """Mark an application and its latest payment transaction as paid and assign a receipt number."""
    app.payment_status = "PAID"
    app.application_status = "SUBMITTED"
    if not app.paid_at:
        app.paid_at = datetime.datetime.utcnow()

    if not app.receipt_no:
        count_receipts = ctx.filter_query(
            db.query(JobApplication).filter(JobApplication.receipt_no.isnot(None)),
            JobApplication,
        ).count() + 1
        app.receipt_no = f"{receipt_prefix}-{count_receipts:04d}"

    pay = (
        db.query(RecruitmentPayment)
        .filter(RecruitmentPayment.application_id == app.id)
        .order_by(desc(RecruitmentPayment.created_at))
        .first()
    )
    if pay:
        pay.status = "SUCCESS"
        pay.verified_at = datetime.datetime.utcnow()
        if not pay.gateway_ref_id:
            pay.gateway_ref_id = f"{gateway_ref_prefix}-{uuid.uuid4().hex[:6].upper()}"
        if not app.paid_amount or app.paid_amount <= 0:
            app.paid_amount = pay.amount

    return app.receipt_no
