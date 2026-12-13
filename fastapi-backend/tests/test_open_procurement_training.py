"""Tests for Public/Admin Open e-Procurement, Consultancy Roster & Open Citizen Training Portal."""
from datetime import datetime, timedelta
import uuid

from api.routers.auth import get_current_user
from core.database import SessionLocal
from main import app
from models.open_procurement_training import (
    ProcurementNotice,
    TrainingApplication,
    TrainingCertificate,
    TrainingProgram,
    VendorRoster,
    VendorSubmission,
)
from models.procurement import Procurement
from models.user import UserRole
from tests.conftest import make_test_user


def test_open_portal_rbac_tenant_isolation_and_strict_upload_security(client):
    # Admin routes must enforce 401/403
    assert client.get("/api/v1/open-procurement/rosters", headers={"X-Tenant-Id": "helambu"}).status_code == 401
    assert client.get("/api/v1/open-training/programs", headers={"X-Tenant-Id": "helambu"}).status_code == 401

    citizen = make_test_user(UserRole.PUBLIC_CITIZEN, tenant_id="helambu", user_id="pub-op-1")
    app.dependency_overrides[get_current_user] = lambda: citizen
    assert client.get("/api/v1/open-procurement/rosters", headers={"X-Tenant-Id": "helambu"}).status_code == 403
    assert client.get("/api/v1/open-training/programs", headers={"X-Tenant-Id": "helambu"}).status_code == 403

    # Public overview works without admin auth
    assert client.get("/api/v1/open-procurement/public-overview", headers={"X-Tenant-Id": "helambu"}).status_code == 200
    assert client.get("/api/v1/open-training/public-programs", headers={"X-Tenant-Id": "helambu"}).status_code == 200

    # Strict file upload blocks SVG & disguised fake PDF
    svg_resp = client.post(
        "/api/v1/open-procurement/upload-doc",
        headers={"X-Tenant-Id": "helambu"},
        files={"file": ("xss.svg", b"<svg onload=alert(1)>", "image/svg+xml")},
    )
    assert svg_resp.status_code == 400

    fake_pdf = client.post(
        "/api/v1/open-procurement/upload-doc",
        headers={"X-Tenant-Id": "helambu"},
        files={"file": ("evil.pdf", b"<html>not-a-pdf</html>", "application/pdf")},
    )
    assert fake_pdf.status_code == 400

    good_pdf = client.post(
        "/api/v1/open-procurement/upload-doc",
        headers={"X-Tenant-Id": "helambu"},
        files={"file": ("clear.pdf", b"%PDF-1.4\n%valid-stub\n", "application/pdf")},
    )
    assert good_pdf.status_code == 200
    assert good_pdf.json()["url"].startswith("/uploads/portal_docs/")


