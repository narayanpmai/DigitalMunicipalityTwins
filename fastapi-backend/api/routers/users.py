from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from core.database import get_db
from core.security import hash_password
from models.user import User, Role, UserRole
from models.branch import Branch
from schemas.user import (
    UserCreate, UserUpdate, UserPublicSchema, RolePermissionsUpdate
)
from api.routers.auth import get_current_user
from core.permissions import is_central_admin, require_tenant_roles
from core.tenant import TenantContext, get_tenant_context
import uuid
import re

router = APIRouter(
    prefix="/api/v1/users",
    tags=["Users (प्रयोगकर्ता व्यवस्थापन)"]
)

ADMIN_ROLES = (UserRole.SUPER_ADMIN, UserRole.IT_ADMIN, UserRole.CAO, UserRole.ADMIN)

ALL_FEATURE_IDS = [
    'f_executive', 'f_dashboard', 'f_progress', 'f_ai', 'f_mdm', 'f_master',
    'f_eoffice', 'f_darta', 'f_digital_sifaris', 'f_portal', 'f_charter',
    'f_recruitment', 'f_open_training', 'f_hrms', 'f_judicial',
    'f_project_lifecycle', 'f_planning', 'f_procurement', 'f_assets',
    'f_employment', 'f_ebps', 'f_asset_twin', 'f_gis', 'f_vital',
    'f_revenue', 'f_business', 'f_grievance', 'f_disaster', 'f_education',
    'f_health', 'f_agriculture', 'f_tourism', 'f_library', 'f_museum',
    'f_social_audit',
]

ROLE_PERMISSIONS = {
    UserRole.SUPER_ADMIN: list(ALL_FEATURE_IDS),
    UserRole.ADMIN: list(ALL_FEATURE_IDS),
    UserRole.CAO: list(ALL_FEATURE_IDS),
    UserRole.IT_ADMIN: list(ALL_FEATURE_IDS),
    UserRole.PLANNING_OFFICER: [
        'f_dashboard', 'f_eoffice', 'f_darta', 'f_progress',
        'f_planning', 'f_project_lifecycle', 'f_procurement', 'f_social_audit',
    ],
    UserRole.REVENUE_OFFICER: [
        'f_dashboard', 'f_eoffice', 'f_darta', 'f_progress',
        'f_revenue', 'f_business', 'f_charter',
    ],
    UserRole.ACCOUNTANT: [
        'f_dashboard', 'f_eoffice', 'f_darta', 'f_progress',
        'f_revenue', 'f_assets', 'f_procurement', 'f_planning',
    ],
    UserRole.ENGINEER: [
        'f_dashboard', 'f_eoffice', 'f_darta', 'f_progress',
        'f_ebps', 'f_gis', 'f_asset_twin', 'f_project_lifecycle', 'f_planning',
    ],
    UserRole.EDUCATION_OFFICER: [
        'f_dashboard', 'f_eoffice', 'f_darta', 'f_progress',
        'f_education', 'f_library', 'f_open_training', 'f_recruitment',
    ],
    UserRole.HEALTH_OFFICER: [
        'f_dashboard', 'f_eoffice', 'f_darta', 'f_progress',
        'f_health',
    ],
    UserRole.MEDICAL_OFFICER: ['f_dashboard', 'f_health'],
    UserRole.LAB_TECHNICIAN: ['f_dashboard', 'f_health'],
    UserRole.PHARMACIST: ['f_dashboard', 'f_health'],
    UserRole.AGRICULTURE_OFFICER: [
        'f_dashboard', 'f_eoffice', 'f_darta', 'f_progress',
        'f_agriculture',
    ],
    UserRole.TOURISM_OFFICER: [
        'f_dashboard', 'f_eoffice', 'f_darta', 'f_progress',
        'f_tourism', 'f_museum',
    ],
    UserRole.DISASTER_OFFICER: [
        'f_dashboard', 'f_eoffice', 'f_darta', 'f_progress',
        'f_disaster', 'f_gis',
    ],
    UserRole.WARD_USER: [
        'f_dashboard', 'f_eoffice', 'f_darta', 'f_digital_sifaris', 'f_vital',
        'f_master', 'f_charter', 'f_portal', 'f_business', 'f_grievance',
    ],
    UserRole.DATA_ENTRY: ['f_dashboard', 'f_darta', 'f_master'],
}


