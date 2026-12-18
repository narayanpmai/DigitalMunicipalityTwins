import uuid
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from core.database import get_db
from core.tenant import TenantContext, get_tenant_context
import models.e_service as models
import schemas.e_service as schemas
from core.permissions import require_staff_access

router = APIRouter(
    prefix="/api/v1/e-services",
    tags=["Digital Sifaris (E-Service)"]
)

# --- SERVICE TEMPLATES ---
@router.post("/templates/", response_model=schemas.ServiceTemplateResponse, status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_staff_access)])
def create_template(
    template: schemas.ServiceTemplateCreate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    payload = template.model_dump()
    payload["tenant_id"] = ctx.effective_tenant_id
    db_obj = models.ServiceTemplate(**payload)
    db.add(db_obj)
    try:
        db.commit()
        db.refresh(db_obj)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))
    return db_obj

@router.get("/templates/", response_model=List[schemas.ServiceTemplateResponse])
def read_templates(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    return ctx.filter_query(db.query(models.ServiceTemplate), models.ServiceTemplate).offset(skip).limit(limit).all()


# --- SERVICE APPLICATIONS ---
@router.post("/applications/", response_model=schemas.ServiceApplicationResponse, status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_staff_access)])
def create_application(
    application: schemas.ServiceApplicationCreate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    payload = application.model_dump()
    payload["tenant_id"] = ctx.effective_tenant_id
    db_obj = models.ServiceApplication(**payload)
    db.add(db_obj)
    try:
        db.commit()
        db.refresh(db_obj)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))
    return db_obj

@router.get("/applications/", response_model=List[schemas.ServiceApplicationResponse])
def read_applications(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    return ctx.filter_query(db.query(models.ServiceApplication), models.ServiceApplication).offset(skip).limit(limit).all()


# --- SERVICE PAYMENTS ---
@router.get("/payments/")
def read_payments(
    status: Optional[str] = Query(None),
    method: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    q = ctx.filter_query(db.query(models.ServicePayment), models.ServicePayment)
    if status and status != "all":
        q = q.filter(models.ServicePayment.payment_status.ilike(f"%{status}%"))
    if method and method != "all":
        q = q.filter(models.ServicePayment.payment_method.ilike(f"%{method}%"))
    if search:
        s = f"%{search}%"
        q = q.filter(
            (models.ServicePayment.transaction_id.ilike(s)) |
            (models.ServicePayment.payment_method.ilike(s)) |
            (models.ServicePayment.application_id.ilike(s))
        )
    payments = q.order_by(models.ServicePayment.created_at.desc()).offset(skip).limit(limit).all()
    return [p.to_dict() for p in payments]


@router.get("/payments/stats")
def read_payment_stats(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    base_q = ctx.filter_query(db.query(models.ServicePayment), models.ServicePayment)
    total_count = base_q.count()
    completed_count = base_q.filter(
        models.ServicePayment.payment_status.in_(["Completed", "Verified", "completed", "paid"])
    ).count()
    pending_count = base_q.filter(
        models.ServicePayment.payment_status.in_(["Pending", "pending"])
    ).count()
    total_amount = ctx.filter_query(
        db.query(func.coalesce(func.sum(models.ServicePayment.amount), 0)),
        models.ServicePayment,
    ).scalar() or 0

    method_breakdown = (
        ctx.filter_query(
            db.query(
                models.ServicePayment.payment_method,
                func.count(models.ServicePayment.id),
                func.coalesce(func.sum(models.ServicePayment.amount), 0)
            ),
            models.ServicePayment,
        )
        .group_by(models.ServicePayment.payment_method)
        .all()
    )

    return {
        "totalPayments": total_count,
        "completedPayments": completed_count,
        "pendingPayments": pending_count,
        "totalAmount": float(total_amount),
        "byMethod": [
            {"method": m[0], "count": m[1], "amount": float(m[2])}
            for m in method_breakdown if m[0]
        ]
    }


@router.get("/payments/{payment_id}")
def read_payment_by_id(
    payment_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    p = ctx.filter_query(db.query(models.ServicePayment), models.ServicePayment).filter(models.ServicePayment.id == payment_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Payment record not found")
    return p.to_dict()


@router.post("/payments/", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_staff_access)])
def create_payment(
    payment: schemas.ServicePaymentCreate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    data = payment.model_dump() if hasattr(payment, 'model_dump') else dict(payment)
    pid = str(uuid.uuid4())
    app_id = data.get("application_id")

    app = ctx.filter_query(db.query(models.ServiceApplication), models.ServiceApplication).filter(models.ServiceApplication.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Service Application not found")

    txn_id = data.get("transaction_id") or f"TXN-ESRV-{uuid.uuid4().hex[:8].upper()}"
    db_obj = models.ServicePayment(
        id=pid,
        tenant_id=ctx.effective_tenant_id,
        application_id=app_id,
        amount=data.get("amount", 0),
        payment_method=data.get("payment_method", "eSewa"),
        transaction_id=txn_id,
        payment_status=data.get("payment_status", "Completed"),
        receipt_url=data.get("receipt_url", f"/receipts/{pid}.pdf"),
        created_at=datetime.utcnow()
    )
    db.add(db_obj)

    if app.status in ["Submitted", "KYC Verified", "Payment Pending", "Draft"]:
        app.status = "Payment Verified"

    try:
        db.commit()
        db.refresh(db_obj)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))
    return db_obj.to_dict()


# --- ISSUED CERTIFICATES ---
@router.post("/certificates/", response_model=schemas.IssuedCertificateResponse, status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_staff_access)])
def issue_certificate(
    certificate: schemas.IssuedCertificateCreate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    payload = certificate.model_dump()
    payload["tenant_id"] = ctx.effective_tenant_id
    db_obj = models.IssuedCertificate(**payload)
    db.add(db_obj)
    try:
        db.commit()
        db.refresh(db_obj)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))
    return db_obj

