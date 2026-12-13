"""Tests for Municipality Public Notices, News, Press Releases & Activities CMS."""
from datetime import datetime, timedelta
import uuid

from api.routers.auth import get_current_user
from core.database import SessionLocal
from main import app
from models.public_notice import PublicNoticeNews
from models.user import UserRole
from tests.conftest import make_test_user


def test_public_notices_rbac_and_strict_upload_security(client):
    assert client.get("/api/v1/public-notices", headers={"X-Tenant-Id": "helambu"}).status_code == 401
    assert client.post("/api/v1/public-notices", headers={"X-Tenant-Id": "helambu"}, json={"title": "Test"}).status_code == 401

    citizen = make_test_user(UserRole.PUBLIC_CITIZEN, tenant_id="helambu", user_id="pub-pn-1")
    app.dependency_overrides[get_current_user] = lambda: citizen
    assert client.get("/api/v1/public-notices", headers={"X-Tenant-Id": "helambu"}).status_code == 403

    staff = make_test_user(UserRole.DATA_ENTRY, tenant_id="helambu", user_id="staff-pn-1")
    app.dependency_overrides[get_current_user] = lambda: staff
    assert (
        client.post(
            "/api/v1/public-notices/upload",
            headers={"X-Tenant-Id": "helambu"},
            files={"file": ("bad.svg", b"<svg></svg>", "image/svg+xml")},
        ).status_code
        == 400
    )
    ok_png = client.post(
        "/api/v1/public-notices/upload",
        headers={"X-Tenant-Id": "helambu"},
        files={"file": ("photo.png", b"\x89PNG\r\n\x1a\n\x00\x00\x00", "image/png")},
    )
    assert ok_png.status_code == 200
    assert ok_png.json()["url"].startswith("/uploads/portal_docs/")


def test_public_notices_lifecycle_tenant_isolation_and_expiry_filter(client):
    tenant = "helambu"
    admin = make_test_user(UserRole.CAO, tenant_id=tenant, user_id="cao-pn-1")
    app.dependency_overrides[get_current_user] = lambda: admin

    tag = uuid.uuid4().hex[:6].upper()
    db = SessionLocal()
    created_ids = []
    try:
        # 1. Draft item stays hidden from public
        r_draft = client.post(
            "/api/v1/public-notices",
            headers={"X-Tenant-Id": tenant},
            json={"title": f"Draft Notice {tag}", "category": "notice", "publishStatus": "draft"},
        )
        assert r_draft.status_code == 201
        created_ids.append(r_draft.json()["id"])
        assert client.get(f"/api/v1/public-notices/public/{r_draft.json()['id']}", headers={"X-Tenant-Id": tenant}).status_code == 404

        # 2. Expired item stays hidden from public
        r_exp = client.post(
            "/api/v1/public-notices",
            headers={"X-Tenant-Id": tenant},
            json={
                "title": f"Expired News {tag}",
                "category": "news",
                "publishStatus": "published",
                "expiryDateAd": (datetime.utcnow() - timedelta(hours=2)).isoformat(),
            },
        )
        assert r_exp.status_code == 201
        created_ids.append(r_exp.json()["id"])

        # 3. Published activity with gallery & ticker toggle is visible in helambu ONLY
        r_pub = client.post(
            "/api/v1/public-notices",
            headers={"X-Tenant-Id": tenant},
            json={
                "title": f"Health Camp Activity {tag}",
                "category": "activity",
                "summary": "वडा नं. ३ मा निशुल्क स्वास्थ्य शिविर सम्पन्न",
                "wardNo": 3,
                "isBreakingTicker": True,
                "publishStatus": "published",
                "galleryImages": ["/uploads/portal_docs/sample1.png"],
            },
        )
        assert r_pub.status_code == 201
        pub_id = r_pub.json()["id"]
        created_ids.append(pub_id)

        pub_list = client.get("/api/v1/public-notices/public", headers={"X-Tenant-Id": tenant}).json()["items"]
        pub_ids = {it["id"] for it in pub_list}
        assert pub_id in pub_ids
        assert r_draft.json()["id"] not in pub_ids
        assert r_exp.json()["id"] not in pub_ids

        # Tenant isolation check against panchpokhari
        other_list = client.get("/api/v1/public-notices/public", headers={"X-Tenant-Id": "panchpokhari"}).json()["items"]
        assert not any(it["id"] == pub_id for it in other_list)

        # Detail increments viewCount
        d1 = client.get(f"/api/v1/public-notices/public/{pub_id}", headers={"X-Tenant-Id": tenant})
        assert d1.status_code == 200
        assert d1.json()["item"]["viewCount"] == 1
    finally:
        for nid in created_ids:
            db.query(PublicNoticeNews).filter(PublicNoticeNews.id == nid).delete(synchronize_session=False)
        db.commit()
        db.close()
