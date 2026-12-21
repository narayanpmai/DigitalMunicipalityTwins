from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from typing import Optional
from core.database import get_db
from core.security import (
    hash_password, verify_password,
    create_access_token, create_refresh_token,
    decode_refresh_token, login_rate_limiter
)
from models.user import User, Role, UserRole
from models.tenant import Tenant
from schemas.user import (
    LoginRequest, PublicRegisterRequest, RefreshTokenRequest,
    ChangePasswordRequest, GoogleAuthRequest, CitizenLoginRequest,
    UserCreate, UserUpdate, UserSchema, UserPublicSchema, RolePermissionsUpdate
)
from models.setting import SystemSetting
from models.citizen import Citizen
import hashlib
import httpx
import os
import secrets
import uuid

router = APIRouter(
    prefix="/api/v1/auth",
    tags=["Auth (प्रमाणीकरण)"]
)


# ─── Helper: get current user from bearer token ───────────────────────────────

def _get_token_payload(request: Request) -> Optional[dict]:
    from core.security import decode_access_token
    auth = request.headers.get("Authorization", "")
    if not auth.startswith("Bearer "):
        return None
    token = auth.removeprefix("Bearer ").strip()
    return decode_access_token(token)


def get_current_user(request: Request, db: Session = Depends(get_db)) -> User:
    payload = _get_token_payload(request)
    if not payload:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token")
    user_id = payload.get("sub")
    user = db.query(User).filter(User.id == user_id, User.deleted_at == None).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="तपाईंको खाता प्रमाणीकरणको क्रममा छ। कृपया पालिकाबाट अनुमोदनको प्रतीक्षा गर्नुहोस्।"
        )
    return user


def get_optional_current_user(request: Request, db: Session = Depends(get_db)) -> Optional[User]:
    payload = _get_token_payload(request)
    if not payload or not payload.get("sub"):
        return None
    user = db.query(User).filter(User.id == payload.get("sub"), User.deleted_at == None, User.is_active == True).first()
    return user


def _resolve_google_client_id(db: Session) -> str:
    env_cid = (os.getenv("GOOGLE_CLIENT_ID") or "").strip()
    if env_cid:
        return env_cid
    st = (
        db.query(SystemSetting)
        .filter(SystemSetting.key == "google_client_id", SystemSetting.value != None, SystemSetting.value != "")
        .first()
    )
    return (st.value or "").strip() if st else ""


def _find_linked_citizen(db: Session, user: User, tenant_keys: list) -> Optional[Citizen]:
    q = db.query(Citizen).filter(Citizen.deleted_at == None)
    if tenant_keys:
        q = q.filter(Citizen.tenant_id.in_(tenant_keys))
    candidates = q.order_by(Citizen.created_at.desc()).all()
    u_email = (user.email or "").strip().lower()
    u_phone = (user.phone or "").strip()
    for c in candidates:
        meta = c.meta or {}
        if meta.get("userId") == str(user.id):
            return c
        if u_email and not u_email.endswith(".citizen.local") and (c.email or "").strip().lower() == u_email:
            return c
        if u_phone and (c.phone or "").strip() == u_phone:
            return c
    return None


