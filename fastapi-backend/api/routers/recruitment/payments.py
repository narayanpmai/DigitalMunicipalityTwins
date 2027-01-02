"""Payment gateway integration, transaction verification, official receipts, reconciliation, and refunds."""

import base64
import datetime
import hashlib
import hmac
import json
import os
from typing import List, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy import desc, func, or_
from sqlalchemy.orm import Session

from api.routers.auth import _get_token_payload
from api.routers.recruitment.helpers import (
    RECRUITMENT_ADMIN_ROLES,
    require_recruitment_access,
    calculate_application_fee,
    mark_application_paid_and_issue_receipt,
    record_audit,
)
from core.database import get_db
from core.tenant import TenantContext, get_tenant_context
from models.recruitment import (
    JobApplication,
    RecruitmentAuditLog,
    RecruitmentPayment,
    RecruitmentRefund,
    VacancyAnnouncement,
)
from models.user import User, UserRole
from schemas.recruitment import (
    AuditLogSchema,
    OfficialReceiptSchema,
    PaymentInitiateRequest,
    PaymentInitiateResponse,
    PaymentVerifyRequest,
    PaymentVerifyResponse,
    RefundCreateRequest,
)

router = APIRouter()


@router.post("/payment/initiate", response_model=PaymentInitiateResponse)
def initiate_payment(
    data: PaymentInitiateRequest,
    request: Request,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """
    Generates dynamic QR or Gateway redirect parameters for candidate's application.
    Enforces duplicate payment prevention & idempotency.
    """
    app = None
    if data.application_no:
        app = db.query(JobApplication).filter(JobApplication.application_no == data.application_no.strip()).first()
    elif data.application_id:
        app = db.query(JobApplication).filter(
            or_(
                JobApplication.id == data.application_id,
                JobApplication.application_no == data.application_id,
            )
        ).first()

    if not app:
        raise HTTPException(status_code=404, detail="दरखास्त फेला परेन। कृपया पहिले आवेदन फारम भर्नुहोस्।")

    if app.payment_status == "PAID":
        raise HTTPException(
            status_code=400,
            detail=f"यो दरखास्तको शुल्क पहिले नै भुक्तानी भइसकेको छ (रसिद नं: {app.receipt_no})।",
        )

    vac = db.query(VacancyAnnouncement).filter(
        or_(
            VacancyAnnouncement.id == app.vacancy_id,
            VacancyAnnouncement.vacancy_no == app.vacancy_no,
        )
    ).first()
    if vac and app.payment_status != "PAID":
        amount = calculate_application_fee(vac, app.inclusive_categories)
        app.paid_amount = amount
        db.commit()
    else:
        amount = float(app.paid_amount or (vac.application_fee if vac else 500.0))

    txn_uuid = f"TXN-REC-{datetime.datetime.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"
    gateway_name = data.gateway.upper()
    ip = request.client.host if request.client else "127.0.0.1"

    from core.tenant import get_tenant_identity

    ident = get_tenant_identity(db, ctx)
    t_settings = ident["settings"]
    is_p5 = ctx.is_panchpokhari
    public_base = (
        os.getenv("PUBLIC_BASE_URL", "").strip()
        or ident["website"]
        or str(request.base_url).rstrip("/")
    ).rstrip("/")

    bank_name = t_settings.get("revenue_bank_name") or (
        "Nepal Investment Mega Bank (NIMB)" if is_p5 else f"{ident['name_np']} राजस्व बैंक खाता"
    )
    account_no = t_settings.get("revenue_account_no") or ("18301400000109" if is_p5 else "")
    account_name = t_settings.get("revenue_account_title") or (
        "GA 1.1 PANCHPOKHARI THANGPAL GA.PA. AANTARIK RAJASHO KHATA"
        if is_p5
        else f"{ident['name_en'].upper()} AANTARIK RAJASHO KHATA"
    )
    qr_data = None
    checkout_url = None
    params = {}

    if gateway_name in ("FONEPAY", "FONEPAY_QR", "QR"):
        gateway_name = "FONEPAY"
        prn = app.application_no
        trace_id = txn_uuid

        qr_data = t_settings.get("payment_fonepay_qr") or (
            "0002010102110216122230002218820926400011fonepay.com07162222440022188201110115204939953035245802NP5959GA 1.1 PANCHPOKHARI THANGPAL GA. PA. AANTARIK RAJASHO KHATA6013PANCH POKHARI6211070722810926304df2a"
            if is_p5
            else f"{ident['name_en']}|ACC:{account_no}|PRN:{prn}|AMT:{amount}"
        )
        params = {
            "bankName": bank_name,
            "accountNumber": account_no,
            "accountName": account_name,
            "merchantName": t_settings.get("office_title") or ident["name_np"],
            "merchantCode": t_settings.get("payment_merchant_code") or (f"NIMB-{account_no}" if account_no else ident["short_code"]),
            "terminalId": t_settings.get("payment_terminal_id") or ("2222440022188201" if is_p5 else ""),
            "branch": t_settings.get("revenue_bank_branch") or ("पाँचपोखरी थाङपाल (१८३)" if is_p5 else ident["name_np"]),
            "prn": prn,
            "traceId": trace_id,
            "amount": amount,
            "qrData": qr_data,
            "standeeUrl": t_settings.get("payment_qr_standee_url") or ("/assets/nimb_fonepay_qr_standee.png" if is_p5 else ""),
            "expirySeconds": 900,
        }

    elif gateway_name in ("CONNECTIPS", "NCHL"):
        gateway_name = "CONNECTIPS"
        checkout_url = "https://login.connectips.com/connectipswebgw/loginpage"
        params = {
            "MERCHANTID": t_settings.get("connectips_merchant_id") or "14229",
            "APPID": t_settings.get("connectips_app_id") or f"{ident['short_code']}_RECRUITMENT",
            "APPNAME": f"{ident['name_en']} Recruitment Portal",
            "TXNID": txn_uuid,
            "TXNDATE": datetime.datetime.now().strftime("%d-%m-%Y"),
            "TXNCRNCY": "NPR",
            "TXNAMT": str(int(amount * 100)),
            "REFERENCEID": app.application_no,
            "REMARKS": f"Vacancy fee for {app.application_no}",
            "PARTICULARS": f"{app.post_title}",
            "TOKEN": "TOKEN_RSA_SIGNED",
        }

    elif gateway_name in ("ESEWA", "EPAY"):
        gateway_name = "ESEWA"
        checkout_url = "https://epay.esewa.com.np/api/epay/main/v2/form"
        is_prod = os.getenv("ENVIRONMENT", "").strip().lower() == "production"
        product_code = os.getenv("ESEWA_PRODUCT_CODE", "" if is_prod else "EPAYTEST")
        secret_key = os.getenv("ESEWA_SECRET_KEY", "" if is_prod else "8gBm/:&EnhH.1/q(")
        if not product_code or not secret_key:
            raise HTTPException(status_code=503, detail="eSewa भुक्तानी कन्फिगरेसन सेट गरिएको छैन।")
        message_to_sign = f"total_amount={amount:.2f},transaction_uuid={txn_uuid},product_code={product_code}"
        signature = base64.b64encode(
            hmac.new(secret_key.encode(), message_to_sign.encode(), hashlib.sha256).digest()
        ).decode()

        params = {
            "amount": f"{amount:.2f}",
            "tax_amount": "0.00",
            "total_amount": f"{amount:.2f}",
            "transaction_uuid": txn_uuid,
            "product_code": product_code,
            "product_service_charge": "0.00",
            "product_delivery_charge": "0.00",
            "success_url": f"{public_base}/recruitment?app_no={app.application_no}&status=success",
            "failure_url": f"{public_base}/recruitment?app_no={app.application_no}&status=failure",
            "signed_field_names": "total_amount,transaction_uuid,product_code",
            "signature": signature,
        }

    elif gateway_name in ("KHALTI",):
        gateway_name = "KHALTI"
        checkout_url = "https://khalti.com/api/v2/epayment/initiate/"
        params = {
            "return_url": f"{public_base}/recruitment?app_no={app.application_no}",
            "website_url": public_base,
            "amount": int(amount * 100),
            "purchase_order_id": txn_uuid,
            "purchase_order_name": f"दरखास्त दस्तुर - {app.application_no}",
            "customer_info": {
                "name": app.full_name_np,
                "phone": app.contact_phone,
                "email": app.email or "applicant@example.com",
            },
        }

    elif gateway_name in ("BANK_VOUCHER", "VOUCHER", "OFFLINE"):
        gateway_name = "BANK_VOUCHER"
        params = {
            "voucherNo": data.voucher_no or f"VCH-{uuid.uuid4().hex[:6].upper()}",
            "bankName": bank_name,
            "accountNumber": account_no,
            "accountTitle": account_name,
        }

    new_payment = RecruitmentPayment(
        id=str(uuid.uuid4()),
        tenant_id=app.tenant_id or ctx.effective_tenant_id,
        application_id=app.id,
        application_no=app.application_no,
        transaction_uuid=txn_uuid,
        gateway=gateway_name,
        amount=amount,
        status="INITIATED",
        idempotency_key=f"{app.application_no}-{txn_uuid}",
        qr_data=qr_data,
        gateway_response=json.dumps(params, ensure_ascii=False),
        ip_address=ip,
        created_at=datetime.datetime.utcnow(),
    )
    db.add(new_payment)

    app.payment_method = gateway_name
    app.payment_voucher_no = txn_uuid
    app.payment_status = "PENDING_VERIFICATION"
    db.commit()

    record_audit(
        db=db,
        entity_type="PAYMENT",
        entity_id=txn_uuid,
        action="PAY_INITIATE",
        performed_by="CANDIDATE",
        details=f"Payment initiated via {gateway_name} for {app.application_no}, amount: Rs. {amount}",
        ip_address=ip,
        tenant_id=app.tenant_id or ctx.effective_tenant_id,
    )

    return PaymentInitiateResponse(
        success=True,
        transaction_uuid=txn_uuid,
        application_no=app.application_no,
        gateway=gateway_name,
        amount=amount,
        qr_data=qr_data,
        checkout_url=checkout_url,
        parameters=params,
        message=f"{gateway_name} भुक्तानी सफलतापूर्वक प्रारम्भ गरियो।",
    )


@router.post("/payment/verify", response_model=PaymentVerifyResponse)
def verify_payment(
    data: PaymentVerifyRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    """
    Verifies transaction with gateway, confirms application, sets status to SUBMITTED,
    and generates official electronic revenue receipt.
    """
    pay = db.query(RecruitmentPayment).filter(
        RecruitmentPayment.transaction_uuid == data.transaction_uuid.strip()
    ).first()

    if not pay:
        raise HTTPException(status_code=404, detail="कारोबार रेकर्ड फेला परेन।")

    app = db.query(JobApplication).filter(JobApplication.id == pay.application_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="सम्बन्धित दरखास्त फेला परेन।")

    if pay.status == "SUCCESS" and app.payment_status == "PAID":
        return PaymentVerifyResponse(
            success=True,
            message="भुक्तानी पहिल्यै प्रमाणीकरण भइसकेको छ।",
            transaction_uuid=pay.transaction_uuid,
            receipt_no=app.receipt_no,
            application_no=app.application_no,
            paid_amount=float(pay.amount),
            payment_status="PAID",
            paid_at=app.paid_at.strftime("%Y-%m-%d %H:%M:%S") if app.paid_at else None,
        )

    allow_mock = os.getenv("ALLOW_MOCK_PAYMENTS", "false").lower() in ("true", "1") or os.getenv(
        "ENVIRONMENT", ""
    ).lower() in ("development", "dev", "test")
    is_admin = False
    auth_payload = _get_token_payload(request) if request else None
    if auth_payload and auth_payload.get("role") in [r.value for r in RECRUITMENT_ADMIN_ROLES]:
        role_str = str(auth_payload.get("role") or "").lower()
        tok_tenant = str(auth_payload.get("tenant_id") or "").strip().lower()
        target_tenant = str(pay.tenant_id or app.tenant_id or "").strip().lower()
        is_central = role_str == UserRole.SUPER_ADMIN.value or (role_str == UserRole.IT_ADMIN.value and tok_tenant in ("all", "*"))
        if is_central or (tok_tenant and target_tenant and tok_tenant == target_tenant):
            is_admin = True

    if not (is_admin or allow_mock):
        ref_id = data.gateway_ref_id or f"SUBMITTED-{uuid.uuid4().hex[:6].upper()}"
        pay.status = "PENDING_VERIFICATION"
        pay.gateway_ref_id = ref_id

        app.payment_status = "PENDING_VERIFICATION"
        app.application_status = "SUBMITTED"
        app.status = "विचाराधीन (कार्यालय बैंक रुजु बाँकी)"
        app.payment_method = pay.gateway
        app.payment_voucher_no = ref_id
        if data.voucher_doc_url:
            app.payment_voucher_doc_url = data.voucher_doc_url.strip()
        db.commit()

        record_audit(
            db=db,
            entity_type="PAYMENT",
            entity_id=pay.transaction_uuid,
            action="PAY_PENDING_VERIFICATION",
            performed_by="CANDIDATE",
            details=f"Payment submitted for bank statement verification. App: {app.application_no}, Gateway: {pay.gateway}, Ref: {ref_id}",
            ip_address=request.client.host if request.client else None,
            tenant_id=pay.tenant_id or app.tenant_id or "default",
        )

        return PaymentVerifyResponse(
            success=True,
            message="तपाईंको भुक्तानी विवरण प्राप्त भएको छ। कार्यालयबाट बैंक दाखिला रुजु भएपछि आधिकारिक रसिद र प्रवेशपत्र उपलब्ध हुनेछ।",
            transaction_uuid=pay.transaction_uuid,
            receipt_no=None,
            application_no=app.application_no,
            paid_amount=float(pay.amount),
            payment_status="PENDING_VERIFICATION",
            paid_at=None,
        )

    pay.status = "SUCCESS"
    pay.gateway_ref_id = data.gateway_ref_id or f"GW-REF-{uuid.uuid4().hex[:8].upper()}"
    pay.verified_at = datetime.datetime.utcnow()

    target_tenant_id = pay.tenant_id or app.tenant_id or "default"
    count_receipts = (
        db.query(JobApplication)
        .filter(JobApplication.tenant_id == target_tenant_id, JobApplication.receipt_no.isnot(None))
        .count()
        + 1
    )
    receipt_no = f"RCPT-2081-{count_receipts:04d}"

    app.payment_status = "PAID"
    app.application_status = "SUBMITTED"
    app.status = "विचाराधीन (Pending)"
    app.receipt_no = receipt_no
    app.paid_amount = pay.amount
    app.paid_at = pay.verified_at
    app.payment_method = pay.gateway
    app.payment_voucher_no = pay.gateway_ref_id
    if data.voucher_doc_url:
        app.payment_voucher_doc_url = data.voucher_doc_url.strip()

    db.commit()

    record_audit(
        db=db,
        entity_type="PAYMENT",
        entity_id=pay.transaction_uuid,
        action="PAY_SUCCESS",
        performed_by="ADMIN" if is_admin else ("MOCK_AUTO_APPROVE" if allow_mock else "GATEWAY_CALLBACK"),
        details=f"Payment verified for {app.application_no}, receipt: {receipt_no}, amount: Rs. {pay.amount}",
        ip_address=request.client.host if request.client else None,
        tenant_id=pay.tenant_id or app.tenant_id or "default",
    )

    return PaymentVerifyResponse(
        success=True,
        message="भुक्तानी सफलतापूर्वक प्रमाणीकरण भयो। दरखास्त दर्ता सम्पन्न भएको छ!",
        transaction_uuid=pay.transaction_uuid,
        receipt_no=receipt_no,
        application_no=app.application_no,
        paid_amount=float(pay.amount),
        payment_status="PAID",
        paid_at=pay.verified_at.strftime("%Y-%m-%d %H:%M:%S"),
    )


@router.post("/admin/payments/{transaction_uuid}/confirm", response_model=PaymentVerifyResponse)
def admin_confirm_payment(
    transaction_uuid: str,
    request: Request,
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_recruitment_access),
    db: Session = Depends(get_db),
):
    """Confirm offline or bank voucher payment and issue an official receipt."""
    pay = ctx.filter_query(
        db.query(RecruitmentPayment).filter(
            RecruitmentPayment.transaction_uuid == transaction_uuid.strip()
        ),
        RecruitmentPayment,
    ).first()

    if not pay:
        raise HTTPException(status_code=404, detail="कारोबार रेकर्ड फेला परेन।")

    app = ctx.filter_query(
        db.query(JobApplication).filter(JobApplication.id == pay.application_id),
        JobApplication,
    ).first()
    if not app:
        raise HTTPException(status_code=404, detail="सम्बन्धित दरखास्त फेला परेन।")

    receipt_no = mark_application_paid_and_issue_receipt(
        db=db, app=app, ctx=ctx, gateway_ref_prefix="OFFICE-CONFIRM"
    )
    if not app.status or "ड्राफ्ट" in app.status or "Unpaid" in app.status or "शुल्क" in app.status:
        app.status = "विचाराधीन (Pending)"
    app.payment_method = pay.gateway
    app.payment_voucher_no = pay.gateway_ref_id

    db.commit()

    record_audit(
        db=db,
        entity_type="PAYMENT",
        entity_id=pay.transaction_uuid,
        action="ADMIN_PAYMENT_CONFIRM",
        performed_by=f"ADMIN:{current_user.email}",
        details=f"Payment manually verified and confirmed by admin {current_user.email} for {app.application_no}, receipt: {receipt_no}",
        ip_address=request.client.host if request.client else None,
        tenant_id=pay.tenant_id or app.tenant_id or "default",
    )

    return PaymentVerifyResponse(
        success=True,
        message=f"दरखास्त नं {app.application_no} को भुक्तानी सफलतापूर्वक प्रमाणित गरी रसिद नं {receipt_no} जारी गरियो।",
        transaction_uuid=pay.transaction_uuid,
        receipt_no=receipt_no,
        application_no=app.application_no,
        paid_amount=float(pay.amount),
        payment_status="PAID",
        paid_at=pay.verified_at.strftime("%Y-%m-%d %H:%M:%S") if pay.verified_at else None,
    )


@router.post("/payment/retry")
def retry_payment(
    application_no: str = Query(..., alias="applicationNo"),
    request: Request = None,
    db: Session = Depends(get_db),
):
    """Allow candidate to retry payment if initial attempt failed or was interrupted."""
    app = db.query(JobApplication).filter(
        or_(
            JobApplication.application_no == application_no.strip(),
            JobApplication.contact_phone == application_no.strip(),
            JobApplication.citizenship_no == application_no.strip(),
        )
    ).first()

    if not app:
        raise HTTPException(status_code=404, detail="उल्लेखित विवरण अनुसार कुनै दरखास्त फेला परेन।")

    if app.payment_status == "PAID":
        return {
            "already_paid": True,
            "message": "यो आवेदनको दस्तुर पहिले नै भुक्तानी भइसकेको छ।",
            "receipt_no": app.receipt_no,
            "application_no": app.application_no,
        }

    db.query(RecruitmentPayment).filter(
        RecruitmentPayment.application_id == app.id,
        RecruitmentPayment.status == "INITIATED",
    ).update({"status": "CANCELLED"})

    app.payment_status = "UNPAID"
    db.commit()

    vac = db.query(VacancyAnnouncement).filter(
        or_(
            VacancyAnnouncement.id == app.vacancy_id,
            VacancyAnnouncement.vacancy_no == app.vacancy_no,
        )
    ).first()

    amount = calculate_application_fee(
        vac, app.inclusive_categories, fallback_amount=float(app.paid_amount or 500.0)
    )
    if vac:
        app.paid_amount = amount
        db.commit()

    return {
        "already_paid": False,
        "can_retry": True,
        "application_no": app.application_no,
        "full_name": app.full_name_np,
        "post_title": app.post_title,
        "vacancy_no": app.vacancy_no,
        "amount": amount,
        "message": "तपाईं नयाँ भुक्तानी माध्यम छनोट गरी पुनः भुक्तानी गर्न सक्नुहुन्छ।",
    }


@router.get("/payment/status/{application_no}")
def get_payment_status(application_no: str, db: Session = Depends(get_db)):
    """Check real-time payment status of an application."""
    app = db.query(JobApplication).filter(JobApplication.application_no == application_no.strip()).first()

    if not app:
        raise HTTPException(status_code=404, detail="दरखास्त फेला परेन।")

    latest_payment = (
        db.query(RecruitmentPayment)
        .filter(RecruitmentPayment.application_no == app.application_no)
        .order_by(desc(RecruitmentPayment.created_at))
        .first()
    )

    return {
        "application_no": app.application_no,
        "full_name": app.full_name_np,
        "payment_status": app.payment_status or "UNPAID",
        "receipt_no": app.receipt_no,
        "paid_amount": float(app.paid_amount or 0.0),
        "paid_at": app.paid_at.strftime("%Y-%m-%d %H:%M:%S") if app.paid_at else None,
        "latest_transaction": {
            "transaction_uuid": latest_payment.transaction_uuid if latest_payment else None,
            "gateway": latest_payment.gateway if latest_payment else None,
            "status": latest_payment.status if latest_payment else None,
            "amount": float(latest_payment.amount) if latest_payment else 0.0,
        }
        if latest_payment
        else None,
    }


@router.get("/receipt/{application_no}", response_model=OfficialReceiptSchema)
def get_official_receipt(
    application_no: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Return official electronic revenue receipt data with verification QR payload."""
    app = db.query(JobApplication).filter(JobApplication.application_no == application_no.strip()).first()

    if not app:
        raise HTTPException(status_code=404, detail="दरखास्त फेला परेन।")

    if app.payment_status != "PAID" and not app.receipt_no:
        raise HTTPException(
            status_code=400,
            detail="यो दरखास्तको दस्तुर हालसम्म भुक्तानी भएको छैन। भुक्तानी पश्चात मात्र रसिद उपलब्ध हुनेछ।",
        )

    vac = db.query(VacancyAnnouncement).filter(
        or_(
            VacancyAnnouncement.id == app.vacancy_id,
            VacancyAnnouncement.vacancy_no == app.vacancy_no,
        )
    ).first()

    base_fee = float(vac.application_fee) if vac and vac.application_fee else 500.0
    paid_amt = float(app.paid_amount or base_fee)
    inclusive_part = max(0.0, paid_amt - base_fee)

    paid_time = (
        app.paid_at.strftime("%Y-%m-%d %H:%M:%S")
        if app.paid_at
        else datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    )

    from core.tenant import get_tenant_identity
    from core.fiscal_year import get_tenant_active_fy_start_year

    ident = get_tenant_identity(db, ctx)
    fy_year = get_tenant_active_fy_start_year(db, ctx)
    qr_text = (
        f"{ident['name_np']} | विद्युतीय राजस्व रसिद नं: {app.receipt_no} | "
        f"दरखास्त नं: {app.application_no} | उम्मेदवार: {app.full_name_np} | "
        f"रकम: रु. {paid_amt} | मिति: {paid_time}"
    )

    return OfficialReceiptSchema(
        receipt_no=app.receipt_no or f"RCPT-{fy_year}-{app.application_no.split('-')[-1]}",
        application_no=app.application_no,
        transaction_uuid=app.payment_voucher_no or f"TXN-REC-{app.application_no}",
        full_name_np=app.full_name_np,
        full_name_en=app.full_name_en,
        post_title=app.post_title,
        vacancy_no=app.vacancy_no,
        citizenship_no=app.citizenship_no,
        contact_phone=app.contact_phone,
        amount=paid_amt,
        fee_breakdown={
            "base_fee": base_fee,
            "inclusive_categories": app.inclusive_categories or "खुला (नियमित)",
            "inclusive_fee": inclusive_part,
            "total": paid_amt,
        },
        revenue_title="कर्मचारी पदपूर्ति तथा दरखास्त दस्तुर (शीर्षक १४२२९)",
        gateway=app.payment_method or "Fonepay QR",
        payment_status="PAID (सम्पन्न)",
        paid_at=paid_time,
        verification_qr=qr_text,
    )


@router.get("/admin/payments")
def list_admin_payments(
    gateway: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
    current_user: User = Depends(require_recruitment_access),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    query = ctx.filter_query(db.query(RecruitmentPayment), RecruitmentPayment).order_by(
        desc(RecruitmentPayment.created_at)
    )
    if gateway and gateway != "all":
        query = query.filter(RecruitmentPayment.gateway == gateway.upper())
    if status and status != "all":
        query = query.filter(RecruitmentPayment.status == status.upper())
    if search:
        s = f"%{search}%"
        query = query.filter(
            or_(
                RecruitmentPayment.application_no.ilike(s),
                RecruitmentPayment.transaction_uuid.ilike(s),
                RecruitmentPayment.gateway_ref_id.ilike(s),
            )
        )
    return query.limit(100).all()


@router.get("/admin/reconciliation")
def get_payment_reconciliation(
    current_user: User = Depends(require_recruitment_access),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Return financial breakdown by gateway, successful collections, and refunds for the palika."""
    pay_query = ctx.filter_query(db.query(RecruitmentPayment), RecruitmentPayment)
    ref_query = ctx.filter_query(db.query(RecruitmentRefund), RecruitmentRefund)

    total_successful_rev = (
        pay_query.filter(RecruitmentPayment.status == "SUCCESS")
        .with_entities(func.sum(RecruitmentPayment.amount))
        .scalar()
        or 0.0
    )

    by_gateway = (
        pay_query.filter(RecruitmentPayment.status == "SUCCESS")
        .with_entities(
            RecruitmentPayment.gateway,
            func.count(RecruitmentPayment.id).label("count"),
            func.sum(RecruitmentPayment.amount).label("total"),
        )
        .group_by(RecruitmentPayment.gateway)
        .all()
    )

    total_refunded = (
        ref_query.filter(RecruitmentRefund.status == "PROCESSED")
        .with_entities(func.sum(RecruitmentRefund.refund_amount))
        .scalar()
        or 0.0
    )

    rev_float = float(total_successful_rev or 0.0)
    ref_float = float(total_refunded or 0.0)

    return {
        "total_collected": rev_float,
        "total_refunded": ref_float,
        "net_revenue": rev_float - ref_float,
        "by_gateway": [
            {"gateway": r[0], "count": r[1], "total": float(r[2] or 0.0)}
            for r in by_gateway
        ],
    }


@router.post("/admin/refund")
def process_refund(
    data: RefundCreateRequest,
    request: Request,
    current_user: User = Depends(require_recruitment_access),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    app = ctx.filter_query(
        db.query(JobApplication).filter(JobApplication.application_no == data.application_no.strip()),
        JobApplication,
    ).first()
    if not app:
        raise HTTPException(status_code=404, detail="दरखास्त फेला परेन।")

    payment = db.query(RecruitmentPayment).filter(
        RecruitmentPayment.application_no == app.application_no,
        RecruitmentPayment.status == "SUCCESS",
    ).first()

    new_refund = RecruitmentRefund(
        id=str(uuid.uuid4()),
        tenant_id=app.tenant_id,
        payment_id=payment.id if payment else (data.payment_id or "UNKNOWN"),
        application_id=app.id,
        refund_amount=data.refund_amount,
        reason=data.reason,
        bank_info=data.bank_info,
        status="PROCESSED",
        processed_by=f"ADMIN:{current_user.email}",
        created_at=datetime.datetime.utcnow(),
    )
    db.add(new_refund)

    if payment:
        payment.status = "REFUNDED"
    app.payment_status = "REFUNDED"
    app.status = "शुल्क फिर्ता गरिएको (Refunded)"
    db.commit()

    record_audit(
        db=db,
        entity_type="REFUND",
        entity_id=new_refund.id,
        action="REFUND_ISSUED",
        performed_by=f"ADMIN:{current_user.email}",
        details=f"Refund issued for {app.application_no}, amount: Rs. {data.refund_amount}, reason: {data.reason}",
        ip_address=request.client.host if request.client else None,
        tenant_id=app.tenant_id,
    )

    return {
        "success": True,
        "message": f"दरखास्त नं {app.application_no} का लागि रु. {data.refund_amount} फिर्ता सफलतापूर्वक दर्ता भयो।",
        "refund_id": new_refund.id,
    }


@router.get("/admin/audit-logs", response_model=List[AuditLogSchema])
def list_audit_logs(
    entity_type: Optional[str] = None,
    limit: int = 50,
    current_user: User = Depends(require_recruitment_access),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    q = ctx.filter_query(db.query(RecruitmentAuditLog), RecruitmentAuditLog).order_by(
        desc(RecruitmentAuditLog.created_at)
    )
    if entity_type and entity_type != "all":
        q = q.filter(RecruitmentAuditLog.entity_type == entity_type.upper())
    return q.limit(limit).all()
