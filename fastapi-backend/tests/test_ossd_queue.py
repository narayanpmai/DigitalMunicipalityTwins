import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from api.routers.citizen_services import router as citizen_services_router
from api.routers.ossd import router as ossd_router
from core.database import Base, get_db
from core.permissions import require_staff_access
from core.tenant import TenantContext, get_tenant_context
from models.citizen import Citizen  # noqa: F401
from models.citizen_services import CitizenService  # noqa: F401
from models.complaint import Complaint  # noqa: F401
from models.employee import Employee  # noqa: F401
from models.ossd import (  # noqa: F401
    OssdAnnualAssessment,
    OssdCommitteeMeeting,
    OssdDesk,
    OssdFeedback,
    OssdMaintenanceNotice,
    OssdOnboardingRequest,
    OssdStaffRoster,
    OssdToken,
    OssdTokenLog,
)
from models.user import User, UserRole


@pytest.fixture()
def ossd_client(tmp_path):
    db_file = tmp_path / "ossd_test.db"
    engine = create_engine(
        f"sqlite:///{db_file}",
        connect_args={"check_same_thread": False},
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(
        bind=engine,
        tables=[
            Citizen.__table__,
            CitizenService.__table__,
            Complaint.__table__,
            Employee.__table__,
            OssdDesk.__table__,
            OssdToken.__table__,
            OssdTokenLog.__table__,
            OssdFeedback.__table__,
            OssdAnnualAssessment.__table__,
            OssdStaffRoster.__table__,
            OssdCommitteeMeeting.__table__,
            OssdOnboardingRequest.__table__,
            OssdMaintenanceNotice.__table__,
        ],
    )

    test_app = FastAPI()
    test_app.include_router(ossd_router)
    test_app.include_router(citizen_services_router)

    def _override_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    def _override_tenant():
        return TenantContext(
            tenant_id="ossd_test_palika",
            tenant_subdomain="ossd_test_palika",
            aliases=["ossd_test_palika"],
        )

    def _override_staff():
        return User(
            id="ossd-staff-1",
            email="staff@ossd.test",
            role=UserRole.ADMIN,
            tenant_id="ossd_test_palika",
            is_active=True,
        )

    test_app.dependency_overrides[get_db] = _override_db
    test_app.dependency_overrides[get_tenant_context] = _override_tenant
    test_app.dependency_overrides[require_staff_access] = _override_staff

    with TestClient(test_app) as tc:
        yield tc


def test_ossd_five_desks_priority_queue_and_live_display(ossd_client: TestClient):
    # 1. Verify 5 statutory desks (अनुसूची-३) are auto-provisioned
    res_desks = ossd_client.get("/api/v1/ossd/desks?wardNumber=0")
    assert res_desks.status_code == 200
    desks = res_desks.json()
    assert len(desks) == 5
    assert [d["deskCode"] for d in desks] == [
        "help_desk",
        "darta_chalani",
        "subject_branch",
        "revenue_desk",
        "delivery_desk",
    ]

    # 2. Issue a normal token first, then a priority token (pregnant_lactating)
    res_normal = ossd_client.post(
        "/api/v1/ossd/tokens",
        json={
            "citizenName": "राम बहादुर",
            "serviceName": "नागरिकता सिफारिस",
            "priorityType": "normal",
            "wardNumber": 0,
        },
    )
    assert res_normal.status_code == 200
    tok_normal = res_normal.json()
    assert tok_normal["tokenNo"] == "T-001"
    assert tok_normal["isPriority"] is False

    res_priority = ossd_client.post(
        "/api/v1/ossd/tokens",
        json={
            "citizenName": "सीता देवी",
            "serviceName": "नागरिकता सिफारिस",
            "priorityType": "pregnant_lactating",
            "wardNumber": 0,
        },
    )
    assert res_priority.status_code == 200
    tok_priority = res_priority.json()
    assert tok_priority["tokenNo"] == "P-001"
    assert tok_priority["isPriority"] is True

    # 3. Call-Next at help_desk MUST prioritize the priority token first (दफा ५(४))
    res_call = ossd_client.post("/api/v1/ossd/desks/help_desk/call-next?wardNumber=0")
    assert res_call.status_code == 200
    called = res_call.json()
    assert called["id"] == tok_priority["id"]
    assert called["status"] == "called"

    # 4. Live TV display shows called token in nowServing & normal token in generalWaiting
    res_live = ossd_client.get("/api/v1/ossd/display/live?wardNumber=0")
    assert res_live.status_code == 200
    live = res_live.json()
    assert any(t["id"] == tok_priority["id"] for t in live["nowServing"])
    assert any(t["id"] == tok_normal["id"] for t in live["generalWaiting"])

    # 5. Transfer priority token through desks and complete
    res_transfer = ossd_client.post(
        f"/api/v1/ossd/tokens/{tok_priority['id']}/action",
        json={
            "action": "transfer",
            "targetDeskCode": "darta_chalani",
            "applicationNo": "OSSD-2083-0001",
            "remarks": "कागजात रुजु सम्पन्न",
        },
    )
    assert res_transfer.status_code == 200
    transferred = res_transfer.json()
    assert transferred["currentDeskCode"] == "darta_chalani"
    assert transferred["applicationNo"] == "OSSD-2083-0001"
    assert transferred["status"] == "waiting"

    # Public tracking by applicationNo
    res_track = ossd_client.get("/api/v1/ossd/tokens/track/OSSD-2083-0001")
    assert res_track.status_code == 200
    assert res_track.json()["id"] == tok_priority["id"]

    # Complete service and verify SLA calculation
    res_complete = ossd_client.post(
        f"/api/v1/ossd/tokens/{tok_priority['id']}/action",
        json={"action": "complete"},
    )
    assert res_complete.status_code == 200
    done = res_complete.json()
    assert done["status"] == "completed"
    assert done["totalServiceMinutes"] is not None
    assert done["isWithinSla"] is True

    # Stats endpoint
    res_stats = ossd_client.get("/api/v1/ossd/stats?wardNumber=0")
    assert res_stats.status_code == 200
    stats = res_stats.json()
    assert stats["completedCount"] == 1
    assert stats["priorityTokens"] == 1
    assert stats["totalTokens"] == 2


def test_ossd_graded_feedback_and_quarterly_report(ossd_client: TestClient):
    # 1. Submit QR very_satisfied feedback
    r1 = ossd_client.post(
        "/api/v1/ossd/feedback",
        json={
            "wardNumber": 0,
            "tokenNo": "P-001",
            "serviceName": "नागरिकता सिफारिस",
            "satisfactionLevel": "very_satisfied",
            "channel": "qr",
            "feedbackType": "feedback",
            "comment": "छिटो र सहज सेवा पाइयो",
            "fiscalYear": "२०८३/०८४",
            "quarter": "Q1",
        },
    )
    assert r1.status_code == 200
    fb1 = r1.json()
    assert fb1["ratingScore"] == 5
    assert fb1["channel"] == "qr"

    # 2. Submit physical feedback box grievance (anonymous)
    r2 = ossd_client.post(
        "/api/v1/ossd/feedback",
        json={
            "wardNumber": 0,
            "serviceName": "मालपोत",
            "satisfactionLevel": "dissatisfied",
            "channel": "feedback_box",
            "feedbackType": "grievance",
            "isAnonymous": True,
            "comment": "प्रतीक्षा समय अलि बढी भयो",
            "fiscalYear": "२०८३/०८४",
            "quarter": "Q1",
        },
    )
    assert r2.status_code == 200
    fb2 = r2.json()
    assert fb2["citizenName"] == "गोप्य (Anonymous)"
    assert fb2["ratingScore"] == 1

    # 3. Grievance officer addresses the grievance
    r_patch = ossd_client.patch(
        f"/api/v1/ossd/feedback/{fb2['id']}",
        json={"status": "addressed", "grievanceOfficerNotes": "अतिरिक्त कर्मचारी खटाइएको छ"},
    )
    assert r_patch.status_code == 200
    assert r_patch.json()["status"] == "addressed"

    # 4. Quarterly Executive Report (दफा ६(४) & अनुसूची-६(२))
    r_rep = ossd_client.get(
        "/api/v1/ossd/feedback/quarterly-report?fiscalYear=२०८३/०८४&quarter=Q1&wardNumber=0"
    )
    assert r_rep.status_code == 200
    rep = r_rep.json()
    assert rep["totalFeedbacks"] == 2
    assert rep["satisfactionRatePct"] == 50.0
    assert rep["avgRatingOutOf5"] == 3.0
    assert rep["byChannel"]["qr"]["count"] == 1
    assert rep["byChannel"]["feedback_box"]["count"] == 1
    assert rep["grievanceMetrics"]["totalGrievances"] == 1
    assert rep["grievanceMetrics"]["resolvedGrievances"] == 1
    assert rep["grievanceMetrics"]["resolutionRatePct"] == 100.0


def test_ossd_kpi_dashboard_and_ministry_20_point_report(ossd_client: TestClient):
    # 1. Update baseline assessment (pre-OSSD avg service time = 120 mins)
    r_upd = ossd_client.put(
        "/api/v1/ossd/annual-assessment",
        json={
            "fiscalYear": "२०८३/०८४",
            "wardNumber": 0,
            "preOssdAvgServiceMinutes": 120.0,
            "totalPalikaServicesCount": 50,
            "ossdCoveredServicesCount": 40,
        },
    )
    assert r_upd.status_code == 200
    assert r_upd.json()["preOssdAvgServiceMinutes"] == 120.0

    # 2. Fetch 8-domain KPI dashboard (अनुसूची-६)
    r_kpi = ossd_client.get("/api/v1/ossd/kpi-dashboard?fiscalYear=२०८३/०८४&wardNumber=0")
    assert r_kpi.status_code == 200
    kpi = r_kpi.json()
    assert len(kpi["domains"]) == 8
    assert kpi["domains"]["1_serviceAccessDelivery"]["preOssdAvgServiceMinutes"] == 120.0
    assert kpi["domains"]["1_serviceAccessDelivery"]["ossdCoveredServices"] == 40

    # 3. Fetch 20-point Ministry Progress Report (अनुसूची-७)
    r_prog = ossd_client.get("/api/v1/ossd/progress-report?fiscalYear=२०८३/०८४&wardNumber=0")
    assert r_prog.status_code == 200
    prog = r_prog.json()
    assert len(prog["sections"]) == 20
    assert prog["sections"][0]["title"] == "परिचय"
    assert prog["sections"][19]["title"] == "फोटो तथा अन्य प्रमाण"


def test_ossd_governance_roster_committee_onboarding_and_maintenance(ossd_client: TestClient):
    # 1. Staff shift/rotation roster (दफा १०(३))
    r_ros = ossd_client.post(
        "/api/v1/ossd/roster",
        json={
            "wardNumber": 0,
            "staffName": "हरि प्रसाद शर्मा",
            "designation": "नायब सुब्बा",
            "ossdRole": "ossd_coordinator",
            "deskCode": "help_desk",
            "shiftLabel": "आइतबार–बुधबार",
            "backupStaffName": "गीता थापा",
            "isTrained": True,
        },
    )
    assert r_ros.status_code == 200
    assert r_ros.json()["ossdRole"] == "ossd_coordinator"

    r_ros_list = ossd_client.get("/api/v1/ossd/roster?wardNumber=0")
    assert r_ros_list.status_code == 200
    assert len(r_ros_list.json()["items"]) == 1

    # 2. Coordination committee meeting with ward chair rotation (दफा १३)
    r_meet = ossd_client.post(
        "/api/v1/ossd/committee-meetings",
        json={
            "fiscalYear": "२०८३/०८४",
            "meetingDateBs": "२०८३-०४-१५",
            "rotatingWardChairWard": 1,
            "rotatingWardChairName": "वडा नं. १ अध्यक्ष",
            "decisions": "प्रतीक्षा कक्षमा अतिरिक्त टिभी जडान गर्ने",
            "improvementsIdentified": 3,
            "improvementsImplemented": 2,
        },
    )
    assert r_meet.status_code == 200
    assert r_meet.json()["meetingNo"] == 1

    r_meet_list = ossd_client.get("/api/v1/ossd/committee-meetings?fiscalYear=२०८३/०८४")
    assert r_meet_list.status_code == 200
    assert r_meet_list.json()["nextSuggestedWardRotation"] == 2

    # 3. Schedule-5 Onboarding Request Form (अनुसूची-५)
    r_onb = ossd_client.put(
        "/api/v1/ossd/onboarding-form",
        json={
            "localLevelName": "पाँचपोखरी थाङपाल गाउँपालिका",
            "district": "सिन्धुपाल्चोक",
            "province": "बागमती",
            "hasRegularInternet": True,
            "hasExecutiveDecision": True,
            "costSharingRequired": True,
            "localCostSharePct": 30.0,
        },
    )
    assert r_onb.status_code == 200
    assert r_onb.json()["localCostSharePct"] == 30.0

    # 4. Planned maintenance notice (दफा ९(२))
    r_m = ossd_client.post(
        "/api/v1/ossd/maintenance",
        json={
            "title": "सर्भर अपग्रेड सूचना",
            "message": "शुक्रबार दिउँसो ३ देखि ४ बजेसम्म प्रणाली अवरुद्ध हुनेछ।",
            "scheduledWindow": "शुक्रबार ३:००–४:००",
        },
    )
    assert r_m.status_code == 200
    mid = r_m.json()["id"]

    r_active = ossd_client.get("/api/v1/ossd/maintenance/active")
    assert r_active.status_code == 200
    assert len(r_active.json()) == 1

    r_deact = ossd_client.patch(f"/api/v1/ossd/maintenance/{mid}/deactivate")
    assert r_deact.status_code == 200
    assert r_deact.json()["isActive"] is False


def test_once_only_kyc_autofill_and_auto_sms_triggers(ossd_client: TestClient):
    # 1. Submit first application with citizenshipNo + phone + uploaded doc
    r_app = ossd_client.post(
        "/api/v1/citizen-services",
        json={
            "applicantName": "कविता गुरुङ",
            "applicantPhone": "9841223344",
            "wardNumber": 4,
            "serviceType": "relationship_certificate",
            "purpose": "नाता प्रमाणित",
            "formData": {"citizenshipNo": "24-01-76-09988", "toleVillage": "थाङपालकोट"},
            "documents": [{"name": "नागरिकता प्रतिलिपि", "url": "/uploads/sifarish_docs/cit-demo.pdf"}],
        },
    )
    assert r_app.status_code == 200
    created = r_app.json()
    # Auto-SMS triggered on submission (दफा ५(१०))
    assert created["smsNotification"]["status"] == "sent"

    # 2. Once-Only KYC lookup returns profile AND previously uploaded reusable document
    r_kyc = ossd_client.get("/api/v1/citizen-services/kyc-lookup?identifier=24-01-76-09988")
    assert r_kyc.status_code == 200
    kyc = r_kyc.json()
    assert kyc["found"] is True
    assert kyc["fullName"] == "कविता गुरुङ"
    assert kyc["phone"] == "9841223344"
    assert kyc["wardNumber"] == 4
    assert len(kyc["reusableDocuments"]) == 1

    # 3. Updating status to 'approved' automatically triggers SMS notification (दफा ५(१०))
    r_upd = ossd_client.put(
        f"/api/v1/citizen-services/{created['id']}",
        json={"status": "approved", "certificateNo": "CERT-2083-007"},
    )
    assert r_upd.status_code == 200
    updated = r_upd.json()
    assert updated["status"] == "approved"
    assert updated["smsNotification"]["status"] == "sent"


def test_returning_citizen_recognition_and_ossd_service_interconnection(ossd_client: TestClient):
    # 1. Citizen submits an online application first
    r_svc = ossd_client.post(
        "/api/v1/citizen-services",
        json={
            "applicantName": "गोपाल श्रेष्ठ",
            "applicantPhone": "9851112233",
            "wardNumber": 2,
            "serviceType": "citizenship_recommendation",
            "purpose": "नागरिकता सिफारिस",
            "formData": {"citizenshipNo": "24-02-70-05511"},
            "documents": [{"name": "जन्मदर्ता", "url": "/uploads/sifarish_docs/birth-demo.pdf"}],
        },
    )
    assert r_svc.status_code == 200
    app_no = r_svc.json()["applicationNo"]
    svc_id = r_svc.json()["id"]

    # 2. Citizen visits OSSD later — staff looks up by phone or citizenshipNo
    r_lookup = ossd_client.get("/api/v1/ossd/citizen-lookup?q=9851112233")
    assert r_lookup.status_code == 200
    info = r_lookup.json()
    assert info["found"] is True
    assert info["isReturningCitizen"] is True
    assert info["fullName"] == "गोपाल श्रेष्ठ"
    assert info["totalPreviousServices"] >= 1
    assert any(a["applicationNo"] == app_no for a in info["activeApplications"])
    assert len(info["reusableDocuments"]) == 1

    # 3. Staff issues priority OSSD token linked to that applicationNo
    r_tok = ossd_client.post(
        "/api/v1/ossd/tokens",
        json={
            "citizenName": info["fullName"],
            "citizenPhone": info["phone"],
            "citizenshipNo": info["citizenshipNo"],
            "serviceName": "नागरिकता सिफारिस",
            "applicationNo": app_no,
            "priorityType": "senior_citizen",
            "wardNumber": 0,
        },
    )
    assert r_tok.status_code == 200
    tok_id = r_tok.json()["id"]

    # 4. Transferring token to darta_chalani auto-syncs CitizenService -> 'processing'
    r_tr1 = ossd_client.post(
        f"/api/v1/ossd/tokens/{tok_id}/action",
        json={"action": "transfer", "targetDeskCode": "darta_chalani"},
    )
    assert r_tr1.status_code == 200
    assert r_tr1.json()["syncedCitizenServiceStatus"] == "processing"

    # 5. Transferring token to delivery_desk auto-syncs CitizenService -> 'approved'
    r_tr2 = ossd_client.post(
        f"/api/v1/ossd/tokens/{tok_id}/action",
        json={"action": "transfer", "targetDeskCode": "delivery_desk"},
    )
    assert r_tr2.status_code == 200
    assert r_tr2.json()["syncedCitizenServiceStatus"] == "approved"

    # 6. Completing OSSD token auto-syncs CitizenService -> 'delivered'
    r_done = ossd_client.post(
        f"/api/v1/ossd/tokens/{tok_id}/action",
        json={"action": "complete"},
    )
    assert r_done.status_code == 200
    assert r_done.json()["syncedCitizenServiceStatus"] == "delivered"

    # Verify CitizenService record is actually 'delivered'
    r_check = ossd_client.get(f"/api/v1/citizen-services/{svc_id}")
    assert r_check.status_code == 200
    assert r_check.json()["status"] == "delivered"

    # 7. Next time citizen visits, lookup auto-suggests their 'senior_citizen' priority!
    r_lookup2 = ossd_client.get("/api/v1/ossd/citizen-lookup?q=24-02-70-05511")
    assert r_lookup2.status_code == 200
    assert r_lookup2.json()["suggestedPriorityType"] == "senior_citizen"