def test_open_procurement_deadline_lock_sealed_comparative_ranking_and_award(client):
    tenant = "helambu"
    admin = make_test_user(UserRole.CAO, tenant_id=tenant, user_id="cao-op-1")
    tag = uuid.uuid4().hex[:6].upper()
    db = SessionLocal()
    created_notice_ids = []
    created_proc_ids = []
    try:
        app.dependency_overrides[get_current_user] = lambda: admin

        # 1. Approve a public vendor roster registration
        vr = client.post(
            "/api/v1/open-procurement/vendor-roster",
            headers={"X-Tenant-Id": tenant},
            json={"firmName": f"Everest Builders {tag}", "panVatNo": f"PAN-{tag}", "vendorType": "contractor"},
        )
        assert vr.status_code == 201
        vr_id = vr.json()["id"]
        assert vr.json()["approvalStatus"] == "pending"
        dec = client.post(
            f"/api/v1/open-procurement/rosters/{vr_id}/decision",
            headers={"X-Tenant-Id": tenant},
            json={"decision": "approved"},
        )
        assert dec.status_code == 200
        assert dec.json()["approvalStatus"] == "approved"

        # 2. Expired deadline notice blocks public submission
        past_dt = (datetime.utcnow() - timedelta(days=1)).isoformat()
        n_exp = client.post(
            "/api/v1/open-procurement/notices",
            headers={"X-Tenant-Id": tenant},
            json={"title": f"Expired Notice {tag}", "noticeType": "goods", "estimatedAmountNpr": 300000, "deadlineAt": past_dt},
        )
        assert n_exp.status_code == 201
        created_notice_ids.append(n_exp.json()["id"])
        assert n_exp.json()["isAcceptingSubmissions"] is False
        assert (
            client.post(
                f"/api/v1/open-procurement/notices/{n_exp.json()['id']}/submit",
                headers={"X-Tenant-Id": tenant},
                json={"vendorName": "Late Bidder", "panVatNo": f"LATE-{tag}", "quotedAmountNpr": 250000},
            ).status_code
            == 400
        )

        # 3. Open consulting notice (synced to Procurement module) accepts 2 sealed bids, evaluates & awards
        future_dt = (datetime.utcnow() + timedelta(days=5)).isoformat()
        n_open = client.post(
            "/api/v1/open-procurement/notices",
            headers={"X-Tenant-Id": tenant},
            json={
                "title": f"IT Audit Consulting {tag}",
                "noticeType": "consulting",
                "estimatedAmountNpr": 800000,
                "deadlineAt": future_dt,
                "syncToProcurement": True,
            },
        )
        assert n_open.status_code == 201
        nid = n_open.json()["id"]
        created_notice_ids.append(nid)
        if n_open.json().get("linkedProcurementId"):
            created_proc_ids.append(uuid.UUID(n_open.json()["linkedProcurementId"]))

        # Verify tenant isolation against panchpokhari
        p_pub = client.get("/api/v1/open-procurement/public-overview", headers={"X-Tenant-Id": "panchpokhari"})
        assert not any(it["id"] == nid for it in p_pub.json()["notices"])

        sub1 = client.post(
            f"/api/v1/open-procurement/notices/{nid}/submit",
            headers={"X-Tenant-Id": tenant},
            json={"vendorName": f"Firm A {tag}", "panVatNo": f"PANA-{tag}", "quotedAmountNpr": 750000},
        )
        sub2 = client.post(
            f"/api/v1/open-procurement/notices/{nid}/submit",
            headers={"X-Tenant-Id": tenant},
            json={"vendorName": f"Firm B {tag}", "panVatNo": f"PANB-{tag}", "quotedAmountNpr": 690000},
        )
        assert sub1.status_code == 201 and sub2.status_code == 201

        # Quoted amounts remain hidden while sealed
        sealed_list = client.get(f"/api/v1/open-procurement/notices/{nid}/submissions", headers={"X-Tenant-Id": tenant}).json()["items"]
        assert all(s["quotedAmountNpr"] is None for s in sealed_list)

        # Unseal, score, rank, and award Firm B
        assert client.post(f"/api/v1/open-procurement/notices/{nid}/open-sealed", headers={"X-Tenant-Id": tenant}).status_code == 200
        s1_id = next(s["id"] for s in sealed_list if s["submissionCode"] == sub1.json()["submissionCode"])
        s2_id = next(s["id"] for s in sealed_list if s["submissionCode"] == sub2.json()["submissionCode"])

        ev = client.post(
            f"/api/v1/open-procurement/notices/{nid}/evaluate",
            headers={"X-Tenant-Id": tenant},
            json={
                "evaluations": [
                    {"submissionId": s1_id, "technicalScore": 65, "financialScore": 20},
                    {"submissionId": s2_id, "technicalScore": 72, "financialScore": 24},
                ]
            },
        )
        assert ev.status_code == 200
        assert ev.json()["ranked"][0]["id"] == s2_id
        assert ev.json()["ranked"][0]["evaluationRank"] == 1

        aw = client.post(
            f"/api/v1/open-procurement/notices/{nid}/award",
            headers={"X-Tenant-Id": tenant},
            json={"submissionId": s2_id},
        )
        assert aw.status_code == 200
        assert aw.json()["notice"]["status"] == "awarded"
        assert aw.json()["winner"]["selectionResult"] == "selected"
    finally:
        for pid in created_proc_ids:
            db.query(Procurement).filter(Procurement.id == pid).delete(synchronize_session=False)
        for nid in created_notice_ids:
            db.query(VendorSubmission).filter(VendorSubmission.notice_id == nid).delete(synchronize_session=False)
            db.query(ProcurementNotice).filter(ProcurementNotice.id == nid).delete(synchronize_session=False)
        db.query(VendorRoster).filter(VendorRoster.tenant_id == tenant, VendorRoster.pan_vat_no == f"PAN-{tag}").delete(synchronize_session=False)
        db.commit()
        db.close()


