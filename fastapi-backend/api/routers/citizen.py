from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session
from sqlalchemy import func, or_
from typing import List, Optional, Dict, Any
from core.database import get_db
from core.tenant import TenantContext, get_tenant_context
from core.security import hash_password
from models.citizen import Citizen
from models.user import User, UserRole
from api.routers.auth import get_current_user, get_optional_current_user, _issue_user_tokens_response
from core.permissions import rate_limit_public, require_staff_access
from schemas.citizen import (
    CitizenCreate,
    CitizenPublicRegister,
    CitizenQuickActivate,
    CitizenVerify,
    CitizenStats,
)
from datetime import datetime
import re
import uuid

router = APIRouter(
    prefix="/api/v1/citizens",
    tags=["Citizens"]
)


def serialize_citizen(c: Citizen) -> Dict[str, Any]:
    meta = c.meta or {}
    cit_code = meta.get("citizenCode") or f"CIT-2081-{str(c.id)[:4]}"
    v_status = meta.get("verificationStatus", "VERIFIED")
    return {
        "id": str(c.id),
        "tenantId": c.tenant_id,
        "tenant_id": c.tenant_id,
        "citizenCode": cit_code,
        "citizen_code": cit_code,
        "fullName": c.full_name,
        "full_name": c.full_name,
        "fullNameEn": c.full_name_en,
        "full_name_en": c.full_name_en,
        "citizenshipNo": c.citizenship_no,
        "citizenship_no": c.citizenship_no,
        "nationalId": c.national_id,
        "national_id": c.national_id,
        "phone": c.phone,
        "email": c.email,
        "gender": c.gender,
        "dateOfBirth": c.date_of_birth.isoformat() if c.date_of_birth else None,
        "dobBs": meta.get("dobBs") or "",
        "bloodGroup": meta.get("bloodGroup") or "",
        "maritalStatus": meta.get("maritalStatus") or "",
        "wardNumber": c.ward_number,
        "ward_number": c.ward_number,
        "address": c.address or "",
        "tole": c.tole or "",
        "occupation": c.occupation or "",
        "fatherName": c.father_name or "",
        "motherName": c.mother_name or "",
        "spouseName": c.spouse_name or "",
        "education": c.education or "",
        "targetedGroup": meta.get("targetedGroup") or "सामान्य नागरिक (General)",
        "insuranceNumber": meta.get("insuranceNumber") or "",
        "servicePurpose": meta.get("servicePurpose") or "",
        "issuedDistrict": meta.get("issuedDistrict") or "",
        "issuedDate": meta.get("issuedDate") or "",
        "emergencyContactName": meta.get("emergencyContactName") or "",
        "emergencyContactRelation": meta.get("emergencyContactRelation") or "",
        "emergencyContactPhone": meta.get("emergencyContactPhone") or "",
        "verificationStatus": v_status,
        "source": meta.get("source") or "ADMIN_ENTRY",
        "isPublic": meta.get("isPublic", True),
        "verifiedAt": meta.get("verifiedAt"),
        "verifiedBy": meta.get("verifiedBy"),
        "verificationRemarks": meta.get("verificationRemarks"),
        "servicesHistory": meta.get("servicesHistory") or [],
        "isActive": c.is_active,
        "meta": meta,
        "createdAt": c.created_at.isoformat() if c.created_at else None,
        "updatedAt": c.updated_at.isoformat() if c.updated_at else None,
    }


def create_citizen_record_for_user(
    db: Session,
    user: User,
    tenant_id: str,
    full_name: str,
    phone: str,
    ward_number: int,
    gender: str = "OTHER",
    address: str = "",
    tole: Optional[str] = None,
    citizenship_no: Optional[str] = None,
    service_purpose: Optional[str] = None,
    source: str = "PUBLIC_QUICK",
) -> Citizen:
    count = db.query(Citizen).filter(Citizen.tenant_id == tenant_id).count()
    citizen_code = f"CIT-2081-{str(count + 1).zfill(4)}"
    citizen_id = str(uuid.uuid4())
    now_iso = datetime.utcnow().isoformat()
    real_email = None if (not user.email or user.email.endswith(".citizen.local")) else user.email
    eff_purpose = (service_purpose or "").strip() or "नागरिक पोर्टल स्व-पञ्जीकरण"
    meta = {
        "citizenCode": citizen_code,
        "userId": str(user.id),
        "verificationStatus": "PENDING",
        "source": source,
        "isPublic": False,
        "registeredAt": now_iso,
        "targetedGroup": "सामान्य नागरिक (General)",
        "servicePurpose": eff_purpose,
        "servicesHistory": [
            {"date": now_iso.split("T")[0], "service": f"नागरिक पोर्टल सक्रिय ({eff_purpose})"}
        ],
    }
    db_cit = Citizen(
        id=citizen_id,
        tenant_id=tenant_id,
        full_name=full_name.strip(),
        citizenship_no=(citizenship_no or "").strip() or None,
        phone=phone.strip(),
        email=real_email,
        gender=gender or "OTHER",
        ward_number=ward_number,
        address=address or "",
        tole=(tole or "").strip() or None,
        is_active=True,
        meta=meta,
    )
    db.add(db_cit)
    db.commit()
    db.refresh(db_cit)
    return db_cit