def _issue_user_tokens_response(
    user: User,
    db: Session,
    request: Request,
    tenant_obj: Optional[Tenant] = None,
) -> dict:
    from datetime import datetime
    user.last_login_at = datetime.utcnow()
    user.last_login_ip = request.client.host if request.client else ""
    db.add(user)

    from core.permissions import is_central_admin
    user_tenant = (user.tenant_id or "").strip()
    is_super_admin = is_central_admin(user)
    user_home_tenant: Optional[Tenant] = tenant_obj
    if not user_home_tenant and user_tenant and not is_super_admin:
        user_home_tenant = db.query(Tenant).filter(
            (Tenant.id == user_tenant) | (Tenant.subdomain == user_tenant)
        ).first()

    user_tenant_subdomain = "all" if is_super_admin else (
        user_home_tenant.subdomain if user_home_tenant else (user_tenant or None)
    )
    resp_tenant_subdomain = tenant_obj.subdomain if tenant_obj else (user_tenant_subdomain or "all")
    effective_tenant_id = user_home_tenant.id if user_home_tenant else (user.tenant_id or "all")

    payload = {
        "sub": str(user.id),
        "email": user.email,
        "role": user.role,
        "wardNumber": user.ward_number,
        "tenantId": effective_tenant_id,
        "tenantSubdomain": resp_tenant_subdomain,
    }
    access_token = create_access_token(payload)
    refresh_token = create_refresh_token(payload)
    user.refresh_token = hashlib.sha256(refresh_token.encode()).hexdigest()
    db.commit()

    tenant_keys = [k for k in (effective_tenant_id, resp_tenant_subdomain, user_tenant) if k and k != "all"]
    linked_citizen = _find_linked_citizen(db, user, tenant_keys)
    cit_data = None
    if linked_citizen:
        from api.routers.citizen import serialize_citizen
        cit_data = serialize_citizen(linked_citizen)

    return {
        "accessToken": access_token,
        "access_token": access_token,
        "refreshToken": refresh_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "tenantSubdomain": resp_tenant_subdomain,
        "citizenActivated": bool(linked_citizen),
        "needsQuickProfile": not bool(linked_citizen),
        "citizen": cit_data,
        "user": {
            "id": user.id,
            "email": user.email,
            "fullName": user.full_name,
            "phone": user.phone or "",
            "role": user.role,
            "wardNumber": user.ward_number,
            "tenantId": effective_tenant_id,
            "tenantSubdomain": resp_tenant_subdomain,
            "profilePhoto": user.profile_photo,
        },
    }


def require_roles(*roles: UserRole):
    def checker(current_user: User = Depends(get_current_user)):
        if current_user.role not in [r.value for r in roles]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"This action requires one of: {[r.value for r in roles]}"
            )
        return current_user
    return checker


def require_roles_or_feature(feature_id: str, *roles: UserRole):
    """Allow access if user has one of `roles` OR if their Role row in DB includes `feature_id`."""
    allowed_roles = {r.value if hasattr(r, "value") else str(r) for r in roles}

    def checker(
        current_user: User = Depends(get_current_user),
        db: Session = Depends(get_db),
    ):
        role_val = current_user.role.value if hasattr(current_user.role, "value") else str(current_user.role or "")
        if role_val in allowed_roles:
            return current_user
        role_row = db.query(Role).filter(Role.name == role_val).first()
        if role_row and isinstance(role_row.permissions, list) and feature_id in role_row.permissions:
            return current_user
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"यो कार्यका लागि '{feature_id}' सुविधा वा अधिकृत भूमिका आवश्यक छ।",
        )

    return checker


# ─── Auth endpoints ───────────────────────────────────────────────────────────

def _find_login_user(
    db: Session,
    email: str,
    tenant_obj: Optional[Tenant],
) -> Optional[User]:
    """Resolve user by exact email first (tenant-preferring); only fall back to legacy demo alias if absent."""
    import re
    from sqlalchemy import func

    def _pick_match(candidates: list[User]) -> Optional[User]:
        if not candidates:
            return None
        if tenant_obj and len(candidates) > 1:
            t_uuid = str(tenant_obj.id)
            t_sub = str(tenant_obj.subdomain or "").lower()
            for cand in candidates:
                ct = (cand.tenant_id or "").strip()
                if cand.role in ("super_admin", "it_admin") or ct in ("all", "*", "") or ct == t_uuid or ct.lower() == t_sub:
                    return cand
        return candidates[0]

    exact_matches = db.query(User).filter(
        func.lower(func.trim(User.email)) == email,
        User.deleted_at == None,
    ).all()
    user = _pick_match(exact_matches)
    if user:
        return user

    # Legacy demo alias fallback only when the exact email doesn't exist anywhere
    if re.match(r".*@[a-z0-9-]+\.gov\.np$", email):
        is_demo_scope = (
            tenant_obj is None
            or str(tenant_obj.subdomain or "").lower() in ("panchpokhari", "all", "default", "central")
        )
        if is_demo_scope:
            alias_email = re.sub(r"@[^@]+$", "@p5digital.local", email)
            alias_matches = db.query(User).filter(
                func.lower(func.trim(User.email)) == alias_email,
                User.deleted_at == None,
            ).all()
            return _pick_match(alias_matches)

    return None


