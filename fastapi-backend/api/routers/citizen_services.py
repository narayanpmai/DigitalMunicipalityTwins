from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional, Dict, Any
from datetime import datetime
import os
import time
import uuid

from core.database import get_db
from models.citizen import Citizen
from models.citizen_services import CitizenService
from core.tenant import TenantContext, get_tenant_context
from core.permissions import rate_limit_public, require_staff_access
from models.user import User
from services.sms_gateway import send_nepal_sms

router = APIRouter(
    prefix="/api/v1/citizen-services",
    tags=["Citizen Services (नागरिक ई-सेवा तथा सिफारिस)"]
)

_SIFARISH_UPLOAD_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
    "uploads",
    "sifarish_docs",
)
os.makedirs(_SIFARISH_UPLOAD_DIR, exist_ok=True)
_ALLOWED_DOC_EXTS = {".pdf", ".jpg", ".jpeg", ".png", ".webp"}


def _has_valid_magic_bytes(ext_lower: str, data: bytes) -> bool:
    if len(data) < 4:
        return False
    if ext_lower == ".pdf":
        return data.startswith(b"%PDF")
    if ext_lower in (".jpg", ".jpeg"):
        return data.startswith(b"\xff\xd8\xff")
    if ext_lower == ".png":
        return data.startswith(b"\x89PNG\r\n\x1a\n")
    if ext_lower == ".webp":
        return len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP"
    return False


@router.post(
    "/upload-document",
    dependencies=[Depends(rate_limit_public("citizen_sifarish_upload", 25, 300))],
)
async def upload_sifarish_supporting_document(file: UploadFile = File(...)):
    """Securely upload a citizen sifarish supporting document (PDF/JPG/PNG/WEBP, max 5 MB, magic-byte verified)."""
    raw_name = file.filename or "document.pdf"
    _, ext = os.path.splitext(raw_name)
    ext_lower = ext.lower()
    if ext_lower not in _ALLOWED_DOC_EXTS:
        raise HTTPException(
            status_code=400,
            detail="अमान्य फाइल प्रकार! केवल PDF, JPG, JPEG, PNG वा WEBP मात्र अपलोड गर्न सकिन्छ।",
        )
    contents = await file.read()
    if len(contents) == 0 or len(contents) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="फाइल आकार ५ MB भित्र हुनुपर्छ।")
    if not _has_valid_magic_bytes(ext_lower, contents):
        raise HTTPException(status_code=400, detail="फाइलको भित्री संरचना (signature) अमान्य छ।")

    safe_filename = f"sifdoc-{int(time.time() * 1000)}-{os.urandom(4).hex()}{ext_lower}"
    dest_path = os.path.join(_SIFARISH_UPLOAD_DIR, safe_filename)
    with open(dest_path, "wb") as f:
        f.write(contents)
    return {
        "url": f"/uploads/sifarish_docs/{safe_filename}",
        "filename": safe_filename,
        "originalName": os.path.basename(raw_name),
        "size": len(contents),
    }

SERVICE_TYPE_MAP = {
    "birth": "birth_certificate",
    "जन्म": "birth_certificate",
    "death": "death_certificate",
    "मृत्यु": "death_certificate",
    "relationship": "relationship_certificate",
    "नाता": "relationship_certificate",
    "citizenship": "citizenship_recommendation",
    "नागरिकता": "citizenship_recommendation",
    "character": "character_certificate",
    "चारित्रिक": "character_certificate",
    "migration": "migration",
    "बसाइँ": "migration",
    "property": "property",
    "चारकिल्ला": "property",
    "घरजग्गा": "property",
    "business": "business",
    "व्यवसाय": "business",
    "open_format": "open_format",
    "खुल्ला": "open_format",
    "other": "other"
}

def normalize_service_type(val: Optional[str]) -> str:
    if not val: return "other"
    v = val.lower().strip()
    for k, target in SERVICE_TYPE_MAP.items():
        if k in v:
            return target
    return "other"

STATUS_MAP = {
    "applied": "applied",
    "आवेदन": "applied",
    "pending": "applied",
    "processing": "processing",
    "रुजु": "processing",
    "approved": "approved",
    "स्वीकृत": "approved",
    "rejected": "rejected",
    "अस्वीकृत": "rejected",
    "delivered": "delivered",
    "जारी": "delivered"
}

def normalize_status(val: Optional[str]) -> str:
    if not val: return "applied"
    v = val.lower().strip()
    for k, target in STATUS_MAP.items():
        if k in v:
            return target
    return "applied"