def mask_phone(phone: Optional[str]) -> Optional[str]:
    if not phone or len(phone) < 6:
        return phone or ""
    return f"{phone[:4]}***{phone[-3:]}"


def mask_id(doc_id: Optional[str]) -> Optional[str]:
    if not doc_id or len(doc_id) < 5:
        return doc_id or ""
    return f"{doc_id[:3]}****{doc_id[-2:]}"


@router.get("/public")
def get_public_citizens(
    search: Optional[str] = Query(None),
    ward: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """प्रमाणीकृत सार्वजनिक नागरिक सूची (व्यक्तिगत विवरण सुरक्षित मास्किङ सहित)"""
    query = ctx.filter_query(db.query(Citizen), Citizen).filter(Citizen.deleted_at == None)
    eff_ward = ctx.scoped_ward or ward
    if eff_ward:
        query = query.filter(Citizen.ward_number == eff_ward)
    if search and search.strip():
        term = f"%{search.strip().lower()}%"
        query = query.filter(
            or_(
                func.lower(Citizen.full_name).like(term),
                func.lower(Citizen.full_name_en).like(term),
                func.lower(Citizen.citizenship_no).like(term),
                func.lower(Citizen.national_id).like(term),
                func.lower(Citizen.phone).like(term)
            )
        )
    citizens = query.order_by(Citizen.created_at.desc()).all()
    results = []
    for c in citizens:
        meta = c.meta or {}
        v_status = meta.get("verificationStatus", "VERIFIED")
        is_pub = meta.get("isPublic", True)
        if v_status == "VERIFIED" and is_pub is not False:
            cit_code = meta.get("citizenCode", f"CIT-2081-{str(c.id)[:4]}")
            results.append({
                "id": str(c.id),
                "citizenCode": cit_code,
                "citizen_code": cit_code,
                "fullName": c.full_name,
                "full_name": c.full_name,
                "fullNameEn": c.full_name_en,
                "gender": c.gender,
                "wardNumber": c.ward_number,
                "ward_number": c.ward_number,
                "address": c.address,
                "tole": c.tole,
                "occupation": c.occupation,
                "targetedGroup": meta.get("targetedGroup"),
                "phone": mask_phone(c.phone),
                "nationalId": mask_id(c.national_id),
                "citizenshipNo": mask_id(c.citizenship_no),
                "verificationStatus": "VERIFIED",
                "createdAt": c.created_at.isoformat() if c.created_at else None,
            })
    return results


@router.get("/stats", response_model=CitizenStats)
def get_stats(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    base_query = ctx.filter_query(db.query(Citizen), Citizen).filter(Citizen.deleted_at == None)
    total = base_query.count()
    by_ward_raw = (
        ctx.filter_query(db.query(Citizen.ward_number, func.count(Citizen.id)), Citizen)
        .filter(Citizen.deleted_at == None)
        .group_by(Citizen.ward_number)
        .all()
    )
    by_ward = [{"ward": w, "count": cnt} for w, cnt in by_ward_raw if w is not None]
    by_gender_raw = (
        ctx.filter_query(db.query(Citizen.gender, func.count(Citizen.id)), Citizen)
        .filter(Citizen.deleted_at == None)
        .group_by(Citizen.gender)
        .all()
    )
    by_gender = [{"gender": g, "count": cnt} for g, cnt in by_gender_raw if g is not None]
    return CitizenStats(total=total, by_ward=by_ward, by_gender=by_gender)


@router.post("/quick-activate", dependencies=[Depends(rate_limit_public("citizen_activate", 20, 300))])
def quick_activate_citizen(
    data: CitizenQuickActivate,
    request: Request,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Google लगइन वा छोटकरी फारम बाट नागरिक पोर्टल तुरुन्त सक्रिय (Activate) गर्ने"""
    phone = re.sub(r"[^0-9+]", "", (data.phone or "").strip())
    if len(phone) < 7:
        raise HTTPException(status_code=400, detail="कृपया मान्य मोबाइल नम्बर प्रविष्ट गर्नुहोस्।")
    if not data.full_name or not data.full_name.strip():
        raise HTTPException(status_code=400, detail="कृपया पूरा नाम प्रविष्ट गर्नुहोस्।")
    if not data.ward_number or int(data.ward_number) < 1:
        raise HTTPException(status_code=400, detail="कृपया मान्य वडा नम्बर छान्नुहोस्।")

    eff_sub = ctx.tenant.subdomain if ctx.tenant else (ctx.tenant_subdomain if ctx.tenant_subdomain != "all" else "panchpokhari")
    eff_tid = ctx.effective_tenant_id
    default_addr = (data.address or "").strip() or (ctx.tenant.name_np if ctx.tenant else eff_sub)

    # Case 1: Logged-in user (e.g. via Google) completing quick profile activation
    if current_user:
        u_email = (current_user.email or "").strip().lower()
        existing = (
            ctx.filter_query(db.query(Citizen), Citizen)
            .filter(Citizen.deleted_at == None)
            .all()
        )
        matched = None
        for c in existing:
            m = c.meta or {}
            if m.get("userId") == str(current_user.id) or (u_email and (c.email or "").lower() == u_email) or (c.phone or "").strip() == phone:
                matched = c
                break
        current_user.phone = current_user.phone or phone
        current_user.ward_number = current_user.ward_number or int(data.ward_number)
        db.add(current_user)
        if matched:
            matched.full_name = data.full_name.strip() or matched.full_name
            matched.phone = phone or matched.phone
            matched.ward_number = int(data.ward_number)
            matched.gender = data.gender or matched.gender
            if data.tole:
                matched.tole = data.tole.strip()
            if data.citizenship_no:
                matched.citizenship_no = data.citizenship_no.strip()
            meta = dict(matched.meta or {})
            meta["userId"] = str(current_user.id)
            if data.service_purpose:
                meta["servicePurpose"] = data.service_purpose.strip()
            matched.meta = meta
            db.commit()
            db.refresh(matched)
            cit_obj = matched
        else:
            cit_obj = create_citizen_record_for_user(
                db=db,
                user=current_user,
                tenant_id=eff_tid,
                full_name=data.full_name,
                phone=phone,
                ward_number=int(data.ward_number),
                gender=data.gender or "OTHER",
                address=default_addr,
                tole=data.tole,
                citizenship_no=data.citizenship_no,
                service_purpose=data.service_purpose,
                source="PUBLIC_GOOGLE",
            )
        return {
            "success": True,
            "activated": True,
            "citizenActivated": True,
            "citizen": serialize_citizen(cit_obj),
        }

    # Case 2: Unauthenticated citizen without Google Account using Short Form
    secret = (data.pin_or_password or "").strip()
    if len(secret) < 4:
        raise HTTPException(status_code=400, detail="खाता सुरक्षाको लागि कम्तीमा ४ अङ्कको PIN वा पासवर्ड राख्नुहोस्।")

    clean_email = (data.email or "").strip().lower()
    existing_u = db.query(User).filter(
        User.deleted_at == None,
        User.tenant_id.in_([eff_sub, eff_tid]),
        or_(User.phone == phone, *([User.email == clean_email] if clean_email else [])),
    ).first()
    if existing_u:
        raise HTTPException(
            status_code=409,
            detail="यो मोबाइल नम्बर वा इमेल पहिले नै दर्ता भइसकेको छ। कृपया लगइन ट्याबबाट प्रवेश गर्नुहोस्।"
        )

    login_email = clean_email or f"citizen_{re.sub(r'[^0-9]', '', phone)}@{eff_sub}.citizen.local"
    new_user = User(
        id=str(uuid.uuid4()),
        tenant_id=eff_sub,
        email=login_email,
        password=hash_password(secret),
        full_name=data.full_name.strip(),
        phone=phone,
        ward_number=int(data.ward_number),
        role=UserRole.PUBLIC_CITIZEN.value,
        is_active=True,
        email_verified=bool(clean_email),
        preferences={"authProvider": "quick_form"},
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    create_citizen_record_for_user(
        db=db,
        user=new_user,
        tenant_id=eff_tid,
        full_name=data.full_name,
        phone=phone,
        ward_number=int(data.ward_number),
        gender=data.gender or "OTHER",
        address=default_addr,
        tole=data.tole,
        citizenship_no=data.citizenship_no,
        service_purpose=data.service_purpose,
        source="PUBLIC_QUICK",
    )

    resp = _issue_user_tokens_response(new_user, db, request, tenant_obj=ctx.tenant)
    resp["success"] = True
    resp["activated"] = True
    return resp


@router.get("/me")
def get_my_citizen_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """लगइन गरेको नागरिकको आफ्नै नागरिक पोर्टल विवरण प्राप्त गर्ने"""
    cits = ctx.filter_query(db.query(Citizen), Citizen).filter(Citizen.deleted_at == None).all()
    u_email = (current_user.email or "").strip().lower()
    u_phone = (current_user.phone or "").strip()
    matched = None
    for c in cits:
        m = c.meta or {}
        if m.get("userId") == str(current_user.id):
            matched = c
            break
        if u_email and not u_email.endswith(".citizen.local") and (c.email or "").strip().lower() == u_email:
            matched = c
            break
        if u_phone and (c.phone or "").strip() == u_phone:
            matched = c
            break
    return {
        "activated": bool(matched),
        "citizen": serialize_citizen(matched) if matched else None,
        "user": {
            "id": current_user.id,
            "fullName": current_user.full_name,
            "email": current_user.email,
            "phone": current_user.phone or "",
            "wardNumber": current_user.ward_number,
            "profilePhoto": current_user.profile_photo,
        },
    }


@router.put("/me")
def update_my_citizen_profile(
    body: Dict[str, Any],
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """लगइन गरेको नागरिकले आफ्नै अतिरिक्त विवरण (नागरिकता, NID, रक्त समूह आदि) पूरा गर्ने"""
    cits = ctx.filter_query(db.query(Citizen), Citizen).filter(Citizen.deleted_at == None).all()
    u_email = (current_user.email or "").strip().lower()
    u_phone = (current_user.phone or "").strip()
    matched = None
    for c in cits:
        m = c.meta or {}
        if m.get("userId") == str(current_user.id) or (u_email and not u_email.endswith(".citizen.local") and (c.email or "").lower() == u_email) or (u_phone and (c.phone or "") == u_phone):
            matched = c
            break
    if not matched:
        raise HTTPException(status_code=404, detail="पहिले नागरिक पोर्टल Activate गर्नुहोस्।")

    if body.get("fullName"):
        matched.full_name = str(body["fullName"]).strip()
        current_user.full_name = matched.full_name
    for attr, k in [
        ("full_name_en", "fullNameEn"),
        ("citizenship_no", "citizenshipNo"),
        ("national_id", "nationalId"),
        ("phone", "phone"),
        ("gender", "gender"),
        ("tole", "tole"),
        ("address", "address"),
        ("occupation", "occupation"),
        ("father_name", "fatherName"),
        ("mother_name", "motherName"),
        ("spouse_name", "spouseName"),
    ]:
        if k in body and body[k] is not None:
            setattr(matched, attr, str(body[k]).strip() or None)
    if body.get("wardNumber"):
        matched.ward_number = int(body["wardNumber"])
        current_user.ward_number = matched.ward_number

    meta = dict(matched.meta or {})
    for mk in ("bloodGroup", "maritalStatus", "dobBs", "targetedGroup", "insuranceNumber", "issuedDistrict", "servicePurpose"):
        if mk in body and body[mk] is not None:
            meta[mk] = body[mk]
    matched.meta = meta
    db.add(matched)
    db.add(current_user)
    db.commit()
    db.refresh(matched)
    return serialize_citizen(matched)


@router.post("/public-register", dependencies=[Depends(rate_limit_public("citizen_register", 20, 300))])
def public_register(
    data: CitizenPublicRegister,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    count = ctx.filter_query(db.query(Citizen), Citizen).count()
    citizen_code = f"CIT-2081-{str(count + 1).zfill(4)}"
    citizen_id = str(uuid.uuid4())
    now_iso = datetime.utcnow().isoformat()
    meta = {
        **(data.meta or {}),
        "citizenCode": citizen_code,
        "verificationStatus": "PENDING",
        "source": "PUBLIC_PORTAL",
        "isPublic": False,
        "registeredAt": now_iso,
        "dobBs": data.dob_bs or "",
        "bloodGroup": data.blood_group or "O+",
        "maritalStatus": data.marital_status or "विवाहित",
        "targetedGroup": data.targeted_group or "सामान्य नागरिक (General)",
        "insuranceNumber": data.insurance_number or "",
        "issuedDistrict": data.issued_district or "",
        "servicePurpose": data.service_purpose or "नागरिक लगत दर्ता (अनलाइन)",
        "servicesHistory": [
            {"date": now_iso.split("T")[0], "service": "सार्वजनिक अनलाइन दर्ता (प्रतिक्षारत)"}
        ],
    }
    db_citizen = Citizen(
        id=citizen_id,
        tenant_id=ctx.effective_tenant_id,
        full_name=data.full_name,
        full_name_en=data.full_name_en,
        citizenship_no=data.citizenship_no,
        national_id=data.national_id,
        phone=data.phone,
        email=data.email,
        gender=data.gender,
        date_of_birth=data.date_of_birth,
        ward_number=data.ward_number,
        address=data.address,
        tole=data.tole,
        father_name=data.father_name,
        mother_name=data.mother_name,
        spouse_name=data.spouse_name,
        occupation=data.occupation,
        education=data.education,
        is_active=True,
        meta=meta,
    )
    db.add(db_citizen)
    db.commit()
    db.refresh(db_citizen)
    return serialize_citizen(db_citizen)


@router.get("")
def get_citizens(
    search: Optional[str] = Query(None),
    ward: Optional[int] = Query(None),
    status: Optional[str] = Query(None, description="all | pending | verified | rejected"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    query = ctx.filter_query(db.query(Citizen), Citizen).filter(Citizen.deleted_at == None)
    eff_ward = ctx.scoped_ward or ward
    if eff_ward:
        query = query.filter(Citizen.ward_number == eff_ward)
    if search and search.strip():
        term = f"%{search.strip().lower()}%"
        query = query.filter(
            or_(
                func.lower(Citizen.full_name).like(term),
                func.lower(Citizen.full_name_en).like(term),
                func.lower(Citizen.citizenship_no).like(term),
                func.lower(Citizen.national_id).like(term),
                func.lower(Citizen.phone).like(term),
            )
        )
    citizens = query.order_by(Citizen.created_at.desc()).all()
    if status and status != "all":
        target = status.upper()
        citizens = [c for c in citizens if (c.meta or {}).get("verificationStatus", "VERIFIED") == target]
    return [serialize_citizen(c) for c in citizens]


@router.get("/{id}")
def get_citizen(
    id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    citizen = ctx.filter_query(db.query(Citizen), Citizen).filter(Citizen.id == id, Citizen.deleted_at == None).first()
    if not citizen:
        raise HTTPException(status_code=404, detail="Citizen not found")
    if ctx.scoped_ward and citizen.ward_number != ctx.scoped_ward:
        raise HTTPException(status_code=403, detail="अन्य वडाको नागरिक विवरण हेर्न अनुमति छैन।")
    return serialize_citizen(citizen)


@router.post("")
def create_citizen(
    data: CitizenCreate,
    current_user: User = Depends(require_staff_access),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    count = ctx.filter_query(db.query(Citizen), Citizen).count()
    citizen_code = f"CIT-2081-{str(count + 1).zfill(4)}"
    citizen_id = str(uuid.uuid4())
    now_iso = datetime.utcnow().isoformat()
    meta = {
        **(data.meta or {}),
        "citizenCode": citizen_code,
        "verificationStatus": "VERIFIED",
        "source": "ADMIN_ENTRY",
        "isPublic": data.is_public if data.is_public is not None else True,
        "verifiedAt": now_iso,
        "dobBs": data.dob_bs or "",
        "bloodGroup": data.blood_group or "O+",
        "maritalStatus": data.marital_status or "विवाहित",
        "targetedGroup": data.targeted_group or "सामान्य नागरिक (General)",
        "insuranceNumber": data.insurance_number or "",
        "issuedDistrict": data.issued_district or "",
        "issuedDate": data.issued_date or "",
        "emergencyContactName": data.emergency_contact_name or "",
        "emergencyContactRelation": data.emergency_contact_relation or "",
        "emergencyContactPhone": data.emergency_contact_phone or "",
        "servicePurpose": data.service_purpose or "प्रशासनिक सेवा",
        "servicesHistory": [
            {"date": now_iso.split("T")[0], "service": data.service_purpose or "नागरिक लगत दर्ता (प्रशासन)"}
        ],
    }
    extra_keys = {
        "dob_bs", "blood_group", "marital_status", "targeted_group", "insurance_number",
        "service_purpose", "issued_district", "issued_date",
        "emergency_contact_name", "emergency_contact_relation", "emergency_contact_phone",
        "is_public", "meta",
    }
    citizen_data = data.model_dump(exclude=extra_keys)
    db_citizen = Citizen(
        id=citizen_id,
        tenant_id=ctx.effective_tenant_id,
        meta=meta,
        **citizen_data,
    )
    if ctx.scoped_ward:
        db_citizen.ward_number = ctx.scoped_ward
    db.add(db_citizen)
    db.commit()
    db.refresh(db_citizen)
    return serialize_citizen(db_citizen)


@router.put("/{id}/verify")
def verify_citizen(
    id: str,
    verify_data: CitizenVerify,
    current_user: User = Depends(require_staff_access),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    citizen = ctx.filter_query(db.query(Citizen), Citizen).filter(Citizen.id == id, Citizen.deleted_at == None).first()
    if not citizen:
        raise HTTPException(status_code=404, detail="Citizen not found")
    if ctx.scoped_ward and citizen.ward_number != ctx.scoped_ward:
        raise HTTPException(status_code=403, detail="अन्य वडाको नागरिक प्रमाणीकरण गर्न अनुमति छैन।")

    status_val = verify_data.status or "VERIFIED"
    is_pub = verify_data.is_public if verify_data.is_public is not None else (status_val == "VERIFIED")
    now_iso = datetime.utcnow().isoformat()
    existing_meta = citizen.meta or {}
    new_meta = {
        **existing_meta,
        "verificationStatus": status_val,
        "isPublic": is_pub,
        "verifiedAt": now_iso,
        "verifiedBy": "पालिका प्रशासन (Admin)",
        "verificationRemarks": verify_data.remarks or ("प्रमाणीकरण सम्पन्न" if status_val == "VERIFIED" else "अस्वीकृत गरिएको"),
        "servicesHistory": [
            *(existing_meta.get("servicesHistory") or []),
            {
                "date": now_iso.split("T")[0],
                "service": f"प्रशासन प्रमाणीकरण: {'स्वीकृत' if status_val == 'VERIFIED' else 'अस्वीकृत'}{f' ({verify_data.remarks})' if verify_data.remarks else ''}",
            },
        ],
    }
    citizen.meta = new_meta
    db.commit()
    db.refresh(citizen)
    return serialize_citizen(citizen)


@router.put("/{id}")
def update_citizen(
    id: str,
    data: CitizenCreate,
    current_user: User = Depends(require_staff_access),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    citizen = ctx.filter_query(db.query(Citizen), Citizen).filter(Citizen.id == id, Citizen.deleted_at == None).first()
    if not citizen:
        raise HTTPException(status_code=404, detail="Citizen not found")

    extra_keys = {
        "dob_bs", "blood_group", "marital_status", "targeted_group", "insurance_number",
        "service_purpose", "issued_district", "issued_date",
        "emergency_contact_name", "emergency_contact_relation", "emergency_contact_phone",
        "is_public", "meta",
    }
    update_data = data.model_dump(exclude_unset=True, exclude=extra_keys)
    for key, value in update_data.items():
        setattr(citizen, key, value)
    meta = dict(citizen.meta or {})
    meta_updates = {
        "dobBs": data.dob_bs,
        "bloodGroup": data.blood_group,
        "maritalStatus": data.marital_status,
        "targetedGroup": data.targeted_group,
        "insuranceNumber": data.insurance_number,
        "servicePurpose": data.service_purpose,
        "issuedDistrict": data.issued_district,
        "issuedDate": data.issued_date,
        "emergencyContactName": data.emergency_contact_name,
        "emergencyContactRelation": data.emergency_contact_relation,
        "emergencyContactPhone": data.emergency_contact_phone,
        "isPublic": data.is_public,
    }
    for mk, mv in meta_updates.items():
        if mv is not None:
            meta[mk] = mv
    citizen.meta = meta
    db.commit()
    db.refresh(citizen)
    return serialize_citizen(citizen)


@router.delete("/{id}")
def delete_citizen(
    id: str,
    current_user: User = Depends(require_staff_access),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    citizen = ctx.filter_query(db.query(Citizen), Citizen).filter(Citizen.id == id, Citizen.deleted_at == None).first()
    if not citizen:
        raise HTTPException(status_code=404, detail="Citizen not found")

    citizen.deleted_at = datetime.utcnow()
    db.commit()
    return {"message": "Citizen deleted successfully"}