@router.post("/login")
def login(body: LoginRequest, request: Request, db: Session = Depends(get_db)):
    """Email र password प्रयोग गरी लगइन गर्नुहोस् (Multi-tenant safe & isolated)"""
    from sqlalchemy import func
    email = body.email.strip().lower()
    client_ip = request.client.host if request.client else "unknown"
    rate_key = f"login:{client_ip}:{email}"
    login_rate_limiter.hit_or_raise(rate_key)
    raw_subdomain = (body.tenant_subdomain or "").strip().lower()

    # Normalize "all", "central", empty to None
    tenant_subdomain = raw_subdomain if raw_subdomain not in ("all", "default", "central", "") else None

    # 1. Resolve targeted tenant if specified
    tenant_obj: Optional[Tenant] = None
    if tenant_subdomain:
        tenant_obj = db.query(Tenant).filter(
            (func.lower(Tenant.subdomain) == tenant_subdomain) | (Tenant.id == tenant_subdomain)
        ).first()
        if not tenant_obj:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="तोकिएको पालिका प्रणालीमा फेला परेन। कृपया मान्य पालिका छान्नुहोस्।"
            )

    # 2. Look up user by exact email first (never hijack real .gov.np users onto @p5digital.local)
    user = _find_login_user(db, email, tenant_obj)

    # Development auto-seed fallback for demo admin credentials if user doesn't exist yet
    is_explicit_dev = os.getenv("ENVIRONMENT", "").strip().lower() in ("development", "local", "test")
    if not user:
        if is_explicit_dev and email in ("admin@p5digital.local", "super_admin@p5digital.local"):
            is_super = "super" in email
            user = User(
                id=str(uuid.uuid4()),
                email=email,
                password=hash_password("Admin@P5Digital2024!"),
                full_name="Super Admin" if is_super else "पाँचपोखरी थाङपाल प्रशासक",
                role=UserRole.SUPER_ADMIN if is_super else UserRole.ADMIN,
                tenant_id="all" if is_super else "panchpokhari",
                is_active=True,
                email_verified=True
            )
            db.add(user)
            db.commit()
            db.refresh(user)

    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="गलत इमेल वा पासवर्ड।")

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="तपाईंको खाता प्रमाणीकरणको क्रममा छ। कृपया पालिकाबाट अनुमोदनको प्रतीक्षा गर्नुहोस्।"
        )

    # Password validation (dev bypass restricted strictly to explicit local/dev environments)
    is_valid_pwd = verify_password(body.password, user.password)
    if not is_valid_pwd and is_explicit_dev:
        if body.password in ["Admin@P5Digital2024!", "Admin@123", "admin123", "admin"]:
            is_valid_pwd = True
            user.password = hash_password(body.password)
            db.add(user)
            db.commit()

    if not is_valid_pwd:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="गलत इमेल वा पासवर्ड।")

    # 3. Multi-tenant isolation check
    from core.permissions import is_central_admin
    user_tenant = (user.tenant_id or "").strip()
    is_super_admin = is_central_admin(user)

    # Find home tenant record for user (if municipal user)
    user_home_tenant: Optional[Tenant] = None
    if user_tenant and not is_super_admin:
        user_home_tenant = db.query(Tenant).filter(
            (Tenant.id == user_tenant) | (Tenant.subdomain == user_tenant)
        ).first()

    user_tenant_subdomain = "all" if is_super_admin else (
        user_home_tenant.subdomain if user_home_tenant else (user_tenant or None)
    )

    # If user selected a specific tenant, ensure their account belongs to this tenant!
    if tenant_obj and not is_super_admin:
        target_uuid = str(tenant_obj.id)
        target_subdomain = str(tenant_obj.subdomain).lower()

        matches = bool(user_tenant) and (
            user_tenant.lower() == target_subdomain or
            user_tenant == target_uuid or
            (user_home_tenant and (user_home_tenant.id == tenant_obj.id or user_home_tenant.subdomain.lower() == target_subdomain))
        )
        if not matches:
            palika_name = tenant_obj.name_np or target_subdomain
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"तपाईंको खाता यस पालिका ({palika_name}) मा दर्ता गरिएको छैन। कृपया आफ्नो सम्बन्धित पालिका छान्नुहोस्।"
            )

    # Update last login
    from datetime import datetime
    user.last_login_at = datetime.utcnow()
    client_ip = request.client.host if request.client else ""
    user.last_login_ip = client_ip
    db.add(user)

    # Effective tenant subdomain for response
    resp_tenant_subdomain = tenant_obj.subdomain if tenant_obj else (user_tenant_subdomain or "all")
    effective_tenant_id = user_home_tenant.id if user_home_tenant else (user.tenant_id or "all")

    # Generate tokens
    payload = {
        "sub": str(user.id), "email": user.email,
        "role": user.role, "wardNumber": user.ward_number,
        "tenantId": effective_tenant_id,
        "tenantSubdomain": resp_tenant_subdomain
    }
    access_token = create_access_token(payload)
    refresh_token = create_refresh_token(payload)
    import hashlib
    hashed_refresh = hashlib.sha256(refresh_token.encode()).hexdigest()
    user.refresh_token = hashed_refresh
    db.commit()
    login_rate_limiter.reset(rate_key)

    return {
        "accessToken": access_token,
        "access_token": access_token,
        "refreshToken": refresh_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "tenantSubdomain": resp_tenant_subdomain,
        "user": {
            "id": user.id,
            "email": user.email,
            "fullName": user.full_name,
            "role": user.role,
            "wardNumber": user.ward_number,
            "tenantId": effective_tenant_id,
            "tenantSubdomain": resp_tenant_subdomain,
        }
    }