def test_open_training_duplicate_guard_selection_and_qr_certificate(client):
    tenant = "helambu"
    admin = make_test_user(UserRole.CAO, tenant_id=tenant, user_id="cao-tr-1")
    tag = uuid.uuid4().hex[:6].upper()
    db = SessionLocal()
    prog_id = None
    try:
        app.dependency_overrides[get_current_user] = lambda: admin
        pr = client.post(
            "/api/v1/open-training/programs",
            headers={"X-Tenant-Id": tenant},
            json={
                "title": f"Solar Technician Training {tag}",
                "sectorTheme": "सीप विकास र स्वरोजगार",
                "trainerOrInstitute": "CTEVT Partner",
                "quotaSeats": 25,
                "venue": "Training Hall",
                "applicationDeadlineAt": (datetime.utcnow() + timedelta(days=5)).isoformat(),
            },
        )
        assert pr.status_code == 201
        prog_id = pr.json()["id"]

        # Public citizen applies (Nepali digits normalized against ASCII duplicates)
        ap1 = client.post(
            f"/api/v1/open-training/programs/{prog_id}/apply",
            headers={"X-Tenant-Id": tenant},
            json={"applicantName": "Sita Tamang", "citizenshipNo": f"२४-०१-{tag}", "wardNo": 3, "phone": "9841000001"},
        )
        assert ap1.status_code == 201
        reg_code = ap1.json()["registrationCode"]

        ap_dup = client.post(
            f"/api/v1/open-training/programs/{prog_id}/apply",
            headers={"X-Tenant-Id": tenant},
            json={"applicantName": "Sita Tamang", "citizenshipNo": f"24-01-{tag}", "wardNo": 3, "phone": "9841000001"},
        )
        assert ap_dup.status_code == 409

        apps = client.get(f"/api/v1/open-training/programs/{prog_id}/applications", headers={"X-Tenant-Id": tenant}).json()["items"]
        aid = apps[0]["id"]

        # Issuing before 'selected' must be rejected (400)
        assert client.post(f"/api/v1/open-training/programs/{prog_id}/issue-certificate/{aid}", headers={"X-Tenant-Id": tenant}, json={}).status_code == 400

        # Select & set attendance 92% -> issue certificate -> verify QR publicly
        client.post(
            f"/api/v1/open-training/applications/{aid}/status",
            headers={"X-Tenant-Id": tenant},
            json={"selectionStatus": "selected", "attendancePercent": 92},
        )
        cert_resp = client.post(
            f"/api/v1/open-training/programs/{prog_id}/issue-certificate/{aid}",
            headers={"X-Tenant-Id": tenant},
            json={"issuedDateBs": "२०८३/०९/१५"},
        )
        assert cert_resp.status_code == 201
        qr_token = cert_resp.json()["certificate"]["qrToken"]

        ver = client.get(f"/api/v1/open-training/verify-certificate/{qr_token}", headers={"X-Tenant-Id": tenant})
        assert ver.status_code == 200
        assert ver.json()["valid"] is True
        assert ver.json()["certificate"]["participantName"] == "Sita Tamang"
        # Track also links issued certificate QR token
        tr = client.get(f"/api/v1/open-training/track?code={reg_code}", headers={"X-Tenant-Id": tenant})
        assert tr.status_code == 200
        assert tr.json()["certificateQrToken"] == qr_token
    finally:
        if prog_id:
            db.query(TrainingCertificate).filter(TrainingCertificate.program_id == prog_id).delete(synchronize_session=False)
            db.query(TrainingApplication).filter(TrainingApplication.program_id == prog_id).delete(synchronize_session=False)
            db.query(TrainingProgram).filter(TrainingProgram.id == prog_id).delete(synchronize_session=False)
        db.commit()
        db.close()