DEFAULT_TEMPLATES = [
    {
        "id": "sif_citizenship",
        "code": "SIF-CIT-01",
        "title": "नेपाली नागरिकता प्रमाणपत्र सिफारिस (वंशज / प्रतिलिपि)",
        "category": "recommendation",
        "serviceType": "citizenship_recommendation",
        "department": "सम्बन्धित वडा कार्यालय",
        "feeNpr": 100,
        "timeEstimate": "सोही दिन (१-२ घण्टाभित्र)",
        "legalReference": "नेपाल नागरिकता ऐन २०६३ तथा स्थानीय सरकार सञ्चालन ऐन २०७४ दफा १२"
    },
    {
        "id": "sif_relationship",
        "code": "SIF-REL-02",
        "title": "पारिवारिक नाता प्रमाणित प्रमाणपत्र",
        "category": "recommendation",
        "serviceType": "relationship_certificate",
        "department": "सम्बन्धित वडा कार्यालय",
        "feeNpr": 500,
        "timeEstimate": "सोही दिन",
        "legalReference": "स्थानीय सरकार सञ्चालन ऐन २०७४ दफा १२ (२) (ङ) २"
    },
    {
        "id": "sif_boundaries",
        "code": "SIF-PROP-03",
        "title": "घरजग्गा चार किल्ला प्रमाणित सिफारिस",
        "category": "property",
        "serviceType": "property",
        "department": "सम्बन्धित वडा कार्यालय",
        "feeNpr": 300,
        "timeEstimate": "१-२ कार्यदिन",
        "legalReference": "स्थानीय सरकार सञ्चालन ऐन २०७४ दफा १२ (२) (ख)"
    },
    {
        "id": "sif_character",
        "code": "SIF-CHAR-04",
        "title": "चारित्रिक प्रमाणपत्र तथा असल चालचलन सिफारिस",
        "category": "recommendation",
        "serviceType": "character_certificate",
        "department": "सम्बन्धित वडा कार्यालय",
        "feeNpr": 100,
        "timeEstimate": "तत्काल",
        "legalReference": "स्थानीय सरकार सञ्चालन ऐन २०७४"
    },
    {
        "id": "sif_migration",
        "code": "SIF-MIG-05",
        "title": "बसाइँसराइ दर्ता प्रमाणपत्र तथा सिफारिस",
        "category": "vital_events",
        "serviceType": "migration",
        "department": "पञ्जीकरण तथा वडा कार्यालय",
        "feeNpr": 0,
        "timeEstimate": "सोही दिन",
        "legalReference": "व्यक्तिगत घटना दर्ता ऐन २०३३"
    },
    {
        "id": "sif_business",
        "code": "SIF-BIZ-06",
        "title": "नयाँ व्यवसाय दर्ता / सञ्चालन अनुमति सिफारिस",
        "category": "business",
        "serviceType": "business",
        "department": "उद्योग तथा राजस्व शाखा",
        "feeNpr": 500,
        "timeEstimate": "१ कार्यदिन",
        "legalReference": "स्थानीय सरकार सञ्चालन ऐन २०७४"
    }
]


