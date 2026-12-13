"""Health / HIMS router package.

The original monolithic ``api/routers/health.py`` has been split into cohesive
modules while preserving every existing ``/api/v1/health/*`` path.
"""
from fastapi import APIRouter

from . import (
    clinical_ehr,
    dhis2,
    facilities,
    hims_config,
    insurance_hib,
    pharmacy_inventory,
)

router = APIRouter()
for _module in (
    facilities,
    clinical_ehr,
    pharmacy_inventory,
    insurance_hib,
    dhis2,
    hims_config,
):
    router.include_router(_module.router)

__all__ = ["router"]
