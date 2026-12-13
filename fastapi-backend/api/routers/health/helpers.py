"""Shared helpers for the Health / HIMS router package."""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any, Dict, Iterable, Optional

from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session

from core.permissions import require_staff_access, require_tenant_roles
from core.tenant import TenantContext
from models.user import User, UserRole


def generate_id() -> str:
    return str(uuid.uuid4())


def now_dt() -> datetime:
    return datetime.utcnow()


# Roles that may read clinical/PII data (in addition to generic staff).
CLINICAL_ROLES = (
    UserRole.HEALTH_OFFICER,
    UserRole.MEDICAL_OFFICER,
    UserRole.LAB_TECHNICIAN,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN,
    UserRole.IT_ADMIN,
    UserRole.CAO,
)

PHARMACY_ROLES = (
    UserRole.PHARMACIST,
    UserRole.HEALTH_OFFICER,
    UserRole.MEDICAL_OFFICER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN,
    UserRole.IT_ADMIN,
    UserRole.CAO,
)

FINANCE_ROLES = (
    UserRole.ACCOUNTANT,
    UserRole.HEALTH_OFFICER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN,
    UserRole.IT_ADMIN,
    UserRole.CAO,
)


def require_clinical_roles():
    """Clinical writes: health officer / medical officer / lab tech / admin."""
    return require_tenant_roles(*CLINICAL_ROLES)


def require_pharmacy_roles():
    """Pharmacy writes: pharmacist / health officer / medical officer / admin."""
    return require_tenant_roles(*PHARMACY_ROLES)


def require_finance_roles():
    """Financial / billing writes: accountant / health officer / admin."""
    return require_tenant_roles(*FINANCE_ROLES)


def apply_field_map(instance: Any, data: Dict[str, Any], field_map: Optional[Dict[str, str]] = None) -> None:
    """Safely copy camelCase payload keys onto a snake_case ORM instance."""
    mapping = field_map or {}
    for key, value in data.items():
        attr = mapping.get(key, key)
        if hasattr(instance, attr):
            setattr(instance, attr, value)


def actor_name(ctx: TenantContext) -> Optional[str]:
    user = ctx.current_user
    if user is not None:
        return getattr(user, "full_name", None) or getattr(user, "email", None)
    return None


def tenant_name(ctx: TenantContext) -> Optional[str]:
    return getattr(ctx.tenant, "name_np", None) if ctx.tenant else None


def get_or_404(query: Any, ctx: TenantContext, model: Any, obj_id: str, detail: str) -> Any:
    obj = ctx.filter_query(query, model).filter(model.id == obj_id).first()
    if not obj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=detail)
    return obj


def ensure_staff(current_user: User = Depends(require_staff_access)) -> User:
    return current_user