@router.get("")
@router.get("/")
def get_services(
    status: Optional[str] = None,
    serviceType: Optional[str] = None,
    type: Optional[str] = None,
    ward: Optional[str] = None,
    wardNumber: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    query = ctx.filter_query(db.query(CitizenService), CitizenService)
    
    if status and status != "all":
        query = query.filter(CitizenService.status == normalize_status(status))
        
    stype = serviceType or type
    if stype and stype != "all":
        query = query.filter(CitizenService.service_type == normalize_service_type(stype))

    w_val = wardNumber or ward
    if ctx.scoped_ward:
        query = query.filter(CitizenService.ward_number == ctx.scoped_ward)
    elif w_val and w_val != "all":
        try:
            w_int = int(w_val)
            query = query.filter(CitizenService.ward_number == w_int)
        except ValueError:
            pass

    if search and search.strip():
        s = f"%{search.strip()}%"
        query = query.filter(
            (CitizenService.application_no.ilike(s)) |
            (CitizenService.applicant_name.ilike(s)) |
            (CitizenService.applicant_phone.ilike(s)) |
            (CitizenService.purpose.ilike(s)) |
            (CitizenService.certificate_no.ilike(s))
        )

    records = query.order_by(desc(CitizenService.created_at)).all()
    return [r.to_dict() for r in records]


@router.get("/stats")
def get_services_stats(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    records = ctx.filter_query(db.query(CitizenService), CitizenService).all()
    total = len(records)
    
    status_counts: Dict[str, int] = {}
    type_counts: Dict[str, int] = {}

    for r in records:
        st = r.status or "applied"
        status_counts[st] = status_counts.get(st, 0) + 1
        
        tp = r.service_type or "other"
        type_counts[tp] = type_counts.get(tp, 0) + 1

    by_status = [{"status": k, "count": v} for k, v in status_counts.items()]
    by_type = [{"type": k, "count": v} for k, v in type_counts.items()]

    return {
        "total": total,
        "byStatus": by_status,
        "byType": by_type
    }


@router.get("/templates")
def get_service_templates():
    return DEFAULT_TEMPLATES


_STATUS_SMS_LABELS = {
    "applied": "दर्ता भएको छ",
    "processing": "प्रक्रियामा (सम्बन्धित शाखामा) अघि बढाइएको छ",
    "approved": "स्वीकृत भएको छ",
    "delivered": "तयार भई वितरण/सम्पन्न भएको छ",
    "rejected": "अस्वीकृत भएको छ (थप जानकारीका लागि कार्यालयमा सम्पर्क गर्नुहोला)",
}


@router.get(
    "/kyc-lookup",
    dependencies=[Depends(rate_limit_public("citizen_kyc_lookup", 40, 300))],
)
def lookup_citizen_once_only_kyc(
    identifier: str = Query(..., min_length=3, max_length=80),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """
    अनुसूची-४ ('Once-Only Policy'): नागरिकता वा राष्ट्रिय परिचयपत्र (NID) नम्बरबाट
    नागरिकको प्रोफाइल र अघिल्ला सेवामा अपलोड गरिएका कागजातहरू पुनः प्रयोगका लागि खोज्ने।
    """
    key = identifier.strip()
    citizen = (
        ctx.filter_query(db.query(Citizen), Citizen)
        .filter((Citizen.citizenship_no == key) | (Citizen.national_id == key))
        .first()
    )

    # Collect previously uploaded documents and past applications for Once-Only reuse
    reusable_docs: List[Dict[str, Any]] = []
    recent_services: List[Dict[str, Any]] = []
    seen_urls = set()
    past_apps = (
        ctx.filter_query(db.query(CitizenService), CitizenService)
        .order_by(desc(CitizenService.created_at))
        .limit(100)
        .all()
    )
    for app_rec in past_apps:
        fd = app_rec.form_data if isinstance(app_rec.form_data, dict) else {}
        rec_cid = str(fd.get("citizenshipNo") or fd.get("citizenship_no") or "").strip()
        rec_nid = str(fd.get("nationalId") or fd.get("national_id") or "").strip()
        rec_phone = str(app_rec.applicant_phone or "").strip()
        if key not in (rec_cid, rec_nid, rec_phone):
            continue
        recent_services.append({
            "applicationNo": app_rec.application_no,
            "serviceName": app_rec.purpose or app_rec.service_type or "नागरिक सेवा",
            "status": app_rec.status,
            "date": app_rec.created_at.strftime("%Y-%m-%d") if app_rec.created_at else "",
        })
        docs = app_rec.documents if isinstance(app_rec.documents, list) else []
        for doc in docs:
            url = doc.get("url") if isinstance(doc, dict) else (doc if isinstance(doc, str) else None)
            if url and url not in seen_urls:
                seen_urls.add(url)
                reusable_docs.append(
                    doc if isinstance(doc, dict) else {"name": "पूर्व-अपलोड कागजात", "url": url}
                )

    if not citizen and not reusable_docs and not recent_services:
        return {"found": False, "isReturningCitizen": False, "totalPreviousServices": 0, "recentServices": [], "reusableDocuments": []}

    return {
        "found": True,
        "isReturningCitizen": True,
        "totalPreviousServices": len(recent_services),
        "citizenId": citizen.id if citizen else None,
        "fullName": (citizen.full_name if citizen else "") or "",
        "phone": (citizen.phone if citizen else "") or "",
        "email": (citizen.email if citizen else "") or "",
        "wardNumber": int(citizen.ward_number) if (citizen and citizen.ward_number) else 1,
        "tole": (citizen.tole or citizen.address or "") if citizen else "",
        "citizenshipNo": (citizen.citizenship_no if citizen else key) or key,
        "nationalId": (citizen.national_id if citizen else "") or "",
        "fatherName": (citizen.father_name if citizen else "") or "",
        "motherName": (citizen.mother_name if citizen else "") or "",
        "gender": (citizen.gender if citizen else "") or "",
        "recentServices": recent_services[:6],
        "reusableDocuments": reusable_docs[:10],
    }


@router.get("/track/{application_no}")
def track_service_application(
    application_no: str, 
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    service = find_service(application_no, db, ctx)
    if not service:
        # Also try without ctx for public citizens who may track without tenant header
        service = find_service(application_no, db, None)
    if not service:
        raise HTTPException(status_code=404, detail="Service application not found")
    data = service.to_dict()
    if not ctx.current_user:
        # Mask personal PII on anonymous token tracking while keeping application status & routing clear
        name = data.get("applicantName") or ""
        if name:
            parts = name.split()
            data["applicantName"] = " ".join(p[0] + "***" if len(p) > 1 else p for p in parts)
        data["applicantPhone"] = None
        data["formData"] = {}
        data["documents"] = []
    return data


@router.post("", dependencies=[Depends(rate_limit_public("citizen_service_apply", 25, 300))])
@router.post("/", dependencies=[Depends(rate_limit_public("citizen_service_apply", 25, 300))])
def create_service_application(
    payload: Dict[str, Any], 
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    sid = uuid.uuid4()
    count = db.query(CitizenService).count() + 1
    app_no = payload.get("applicationNo") or f"SVC-2081-{String_pad(count, 5)}"
    from core.permissions import is_central_admin
    eff_tenant = (
        payload.get("tenant_id") or payload.get("tenantId") or ctx.effective_tenant_id
        if (ctx.current_user and is_central_admin(ctx.current_user))
        else ctx.effective_tenant_id
    )

    stype = normalize_service_type(payload.get("serviceType") or payload.get("type"))
    stat = normalize_status(payload.get("status", "applied"))

    fee_val = float(payload.get("fee") or payload.get("feeNpr") or 100.0)

    new_app = CitizenService(
        id=sid,
        tenant_id=eff_tenant,
        application_no=app_no,
        service_type=stype,
        status=stat,
        applicant_name=payload.get("applicantName", "नागरिक"),
        applicant_phone=payload.get("applicantPhone"),
        ward_number=int(payload.get("wardNumber") or 1),
        purpose=payload.get("purpose") or payload.get("subject", ""),
        processed_by=payload.get("processedBy"),
        fee=fee_val,
        remarks=payload.get("remarks"),
        certificate_no=payload.get("certificateNo"),
        dispatch_no=payload.get("dispatchNo"),
        form_data=payload.get("formData") or {},
        documents=payload.get("documents") or [],
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow()
    )
    db.add(new_app)

    # Once-Only Policy (अनुसूची-४): auto-save/upsert citizen KYC profile if citizenshipNo or nationalId is provided
    fd = payload.get("formData") if isinstance(payload.get("formData"), dict) else {}
    c_no = str(payload.get("citizenshipNo") or fd.get("citizenshipNo") or fd.get("citizenship_no") or "").strip()
    n_id = str(payload.get("nationalId") or fd.get("nationalId") or fd.get("national_id") or "").strip()
    if c_no or n_id:
        existing_citizen = None
        if c_no:
            existing_citizen = (
                ctx.filter_query(db.query(Citizen), Citizen)
                .filter(Citizen.citizenship_no == c_no)
                .first()
            )
        if not existing_citizen and n_id:
            existing_citizen = (
                ctx.filter_query(db.query(Citizen), Citizen)
                .filter(Citizen.national_id == n_id)
                .first()
            )
        if existing_citizen:
            if new_app.applicant_phone and not existing_citizen.phone:
                existing_citizen.phone = new_app.applicant_phone
            if new_app.ward_number and not existing_citizen.ward_number:
                existing_citizen.ward_number = new_app.ward_number
        else:
            db.add(
                Citizen(
                    id=str(uuid.uuid4()),
                    tenant_id=eff_tenant,
                    full_name=new_app.applicant_name or "नागरिक",
                    citizenship_no=c_no or None,
                    national_id=n_id or None,
                    phone=new_app.applicant_phone,
                    ward_number=new_app.ward_number,
                    tole=str(fd.get("toleVillage") or fd.get("tole") or "").strip() or None,
                    is_active=True,
                )
            )

    db.commit()
    db.refresh(new_app)

    # दफा ५(१०): अनलाइन सेवा माग गरेपछि स्वचालित SMS सूचना
    sms_result = None
    if new_app.applicant_phone:
        sms_msg = (
            f"एकद्वार सेवा प्रणाली: तपाईंको आवेदन (दर्ता नं. {new_app.application_no}) सफलतापूर्वक दर्ता भएको छ। "
            f"प्रगति हेर्न दर्ता नम्बर सुरक्षित राख्नुहोला।"
        )
        sms_result = send_nepal_sms(new_app.applicant_phone, sms_msg)

    res = new_app.to_dict()
    if sms_result:
        res["smsNotification"] = sms_result
    return res


def String_pad(n: int, width: int = 5) -> str:
    return str(n).zfill(width)


@router.get("/{id}")
def get_service_application(
    id: str, 
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    service = find_service(id, db, ctx)
    if not service:
        raise HTTPException(status_code=404, detail="Application not found")
    if ctx.scoped_ward and service.ward_number != ctx.scoped_ward:
        raise HTTPException(status_code=403, detail="अन्य वडाको आवेदन हेर्न अनुमति छैन।")
    return service.to_dict()


@router.put("/{id}")
def update_service_application(
    id: str, 
    payload: Dict[str, Any], 
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    service = find_service(id, db, ctx)
    if not service:
        raise HTTPException(status_code=404, detail="Application not found")
    if ctx.scoped_ward and service.ward_number != ctx.scoped_ward:
        raise HTTPException(status_code=403, detail="अन्य वडाको आवेदन अद्यावधिक गर्न अनुमति छैन।")

    prev_status = service.status
    status_changed = False
    if "status" in payload:
        new_stat = normalize_status(payload["status"])
        if new_stat != prev_status:
            status_changed = True
        service.status = new_stat
        if new_stat in ["approved", "processing"] and not service.processed_at:
            service.processed_at = datetime.utcnow()
        if new_stat == "delivered" and not service.delivered_at:
            service.delivered_at = datetime.utcnow()

    if "processedBy" in payload: service.processed_by = payload["processedBy"]
    if "remarks" in payload: service.remarks = payload["remarks"]
    if "certificateNo" in payload: service.certificate_no = payload["certificateNo"]
    if "dispatchNo" in payload: service.dispatch_no = payload["dispatchNo"]
    if "fee" in payload: service.fee = float(payload["fee"])
    if "formData" in payload: service.form_data = payload["formData"]
    if "documents" in payload: service.documents = payload["documents"]

    service.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(service)

    # दफा ५(१०): सेवाको अवस्था परिवर्तन हुँदा सेवाग्राहीलाई स्वचालित SMS सूचना
    sms_result = None
    if status_changed and service.applicant_phone:
        st_label = _STATUS_SMS_LABELS.get(service.status, service.status)
        extra = f" प्रमाणपत्र नं.: {service.certificate_no}।" if service.certificate_no else ""
        sms_msg = f"एकद्वार सेवा प्रणाली: तपाईंको आवेदन {service.application_no} अहिले {st_label}।{extra}"
        sms_result = send_nepal_sms(service.applicant_phone, sms_msg)

    res = service.to_dict()
    if sms_result:
        res["smsNotification"] = sms_result
    return res


@router.delete("/{id}")
def delete_service_application(
    id: str, 
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: User = Depends(require_staff_access),
):
    service = find_service(id, db, ctx)
    if not service:
        raise HTTPException(status_code=404, detail="Application not found")
    if ctx.scoped_ward and service.ward_number != ctx.scoped_ward:
        raise HTTPException(status_code=403, detail="अन्य वडाको आवेदन हटाउन अनुमति छैन।")

    db.delete(service)
    db.commit()
    return {"message": "Application deleted successfully", "id": str(service.id)}


def find_service(id_or_appno: str, db: Session, ctx: Optional[TenantContext] = None) -> Optional[CitizenService]:
    q = db.query(CitizenService)
    if ctx:
        q = ctx.filter_query(q, CitizenService)
    try:
        tid = uuid.UUID(id_or_appno)
        s = q.filter(CitizenService.id == tid).first()
        if s: return s
    except ValueError:
        pass

    return q.filter(
        (CitizenService.application_no == id_or_appno) |
        (CitizenService.certificate_no == id_or_appno)
    ).first()