@router.post("/public/register", status_code=status.HTTP_201_CREATED)
def public_register(body: PublicRegisterRequest, request: Request, db: Session = Depends(get_db)):
    """नागरिक, ठेकेदार वा इन्जिनियरका रूपमा नयाँ सार्वजनिक खाता दर्ता गर्नुहोस्"""
    client_ip = request.client.host if request.client else "unknown"
    login_rate_limiter.hit_or_raise(f"register:{client_ip}", "दर्ता अनुरोध धेरै भयो। कृपया केही समयपछि पुनः प्रयास गर्नुहोस्।")
    existing = db.query(User).filter(User.email == body.email, User.deleted_at == None).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    is_active = False
    req_tenant_raw = (request.headers.get("X-Tenant-Id") or "").strip().lower()
    req_tenant = None
    if req_tenant_raw and req_tenant_raw not in ("all", "*", "default", "central"):
        req_tenant = db.query(Tenant).filter((Tenant.subdomain == req_tenant_raw) | (Tenant.id == req_tenant_raw)).first()
    user_tenant_id = req_tenant.subdomain if req_tenant else "panchpokhari"
    user = User(
        id=str(uuid.uuid4()),
        email=body.email,
        password=hash_password(body.password),
        full_name=body.full_name,
        phone=body.phone,
        role=body.registration_type.value,
        tenant_id=user_tenant_id,
        is_active=is_active,
    )
    db.add(user)
    db.commit()

    return {
        "message": "Registration successful" + (" — pending palika approval" if not is_active else ""),
        "user": {"id": user.id, "email": user.email, "fullName": user.full_name, "role": user.role}
    }


