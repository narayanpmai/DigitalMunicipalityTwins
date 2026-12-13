"""Regression tests for P2 integrations: Sifarish document upload security, Cooperative edit/delete, and DB-backed Ward/Branch Feature Matrix settings."""
import json
import os
import uuid

from api.routers.auth import get_current_user
from core.database import SessionLocal
from main import app
from models.cooperative import Cooperative
from models.setting import SystemSetting
from models.user import UserRole
from tests.conftest import make_test_user


def test_sifarish_document_upload_magic_byte_and_extension_security(client):
    headers = {"X-Tenant-Id": "helambu"}

    # 1. Block SVG XSS attempt
    r_svg = client.post(
        "/api/v1/citizen-services/upload-document",
        headers=headers,
        files={"file": ("evil.svg", b"<svg onload=alert(1)></svg>", "image/svg+xml")},
    )
    assert r_svg.status_code == 400

    # 2. Block spoofed PDF extension with HTML content
    r_spoof = client.post(
        "/api/v1/citizen-services/upload-document",
        headers=headers,
        files={"file": ("spoof.pdf", b"<html><script>alert(1)</script></html>", "application/pdf")},
    )
    assert r_spoof.status_code == 400

    # 3. Allow genuine PNG and PDF magic bytes (even for unauthenticated citizen applicant)
    r_png = client.post(
        "/api/v1/citizen-services/upload-document",
        headers=headers,
        files={"file": ("citizenship.png", b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR", "image/png")},
    )
    assert r_png.status_code == 200
    url_png = r_png.json()["url"]
    assert url_png.startswith("/uploads/sifarish_docs/sifdoc-")

    r_pdf = client.post(
        "/api/v1/citizen-services/upload-document",
        headers=headers,
        files={"file": ("application.pdf", b"%PDF-1.7\n1 0 obj\n<<>>\nendobj\n", "application/pdf")},
    )
    assert r_pdf.status_code == 200
    url_pdf = r_pdf.json()["url"]
    assert url_pdf.startswith("/uploads/sifarish_docs/sifdoc-")

    # Cleanup uploaded test artifacts
    backend_root = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    for u in (url_png, url_pdf):
        p = os.path.join(backend_root, u.lstrip("/").replace("/", os.sep))
        if os.path.exists(p):
            os.remove(p)


def test_cooperative_update_and_delete_lifecycle_with_tenant_isolation(client):
    h_helambu = {"X-Tenant-Id": "helambu"}
    h_melamchi = {"X-Tenant-Id": "melamchi"}

    staff_h = make_test_user(UserRole.CAO, tenant_id="helambu", user_id="cao-p2-coop")
    app.dependency_overrides[get_current_user] = lambda: staff_h

    db = SessionLocal()
    coop_id = None
    try:
        r_create = client.post(
            "/api/v1/cooperatives",
            headers=h_helambu,
            json={
                "name": f"Helambu Agro Coop {uuid.uuid4().hex[:5]}",
                "coop_type": "कृषि",
                "ward_number": 2,
                "share_capital": 500000,
                "total_deposit": 1200000,
            },
        )
        assert r_create.status_code in (200, 201)
        coop_id = r_create.json()["id"]

        # Edit cooperative via PUT
        r_upd = client.put(
            f"/api/v1/cooperatives/{coop_id}",
            headers=h_helambu,
            json={"chairperson_name": "पासाङ तामाङ", "share_capital": 750000},
        )
        assert r_upd.status_code == 200
        assert r_upd.json()["chairperson_name"] == "पासाङ तामाङ"
        assert float(r_upd.json()["share_capital"]) == 750000.0

        # Cross-tenant delete must fail
        staff_m = make_test_user(UserRole.CAO, tenant_id="melamchi", user_id="cao-p2-mel")
        app.dependency_overrides[get_current_user] = lambda: staff_m
        assert client.delete(f"/api/v1/cooperatives/{coop_id}", headers=h_melamchi).status_code == 404

        # Same-tenant delete succeeds
        app.dependency_overrides[get_current_user] = lambda: staff_h
        assert client.delete(f"/api/v1/cooperatives/{coop_id}", headers=h_helambu).status_code == 200
        coop_id = None
    finally:
        if coop_id:
            db.query(Cooperative).filter(Cooperative.id == coop_id).delete()
            db.commit()
        db.close()


def test_ward_and_branch_feature_matrix_settings_persistence(client):
    h_helambu = {"X-Tenant-Id": "helambu"}
    admin_h = make_test_user(UserRole.ADMIN, tenant_id="helambu", user_id="admin-p2-mat")
    app.dependency_overrides[get_current_user] = lambda: admin_h

    db = SessionLocal()
    try:
        matrix_payload = {"f_sifarish": [1, 2, 3], "f_vital": [1, 2, 3, 4]}
        r_save = client.post(
            "/api/v1/settings",
            headers=h_helambu,
            json={
                "key": "ward_feature_matrix",
                "value": json.dumps(matrix_payload),
                "description": "Ward-level module feature access matrix",
            },
        )
        assert r_save.status_code == 200

        r_get = client.get("/api/v1/settings", headers=h_helambu)
        assert r_get.status_code == 200
        assert json.loads(r_get.json()["ward_feature_matrix"]) == matrix_payload

        # Does not leak into melamchi settings
        admin_m = make_test_user(UserRole.ADMIN, tenant_id="melamchi", user_id="admin-p2-mel")
        app.dependency_overrides[get_current_user] = lambda: admin_m
        r_mel = client.get("/api/v1/settings", headers={"X-Tenant-Id": "melamchi"})
        assert r_mel.status_code == 200
        assert r_mel.json().get("ward_feature_matrix") != json.dumps(matrix_payload)
    finally:
        db.query(SystemSetting).filter(
            SystemSetting.tenant_id == "helambu",
            SystemSetting.key == "ward_feature_matrix",
        ).delete()
        db.commit()
        db.close()
