"""Tests for Multi-Tenant Fiscal Year Single Source of Truth (SSOT)."""
import os
import sys
import uuid

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from core.database import SessionLocal
from core.fiscal_year import (
    get_tenant_active_fiscal_year,
    normalize_nepali_fy,
    set_tenant_active_fiscal_year,
)
from core.tenant import TenantContext
from main import app
from models.fiscal_year import FiscalYear
from models.setting import SystemSetting


client = TestClient(app)


def test_normalize_nepali_fy_formats():
    assert normalize_nepali_fy("2083/084") == "२०८३/०८४"
    assert normalize_nepali_fy("२०८३/८४") == "२०८३/०८४"
    assert normalize_nepali_fy("2082-83") == "२०८२/०८३"
    assert normalize_nepali_fy("  २०८१/०८२ ") == "२०८१/०८२"


def test_fiscal_year_ssot_per_tenant_and_across_routers():
    from api.routers.action_plan import _active_fy as ap_active_fy
    from api.routers.employee_evaluation import _active_fy as emp_active_fy
    from api.routers.gon_sync import _active_fy as gon_active_fy
    from api.routers.open_procurement import _active_fy as proc_active_fy
    from api.routers.open_training import _active_fy as trn_active_fy
    from core.budget_cascade import resolve_active_fy as cascade_active_fy

    db = SessionLocal()
    test_tid_a = f"testfy_a_{uuid.uuid4().hex[:6]}"
    test_tid_b = f"testfy_b_{uuid.uuid4().hex[:6]}"
    try:
        ctx_a = TenantContext(
            tenant_id=test_tid_a,
            tenant_subdomain=test_tid_a,
            is_all=False,
        )
        ctx_b = TenantContext(
            tenant_id=test_tid_b,
            tenant_subdomain=test_tid_b,
            is_all=False,
        )

        # Tenant A sets active FY using ASCII/short form -> normalized & isolated
        set_tenant_active_fiscal_year(db, ctx_a, "2082/83", commit=True)
        # Tenant B sets active FY to २०८१/०८२
        set_tenant_active_fiscal_year(db, ctx_b, "२०८१/०८२", commit=True)

        assert get_tenant_active_fiscal_year(db, ctx_a) == "२०८२/०८३"
        assert get_tenant_active_fiscal_year(db, ctx_b) == "२०८१/०८२"

        # Every router helper must return the exact tenant-specific active FY
        for fn in (
            ap_active_fy,
            emp_active_fy,
            gon_active_fy,
            proc_active_fy,
            trn_active_fy,
            cascade_active_fy,
        ):
            assert fn(db, ctx_a) == "२०८२/०८३", f"{fn.__module__} diverged for Tenant A"
            assert fn(db, ctx_b) == "२०८१/०८२", f"{fn.__module__} diverged for Tenant B"
    finally:
        db.query(SystemSetting).filter(SystemSetting.tenant_id.in_([test_tid_a, test_tid_b])).delete(
            synchronize_session=False
        )
        db.query(FiscalYear).filter(FiscalYear.tenant_id.in_([test_tid_a, test_tid_b])).delete(
            synchronize_session=False
        )
        db.commit()
        db.close()


def test_fiscal_years_api_consistency_for_panchpokhari():
    res_list = client.get("/api/v1/fiscal-years", headers={"X-Tenant-Id": "panchpokhari"})
    assert res_list.status_code == 200
    items = res_list.json()
    assert isinstance(items, list) and len(items) >= 4

    current_items = [x for x in items if x.get("isCurrent")]
    assert len(current_items) == 1
    active_np = current_items[0]["yearNp"]
    assert active_np == "२०८३/०८४"
    # Ensure no ASCII duplicate '2083/084' leaks in the list
    assert all(x.get("yearNp") != "2083/084" for x in items)

    res_curr = client.get("/api/v1/fiscal-years/current", headers={"X-Tenant-Id": "panchpokhari"})
    assert res_curr.status_code == 200
    assert res_curr.json()["yearNp"] == active_np

    res_settings = client.get("/api/v1/settings/public", headers={"X-Tenant-Id": "panchpokhari"})
    assert res_settings.status_code == 200
    assert res_settings.json().get("active_fiscal_year") == active_np