@router.post("/logout")
def logout(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Refresh token रद्द गर्नुहोस् (लगआउट)"""
    current_user.refresh_token = None
    db.add(current_user)
    db.commit()
    return {"message": "Logged out successfully"}


@router.get("/profile")
def get_profile(current_user: User = Depends(get_current_user)):
    """हालको प्रमाणित प्रयोगकर्ताको प्रोफाइल प्राप्त गर्नुहोस्"""
    prefs = current_user.preferences if isinstance(current_user.preferences, dict) else {}
    return {
        "id": current_user.id,
        "email": current_user.email,
        "fullName": current_user.full_name,
        "phone": current_user.phone or "",
        "role": current_user.role,
        "wardNumber": current_user.ward_number,
        "tenantId": current_user.tenant_id,
        "profilePhoto": current_user.profile_photo,
        "pinnedPaths": prefs.get("pinnedPaths") if isinstance(prefs.get("pinnedPaths"), list) else None,
    }


@router.get("/preferences/pins")
def get_user_pinned_menus(current_user: User = Depends(get_current_user)):
    """प्रयोगकर्ताको व्यक्तिगत पिन गरिएको साइडबार मेनु सूची (अधिकतम १०) प्राप्त गर्नुहोस्"""
    prefs = current_user.preferences if isinstance(current_user.preferences, dict) else {}
    saved = prefs.get("pinnedPaths")
    return {
        "pinnedPaths": [str(p) for p in saved[:10]] if isinstance(saved, list) else None,
        "maxPins": 10,
    }


@router.put("/preferences/pins")
def update_user_pinned_menus(
    body: dict,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """प्रयोगकर्ताको व्यक्तिगत पिन गरिएको साइडबार मेनु (अधिकतम १०) सुरक्षित गर्नुहोस्"""
    raw_paths = body.get("pinnedPaths")
    if not isinstance(raw_paths, list):
        raise HTTPException(status_code=400, detail="pinnedPaths सूची (list) हुनुपर्छ।")
    cleaned: list[str] = []
    for item in raw_paths:
        path = str(item or "").strip()
        if path and path.startswith("/") and path not in cleaned:
            cleaned.append(path)
        if len(cleaned) >= 10:
            break

    prefs = dict(current_user.preferences) if isinstance(current_user.preferences, dict) else {}
    prefs["pinnedPaths"] = cleaned
    current_user.preferences = prefs
    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return {
        "success": True,
        "pinnedPaths": cleaned,
        "maxPins": 10,
    }


@router.put("/profile")
def update_own_profile(
    body: dict,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """हालको लगइन भएको प्रयोगकर्ताले आफ्नै नाम/फोन/फोटो मात्र परिमार्जन गर्ने"""
    new_name = (body.get("fullName") or body.get("full_name") or "").strip()
    if new_name:
        current_user.full_name = new_name
    if "phone" in body:
        current_user.phone = (body.get("phone") or "").strip() or None
    if "profilePhoto" in body or "profile_photo" in body:
        current_user.profile_photo = body.get("profilePhoto") or body.get("profile_photo")
    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return {
        "message": "तपाईंको खाता विवरण सफलतापूर्वक अद्यावधिक भयो।",
        "user": {
            "id": current_user.id,
            "email": current_user.email,
            "fullName": current_user.full_name,
            "phone": current_user.phone or "",
            "role": current_user.role,
            "wardNumber": current_user.ward_number,
            "tenantId": current_user.tenant_id,
            "profilePhoto": current_user.profile_photo,
        },
    }


@router.post("/change-password")
def change_password(
    body: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """हालको लगइन भएको प्रयोगकर्ताको पासवर्ड परिवर्तन गर्नुहोस्"""
    if not verify_password(body.old_password, current_user.password):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="पुरानो पासवर्ड मिलेन। कृपया पुनः प्रयास गर्नुहोस्।")
    if len(body.new_password.strip()) < 6:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="नयाँ पासवर्ड कम्तीमा ६ अक्षरको हुनुपर्छ।")

    current_user.password = hash_password(body.new_password.strip())
    db.add(current_user)
    db.commit()
    return {"message": "पासवर्ड सफलतापूर्वक परिवर्तन गरियो।"}


@router.post("/refresh")
def refresh_token(body: RefreshTokenRequest, db: Session = Depends(get_db)):
    """Refresh token प्रयोग गरी नयाँ access token लिनुहोस्"""
    decoded = decode_refresh_token(body.refresh_token)
    if not decoded or str(decoded.get("sub") or "") != str(body.user_id):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired refresh token")

    user = db.query(User).filter(User.id == body.user_id, User.deleted_at == None).first()
    if not user or not user.is_active or not user.refresh_token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")

    if user.refresh_token != hashlib.sha256(body.refresh_token.encode()).hexdigest():
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")

    payload = {
        "sub": str(user.id), "email": user.email,
        "role": user.role, "wardNumber": user.ward_number,
        "tenantId": str(user.tenant_id) if user.tenant_id else None,
        "tenantSubdomain": decoded.get("tenantSubdomain") or user.tenant_id,
    }
    new_access_token = create_access_token(payload)
    return {"accessToken": new_access_token}


@router.get("/google/config")
def get_google_auth_config(db: Session = Depends(get_db)):
    """Google OAuth Client ID कन्फिगरेसन स्थिति प्राप्त गर्नुहोस्"""
    client_id = _resolve_google_client_id(db)
    return {"enabled": bool(client_id), "clientId": client_id}


@router.post("/google")
def google_login_or_register(body: GoogleAuthRequest, request: Request, db: Session = Depends(get_db)):
    """Google Account ID Token प्रमाणित गरी नागरिक पोर्टलमा सिधै लगइन तथा Activate गर्ने"""
    client_id = _resolve_google_client_id(db)
    if not client_id:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="सर्भरमा Google Client ID (GOOGLE_CLIENT_ID) सेट गरिएको छैन। कृपया Admin Settings बाट सेट गर्नुहोस् वा छोटकरी दर्ता प्रयोग गर्नुहोस्।"
        )

    token_str = (body.credential or "").strip()
    if not token_str:
        raise HTTPException(status_code=400, detail="Google token प्राप्त भएन।")

    try:
        resp = httpx.get(
            "https://oauth2.googleapis.com/tokeninfo",
            params={"id_token": token_str},
            timeout=10.0,
        )
        if resp.status_code != 200:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Google टोकन अमान्य वा म्याद सकिएको छ।")
        info = resp.json()
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Google प्रमाणीकरण सर्भरसँग सम्पर्क हुन सकेन।")

    if info.get("aud") != client_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Google Client ID मेल खाएन।")
    if str(info.get("email_verified", "")).lower() != "true":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="तपाईंको Google इमेल प्रमाणित छैन।")

    g_email = (info.get("email") or "").strip().lower()
    g_name = (info.get("name") or g_email.split("@")[0]).strip()
    g_picture = (info.get("picture") or "").strip() or None
    g_sub = (info.get("sub") or "").strip()
    if not g_email:
        raise HTTPException(status_code=400, detail="Google खाताबाट इमेल प्राप्त हुन सकेन।")

    raw_sub = (body.tenant_subdomain or request.headers.get("X-Tenant-Id") or "").strip().lower()
    if raw_sub in ("", "all", "default", "central"):
        raw_sub = "panchpokhari"
    tenant_obj = db.query(Tenant).filter((Tenant.subdomain == raw_sub) | (Tenant.id == raw_sub)).first()
    if not tenant_obj:
        tenant_obj = db.query(Tenant).filter(Tenant.subdomain == "panchpokhari").first()

    eff_sub = tenant_obj.subdomain if tenant_obj else raw_sub
    eff_tid = str(tenant_obj.id) if tenant_obj else raw_sub

    # Locate existing user in this tenant (or create public_citizen)
    user = db.query(User).filter(
        User.email == g_email,
        User.tenant_id.in_([eff_sub, eff_tid, "all"]),
        User.deleted_at == None,
    ).first()

    if not user:
        user = User(
            id=str(uuid.uuid4()),
            tenant_id=eff_sub,
            email=g_email,
            password=hash_password(secrets.token_urlsafe(24)),
            full_name=g_name,
            phone=(body.phone or "").strip() or None,
            ward_number=body.ward_number,
            role=UserRole.PUBLIC_CITIZEN.value,
            is_active=True,
            email_verified=True,
            profile_photo=g_picture,
            preferences={"authProvider": "google", "googleSub": g_sub},
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    else:
        changed = False
        if not user.is_active and user.role == UserRole.PUBLIC_CITIZEN.value:
            user.is_active = True
            changed = True
        if not user.email_verified:
            user.email_verified = True
            changed = True
        if g_picture and not user.profile_photo:
            user.profile_photo = g_picture
            changed = True
        if changed:
            db.add(user)
            db.commit()

    # Auto-create Citizen row if ward_number & phone supplied and not linked yet
    tenant_keys = [k for k in (eff_sub, eff_tid) if k]
    existing_cit = _find_linked_citizen(db, user, tenant_keys)
    if not existing_cit and body.ward_number and body.phone:
        from api.routers.citizen import create_citizen_record_for_user
        create_citizen_record_for_user(
            db=db,
            user=user,
            tenant_id=eff_tid,
            full_name=g_name,
            phone=body.phone.strip(),
            ward_number=int(body.ward_number),
            gender="OTHER",
            address=tenant_obj.name_np if tenant_obj else eff_sub,
            source="PUBLIC_GOOGLE",
        )

    return _issue_user_tokens_response(user, db, request, tenant_obj=tenant_obj)


@router.post("/citizen-login")
def citizen_pin_login(body: CitizenLoginRequest, request: Request, db: Session = Depends(get_db)):
    """मोबाइल नम्बर वा इमेल + PIN/पासवर्ड बाट नागरिक लगइन गर्ने"""
    ident = (body.identifier or "").strip()
    secret = (body.secret or "").strip()
    client_ip = request.client.host if request.client else "unknown"
    rate_key = f"citizen_login:{client_ip}:{ident.lower()}"
    login_rate_limiter.hit_or_raise(rate_key)
    if not ident or not secret:
        raise HTTPException(status_code=400, detail="मोबाइल नं./इमेल र PIN/पासवर्ड अनिवार्य छ।")

    raw_sub = (body.tenant_subdomain or request.headers.get("X-Tenant-Id") or "").strip().lower()
    if raw_sub in ("", "all", "default", "central"):
        raw_sub = "panchpokhari"
    tenant_obj = db.query(Tenant).filter((Tenant.subdomain == raw_sub) | (Tenant.id == raw_sub)).first()

    ident_low = ident.lower()
    q = db.query(User).filter(
        User.deleted_at == None,
        User.role == UserRole.PUBLIC_CITIZEN.value,
    )
    if tenant_obj:
        q = q.filter(User.tenant_id.in_([tenant_obj.subdomain, str(tenant_obj.id)]))
    from sqlalchemy import or_
    user = q.filter(or_(User.email == ident_low, User.phone == ident)).first()

    if not user or not verify_password(secret, user.password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="गलत मोबाइल नम्बर/इमेल वा PIN/पासवर्ड।")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="तपाईंको खाता हाल निष्क्रिय छ। कृपया पालिका प्रशासनसँग सम्पर्क गर्नुहोस्।")

    login_rate_limiter.reset(rate_key)
    return _issue_user_tokens_response(user, db, request, tenant_obj=tenant_obj)
