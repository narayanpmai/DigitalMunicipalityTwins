from typing import Optional
from fastapi import Depends, Header, HTTPException, Query, Request, status
from models.user import User, UserRole
from core.tenant import TenantContext, get_tenant_context
from core.security import SlidingWindowRateLimiter
from api.routers.auth import get_current_user

_NEUTRAL_TENANTS = {"", "all", "*", "default", "central"}

STAFF_ROLES = {
    UserRole.SUPER_ADMIN.value,
    UserRole.ADMIN.value,
    UserRole.CAO.value,
    UserRole.IT_ADMIN.value,
    UserRole.PLANNING_OFFICER.value,
    UserRole.REVENUE_OFFICER.value,
    UserRole.EDUCATION_OFFICER.value,
    UserRole.HEALTH_OFFICER.value,
    UserRole.AGRICULTURE_OFFICER.value,
    UserRole.TOURISM_OFFICER.value,
    UserRole.DISASTER_OFFICER.value,
    UserRole.WARD_USER.value,
    "ward_secretary",
    UserRole.DATA_ENTRY.value,
    UserRole.ACCOUNTANT.value,
    UserRole.ENGINEER.value,
    UserRole.MEDICAL_OFFICER.value,
    UserRole.LAB_TECHNICIAN.value,
    UserRole.PHARMACIST.value,
}

ADMIN_ROLES_SET = {
    UserRole.SUPER_ADMIN.value,
    UserRole.ADMIN.value,
    UserRole.CAO.value,
    UserRole.IT_ADMIN.value,
    UserRole.PLANNING_OFFICER.value,
}

_public_write_limiter = SlidingWindowRateLimiter(max_attempts=40, window_seconds=300)


def rate_limit_public(bucket: str, max_attempts: int = 40, window_seconds: int = 300):
    """Lightweight sliding-window IP rate limiter dependency for public write endpoints."""
    limiter = (
        _public_write_limiter
        if (max_attempts == 40 and window_seconds == 300)
        else SlidingWindowRateLimiter(max_attempts=max_attempts, window_seconds=window_seconds)
    )

    def _checker(request: Request) -> None:
        client_ip = request.client.host if request.client else "unknown"
        limiter.hit_or_raise(
            f"{bucket}:{client_ip}",
            detail="अनुरोध संख्या सीमा नाघ्यो। कृपया केही मिनेटपछि पुनः प्रयास गर्नुहोस्।",
        )

    return _checker


def is_central_admin(user: User) -> bool:
    """Return True only for platform-wide SUPER_ADMIN or central-scoped IT_ADMIN."""
    role_val = user.role.value if hasattr(user.role, "value") else str(user.role or "").lower()
    if role_val == UserRole.SUPER_ADMIN.value:
        return True
    if role_val == UserRole.IT_ADMIN.value and (user.tenant_id or "").strip().lower() in ("all", "*"):
        return True
    return False


def require_central_super_admin(
    current_user: User = Depends(get_current_user),
) -> User:
    """Require platform-wide SUPER_ADMIN (or central IT_ADMIN with tenant_id='all')."""
    if not is_central_admin(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="यो कार्यका लागि केन्द्रीय सुपर प्रशासक (Super Admin) अनुमति आवश्यक छ।"
        )
    return current_user


def require_tenant_access(
    tenant_id: Optional[str] = Query(None),
    x_tenant_id: Optional[str] = Header(None, alias="X-Tenant-Id"),
    current_user: User = Depends(get_current_user),
    ctx: TenantContext = Depends(get_tenant_context),
) -> User:
    """
    Ensure the request is authenticated and the user owns the target municipality tenant.
    Rejects cross-tenant query/header spoofing by non-central users.
    """
    if is_central_admin(current_user):
        return current_user

    user_tenant = (current_user.tenant_id or "").strip().lower()
    allowed_lower = {str(x).lower() for x in (ctx.allowed_tenant_ids or []) if x}
    if not user_tenant or not allowed_lower or (not ctx.is_all and user_tenant not in allowed_lower):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="अर्को पालिकाको विवरण परिमार्जन गर्न अनुमति छैन।"
        )

    explicit_req = (tenant_id or x_tenant_id or "").strip().lower()
    if explicit_req and explicit_req not in _NEUTRAL_TENANTS and explicit_req not in allowed_lower:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="अर्को पालिकाको विवरण परिमार्जन गर्न अनुमति छैन।"
        )

    return current_user


def require_staff_access(
    current_user: User = Depends(require_tenant_access),
) -> User:
    """Require authenticated municipal staff account (excludes public/citizen/tourist roles)."""
    role_val = current_user.role.value if hasattr(current_user.role, "value") else str(current_user.role or "").lower()
    if role_val not in STAFF_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="यो कार्य पालिका कर्मचारी वा प्रशासकका लागि मात्र सीमित छ।"
        )
    return current_user


def require_admin_access(
    current_user: User = Depends(require_tenant_access),
) -> User:
    """Require municipal admin/executive account (SUPER_ADMIN, ADMIN, CAO, IT_ADMIN, PLANNING_OFFICER)."""
    role_val = current_user.role.value if hasattr(current_user.role, "value") else str(current_user.role or "").lower()
    if role_val not in ADMIN_ROLES_SET:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="यो कार्य पालिका प्रशासनका लागि मात्र सीमित छ।"
        )
    return current_user


def require_tenant_roles(*roles: UserRole):
    """Require authenticated tenant access plus one of the allowed UserRole values."""
    allowed_values = {r.value if hasattr(r, "value") else str(r) for r in roles}

    def checker(current_user: User = Depends(require_tenant_access)) -> User:
        role_val = current_user.role.value if hasattr(current_user.role, "value") else str(current_user.role or "")
        if role_val not in allowed_values:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"यो कार्यका लागि आवश्यक भूमिका: {sorted(allowed_values)}"
            )
        return current_user

    return checker


def require_tenant_roles_or_feature(feature_id: str, *roles: UserRole):
    """Require authenticated tenant access plus either one of `roles` OR `feature_id` in Role.permissions."""
    from core.database import get_db
    from models.user import Role
    from sqlalchemy.orm import Session

    allowed_values = {r.value if hasattr(r, "value") else str(r) for r in roles}

    def checker(
        current_user: User = Depends(require_tenant_access),
        db: Session = Depends(get_db),
    ) -> User:
        role_val = current_user.role.value if hasattr(current_user.role, "value") else str(current_user.role or "")
        if role_val in allowed_values:
            return current_user
        role_row = db.query(Role).filter(Role.name == role_val).first()
        if role_row and isinstance(role_row.permissions, list) and feature_id in role_row.permissions:
            return current_user
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"यो कार्यका लागि '{feature_id}' सुविधा वा अधिकृत भूमिका आवश्यक छ।",
        )

    return checker


def require_ward_access(ward_number: int):
    """Dependency generator to check if the user is authorized for a specific ward."""
    def checker(current_user: User = Depends(require_staff_access)) -> User:
        role_val = current_user.role.value if hasattr(current_user.role, "value") else str(current_user.role or "")
        if is_central_admin(current_user) or role_val in (UserRole.ADMIN.value, UserRole.CAO.value):
            return current_user

        if current_user.ward_number != ward_number:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"You only have permission to access Ward {current_user.ward_number}."
            )
        return current_user
    return checker