def seed_roles_if_empty(db: Session):
    existing_names = {r[0] for r in db.query(Role.name).all()}
    added = False
    for role_val in UserRole:
        if role_val.value not in existing_names:
            perms = ROLE_PERMISSIONS.get(role_val, ['f_dashboard'])
            role = Role(
                id=str(uuid.uuid4()),
                name=role_val.value,
                description=f"{role_val.value} role",
                permissions=perms,
            )
            db.add(role)
            added = True
    if added:
        db.commit()


# ─── User management endpoints ────────────────────────────────────────────────

@router.get("", response_model=List[UserPublicSchema])
def find_all(
    current_user: User = Depends(require_tenant_roles(*ADMIN_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    """सबै प्रयोगकर्ताहरूको सूची (एडमिन मात्र - सम्बन्धित पालिका अनुसार अलग)"""
    query = db.query(User).filter(User.deleted_at == None)
    query = ctx.filter_query(query, User)
    return query.order_by(User.created_at.desc()).all()



@router.get("/stats")
def get_stats(
    current_user: User = Depends(require_tenant_roles(*ADMIN_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    """प्रयोगकर्ता तथ्याङ्क: कुल, सक्रिय, भूमिका अनुसार"""
    base_q = db.query(User).filter(User.deleted_at == None)
    base_q = ctx.filter_query(base_q, User)

    total = base_q.count()
    active = base_q.filter(User.is_active == True).count()
    from sqlalchemy import func
    role_counts = (
        db.query(User.role, func.count(User.id).label("count"))
        .filter(User.deleted_at == None)
    )
    role_counts = ctx.filter_query(role_counts, User).group_by(User.role).all()
    return {
        "total": total,
        "active": active,
        "byRole": [{"role": r, "count": c} for r, c in role_counts]
    }


@router.get("/roles")
def get_roles(
    db: Session = Depends(get_db)
):
    """सबै भूमिका र अनुमतिहरू प्राप्त गर्नुहोस्"""
    seed_roles_if_empty(db)
    return db.query(Role).order_by(Role.name).all()


@router.post("/roles/reset-branch-defaults")
def reset_roles_to_branch_defaults(
    current_user: User = Depends(require_tenant_roles(*ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    """प्रत्येक भूमिकालाई सम्बन्धित शाखाको मात्र न्यूनतम अधिकार (Branch-Only Least-Privilege) मा रिसेट गर्नुहोस्"""
    seed_roles_if_empty(db)
    for role_val in UserRole:
        role = db.query(Role).filter(Role.name == role_val.value).first()
        default_perms = list(ROLE_PERMISSIONS.get(role_val, []))
        if role:
            role.permissions = default_perms
            db.add(role)
        else:
            db.add(Role(id=str(uuid.uuid4()), name=role_val.value, description=f"{role_val.value} role", permissions=default_perms))
    db.commit()
    return db.query(Role).order_by(Role.name).all()


@router.put("/roles/{name}")
def update_role_permissions(
    name: str,
    body: RolePermissionsUpdate,
    current_user: User = Depends(require_tenant_roles(*ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    """भूमिकाको अनुमति सूची अद्यावधिक गर्नुहोस्"""
    seed_roles_if_empty(db)
    role = db.query(Role).filter(Role.name == name).first()
    if not role:
        role = Role(id=str(uuid.uuid4()), name=name, permissions=body.permissions)
        db.add(role)
    else:
        role.permissions = body.permissions
        db.add(role)
    db.commit()
    db.refresh(role)
    return role


@router.get("/{id}", response_model=UserPublicSchema)
def find_one(
    id: str,
    current_user: User = Depends(require_tenant_roles(UserRole.SUPER_ADMIN, UserRole.IT_ADMIN, UserRole.CAO, UserRole.ADMIN)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    """ID अनुसार प्रयोगकर्ता प्राप्त गर्नुहोस्"""
    query = db.query(User).filter(User.id == id, User.deleted_at == None)
    query = ctx.filter_query(query, User)
    user = query.first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


_DE_TO_EN = str.maketrans('०१२३४५६७८९', '0123456789')


def _resolve_ward_from_branch(db: Session, branch_id: Optional[str], explicit_ward: Optional[int]) -> Optional[int]:
    if explicit_ward is not None:
        return explicit_ward
    if not branch_id:
        return None
    branch = db.query(Branch).filter(Branch.id == branch_id).first()
    if not branch:
        return None
    if getattr(branch, "ward_number", None) is not None:
        return int(branch.ward_number)
    name_norm = (branch.name or "").translate(_DE_TO_EN)
    m = re.search(r'(?:ward\s*[-#:]?\s*|वडा\s*(?:नं\.?\s*)?)(\d{1,2})', name_norm, re.IGNORECASE)
    return int(m.group(1)) if m else None


@router.post("", response_model=UserPublicSchema, status_code=201)
def create_user(
    body: UserCreate,
    current_user: User = Depends(require_tenant_roles(*ADMIN_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    """नयाँ प्रयोगकर्ता सिर्जना गर्नुहोस् (एडमिन मात्र - सम्बन्धित पालिका अनुसार)"""
    clean_email = body.email.strip().lower()
    existing = db.query(User).filter(func.lower(User.email) == clean_email, User.deleted_at == None).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    is_active = body.is_active
    if body.role and (hasattr(body.role, 'value') and body.role.value.startswith("public_") or str(body.role).startswith("public_")):
        is_active = False

    is_super = is_central_admin(current_user)
    eff_tenant = body.tenant_id if (is_super and body.tenant_id) else ctx.effective_tenant_id
    eff_ward = _resolve_ward_from_branch(db, body.branch_id, body.ward_number)
    prefs = {"branchId": body.branch_id} if body.branch_id else None

    user = User(
        id=str(uuid.uuid4()),
        email=clean_email,
        password=hash_password(body.password),
        full_name=body.full_name,
        phone=body.phone,
        role=body.role.value if hasattr(body.role, 'value') else (body.role if body.role else UserRole.PUBLIC.value),
        ward_number=eff_ward,
        tenant_id=eff_tenant,
        is_active=is_active if is_active is not None else True,
        email_verified=body.email_verified or False,
        preferences=prefs,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user



@router.put("/{id}", response_model=UserPublicSchema)
def update_user(
    id: str,
    body: UserUpdate,
    current_user: User = Depends(require_tenant_roles(*ADMIN_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    """प्रयोगकर्ता अद्यावधिक गर्नुहोस्"""
    user = db.query(User).filter(User.id == id, User.deleted_at == None).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    is_super = is_central_admin(current_user)
    if not is_super:
        target_t = str(user.tenant_id or "").lower()
        allowed_lower = [str(x).lower() for x in ctx.allowed_tenant_ids]
        if not (target_t in allowed_lower or (target_t in ("panchpokhari", "") and "panchpokhari" in allowed_lower)):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="तपाईंलाई अर्को पालिकाको प्रयोगकर्ता फेरबदल गर्न अनुमति छैन (Unauthorized to modify user from another municipality)"
            )

    update_data = body.model_dump(exclude_unset=True)
    if "email" in update_data and update_data["email"]:
        update_data["email"] = str(update_data["email"]).strip().lower()
    revoke_tokens = False
    if "password" in update_data and update_data["password"]:
        update_data["password"] = hash_password(update_data["password"])
        revoke_tokens = True
    else:
        update_data.pop("password", None)

    if not is_super:
        # Non-super admins cannot reassign tenant
        update_data.pop("tenant_id", None)
        # Non-super admins cannot promote anyone to SUPER_ADMIN or IT_ADMIN
        if "role" in update_data and update_data["role"]:
            role_val = update_data["role"].value if hasattr(update_data["role"], "value") else str(update_data["role"])
            if role_val in (UserRole.SUPER_ADMIN.value, UserRole.IT_ADMIN.value):
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Cannot assign super administrator role"
                )

    if "role" in update_data and update_data["role"]:
        new_role = update_data["role"].value if hasattr(update_data["role"], "value") else update_data["role"]
        if str(new_role) != str(user.role):
            revoke_tokens = True
        update_data["role"] = new_role

    if "full_name" in update_data:
        user.full_name = update_data.pop("full_name")
    if "is_active" in update_data:
        new_active = update_data.pop("is_active")
        if new_active is False and user.is_active is True:
            revoke_tokens = True
        user.is_active = new_active
    branch_id_val = update_data.pop("branch_id", None)
    if branch_id_val is not None:
        cur_prefs = dict(user.preferences) if isinstance(user.preferences, dict) else {}
        if branch_id_val:
            cur_prefs["branchId"] = branch_id_val
        else:
            cur_prefs.pop("branchId", None)
        user.preferences = cur_prefs
        if "ward_number" not in update_data or update_data.get("ward_number") is None:
            resolved_ward = _resolve_ward_from_branch(db, branch_id_val, None)
            if resolved_ward is not None:
                user.ward_number = resolved_ward
    if "ward_number" in update_data:
        user.ward_number = update_data.pop("ward_number")
    if "tenant_id" in update_data:
        user.tenant_id = update_data.pop("tenant_id")

    for field, value in update_data.items():
        if hasattr(user, field):
            setattr(user, field, value)

    if revoke_tokens:
        user.token_version = int(getattr(user, "token_version", 1) or 1) + 1
        user.refresh_token = None

    db.commit()
    db.refresh(user)
    return user


@router.patch("/{id}/toggle-active")
def toggle_active(
    id: str,
    current_user: User = Depends(require_tenant_roles(*ADMIN_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    """प्रयोगकर्ता सक्रिय/निष्क्रिय टगल गर्नुहोस्"""
    user = db.query(User).filter(User.id == id, User.deleted_at == None).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    is_super = is_central_admin(current_user)
    if not is_super:
        target_t = str(user.tenant_id or "").lower()
        allowed_lower = [str(x).lower() for x in ctx.allowed_tenant_ids]
        if not (target_t in allowed_lower or (target_t in ("panchpokhari", "") and "panchpokhari" in allowed_lower)):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="तपाईंलाई अर्को पालिकाको प्रयोगकर्ता फेरबदल गर्न अनुमति छैन (Unauthorized to modify user from another municipality)"
            )

    user.is_active = not user.is_active
    if not user.is_active:
        user.token_version = int(getattr(user, "token_version", 1) or 1) + 1
        user.refresh_token = None
    db.commit()
    db.refresh(user)
    return {
        "id": user.id,
        "email": user.email,
        "isActive": user.is_active,
        "is_active": user.is_active,
        "fullName": user.full_name,
        "full_name": user.full_name
    }


@router.delete("/{id}")
def delete_user(
    id: str,
    current_user: User = Depends(require_tenant_roles(*ADMIN_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    """प्रयोगकर्ता सफ्ट-डिलिट गर्नुहोस्"""
    user = db.query(User).filter(User.id == id, User.deleted_at == None).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    is_super = is_central_admin(current_user)
    if not is_super:
        target_t = str(user.tenant_id or "").lower()
        allowed_lower = [str(x).lower() for x in ctx.allowed_tenant_ids]
        if not (target_t in allowed_lower or (target_t in ("panchpokhari", "") and "panchpokhari" in allowed_lower)):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="तपाईंलाई अर्को पालिकाको प्रयोगकर्ता मेटाउन अनुमति छैन (Unauthorized to delete user from another municipality)"
            )

    from datetime import datetime
    user.deleted_at = datetime.utcnow()
    user.token_version = int(getattr(user, "token_version", 1) or 1) + 1
    user.refresh_token = None
    db.commit()
    return {"message": "User deleted successfully"}