@router.get("/certificates/")
def list_certificates(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    from core.tenant import get_tenant_identity
    certs = ctx.filter_query(db.query(models.IssuedCertificate), models.IssuedCertificate).offset(skip).limit(limit).all()
    default_palika = get_tenant_identity(db, ctx)["name_np"]
    result = []
    for c in certs:
        app = c.application
        tpl = app.template if app else None
        sub = app.submitted_data if app and isinstance(app.submitted_data, dict) else {}
        result.append({
            "id": c.id,
            "qrCode": c.qr_verification_token,
            "certNo": c.certificate_no,
            "type": tpl.service_code if tpl else "citizenship_recommendation",
            "serviceName": tpl.service_name_np if tpl else "नागरिक सिफारिस",
            "issuedTo": sub.get("applicant_name", sub.get("नाम", "अभिलेख प्राप्त")),
            "issuedDate": c.issue_date.strftime("%Y-%m-%d") if c.issue_date else "",
            "issuedBy": f"वडा कार्यालय, वडा नं. {app.ward_id}" if app else default_palika,
            "ward": int(app.ward_id) if app and str(app.ward_id).isdigit() else 1,
            "isValid": True,
            "pdfUrl": c.pdf_url,
            "details": sub,
        })
    return result

@router.get("/certificates/verify/{token}")
def verify_certificate(
    token: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """
    Universal Municipal QR & Document Verification Engine.
    Verifies Issued Certificates (e-Sifarish), Digital Tippani-Aadesh (e-Office),
    Darta/Chalani letters, Business Registrations, and Vital Registration Certificates.
    """
    from core.tenant import get_tenant_identity
    from models.e_office import EOfficeFile, Tippani
    from models.darta_chalani import Darta, Chalani
    from models.business import Business
    from models.vital_registration import VitalEvent

    clean_token = token.strip()
    default_palika = get_tenant_identity(db, ctx)["name_np"]

    # 1. Issued e-Sifarish Certificates
    cert = ctx.filter_query(db.query(models.IssuedCertificate), models.IssuedCertificate).filter(
        (models.IssuedCertificate.qr_verification_token == clean_token) |
        (models.IssuedCertificate.certificate_no == clean_token)
    ).first()
    if cert:
        app = cert.application
        tpl = app.template if app else None
        sub = app.submitted_data if app and isinstance(app.submitted_data, dict) else {}
        return {
            "isValid": True,
            "qrCode": cert.qr_verification_token,
            "certNo": cert.certificate_no,
            "type": tpl.service_code if tpl else "citizenship_recommendation",
            "serviceName": tpl.service_name_np if tpl else "सिफारिस प्रमाणपत्र",
            "issuedTo": sub.get("applicant_name", sub.get("नाम", "अभिलेख प्राप्त")),
            "issuedDate": cert.issue_date.strftime("%Y-%m-%d") if cert.issue_date else "",
            "issuedBy": f"वडा नं. {app.ward_id} कार्यालय" if app else default_palika,
            "ward": int(app.ward_id) if app and str(app.ward_id).isdigit() else 1,
            "pdfUrl": cert.pdf_url,
            "digitalSignatureId": cert.digital_signature_id,
            "details": sub,
            "verifiedAt": datetime.utcnow().isoformat(),
        }

    # 2. Digital Tippani & E-Office Files (TIP-XXXXXX, Tippani ID, or File No)
    upper_token = clean_token.upper()
    tippani = None
    if upper_token.startswith("TIP-") and len(upper_token) >= 10:
        prefix_hex = upper_token[4:].lower()
        tippani = (
            ctx.filter_query(db.query(Tippani), Tippani)
            .filter(Tippani.id.ilike(f"{prefix_hex}%"))
            .first()
        )
    if not tippani:
        tippani = (
            ctx.filter_query(db.query(Tippani), Tippani)
            .filter(Tippani.id == clean_token)
            .first()
        )
    if not tippani:
        e_file = (
            ctx.filter_query(db.query(EOfficeFile), EOfficeFile)
            .filter(EOfficeFile.file_no == clean_token)
            .first()
        )
        if e_file and e_file.tippanis:
            tippani = e_file.tippanis[-1]
        elif e_file:
            return {
                "isValid": True,
                "qrCode": e_file.file_no,
                "certNo": e_file.file_no,
                "type": "tippani",
                "serviceName": "डिजिटल ई-अफिस फाइल",
                "issuedTo": e_file.subject,
                "issuedDate": e_file.created_at.strftime("%Y-%m-%d") if e_file.created_at else "",
                "issuedBy": e_file.created_by_branch or default_palika,
                "ward": "केन्द्र",
                "details": {
                    "फाइल नं.": e_file.file_no,
                    "विषय": e_file.subject,
                    "शाखा": e_file.created_by_branch or "-",
                    "वर्गीकरण": e_file.classification or "साधारण",
                    "अवस्था": e_file.status or "Open",
                },
                "verifiedAt": datetime.utcnow().isoformat(),
            }

    if tippani:
        tippani_no = f"TIP-{tippani.id[:6].upper()}"
        status_raw = (tippani.status or "Draft").strip()
        is_rejected = status_raw.lower() in ("rejected", "अस्वीकृत")
        is_approved = status_raw.lower() in ("approved", "स्वीकृत")
        file_obj = tippani.file
        return {
            "isValid": not is_rejected,
            "invalidReason": "यो टिप्पणी अस्वीकृत (Rejected) भएको छ।" if is_rejected else None,
            "qrCode": tippani_no,
            "certNo": tippani_no,
            "type": "tippani",
            "serviceName": "डिजिटल टिप्पणी तथा आदेश (e-Office)",
            "issuedTo": tippani.subject,
            "issuedDate": tippani.created_at.strftime("%Y-%m-%d") if tippani.created_at else "",
            "issuedBy": (file_obj.created_by_branch if file_obj and file_obj.created_by_branch else default_palika),
            "ward": "केन्द्र",
            "purpose": "स्वीकृत (Approved)" if is_approved else f"प्रक्रियामा ({status_raw})",
            "details": {
                "टिप्पणी नं.": tippani_no,
                "फाइल नं.": file_obj.file_no if file_obj else "-",
                "विषय": tippani.subject,
                "पेश गर्ने": tippani.initiated_by or "-",
                "निर्णय अवस्था": "स्वीकृत (Approved)" if is_approved else status_raw,
            },
            "verifiedAt": datetime.utcnow().isoformat(),
        }

    # 3. Chalani (Dispatched Official Letters)
    chalani = ctx.filter_query(db.query(Chalani), Chalani).filter(
        (Chalani.verification_code == clean_token) | (Chalani.dispatch_no == clean_token)
    ).first()
    if chalani:
        is_rejected = (chalani.approval_status or "").lower() == "rejected"
        return {
            "isValid": not is_rejected,
            "invalidReason": chalani.rejection_reason if is_rejected else None,
            "qrCode": chalani.verification_code or chalani.dispatch_no,
            "certNo": chalani.dispatch_no,
            "type": "darta_chalani",
            "serviceName": "आधिकारिक चलानी पत्र (Chalani)",
            "issuedTo": chalani.receiver_name or "-",
            "issuedDate": chalani.dispatch_date or "",
            "issuedBy": chalani.signed_by or chalani.department or default_palika,
            "ward": "केन्द्र",
            "purpose": chalani.subject,
            "details": {
                "चलानी नं.": chalani.dispatch_no or "-",
                "आर्थिक वर्ष": chalani.fiscal_year or "-",
                "प्राप्तकर्ता": chalani.receiver_name or "-",
                "विषय": chalani.subject or "-",
                "शाखा": chalani.department or "-",
                "हस्ताक्षरकर्ता": chalani.signed_by or "-",
                "अवस्था": chalani.status or "चलानी भएको",
            },
            "verifiedAt": datetime.utcnow().isoformat(),
        }

    # 4. Darta (Incoming Registered Letters)
    darta = ctx.filter_query(db.query(Darta), Darta).filter(
        (Darta.verification_code == clean_token) | (Darta.registration_no == clean_token)
    ).first()
    if darta:
        return {
            "isValid": True,
            "qrCode": darta.verification_code or darta.registration_no,
            "certNo": darta.registration_no,
            "type": "darta_chalani",
            "serviceName": "आधिकारिक दर्ता अभिलेख (Darta)",
            "issuedTo": darta.sender_name or "-",
            "issuedDate": darta.registered_date or "",
            "issuedBy": darta.assigned_branch or default_palika,
            "ward": "केन्द्र",
            "purpose": darta.subject,
            "details": {
                "दर्ता नं.": darta.registration_no or "-",
                "आर्थिक वर्ष": darta.fiscal_year or "-",
                "पठाउने": darta.sender_name or "-",
                "विषय": darta.subject or "-",
                "तोकिएको शाखा": darta.assigned_branch or "-",
                "अवस्था": darta.status or "दर्ता भएको",
            },
            "verifiedAt": datetime.utcnow().isoformat(),
        }

    # 5. Business Registration Certificate
    biz = ctx.filter_query(db.query(Business), Business).filter(
        Business.registration_no == clean_token
    ).first()
    if biz:
        return {
            "isValid": True,
            "qrCode": biz.registration_no,
            "certNo": biz.registration_no,
            "type": "business",
            "serviceName": "व्यवसाय दर्ता प्रमाणपत्र",
            "issuedTo": biz.business_name or biz.proprietor_name or "-",
            "issuedDate": biz.created_at.strftime("%Y-%m-%d") if getattr(biz, "created_at", None) else "",
            "issuedBy": default_palika,
            "ward": int(biz.ward_number or 1),
            "details": {
                "दर्ता नं.": biz.registration_no or "-",
                "व्यवसायको नाम": biz.business_name or "-",
                "प्रोप्राइटर": biz.proprietor_name or "-",
                "प्रकार": biz.category or "-",
                "पान नं.": biz.pan_number or "-",
                "अवस्था": biz.status or "दर्ता सम्पन्न",
            },
            "verifiedAt": datetime.utcnow().isoformat(),
        }

    # 6. Vital Registration (Birth / Death / Marriage)
    vital = ctx.filter_query(db.query(VitalEvent), VitalEvent).filter(
        VitalEvent.deleted_at.is_(None),
        (VitalEvent.qr_code == clean_token) | (VitalEvent.registration_no == clean_token),
    ).first()
    if vital:
        evt_lower = (vital.event_type or "").lower()
        v_type = "birth"
        if "मृत्यु" in evt_lower or "death" in evt_lower:
            v_type = "death"
        elif "विवाह" in evt_lower or "marriage" in evt_lower:
            v_type = "marriage"
        return {
            "isValid": True,
            "qrCode": vital.qr_code or vital.registration_no,
            "certNo": vital.registration_no,
            "type": v_type,
            "serviceName": vital.event_type or "व्यक्तिगत घटना दर्ता प्रमाणपत्र",
            "issuedTo": vital.person_name or "-",
            "issuedDate": vital.issued_date_bs or vital.registration_date_bs or "",
            "issuedBy": vital.registrar_name or f"वडा नं. {vital.ward_number or 1} पञ्जिकाधिकारी",
            "ward": int(vital.ward_number or 1),
            "details": {
                "दर्ता नं.": vital.registration_no or "-",
                "घटना प्रकार": vital.event_type or "-",
                "व्यक्तिको नाम": vital.person_name or "-",
                "वडा नं.": str(vital.ward_number or 1),
                "दर्ता मिति (BS)": vital.registration_date_bs or "-",
                "अवस्था": vital.status or "-",
            },
            "verifiedAt": datetime.utcnow().isoformat(),
        }

    raise HTTPException(status_code=404, detail="प्रमाणपत्र वा टिप्पणी अभिलेख फेला परेन। कृपया QR कोड वा दर्ता/प्रमाणपत्र नं. रुजु गर्नुहोस्।")
