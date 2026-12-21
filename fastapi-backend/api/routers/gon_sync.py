"""Unified Government of Nepal (GoN) Data Sync Hub Router (SuTRA, Rajaswa SuTRA, PAMS, IEMIS, DHIS2, BIPAD, VERSPIS, COPOMIS)."""
from datetime import datetime
import ipaddress
import socket
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlparse
import urllib.request
import urllib.error
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.orm import Session

from api.routers.backup import get_backup_files
from core.database import get_db
from core.fiscal_year import get_tenant_active_fiscal_year
from core.permissions import require_admin_access, require_staff_access
from core.tenant import TenantContext, get_tenant_context
from models.asset import PublicAsset
from models.budget import Budget, BudgetSource
from models.business import Business
from models.cooperative import Cooperative
from models.darta_chalani import Chalani, Darta
from models.digital_twin_assets import UnifiedAsset
from models.disaster_risk import DisasterIncident
from models.ebps import EBPSApplication
from models.education import School, Student, Teacher
from models.e_service import IssuedCertificate, ServiceApplication
from models.fiscal_year import FiscalYear
from models.gon_sync import GonConnectorConfig, GonSyncLog
from models.health import HealthDhis2Report, HealthFacility, PatientRecord
from models.judicial import JudicialCase
from models.project import Project
from models.report import ProgressIndicatorRecord
from models.revenue import Revenue
from models.social_security import SocialSecurityBeneficiary
from models.vet_hospital import VetOpdVisit, VetOwnerAnimal
from models.vital_registration import VitalEvent
from models.ward import Ward
from models.vital_registration import VitalEvent

router = APIRouter(
    prefix="/api/v1/gon-sync",
    tags=["GoN Data Sync Hub (SuTRA, PAMS, IEMIS, DHIS2, राजस्व SuTRA)"],
)

# Canonical Catalog of Nepal Federal/Provincial Government Integration Portals
GON_SYSTEM_CATALOG: List[Dict[str, Any]] = [
    {
        "systemCode": "sutra",
        "systemNameNp": "सूत्र (SuTRA) — बजेट तथा लेखा प्रणाली",
        "systemNameEn": "SuTRA (Sub-national Treasury Regulatory Application)",
        "ministryNp": "महालेखा नियन्त्रक कार्यालय (FCGO / अर्थ मन्त्रालय)",
        "targetModule": "बजेट र वित्तीय (Budget)",
        "supportsExcelImport": True,
        "supportsApiSync": True,
        "defaultApiUrl": "https://sutra.fcgo.gov.np/api",
        "columns": [
            {"key": "subHeadNo", "label": "बजेट उपशीर्षक / क्रियाकलाप कोड*", "aliases": ["subhead", "code", "क्र.सं", "उपशीर्षक", "activity_code", "budget_head"]},
            {"key": "title", "label": "कार्यक्रम / बजेट शीर्षकको नाम*", "aliases": ["title", "program", "कार्यक्रम", "शीर्षक", "विवरण", "name"]},
            {"key": "expenseType", "label": "खर्च प्रकार (चालु/पूँजीगत)", "aliases": ["expensetype", "खर्च प्रकार", "प्रकार", "type"]},
            {"key": "sector", "label": "विषयगत क्षेत्र", "aliases": ["sector", "क्षेत्र", "lgoa"]},
            {"key": "sourceOfFund", "label": "स्रोत (आन्तरिक/समानीकरण/सशर्त)", "aliases": ["source", "स्रोत", "funding"]},
            {"key": "wardNumber", "label": "वडा नं.", "aliases": ["ward", "वडा"]},
            {"key": "allocatedAmount", "label": "विनियोजित बजेट (रु.)*", "aliases": ["allocated", "विनियोजित", "बजेट", "budget", "appropriation"]},
            {"key": "spentAmount", "label": "यथार्थ खर्च (रु.)", "aliases": ["spent", "expenditure", "खर्च", "व्यय"]},
        ],
        "sampleRow": {
            "subHeadNo": "31151-1",
            "title": "वडा पहुँच सडक स्तरोन्नति कार्यक्रम",
            "expenseType": "capital",
            "sector": "पूर्वाधार",
            "sourceOfFund": "समानीकरण अनुदान",
            "wardNumber": 1,
            "allocatedAmount": 2500000,
            "spentAmount": 1850000,
        },
    },
    {
        "systemCode": "rajaswa_sutra",
        "systemNameNp": "राजस्व सूत्र (Rajaswa SuTRA) — कर तथा आय व्यवस्थापन",
        "systemNameEn": "Rajaswa SuTRA Revenue Portal",
        "ministryNp": "महालेखा नियन्त्रक कार्यालय / आन्तरिक राजस्व",
        "targetModule": "कर तथा राजस्व (e-Tax)",
        "supportsExcelImport": True,
        "supportsApiSync": True,
        "defaultApiUrl": "https://rajaswa.fcgo.gov.np/api",
        "columns": [
            {"key": "receiptNo", "label": "रसिद नं. (Receipt No.)*", "aliases": ["receipt", "रसिद", "voucher", "bill"]},
            {"key": "revenueHead", "label": "राजस्व शीर्षक कोड / नाम*", "aliases": ["revenuehead", "राजस्व शीर्षक", "शीर्षक", "head"]},
            {"key": "type", "label": "कर प्रकार (सम्पत्ति/व्यवसाय/सिफारिस)", "aliases": ["type", "प्रकार", "tax_type"]},
            {"key": "payerName", "label": "करदाताको नाम*", "aliases": ["payer", "करदाता", "नाम", "name"]},
            {"key": "wardNumber", "label": "वडा नं.", "aliases": ["ward", "वडा"]},
            {"key": "baseAmount", "label": "मूल कर रकम (रु.)", "aliases": ["base", "मूल", "principal"]},
            {"key": "fineAmount", "label": "जरिवाना (रु.)", "aliases": ["fine", "जरिवाना", "penalty"]},
            {"key": "amount", "label": "कुल असुली रकम (रु.)*", "aliases": ["amount", "रकम", "जम्मा", "total"]},
            {"key": "paymentMethod", "label": "भुक्तानी माध्यम", "aliases": ["method", "माध्यम", "gateway"]},
        ],
        "sampleRow": {
            "receiptNo": "RS-2081-0001",
            "revenueHead": "11313 - एकीकृत सम्पत्ति कर",
            "type": "property_tax",
            "payerName": "नमुना करदाता",
            "wardNumber": 1,
            "baseAmount": 1500,
            "fineAmount": 0,
            "amount": 1500,
            "paymentMethod": "ConnectIPS",
        },
    },
    {
        "systemCode": "pams",
        "systemNameNp": "पाम्स (PAMS) — सार्वजनिक सम्पत्ति व्यवस्थापन",
        "systemNameEn": "PAMS (Public Asset Management System)",
        "ministryNp": "महालेखा नियन्त्रक कार्यालय (मलेप फारम ४०७–४१८)",
        "targetModule": "जिन्सी तथा सम्पत्ति (Assets / PAMS)",
        "supportsExcelImport": True,
        "supportsApiSync": True,
        "defaultApiUrl": "https://pams.fcgo.gov.np/api",
        "columns": [
            {"key": "assetCode", "label": "सम्पत्ति संकेत नं. (Asset Code)*", "aliases": ["assetcode", "संकेत", "code", "जिन्सी नं"]},
            {"key": "assetName", "label": "सम्पत्ति / जिन्सीको नाम*", "aliases": ["assetname", "सम्पत्ति", "सामान", "नाम", "name"]},
            {"key": "category", "label": "वर्ग (जग्गा/भवन/सवारी/उपकरण)", "aliases": ["category", "वर्ग"]},
            {"key": "malepaForm", "label": "मलेप फारम नं.", "aliases": ["malepa", "मलेप", "form"]},
            {"key": "condition", "label": "हालको अवस्था (good/fair/needs_repair)", "aliases": ["condition", "अवस्था", "status"]},
            {"key": "wardNumber", "label": "वडा नं.", "aliases": ["ward", "वडा"]},
            {"key": "department", "label": "शाखा / कार्यालय", "aliases": ["department", "शाखा"]},
            {"key": "purchaseDateBs", "label": "खरिद मिति (वि.सं.)", "aliases": ["purchasedate", "खरिद मिति", "date"]},
            {"key": "purchaseCost", "label": "खरिद / मूल्याङ्कन मूल्य (रु.)", "aliases": ["cost", "मूल्य", "price", "value"]},
            {"key": "depreciationRatePercent", "label": "ह्रासकट्टी दर %", "aliases": ["depreciation", "ह्रास"]},
        ],
        "sampleRow": {
            "assetCode": "PAMS-EQP-001",
            "assetName": "डिजिटल सर्भे GPS उपकरण",
            "category": "उपकरण",
            "malepaForm": "मलेप फारम नं ४०७",
            "condition": "good",
            "wardNumber": 0,
            "department": "पूर्वाधार तथा GIS शाखा",
            "purchaseDateBs": "२०८१-०४-१५",
            "purchaseCost": 185000,
            "depreciationRatePercent": 20,
        },
    },
    {
        "systemCode": "iemis",
        "systemNameNp": "IEMIS — एकीकृत शैक्षिक व्यवस्थापन सूचना प्रणाली",
        "systemNameEn": "IEMIS (Integrated Educational Management Information System)",
        "ministryNp": "शिक्षा तथा मानव स्रोत विकास केन्द्र (CEHRD)",
        "targetModule": "शिक्षा (IEMIS / Schools)",
        "supportsExcelImport": True,
        "supportsApiSync": True,
        "defaultApiUrl": "https://iemis.cehrd.gov.np/api",
        "columns": [
            {"key": "emisCode", "label": "EMIS विद्यालय कोड*", "aliases": ["emis", "schoolcode", "कोड", "code"]},
            {"key": "name", "label": "विद्यालयको नाम*", "aliases": ["name", "विद्यालय", "school"]},
            {"key": "type", "label": "प्रकार (सामुदायिक/संस्थागत)", "aliases": ["type", "प्रकार"]},
            {"key": "level", "label": "तह (आधारभूत/माध्यमिक)", "aliases": ["level", "तह"]},
            {"key": "wardNumber", "label": "वडा नं.*", "aliases": ["ward", "वडा"]},
            {"key": "totalStudents", "label": "कुल विद्यार्थी संख्या", "aliases": ["students", "विद्यार्थी"]},
            {"key": "maleStudents", "label": "छात्र संख्या", "aliases": ["male", "छात्र", "boys"]},
            {"key": "femaleStudents", "label": "छात्रा संख्या", "aliases": ["female", "छात्रा", "girls"]},
            {"key": "totalTeachers", "label": "कुल शिक्षक संख्या", "aliases": ["teachers", "शिक्षक"]},
        ],
        "sampleRow": {
            "emisCode": "230150001",
            "name": "श्री नमुना माध्यमिक विद्यालय",
            "type": "सामुदायिक",
            "level": "माध्यमिक (१–१२)",
            "wardNumber": 1,
            "totalStudents": 420,
            "maleStudents": 205,
            "femaleStudents": 215,
            "totalTeachers": 18,
        },
    },
    {
        "systemCode": "iemis_students",
        "systemNameNp": "IEMIS — विद्यार्थी लगत (Flash Student Roster)",
        "systemNameEn": "IEMIS Student Enrollment Bulk Sync",
        "ministryNp": "शिक्षा तथा मानव स्रोत विकास केन्द्र (CEHRD)",
        "targetModule": "शिक्षा → विद्यार्थी (Students)",
        "supportsExcelImport": True,
        "supportsApiSync": False,
        "defaultApiUrl": "https://iemis.cehrd.gov.np/api/students",
        "columns": [
            {"key": "admissionNo", "label": "भर्ना नं. / EMIS Student ID*", "aliases": ["admission", "studentid", "भर्ना"]},
            {"key": "fullName", "label": "विद्यार्थीको पूरा नाम*", "aliases": ["fullname", "name", "नाम", "student_name"]},
            {"key": "schoolEmisOrName", "label": "विद्यालय EMIS कोड वा नाम*", "aliases": ["school", "emis", "विद्यालय"]},
            {"key": "classGrade", "label": "कक्षा (Grade)*", "aliases": ["class", "grade", "कक्षा"]},
            {"key": "rollNumber", "label": "रोल नं.", "aliases": ["roll", "रोल"]},
            {"key": "gender", "label": "लिङ्ग (छात्र/छात्रा)", "aliases": ["gender", "लिङ्ग"]},
            {"key": "parentName", "label": "अभिभावकको नाम", "aliases": ["parent", "अभिभावक", "father"]},
            {"key": "contactPhone", "label": "सम्पर्क फोन", "aliases": ["phone", "फोन"]},
            {"key": "scholarshipType", "label": "छात्रवृत्ति प्रकार", "aliases": ["scholarship", "छात्रवृत्ति"]},
        ],
        "sampleRow": {
            "admissionNo": "ADM-2081-001",
            "fullName": "आस्था तामाङ",
            "schoolEmisOrName": "230150001",
            "classGrade": "८",
            "rollNumber": "12",
            "gender": "छात्रा",
            "parentName": "राम तामाङ",
            "contactPhone": "9800000001",
            "scholarshipType": "नियमित",
        },
    },
    {
        "systemCode": "iemis_teachers",
        "systemNameNp": "IEMIS — शिक्षक दरबन्दी तथा विवरण (Teacher Roster)",
        "systemNameEn": "IEMIS Teacher Roster Bulk Sync",
        "ministryNp": "शिक्षा तथा मानव स्रोत विकास केन्द्र (CEHRD)",
        "targetModule": "शिक्षा → शिक्षक (Teachers)",
        "supportsExcelImport": True,
        "supportsApiSync": False,
        "defaultApiUrl": "https://iemis.cehrd.gov.np/api/teachers",
        "columns": [
            {"key": "fullName", "label": "शिक्षकको पूरा नाम*", "aliases": ["fullname", "name", "नाम"]},
            {"key": "schoolEmisOrName", "label": "विद्यालय EMIS कोड वा नाम*", "aliases": ["school", "emis", "विद्यालय"]},
            {"key": "designation", "label": "पद (प्र.अ./शिक्षक)", "aliases": ["designation", "पद"]},
            {"key": "serviceType", "label": "सेवा प्रकार (स्थायी/करार/राहत)", "aliases": ["service", "सेवा", "दरबन्दी"]},
            {"key": "mainSubject", "label": "मुख्य विषय", "aliases": ["subject", "विषय"]},
            {"key": "qualification", "label": "शैक्षिक योग्यता", "aliases": ["qualification", "योग्यता"]},
            {"key": "contactPhone", "label": "सम्पर्क फोन", "aliases": ["phone", "फोन"]},
            {"key": "email", "label": "ईमेल", "aliases": ["email", "ईमेल"]},
        ],
        "sampleRow": {
            "fullName": "नमुना शिक्षक",
            "schoolEmisOrName": "230150001",
            "designation": "माध्यमिक शिक्षक",
            "serviceType": "स्थायी",
            "mainSubject": "गणित",
            "qualification": "स्नातकोत्तर (M.Ed.)",
            "contactPhone": "9800000002",
            "email": "teacher@school.edu.np",
        },
    },
    {
        "systemCode": "dhis2",
        "systemNameNp": "DHIS2 / HMIS — स्वास्थ्य सूचना व्यवस्थापन प्रणाली",
        "systemNameEn": "DHIS2 / HMIS Nepal Health Reporting",
        "ministryNp": "स्वास्थ्य सेवा विभाग (DoHS / स्वास्थ्य मन्त्रालय)",
        "targetModule": "स्वास्थ्य (HIMS / DHIS2)",
        "supportsExcelImport": True,
        "supportsApiSync": True,
        "defaultApiUrl": "https://hmis.gov.np/hmis/api",
        "columns": [
            {"key": "dhis2OrgUnitId", "label": "DHIS2 OrgUnit ID", "aliases": ["orgunit", "dhis2", "unit_id"]},
            {"key": "healthFacilityName", "label": "स्वास्थ्य संस्थाको नाम*", "aliases": ["facility", "संस्था", "अस्पताल", "स्वास्थ्य चौकी"]},
            {"key": "monthNepali", "label": "नेपाली महिना (उदा: मंसिर)*", "aliases": ["month", "महिना", "period"]},
            {"key": "wardNumber", "label": "वडा नं.", "aliases": ["ward", "वडा"]},
            {"key": "totalOpdVisits", "label": "कुल बहिरङ्ग (OPD) सेवा", "aliases": ["opd", "बहिरङ्ग"]},
            {"key": "firstAncVisits", "label": "प्रथम ANC गर्भवती जाँच", "aliases": ["anc", "गर्भवती"]},
            {"key": "institutionalDeliveries", "label": "संस्थागत सुत्केरी", "aliases": ["delivery", "deliveries", "सुत्केरी"]},
            {"key": "fullyImmunizedChildren", "label": "पूर्ण खोप बालबालिका", "aliases": ["immunization", "immunized", "खोप"]},
        ],
        "sampleRow": {
            "dhis2OrgUnitId": "NP-MUN-001",
            "healthFacilityName": "आधारभूत अस्पताल / स्वास्थ्य चौकी",
            "monthNepali": "मंसिर",
            "wardNumber": 1,
            "totalOpdVisits": 340,
            "firstAncVisits": 28,
            "institutionalDeliveries": 14,
            "fullyImmunizedChildren": 31,
        },
    },
    {
        "systemCode": "bipad",
        "systemNameNp": "BIPAD Portal — राष्ट्रिय विपद् जोखिम सूचना पोर्टल",
        "systemNameEn": "BIPAD Disaster Risk Reduction Portal",
        "ministryNp": "NDRRMA (गृह मन्त्रालय)",
        "targetModule": "विपद् व्यवस्थापन (DRRM)",
        "supportsExcelImport": True,
        "supportsApiSync": True,
        "defaultApiUrl": "https://bipadportal.gov.np/api/v1/incident/",
        "columns": [
            {"key": "incidentType", "label": "विपद्को प्रकार (पहिरो/बाढी/आगलागी)*", "aliases": ["incidenttype", "hazard", "प्रकार", "विपद्"]},
            {"key": "incidentDate", "label": "घटना मिति (YYYY-MM-DD)*", "aliases": ["date", "मिति", "incident_date"]},
            {"key": "wardId", "label": "वडा नं.", "aliases": ["ward", "वडा"]},
            {"key": "severity", "label": "गम्भीरता (low/medium/high/critical)", "aliases": ["severity", "गम्भीरता"]},
            {"key": "description", "label": "घटना तथा क्षति विवरण*", "aliases": ["description", "विवरण", "title"]},
            {"key": "status", "label": "अवस्था (active/resolved)", "aliases": ["status", "अवस्था"]},
        ],
        "sampleRow": {
            "incidentType": "पहिरो (Landslide)",
            "incidentDate": "2026-07-15",
            "wardId": "2",
            "severity": "high",
            "description": "नमुना विपद् घटना प्रतिवेदन",
            "status": "active",
        },
    },
    {
        "systemCode": "verspis",
        "systemNameNp": "VERSPIS — व्यक्तिगत घटना दर्ता तथा सामाजिक सुरक्षा",
        "systemNameEn": "VERSPIS Vital Events & SSA",
        "ministryNp": "राष्ट्रिय परिचयपत्र तथा पञ्जीकरण विभाग (DoNIDCR)",
        "targetModule": "घटना दर्ता र सामाजिक सुरक्षा",
        "supportsExcelImport": True,
        "supportsApiSync": True,
        "defaultApiUrl": "https://verspis.donidcr.gov.np/api",
        "columns": [
            {"key": "registrationNo", "label": "दर्ता नं. (Registration No.)*", "aliases": ["registration", "दर्ता"]},
            {"key": "eventType", "label": "घटना प्रकार (birth/death/marriage/divorce/migration)*", "aliases": ["eventtype", "प्रकार"]},
            {"key": "personName", "label": "व्यक्तिको नाम*", "aliases": ["personname", "नाम", "name"]},
            {"key": "gender", "label": "लिङ्ग", "aliases": ["gender", "लिङ्ग"]},
            {"key": "eventDateBs", "label": "घटना मिति (वि.सं.)", "aliases": ["date", "मिति"]},
            {"key": "eventPlace", "label": "घटना स्थान", "aliases": ["place", "स्थान"]},
            {"key": "wardNumber", "label": "वडा नं.", "aliases": ["ward", "वडा"]},
            {"key": "status", "label": "अवस्था (issued/verified)", "aliases": ["status", "अवस्था"]},
        ],
        "sampleRow": {
            "registrationNo": "VERS-2081-0001",
            "eventType": "birth",
            "personName": "नमुना शिशु",
            "gender": "Female",
            "eventDateBs": "२०८१-०५-१०",
            "eventPlace": "स्वास्थ्य संस्था",
            "wardNumber": 1,
            "status": "issued",
        },
    },
    {
        "systemCode": "copomis",
        "systemNameNp": "COPOMIS — सहकारी तथा गरिबी व्यवस्थापन सूचना प्रणाली",
        "systemNameEn": "COPOMIS Cooperatives Portal",
        "ministryNp": "सहकारी विभाग",
        "targetModule": "सहकारी व्यवस्थापन (Cooperatives)",
        "supportsExcelImport": True,
        "supportsApiSync": True,
        "defaultApiUrl": "https://copomis.gov.np/api",
        "columns": [
            {"key": "registrationNo", "label": "दर्ता नं. (Registration No.)*", "aliases": ["registration", "दर्ता"]},
            {"key": "copomisCode", "label": "COPOMIS कोड", "aliases": ["copomis", "कोड"]},
            {"key": "name", "label": "सहकारी संस्थाको नाम*", "aliases": ["name", "नाम", "सहकारी"]},
            {"key": "coopType", "label": "सहकारी प्रकार (बचत तथा ऋण/कृषि/बहुउद्देश्यीय)", "aliases": ["type", "प्रकार"]},
            {"key": "wardNumber", "label": "वडा नं.", "aliases": ["ward", "वडा"]},
            {"key": "totalMembers", "label": "कुल सदस्य संख्या", "aliases": ["members", "सदस्य"]},
            {"key": "shareCapital", "label": "शेयर पूँजी (रु.)", "aliases": ["share", "पूँजी", "capital"]},
            {"key": "status", "label": "सक्रियता अवस्था (active/inactive)", "aliases": ["status", "अवस्था"]},
        ],
        "sampleRow": {
            "registrationNo": "COOP-2081-001",
            "copomisCode": "COP-01-001",
            "name": "नमुना कृषि सहकारी संस्था लि.",
            "coopType": "कृषि",
            "wardNumber": 1,
            "totalMembers": 240,
            "shareCapital": 1850000,
            "status": "active",
        },
    },
]

CATALOG_BY_CODE: Dict[str, Dict[str, Any]] = {c["systemCode"]: c for c in GON_SYSTEM_CATALOG}


def _safe_float(val: Any) -> float:
    try:
        if val is None or val == "":
            return 0.0
        return float(str(val).replace(",", "").strip())
    except (TypeError, ValueError):
        return 0.0


def _safe_int(val: Any) -> int:
    return int(round(_safe_float(val)))


def _is_safe_external_url(raw_url: str) -> Tuple[bool, str]:
    """Validate URL scheme and guard against SSRF targeting loopback or private network IPs."""
    if not raw_url:
        return True, ""
    parsed = urlparse(raw_url.strip())
    if parsed.scheme not in ("https", "http"):
        return False, "अवैध URL प्रोटोकल — केवल https:// वा http:// प्रयोग गर्नुहोस्।"
    host = (parsed.hostname or "").lower()
    if not host or host in ("localhost", "0.0.0.0") or host.endswith(".local"):
        return False, "आन्तरिक/लोकलहोस्ट URL सुरक्षाका कारण अस्वीकृत गरिएको छ।"
    try:
        resolved = socket.getaddrinfo(host, None)
        for item in resolved:
            ip_str = item[4][0]
            ip_obj = ipaddress.ip_address(ip_str)
            if (
                ip_obj.is_private
                or ip_obj.is_loopback
                or ip_obj.is_link_local
                or ip_obj.is_reserved
                or ip_obj.is_multicast
            ):
                return False, "निजी नेटवर्क IP (SSRF सुरक्षा जाँच) अस्वीकृत गरियो।"
    except socket.gaierror:
        # DNS may not resolve in isolated test env; reject raw private literals separately
        try:
            ip_obj = ipaddress.ip_address(host)
            if ip_obj.is_private or ip_obj.is_loopback or ip_obj.is_link_local:
                return False, "निजी IP ठेगाना अस्वीकृत गरियो।"
        except ValueError:
            pass
    return True, ""


def _active_fy(db: Session, ctx: TenantContext) -> str:
    return get_tenant_active_fiscal_year(db, ctx)


def _internal_counts(db: Session, ctx: TenantContext) -> Dict[str, int]:
    return {
        "sutra": ctx.filter_query(db.query(Budget), Budget).count(),
        "rajaswa_sutra": ctx.filter_query(db.query(Revenue), Revenue).count(),
        "pams": ctx.filter_query(db.query(PublicAsset), PublicAsset).count(),
        "iemis": ctx.filter_query(db.query(School), School).count(),
        "iemis_students": ctx.filter_query(db.query(Student), Student).count(),
        "iemis_teachers": ctx.filter_query(db.query(Teacher), Teacher).count(),
        "dhis2": ctx.filter_query(db.query(HealthDhis2Report), HealthDhis2Report).count(),
        "bipad": ctx.filter_query(db.query(DisasterIncident), DisasterIncident).count(),
        "verspis": ctx.filter_query(db.query(VitalEvent), VitalEvent).count(),
        "copomis": ctx.filter_query(db.query(Cooperative), Cooperative).count(),
    }


def _pick(raw: Dict[str, Any], key: str, aliases: List[str]) -> Any:
    if key in raw and raw[key] not in (None, ""):
        return raw[key]
    lower_map = {str(k).strip().lower(): v for k, v in raw.items() if v not in (None, "")}
    if key.lower() in lower_map:
        return lower_map[key.lower()]
    for k_low, val in lower_map.items():
        if k_low == key.lower():
            return val
        for alias in aliases:
            if alias.lower() in k_low:
                return val
    return None


def _normalize_row(system_code: str, row: Dict[str, Any], fiscal_year: str) -> Tuple[Dict[str, Any], Optional[str]]:
    """Normalizes an uploaded Excel/API row into canonical dictionary + validation error (if any)."""
    spec = CATALOG_BY_CODE.get(system_code)
    if not spec or not spec["columns"]:
        return {}, f"'{system_code}' का लागि Excel पार्सर उपलब्ध छैन।"

    norm: Dict[str, Any] = {"fiscalYear": str(row.get("fiscalYear") or fiscal_year)}
    for col in spec["columns"]:
        norm[col["key"]] = _pick(row, col["key"], col["aliases"])

    if system_code == "sutra":
        title = str(norm.get("title") or "").strip()
        alloc = _safe_float(norm.get("allocatedAmount"))
        spent = _safe_float(norm.get("spentAmount"))
        if not title:
            return norm, "कार्यक्रम / बजेट शीर्षकको नाम खाली छ।"
        if alloc < 0 or spent < 0:
            return norm, "बजेट वा खर्च रकम ऋणात्मक हुन सक्दैन।"
        raw_exp = str(norm.get("expenseType") or "capital").lower()
        norm["expenseType"] = "recurrent" if ("चालु" in raw_exp or "rec" in raw_exp) else "capital"
        norm["wardNumber"] = max(0, _safe_int(norm.get("wardNumber")))
        norm["allocatedAmount"] = alloc
        norm["spentAmount"] = spent
        norm["subHeadNo"] = str(norm.get("subHeadNo") or f"SUTRA-{abs(hash(title)) % 10000}")
        return norm, None

    if system_code == "rajaswa_sutra":
        payer = str(norm.get("payerName") or "").strip()
        receipt = str(norm.get("receiptNo") or "").strip()
        amt = _safe_float(norm.get("amount"))
        if not receipt:
            return norm, "रसिद नं. (Receipt No.) अनिवार्य छ।"
        if not payer:
            return norm, "करदाताको नाम अनिवार्य छ।"
        if amt <= 0:
            return norm, "कुल असुली रकम ० भन्दा बढी हुनुपर्छ।"
        norm["receiptNo"] = receipt
        norm["payerName"] = payer
        norm["wardNumber"] = max(0, _safe_int(norm.get("wardNumber")))
        norm["baseAmount"] = _safe_float(norm.get("baseAmount")) or amt
        norm["fineAmount"] = _safe_float(norm.get("fineAmount"))
        norm["amount"] = amt
        norm["type"] = str(norm.get("type") or "property_tax")
        norm["revenueHead"] = str(norm.get("revenueHead") or norm["type"])
        norm["paymentMethod"] = str(norm.get("paymentMethod") or "Rajaswa-SuTRA")
        return norm, None

    if system_code == "pams":
        name = str(norm.get("assetName") or "").strip()
        code = str(norm.get("assetCode") or "").strip()
        if not name:
            return norm, "सम्पत्ति / जिन्सीको नाम अनिवार्य छ।"
        norm["assetName"] = name
        norm["assetCode"] = code or f"PAMS-{uuid.uuid4().hex[:6].upper()}"
        norm["category"] = str(norm.get("category") or "उपकरण")
        norm["malepaForm"] = str(norm.get("malepaForm") or "मलेप फारम नं ४०७")
        norm["condition"] = str(norm.get("condition") or "good").lower()
        norm["wardNumber"] = max(0, _safe_int(norm.get("wardNumber")))
        norm["purchaseCost"] = max(0.0, _safe_float(norm.get("purchaseCost")))
        norm["depreciationRatePercent"] = max(0.0, min(100.0, _safe_float(norm.get("depreciationRatePercent") or 10.0)))
        norm["purchaseDateBs"] = str(norm.get("purchaseDateBs") or "").strip() or "२०८१-०४-१५"
        norm["department"] = str(norm.get("department") or "जिन्सी शाखा")
        return norm, None

    if system_code == "iemis":
        name = str(norm.get("name") or "").strip()
        if not name:
            return norm, "विद्यालयको नाम अनिवार्य छ।"
        norm["name"] = name
        norm["emisCode"] = str(norm.get("emisCode") or "").strip() or None
        norm["wardNumber"] = max(1, _safe_int(norm.get("wardNumber") or 1))
        norm["type"] = str(norm.get("type") or "सामुदायिक")
        norm["level"] = str(norm.get("level") or "आधारभूत")
        norm["maleStudents"] = max(0, _safe_int(norm.get("maleStudents")))
        norm["femaleStudents"] = max(0, _safe_int(norm.get("femaleStudents")))
        total_st = max(0, _safe_int(norm.get("totalStudents")))
        norm["totalStudents"] = total_st or (norm["maleStudents"] + norm["femaleStudents"])
        norm["totalTeachers"] = max(0, _safe_int(norm.get("totalTeachers")))
        return norm, None

    if system_code == "iemis_students":
        fname = str(norm.get("fullName") or "").strip()
        if not fname:
            return norm, "विद्यार्थीको पूरा नाम अनिवार्य छ।"
        norm["fullName"] = fname
        norm["admissionNo"] = str(norm.get("admissionNo") or "").strip() or None
        norm["schoolEmisOrName"] = str(norm.get("schoolEmisOrName") or "").strip()
        norm["classGrade"] = str(norm.get("classGrade") or "१").strip()
        norm["rollNumber"] = str(norm.get("rollNumber") or "").strip() or None
        norm["gender"] = str(norm.get("gender") or "छात्रा").strip()
        norm["parentName"] = str(norm.get("parentName") or "").strip() or None
        norm["contactPhone"] = str(norm.get("contactPhone") or "").strip() or None
        norm["scholarshipType"] = str(norm.get("scholarshipType") or "").strip() or None
        return norm, None

    if system_code == "iemis_teachers":
        fname = str(norm.get("fullName") or "").strip()
        if not fname:
            return norm, "शिक्षकको पूरा नाम अनिवार्य छ।"
        norm["fullName"] = fname
        norm["schoolEmisOrName"] = str(norm.get("schoolEmisOrName") or "").strip()
        norm["designation"] = str(norm.get("designation") or "शिक्षक").strip()
        norm["serviceType"] = str(norm.get("serviceType") or "स्थायी").strip()
        norm["mainSubject"] = str(norm.get("mainSubject") or "").strip() or None
        norm["qualification"] = str(norm.get("qualification") or "").strip() or None
        norm["contactPhone"] = str(norm.get("contactPhone") or "").strip() or None
        norm["email"] = str(norm.get("email") or "").strip() or None
        return norm, None

    if system_code == "dhis2":
        facility = str(norm.get("healthFacilityName") or "").strip()
        month = str(norm.get("monthNepali") or "").strip()
        if not facility or not month:
            return norm, "स्वास्थ्य संस्थाको नाम र महिना अनिवार्य छ।"
        norm["healthFacilityName"] = facility
        norm["monthNepali"] = month
        norm["wardNumber"] = max(0, _safe_int(norm.get("wardNumber")))
        norm["totalOpdVisits"] = max(0, _safe_int(norm.get("totalOpdVisits")))
        norm["firstAncVisits"] = max(0, _safe_int(norm.get("firstAncVisits")))
        norm["institutionalDeliveries"] = max(0, _safe_int(norm.get("institutionalDeliveries")))
        norm["fullyImmunizedChildren"] = max(0, _safe_int(norm.get("fullyImmunizedChildren")))
        return norm, None

    if system_code == "bipad":
        itype = str(norm.get("incidentType") or "").strip()
        desc = str(norm.get("description") or "").strip()
        if not itype or not desc:
            return norm, "विपद्को प्रकार र विवरण अनिवार्य छ।"
        norm["incidentType"] = itype
        norm["incidentDate"] = str(norm.get("incidentDate") or datetime.utcnow().strftime("%Y-%m-%d")).strip()
        norm["wardId"] = str(norm.get("wardId") or "0").strip()
        norm["severity"] = str(norm.get("severity") or "medium").lower()
        norm["description"] = desc
        norm["status"] = str(norm.get("status") or "active").lower()
        return norm, None

    if system_code == "verspis":
        reg = str(norm.get("registrationNo") or "").strip()
        pname = str(norm.get("personName") or "").strip()
        if not reg or not pname:
            return norm, "दर्ता नं. र व्यक्तिको नाम अनिवार्य छ।"
        norm["registrationNo"] = reg
        norm["eventType"] = str(norm.get("eventType") or "birth").lower()
        norm["personName"] = pname
        norm["gender"] = str(norm.get("gender") or "").strip() or None
        norm["eventDateBs"] = str(norm.get("eventDateBs") or "").strip() or None
        norm["eventPlace"] = str(norm.get("eventPlace") or "").strip() or None
        norm["wardNumber"] = max(1, _safe_int(norm.get("wardNumber") or 1))
        norm["status"] = str(norm.get("status") or "issued").lower()
        return norm, None

    if system_code == "copomis":
        reg = str(norm.get("registrationNo") or "").strip()
        cname = str(norm.get("name") or "").strip()
        if not reg or not cname:
            return norm, "सहकारी दर्ता नं. र नाम अनिवार्य छ।"
        norm["registrationNo"] = reg
        norm["copomisCode"] = str(norm.get("copomisCode") or "").strip() or None
        norm["name"] = cname
        norm["coopType"] = str(norm.get("coopType") or "बचत तथा ऋण").strip()
        norm["wardNumber"] = max(1, _safe_int(norm.get("wardNumber") or 1))
        norm["totalMembers"] = max(0, _safe_int(norm.get("totalMembers")))
        norm["shareCapital"] = max(0.0, _safe_float(norm.get("shareCapital")))
        norm["status"] = str(norm.get("status") or "active").lower()
        return norm, None

    return norm, "असमर्थित प्रणाली।"


def _find_existing(db: Session, ctx: TenantContext, system_code: str, norm: Dict[str, Any]) -> Any:
    if system_code == "sutra":
        return (
            ctx.filter_query(db.query(Budget), Budget)
            .filter(
                Budget.sub_head_no == norm["subHeadNo"],
                Budget.fiscal_year == norm["fiscalYear"],
                Budget.title == norm["title"],
            )
            .first()
        )
    if system_code == "rajaswa_sutra":
        return (
            ctx.filter_query(db.query(Revenue), Revenue)
            .filter(Revenue.receipt_no == norm["receiptNo"])
            .first()
        )
    if system_code == "pams":
        return (
            ctx.filter_query(db.query(PublicAsset), PublicAsset)
            .filter(PublicAsset.asset_code == norm["assetCode"])
            .first()
        )
    if system_code == "iemis":
        q = ctx.filter_query(db.query(School), School)
        if norm.get("emisCode"):
            found = q.filter(School.emis_code == norm["emisCode"]).first()
            if found:
                return found
        return q.filter(School.name == norm["name"], School.ward_number == norm["wardNumber"]).first()
    if system_code == "iemis_students":
        q = ctx.filter_query(db.query(Student), Student)
        if norm.get("admissionNo"):
            found = q.filter(Student.admission_no == norm["admissionNo"]).first()
            if found:
                return found
        return q.filter(Student.full_name == norm["fullName"], Student.class_grade == norm["classGrade"]).first()
    if system_code == "iemis_teachers":
        q = ctx.filter_query(db.query(Teacher), Teacher)
        if norm.get("contactPhone"):
            found = q.filter(Teacher.full_name == norm["fullName"], Teacher.contact_phone == norm["contactPhone"]).first()
            if found:
                return found
        return q.filter(Teacher.full_name == norm["fullName"]).first()
    if system_code == "dhis2":
        return (
            ctx.filter_query(db.query(HealthDhis2Report), HealthDhis2Report)
            .filter(
                HealthDhis2Report.fiscal_year == norm["fiscalYear"],
                HealthDhis2Report.month_nepali == norm["monthNepali"],
                HealthDhis2Report.health_facility_name == norm["healthFacilityName"],
            )
            .first()
        )
    if system_code == "bipad":
        return (
            ctx.filter_query(db.query(DisasterIncident), DisasterIncident)
            .filter(
                DisasterIncident.incident_type == norm["incidentType"],
                DisasterIncident.description == norm["description"],
            )
            .first()
        )
    if system_code == "verspis":
        return (
            ctx.filter_query(db.query(VitalEvent), VitalEvent)
            .filter(VitalEvent.registration_no == norm["registrationNo"])
            .first()
        )
    if system_code == "copomis":
        return (
            ctx.filter_query(db.query(Cooperative), Cooperative)
            .filter(Cooperative.registration_no == norm["registrationNo"])
            .first()
        )
    return None


def _upsert_row(db: Session, ctx: TenantContext, system_code: str, norm: Dict[str, Any], existing: Any) -> str:
    tid = ctx.write_tenant_id
    if system_code == "sutra":
        if existing:
            existing.allocated_amount = norm["allocatedAmount"]
            existing.spent_amount = norm["spentAmount"]
            existing.expense_type = norm["expenseType"]
            existing.sector = norm.get("sector") or existing.sector
            existing.source_of_fund = norm.get("sourceOfFund") or existing.source_of_fund
            return "updated"
        db.add(
            Budget(
                id=uuid.uuid4(),
                tenant_id=tid,
                title=norm["title"],
                sub_head_no=norm["subHeadNo"],
                expense_type=norm["expenseType"],
                fiscal_year=norm["fiscalYear"],
                sector=norm.get("sector") or "विविध",
                ward_number=norm["wardNumber"],
                allocated_amount=norm["allocatedAmount"],
                released_amount=norm["allocatedAmount"],
                spent_amount=norm["spentAmount"],
                source_of_fund=norm.get("sourceOfFund") or "SuTRA Sync",
                status="approved",
                approval_state="approved",
            )
        )
        return "inserted"

    if system_code == "rajaswa_sutra":
        if existing:
            existing.amount = norm["amount"]
            existing.base_amount = norm["baseAmount"]
            existing.fine_amount = norm["fineAmount"]
            existing.revenue_head = norm["revenueHead"]
            return "updated"
        db.add(
            Revenue(
                id=uuid.uuid4(),
                tenant_id=tid,
                receipt_no=norm["receiptNo"],
                type=norm["type"],
                payer_name=norm["payerName"],
                ward_number=norm["wardNumber"],
                base_amount=norm["baseAmount"],
                fine_amount=norm["fineAmount"],
                amount=norm["amount"],
                payment_method=norm["paymentMethod"],
                payment_status="completed",
                fiscal_year=norm["fiscalYear"],
                revenue_head=norm["revenueHead"],
            )
        )
        return "inserted"

    if system_code == "pams":
        dep_rate = norm["depreciationRatePercent"]
        book_val = round(max(0.0, norm["purchaseCost"] * (1.0 - dep_rate / 100.0)), 2)
        if existing:
            existing.asset_name = norm["assetName"]
            existing.condition = norm["condition"]
            existing.purchase_cost = norm["purchaseCost"]
            existing.depreciation_rate_percent = dep_rate
            existing.current_book_value = book_val
            existing.purchase_date_bs = norm["purchaseDateBs"]
            existing.department = norm["department"]
            return "updated"
        db.add(
            PublicAsset(
                id=uuid.uuid4(),
                tenant_id=tid,
                asset_code=norm["assetCode"],
                asset_name=norm["assetName"],
                category=norm["category"],
                malepa_form=norm["malepaForm"],
                condition=norm["condition"],
                ward_number=norm["wardNumber"],
                department=norm["department"],
                purchase_date_bs=norm["purchaseDateBs"],
                purchase_cost=norm["purchaseCost"],
                depreciation_rate_percent=dep_rate,
                current_book_value=book_val,
            )
        )
        return "inserted"

    if system_code == "iemis":
        if existing:
            existing.total_students = norm["totalStudents"]
            existing.male_students = norm["maleStudents"]
            existing.female_students = norm["femaleStudents"]
            existing.total_teachers = norm["totalTeachers"]
            existing.level = norm["level"]
            existing.type = norm["type"]
            if norm.get("emisCode"):
                existing.emis_code = norm["emisCode"]
            return "updated"
        db.add(
            School(
                id=uuid.uuid4(),
                tenant_id=tid,
                name=norm["name"],
                emis_code=norm.get("emisCode"),
                ward_number=norm["wardNumber"],
                type=norm["type"],
                level=norm["level"],
                total_students=norm["totalStudents"],
                male_students=norm["maleStudents"],
                female_students=norm["femaleStudents"],
                total_teachers=norm["totalTeachers"],
            )
        )
        return "inserted"

    if system_code in ("iemis_students", "iemis_teachers"):
        ref = norm.get("schoolEmisOrName") or ""
        school_match = None
        if ref:
            sq = ctx.filter_query(db.query(School), School)
            school_match = sq.filter((School.emis_code == ref) | (School.name.ilike(f"%{ref}%"))).first()
        sid = str(school_match.id) if school_match else None

        if system_code == "iemis_students":
            if existing:
                existing.class_grade = norm["classGrade"]
                existing.gender = norm["gender"]
                if sid:
                    existing.school_id = sid
                if norm.get("scholarshipType"):
                    existing.scholarship_type = norm["scholarshipType"]
                return "updated"
            db.add(
                Student(
                    id=uuid.uuid4(),
                    tenant_id=tid,
                    full_name=norm["fullName"],
                    admission_no=norm.get("admissionNo"),
                    school_id=sid,
                    class_grade=norm["classGrade"],
                    roll_number=norm.get("rollNumber"),
                    gender=norm["gender"],
                    parent_name=norm.get("parentName"),
                    contact_phone=norm.get("contactPhone"),
                    scholarship_type=norm.get("scholarshipType"),
                )
            )
            return "inserted"

        if existing:
            existing.designation = norm["designation"]
            existing.service_type = norm["serviceType"]
            if sid:
                existing.school_id = sid
            if norm.get("mainSubject"):
                existing.main_subject = norm["mainSubject"]
            return "updated"
        db.add(
            Teacher(
                id=uuid.uuid4(),
                tenant_id=tid,
                full_name=norm["fullName"],
                school_id=sid,
                designation=norm["designation"],
                service_type=norm["serviceType"],
                main_subject=norm.get("mainSubject"),
                qualification=norm.get("qualification"),
                contact_phone=norm.get("contactPhone"),
                email=norm.get("email"),
            )
        )
        return "inserted"

    if system_code == "dhis2":
        if existing:
            existing.total_opd_visits = norm["totalOpdVisits"]
            existing.first_anc_visits = norm["firstAncVisits"]
            existing.institutional_deliveries = norm["institutionalDeliveries"]
            existing.fully_immunized_children = norm["fullyImmunizedChildren"]
            existing.sync_status = "imported"
            existing.synced_at = datetime.utcnow()
            return "updated"
        db.add(
            HealthDhis2Report(
                id=str(uuid.uuid4()),
                tenant_id=tid,
                fiscal_year=norm["fiscalYear"],
                month_nepali=norm["monthNepali"],
                health_facility_name=norm["healthFacilityName"],
                ward_number=norm["wardNumber"],
                dhis2_org_unit_id=norm.get("dhis2OrgUnitId"),
                total_opd_visits=norm["totalOpdVisits"],
                first_anc_visits=norm["firstAncVisits"],
                institutional_deliveries=norm["institutionalDeliveries"],
                fully_immunized_children=norm["fullyImmunizedChildren"],
                sync_status="imported",
                synced_at=datetime.utcnow(),
            )
        )
        return "inserted"

    if system_code == "bipad":
        try:
            inc_dt = datetime.fromisoformat(norm["incidentDate"][:10])
        except ValueError:
            inc_dt = datetime.utcnow()
        if existing:
            existing.severity = norm["severity"]
            existing.status = norm["status"]
            existing.ward_id = norm["wardId"]
            return "updated"
        db.add(
            DisasterIncident(
                id=str(uuid.uuid4()),
                tenant_id=tid,
                incident_type=norm["incidentType"],
                incident_date=inc_dt,
                ward_id=norm["wardId"],
                severity=norm["severity"],
                description=norm["description"],
                status=norm["status"],
            )
        )
        return "inserted"

    if system_code == "verspis":
        if existing:
            existing.person_name = norm["personName"]
            existing.event_type = norm["eventType"]
            existing.status = norm["status"]
            return "updated"
        db.add(
            VitalEvent(
                id=str(uuid.uuid4()),
                tenant_id=tid,
                registration_no=norm["registrationNo"],
                event_type=norm["eventType"],
                status=norm["status"],
                person_name=norm["personName"],
                gender=norm.get("gender"),
                event_date_bs=norm.get("eventDateBs"),
                event_place=norm.get("eventPlace"),
                ward_number=norm["wardNumber"],
            )
        )
        return "inserted"

    if system_code == "copomis":
        if existing:
            existing.name = norm["name"]
            existing.total_members = norm["totalMembers"]
            existing.share_capital = norm["shareCapital"]
            existing.copomis_code = norm.get("copomisCode") or existing.copomis_code
            existing.copomis_sync_status = "synced"
            return "updated"
        db.add(
            Cooperative(
                id=str(uuid.uuid4()),
                tenant_id=tid,
                registration_no=norm["registrationNo"],
                copomis_code=norm.get("copomisCode"),
                name=norm["name"],
                coop_type=norm["coopType"],
                ward_number=norm["wardNumber"],
                total_members=norm["totalMembers"],
                share_capital=norm["shareCapital"],
                status=norm["status"],
                copomis_sync_status="synced",
            )
        )
        return "inserted"

    return "skipped"


@router.get("/catalog")
def get_gon_catalog(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    counts = _internal_counts(db, ctx)
    configs = ctx.filter_query(db.query(GonConnectorConfig), GonConnectorConfig).all()
    cfg_by_code = {c.system_code: c for c in configs}

    items = []
    for spec in GON_SYSTEM_CATALOG:
        code = spec["systemCode"]
        cfg = cfg_by_code.get(code)
        items.append(
            {
                **spec,
                "internalRecordCount": counts.get(code, 0),
                "connector": cfg.to_safe_dict() if cfg else {
                    "systemCode": code,
                    "systemNameNp": spec["systemNameNp"],
                    "systemNameEn": spec["systemNameEn"],
                    "syncMode": "dual",
                    "apiBaseUrl": spec["defaultApiUrl"],
                    "orgUnitOrPalikaCode": "",
                    "authType": "none",
                    "hasApiToken": False,
                    "apiTokenMasked": "",
                    "isEnabled": True,
                    "lastSyncedAt": None,
                    "lastSyncStatus": None,
                    "lastSyncMessage": None,
                },
            }
        )
    return {"systems": items, "activeFiscalYear": _active_fy(db, ctx)}


@router.put("/connectors/{system_code}")
def upsert_connector_config(
    system_code: str,
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _admin: Any = Depends(require_admin_access),
):
    spec = CATALOG_BY_CODE.get(system_code)
    if not spec:
        raise HTTPException(status_code=404, detail="अमान्य सरकारी प्रणाली कोड")

    api_url = str(payload.get("apiBaseUrl") or "").strip()
    ok, err = _is_safe_external_url(api_url)
    if not ok:
        raise HTTPException(status_code=400, detail=err)

    cfg = (
        ctx.filter_query(db.query(GonConnectorConfig), GonConnectorConfig)
        .filter(GonConnectorConfig.system_code == system_code)
        .first()
    )
    if not cfg:
        cfg = GonConnectorConfig(
            id=str(uuid.uuid4()),
            tenant_id=ctx.write_tenant_id,
            system_code=system_code,
            system_name_np=spec["systemNameNp"],
            system_name_en=spec["systemNameEn"],
        )
        db.add(cfg)

    if "syncMode" in payload:
        cfg.sync_mode = str(payload["syncMode"])
    cfg.api_base_url = api_url or spec["defaultApiUrl"]
    if "orgUnitOrPalikaCode" in payload:
        cfg.org_unit_or_palika_code = str(payload["orgUnitOrPalikaCode"] or "").strip()
    if "authType" in payload:
        cfg.auth_type = str(payload["authType"] or "none")
    if "authUsername" in payload:
        cfg.auth_username = str(payload["authUsername"] or "").strip()
    new_token = payload.get("apiToken")
    if isinstance(new_token, str) and new_token.strip():
        import base64, hashlib, os
        from cryptography.fernet import Fernet
        raw_secret = os.getenv("GON_SYNC_SECRET_KEY") or os.getenv("JWT_SECRET") or "p5-gon-sync-local-dev-key"
        fernet_key = base64.urlsafe_b64encode(hashlib.sha256(raw_secret.encode("utf-8")).digest())
        cfg.secret_token_encrypted = Fernet(fernet_key).encrypt(new_token.strip().encode("utf-8")).decode("utf-8")
    if isinstance(payload.get("fieldMappings"), dict):
        cfg.field_mappings = payload["fieldMappings"]
    if "isEnabled" in payload:
        cfg.is_enabled = bool(payload["isEnabled"])

    db.commit()
    db.refresh(cfg)
    return cfg.to_safe_dict()


@router.post("/connectors/{system_code}/test-connection")
def test_connector_connection(
    system_code: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _admin: Any = Depends(require_admin_access),
):
    spec = CATALOG_BY_CODE.get(system_code)
    if not spec:
        raise HTTPException(status_code=404, detail="प्रणाली फेला परेन")

    cfg = (
        ctx.filter_query(db.query(GonConnectorConfig), GonConnectorConfig)
        .filter(GonConnectorConfig.system_code == system_code)
        .first()
    )
    target_url = (cfg.api_base_url if cfg and cfg.api_base_url else spec["defaultApiUrl"]).strip()
    ok, err = _is_safe_external_url(target_url)
    if not ok:
        raise HTTPException(status_code=400, detail=err)

    reachable = False
    http_status = None
    message = ""
    try:
        req = urllib.request.Request(target_url, method="HEAD", headers={"User-Agent": "MunicipalDigitalTwin-GoNSync/1.0"})
        with urllib.request.urlopen(req, timeout=4) as resp:
            http_status = resp.status
            reachable = 200 <= resp.status < 500
            message = f"जडान सफल (HTTP {resp.status})"
    except urllib.error.HTTPError as e:
        http_status = e.code
        reachable = e.code < 500
        message = f"सर्भर प्रतिक्रिया प्राप्त (HTTP {e.code})"
    except Exception as exc:
        message = f"बाह्य सरकारी API मा सिधा पहुँच उपलब्ध छैन — Excel Upload/Export मोड प्रयोग गर्नुहोस् ({type(exc).__name__})"

    if cfg:
        cfg.last_sync_status = "reachable" if reachable else "offline_use_excel"
        cfg.last_sync_message = message
        db.commit()

    return {"systemCode": system_code, "url": target_url, "reachable": reachable, "httpStatus": http_status, "message": message}


@router.post("/import/preview")
def preview_excel_import(
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    system_code = str(payload.get("systemCode") or "").strip()
    if system_code not in CATALOG_BY_CODE:
        raise HTTPException(status_code=400, detail="अमान्य प्रणाली कोड")

    rows: List[Dict[str, Any]] = payload.get("rows") or []
    fiscal_year = str(payload.get("fiscalYear") or _active_fy(db, ctx))

    evaluated = []
    summary = {"total": len(rows), "insert": 0, "update": 0, "error": 0}
    for idx, raw in enumerate(rows[:500]):
        norm, err = _normalize_row(system_code, raw if isinstance(raw, dict) else {}, fiscal_year)
        if err:
            summary["error"] += 1
            evaluated.append({"rowIndex": idx + 1, "action": "error", "error": err, "normalized": norm})
            continue
        existing = _find_existing(db, ctx, system_code, norm)
        action = "update" if existing else "insert"
        summary[action] += 1
        evaluated.append({"rowIndex": idx + 1, "action": action, "error": None, "normalized": norm})

    return {"systemCode": system_code, "fiscalYear": fiscal_year, "summary": summary, "rows": evaluated}


@router.post("/import/commit")
def commit_excel_import(
    payload: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: Any = Depends(require_staff_access),
):
    system_code = str(payload.get("systemCode") or "").strip()
    spec = CATALOG_BY_CODE.get(system_code)
    if not spec:
        raise HTTPException(status_code=400, detail="अमान्य प्रणाली कोड")

    rows: List[Dict[str, Any]] = payload.get("rows") or []
    fiscal_year = str(payload.get("fiscalYear") or _active_fy(db, ctx))
    file_name = str(payload.get("fileName") or f"{system_code}_upload.xlsx")

    inserted = 0
    updated = 0
    errors: List[Dict[str, Any]] = []

    for idx, raw in enumerate(rows[:1000]):
        norm, err = _normalize_row(system_code, raw if isinstance(raw, dict) else {}, fiscal_year)
        if err:
            errors.append({"row": idx + 1, "error": err})
            continue
        existing = _find_existing(db, ctx, system_code, norm)
        res = _upsert_row(db, ctx, system_code, norm, existing)
        if res == "inserted":
            inserted += 1
        elif res == "updated":
            updated += 1

    status_val = "success" if not errors else ("partial" if (inserted + updated) > 0 else "failed")
    summary_msg = f"{spec['systemNameEn']}: {inserted} नयाँ थपियो, {updated} अद्यावधिक, {len(errors)} त्रुटि।"

    log = GonSyncLog(
        id=str(uuid.uuid4()),
        tenant_id=ctx.write_tenant_id,
        system_code=system_code,
        direction="import",
        channel=str(payload.get("channel") or "excel"),
        fiscal_year=fiscal_year,
        file_name=file_name,
        total_rows=len(rows),
        inserted_count=inserted,
        updated_count=updated,
        skipped_count=0,
        error_count=len(errors),
        status=status_val,
        summary_message=summary_msg,
        error_details=errors[:50],
        executed_by_user_id=str(getattr(current_user, "id", "")),
        executed_by_name=str(getattr(current_user, "full_name", None) or getattr(current_user, "email", "")),
    )
    db.add(log)

    cfg = (
        ctx.filter_query(db.query(GonConnectorConfig), GonConnectorConfig)
        .filter(GonConnectorConfig.system_code == system_code)
        .first()
    )
    if cfg:
        cfg.last_synced_at = datetime.utcnow()
        cfg.last_sync_status = status_val
        cfg.last_sync_message = summary_msg

    db.commit()
    db.refresh(log)
    return {
        "success": status_val in ("success", "partial"),
        "inserted": inserted,
        "updated": updated,
        "errors": errors,
        "log": log.to_dict(),
    }


@router.get("/export/{system_code}")
def export_for_gon_portal(
    system_code: str,
    limit: int = Query(200, ge=1, le=2000),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    spec = CATALOG_BY_CODE.get(system_code)
    if not spec:
        raise HTTPException(status_code=404, detail="प्रणाली फेला परेन")

    rows: List[Dict[str, Any]] = []
    if system_code == "sutra":
        for b in ctx.filter_query(db.query(Budget), Budget).limit(limit).all():
            rows.append(
                {
                    "subHeadNo": b.sub_head_no or "",
                    "title": b.title or "",
                    "expenseType": b.expense_type or "capital",
                    "sector": b.sector or "",
                    "sourceOfFund": b.source_of_fund or "",
                    "wardNumber": b.ward_number or 0,
                    "allocatedAmount": float(b.allocated_amount or 0),
                    "spentAmount": float(b.spent_amount or 0),
                    "fiscalYear": b.fiscal_year or "",
                }
            )
    elif system_code == "rajaswa_sutra":
        for r in ctx.filter_query(db.query(Revenue), Revenue).limit(limit).all():
            rows.append(
                {
                    "receiptNo": r.receipt_no or "",
                    "revenueHead": r.revenue_head or "",
                    "type": r.type or "",
                    "payerName": r.payer_name or "",
                    "wardNumber": r.ward_number or 0,
                    "baseAmount": float(r.base_amount or 0),
                    "fineAmount": float(r.fine_amount or 0),
                    "amount": float(r.amount or 0),
                    "paymentMethod": r.payment_method or "",
                }
            )
    elif system_code == "pams":
        for a in ctx.filter_query(db.query(PublicAsset), PublicAsset).limit(limit).all():
            rows.append(
                {
                    "assetCode": a.asset_code or "",
                    "assetName": a.asset_name or "",
                    "category": a.category or "",
                    "malepaForm": a.malepa_form or "",
                    "condition": a.condition or "good",
                    "wardNumber": a.ward_number or 0,
                    "department": a.department or "",
                    "purchaseDateBs": a.purchase_date_bs or "",
                    "purchaseCost": float(a.purchase_cost or 0),
                    "depreciationRatePercent": float(a.depreciation_rate_percent or 0),
                    "currentBookValue": float(a.current_book_value or 0),
                }
            )
    elif system_code == "bipad":
        for d in ctx.filter_query(db.query(DisasterIncident), DisasterIncident).limit(limit).all():
            rows.append(
                {
                    "incidentType": d.incident_type or "",
                    "incidentDate": d.incident_date.strftime("%Y-%m-%d") if d.incident_date else "",
                    "wardId": d.ward_id or "",
                    "severity": d.severity or "",
                    "description": d.description or "",
                    "status": d.status or "",
                }
            )
    elif system_code == "verspis":
        for v in ctx.filter_query(db.query(VitalEvent), VitalEvent).limit(limit).all():
            rows.append(
                {
                    "registrationNo": v.registration_no or "",
                    "eventType": v.event_type or "",
                    "personName": v.person_name or "",
                    "gender": v.gender or "",
                    "eventDateBs": v.event_date_bs or "",
                    "eventPlace": v.event_place or "",
                    "wardNumber": v.ward_number or 1,
                    "status": v.status or "",
                }
            )
    elif system_code == "copomis":
        for c in ctx.filter_query(db.query(Cooperative), Cooperative).limit(limit).all():
            rows.append(
                {
                    "registrationNo": c.registration_no or "",
                    "copomisCode": c.copomis_code or "",
                    "name": c.name or "",
                    "coopType": c.coop_type or "",
                    "wardNumber": c.ward_number or 1,
                    "totalMembers": int(c.total_members or 0),
                    "shareCapital": float(c.share_capital or 0),
                    "status": c.status or "",
                }
            )
    elif system_code == "iemis":
        for s in ctx.filter_query(db.query(School), School).limit(limit).all():
            rows.append(
                {
                    "emisCode": s.emis_code or "",
                    "name": s.name or "",
                    "type": s.type or "",
                    "level": s.level or "",
                    "wardNumber": s.ward_number or 1,
                    "totalStudents": int(s.total_students or 0),
                    "maleStudents": int(s.male_students or 0),
                    "femaleStudents": int(s.female_students or 0),
                    "totalTeachers": int(s.total_teachers or 0),
                }
            )
    elif system_code == "iemis_students":
        for st in ctx.filter_query(db.query(Student), Student).limit(limit).all():
            rows.append(
                {
                    "admissionNo": st.admission_no or "",
                    "fullName": st.full_name or "",
                    "schoolEmisOrName": st.school_id or "",
                    "classGrade": st.class_grade or "",
                    "rollNumber": st.roll_number or "",
                    "gender": st.gender or "",
                    "parentName": st.parent_name or "",
                    "contactPhone": st.contact_phone or "",
                    "scholarshipType": st.scholarship_type or "",
                }
            )
    elif system_code == "iemis_teachers":
        for tc in ctx.filter_query(db.query(Teacher), Teacher).limit(limit).all():
            rows.append(
                {
                    "fullName": tc.full_name or "",
                    "schoolEmisOrName": tc.school_id or "",
                    "designation": tc.designation or "",
                    "serviceType": tc.service_type or "",
                    "mainSubject": tc.main_subject or "",
                    "qualification": tc.qualification or "",
                    "contactPhone": tc.contact_phone or "",
                    "email": tc.email or "",
                }
            )
    elif system_code == "dhis2":
        for d in ctx.filter_query(db.query(HealthDhis2Report), HealthDhis2Report).limit(limit).all():
            rows.append(
                {
                    "dhis2OrgUnitId": d.dhis2_org_unit_id or "",
                    "healthFacilityName": d.health_facility_name or "",
                    "monthNepali": d.month_nepali or "",
                    "wardNumber": d.ward_number or 0,
                    "totalOpdVisits": int(d.total_opd_visits or 0),
                    "firstAncVisits": int(d.first_anc_visits or 0),
                    "institutionalDeliveries": int(d.institutional_deliveries or 0),
                    "fullyImmunizedChildren": int(d.fully_immunized_children or 0),
                    "fiscalYear": d.fiscal_year or "",
                }
            )

    return {
        "systemCode": system_code,
        "systemNameNp": spec["systemNameNp"],
        "columns": spec["columns"],
        "sampleRow": spec["sampleRow"],
        "totalExported": len(rows),
        "rows": rows,
    }


@router.get("/logs")
def list_sync_logs(
    system_code: Optional[str] = None,
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    q = ctx.filter_query(db.query(GonSyncLog), GonSyncLog)
    if system_code and system_code != "all":
        q = q.filter(GonSyncLog.system_code == system_code)
    logs = q.order_by(GonSyncLog.created_at.desc()).limit(limit).all()
    return {"items": [l.to_dict() for l in logs]}


@router.get("/sutra/reconciliation")
def get_sutra_reconciliation(
    fiscalYear: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    """
    SuTRA <-> Project Lifecycle <-> Rajaswa SuTRA Cross-Reconciliation Matrix.
    Compares federal/local SuTRA budget allocations & expenditures against linked
    municipal Projects and Rajaswa revenue collections strictly from PostgreSQL.
    """
    fy = fiscalYear if (fiscalYear and fiscalYear != "all") else None

    b_q = ctx.filter_query(db.query(Budget).filter(Budget.deleted_at.is_(None)), Budget)
    p_q = ctx.filter_query(db.query(Project).filter(Project.deleted_at.is_(None)), Project)
    r_q = ctx.filter_query(db.query(Revenue), Revenue)
    if fy:
        b_q = b_q.filter(Budget.fiscal_year == fy)
        p_q = p_q.filter(Project.fiscal_year == fy)
        r_q = r_q.filter(Revenue.fiscal_year == fy)

    budgets = b_q.all()
    projects = p_q.all()
    revenues = r_q.all()
    sources = ctx.filter_query(db.query(BudgetSource), BudgetSource).all()

    proj_by_budget_id = {str(p.budget_id): p for p in projects if p.budget_id}
    proj_by_code = {str(p.project_code): p for p in projects if p.project_code}

    matched_lines = []
    unmatched_capital_budgets = []
    total_allocated = 0.0
    total_spent = 0.0
    capital_allocated = 0.0
    capital_spent = 0.0
    recurrent_allocated = 0.0
    recurrent_spent = 0.0

    for b in budgets:
        alloc = _safe_float(b.allocated_amount)
        spent = _safe_float(b.spent_amount)
        total_allocated += alloc
        total_spent += spent
        is_cap = "rec" not in str(b.expense_type or "").lower() and "चालु" not in str(b.expense_type or "")
        if is_cap:
            capital_allocated += alloc
            capital_spent += spent
        else:
            recurrent_allocated += alloc
            recurrent_spent += spent

        linked_proj = proj_by_budget_id.get(str(b.id)) or (proj_by_code.get(str(b.sub_head_no)) if b.sub_head_no else None)
        if linked_proj:
            p_budget = _safe_float(linked_proj.budget)
            p_paid = _safe_float(linked_proj.paid_amount)
            matched_lines.append(
                {
                    "budgetId": str(b.id),
                    "subHeadNo": b.sub_head_no or "",
                    "budgetTitle": b.title,
                    "budgetAllocated": alloc,
                    "budgetSpent": spent,
                    "projectId": str(linked_proj.id),
                    "projectCode": linked_proj.project_code or "",
                    "projectName": linked_proj.name,
                    "projectBudget": p_budget,
                    "projectPaid": p_paid,
                    "variance": round(spent - p_paid, 2),
                }
            )
        elif is_cap:
            unmatched_capital_budgets.append(
                {
                    "budgetId": str(b.id),
                    "subHeadNo": b.sub_head_no or "",
                    "title": b.title,
                    "sector": b.sector or "",
                    "wardNumber": b.ward_number or 0,
                    "fiscalYear": b.fiscal_year or "",
                    "allocatedAmount": alloc,
                    "spentAmount": spent,
                }
            )

    rev_total = sum(_safe_float(r.amount) for r in revenues)
    rev_by_head: Dict[str, float] = {}
    for r in revenues:
        h = r.revenue_head or r.type or "अन्य"
        rev_by_head[h] = rev_by_head.get(h, 0.0) + _safe_float(r.amount)

    by_source: Dict[str, float] = {}
    for b in budgets:
        src = b.source_of_fund or "आन्तरिक / अन्य स्रोत"
        by_source[src] = by_source.get(src, 0.0) + _safe_float(b.allocated_amount)

    projects_total_budget = sum(_safe_float(p.budget) for p in projects)
    projects_total_paid = sum(_safe_float(p.paid_amount) for p in projects)

    return {
        "fiscalYear": fy or _active_fy(db, ctx),
        "sutraSummary": {
            "totalLines": len(budgets),
            "totalAllocated": round(total_allocated, 2),
            "totalSpent": round(total_spent, 2),
            "burnRatePercent": round((total_spent / total_allocated) * 100.0, 2) if total_allocated > 0 else 0.0,
            "capitalAllocated": round(capital_allocated, 2),
            "capitalSpent": round(capital_spent, 2),
            "recurrentAllocated": round(recurrent_allocated, 2),
            "recurrentSpent": round(recurrent_spent, 2),
            "bySource": [{"name": k, "amount": round(v, 2)} for k, v in sorted(by_source.items(), key=lambda x: -x[1])],
        },
        "projectSummary": {
            "totalProjects": len(projects),
            "linkedCount": len(matched_lines),
            "unmatchedCapitalBudgetCount": len(unmatched_capital_budgets),
            "projectsTotalBudget": round(projects_total_budget, 2),
            "projectsTotalPaid": round(projects_total_paid, 2),
        },
        "rajaswaSummary": {
            "totalReceipts": len(revenues),
            "totalCollected": round(rev_total, 2),
            "declaredSourcesCount": len(sources),
            "byHead": [{"head": k, "amount": round(v, 2)} for k, v in sorted(rev_by_head.items(), key=lambda x: -x[1])],
        },
        "matchedLines": matched_lines[:100],
        "unmatchedCapitalBudgets": unmatched_capital_budgets[:100],
    }


@router.post("/sutra/sync-to-projects")
def sync_sutra_capital_budgets_to_projects(
    payload: Optional[Dict[str, Any]] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: Any = Depends(require_staff_access),
):
    """
    Promotes approved capital SuTRA Budget lines directly into the Project Lifecycle table
    without double data entry, linking budget_id and sub_head_no -> project_code.
    """
    body = payload or {}
    fy = body.get("fiscalYear")
    requested_ids = set(str(x) for x in (body.get("budgetIds") or []) if x)

    b_q = ctx.filter_query(db.query(Budget).filter(Budget.deleted_at.is_(None)), Budget)
    if fy and fy != "all":
        b_q = b_q.filter(Budget.fiscal_year == fy)
    budgets = b_q.all()

    p_q = ctx.filter_query(db.query(Project).filter(Project.deleted_at.is_(None)), Project)
    projects = p_q.all()
    proj_by_budget_id = {str(p.budget_id): p for p in projects if p.budget_id}
    proj_by_code = {str(p.project_code): p for p in projects if p.project_code}

    created = 0
    updated = 0
    for b in budgets:
        if requested_ids and str(b.id) not in requested_ids:
            continue
        is_cap = "rec" not in str(b.expense_type or "").lower() and "चालु" not in str(b.expense_type or "")
        if not is_cap:
            continue

        code = b.sub_head_no or f"SUTRA-{str(b.id)[:8].upper()}"
        existing = proj_by_budget_id.get(str(b.id)) or proj_by_code.get(code)
        alloc = _safe_float(b.allocated_amount)
        spent = _safe_float(b.spent_amount)

        if existing:
            existing.budget = alloc
            existing.paid_amount = spent
            existing.budget_id = str(b.id)
            if alloc > 0:
                existing.financial_progress = round((spent / alloc) * 100.0, 1)
            updated += 1
        else:
            new_p = Project(
                id=str(uuid.uuid4()),
                tenant_id=ctx.write_tenant_id,
                project_code=code,
                name=b.title,
                ward_number=_safe_int(b.ward_number or 0),
                sector=b.sector or "पूर्वाधार विकास",
                status="ongoing" if spent < alloc else "completed",
                budget=alloc,
                funding_source=b.source_of_fund or "SuTRA बजेट",
                budget_source=b.source_of_fund or "SuTRA बजेट",
                budget_sub_head=code,
                fiscal_year=b.fiscal_year or _active_fy(db, ctx),
                paid_amount=spent,
                financial_progress=round((spent / alloc) * 100.0, 1) if alloc > 0 else 0.0,
                budget_id=str(b.id),
            )
            db.add(new_p)
            created += 1

    log = GonSyncLog(
        id=str(uuid.uuid4()),
        tenant_id=ctx.write_tenant_id,
        system_code="sutra",
        direction="sync_to_projects",
        channel="internal_bridge",
        fiscal_year=fy or _active_fy(db, ctx),
        file_name="Budget->Project Auto-Sync",
        total_rows=created + updated,
        inserted_count=created,
        updated_count=updated,
        skipped_count=0,
        error_count=0,
        status="success",
        summary_message=f"SuTRA पूँजीगत बजेटबाट योजना प्रणालीमा सिङ्क: {created} नयाँ योजना सिर्जना, {updated} अद्यावधिक।",
        executed_by_user_id=str(getattr(current_user, "id", "")),
        executed_by_name=str(getattr(current_user, "full_name", None) or getattr(current_user, "email", "")),
    )
    db.add(log)
    db.commit()
    return {"success": True, "created": created, "updated": updated, "log": log.to_dict()}


@router.get("/dhis2/datavalueset")
def export_dhis2_datavalueset_bundle(
    fiscalYear: Optional[str] = Query(None),
    monthNepali: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    """Exports tenant HealthDhis2Report rows into standard DHIS2 dataValueSets JSON format."""
    from api.routers.health.dhis2 import build_dhis2_datavalueset

    q = ctx.filter_query(db.query(HealthDhis2Report), HealthDhis2Report)
    if fiscalYear and fiscalYear != "all":
        q = q.filter(HealthDhis2Report.fiscal_year == fiscalYear)
    if monthNepali and monthNepali != "all":
        q = q.filter(HealthDhis2Report.month_nepali == monthNepali)
    reports = q.order_by(HealthDhis2Report.created_at.desc()).limit(100).all()

    cfg = (
        ctx.filter_query(db.query(GonConnectorConfig), GonConnectorConfig)
        .filter(GonConnectorConfig.system_code == "dhis2")
        .first()
    )
    fallback_org = cfg.org_unit_or_palika_code if cfg else ""
    bundles = [build_dhis2_datavalueset(r, fallback_org) for r in reports]
    return {"systemCode": "dhis2", "reportCount": len(bundles), "bundles": bundles}


@router.post("/bipad/pull")
def pull_bipad_incidents(
    payload: Optional[Dict[str, Any]] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    current_user: Any = Depends(require_staff_access),
):
    """
    Pulls disaster incident alerts from configured BIPAD Portal API URL (with SSRF check)
    or ingests supplied incident array, upserting into DisasterIncident and logging in GonSyncLog.
    """
    import json as _json

    cfg = (
        ctx.filter_query(db.query(GonConnectorConfig), GonConnectorConfig)
        .filter(GonConnectorConfig.system_code == "bipad")
        .first()
    )
    body = payload or {}
    raw_items = body.get("incidents")
    pulled_remotely = False
    msg = ""

    if raw_items is None:
        target = (cfg.api_base_url if cfg and cfg.api_base_url else CATALOG_BY_CODE["bipad"]["defaultApiUrl"]).strip()
        ok, err = _is_safe_external_url(target)
        if not ok:
            raise HTTPException(status_code=400, detail=err)
        try:
            req = urllib.request.Request(target, method="GET", headers={"User-Agent": "MunicipalDigitalTwin-BIPAD/1.0"})
            with urllib.request.urlopen(req, timeout=5) as resp:
                parsed = _json.loads(resp.read().decode("utf-8"))
                raw_items = parsed.get("results", parsed) if isinstance(parsed, dict) else parsed
                pulled_remotely = True
        except Exception as exc:
            msg = f"BIPAD पोर्टल API पहुँच उपलब्ध नभएकोले म्यानुअल Excel/CSV अपलोड प्रयोग गर्नुहोस् ({type(exc).__name__})।"
            raw_items = []

    inserted = 0
    updated = 0
    for item in (raw_items if isinstance(raw_items, list) else [])[:100]:
        if not isinstance(item, dict):
            continue
        mapped = {
            "incidentType": item.get("incidentType") or item.get("hazard") or item.get("title") or "अन्य विपद्",
            "incidentDate": str(item.get("incidentDate") or item.get("incident_on") or datetime.utcnow().strftime("%Y-%m-%d")),
            "wardId": str(item.get("wardId") or item.get("ward") or "0"),
            "severity": str(item.get("severity") or "medium").lower(),
            "description": str(item.get("description") or item.get("title") or "BIPAD Incident"),
            "status": str(item.get("status") or "active").lower(),
        }
        norm, err = _normalize_row("bipad", mapped, _active_fy(db, ctx))
        if err:
            continue
        ex = _find_existing(db, ctx, "bipad", norm)
        res = _upsert_row(db, ctx, "bipad", norm, ex)
        if res == "inserted":
            inserted += 1
        elif res == "updated":
            updated += 1

    final_msg = msg or f"BIPAD सिङ्क सम्पन्न: {inserted} नयाँ विपद् घटना थपियो, {updated} अद्यावधिक।"
    log = GonSyncLog(
        id=str(uuid.uuid4()),
        tenant_id=ctx.write_tenant_id,
        system_code="bipad",
        direction="api_pull",
        channel="api" if pulled_remotely else "excel",
        fiscal_year=_active_fy(db, ctx),
        file_name="BIPAD_API_Pull.json",
        total_rows=inserted + updated,
        inserted_count=inserted,
        updated_count=updated,
        skipped_count=0,
        error_count=0,
        status="success" if (pulled_remotely or inserted + updated > 0) else "partial",
        summary_message=final_msg,
        executed_by_user_id=str(getattr(current_user, "id", "")),
        executed_by_name=str(getattr(current_user, "full_name", None) or getattr(current_user, "email", "")),
    )
    db.add(log)
    db.commit()
    return {"success": True, "pulledRemotely": pulled_remotely, "inserted": inserted, "updated": updated, "message": final_msg}


@router.get("/smart-palika/readiness")
def get_smart_palika_readiness(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
    _user: Any = Depends(require_staff_access),
):
    """
    Comprehensive 16-Pillar Smart / Digital Palika Readiness & Cross-Module Health Scorecard
    scoped strictly by TenantContext.
    """
    db_ok = True
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        db_ok = False

    def cnt(model) -> int:
        return ctx.filter_query(db.query(model), model).count()

    pillars = [
        {"code": "sutra", "nameNp": "SuTRA बजेट र वित्तीय", "category": "आर्थिक", "count": cnt(Budget), "route": "/app/budget-tracker"},
        {"code": "rajaswa", "nameNp": "राजस्व SuTRA / कर रसिद", "category": "आर्थिक", "count": cnt(Revenue), "route": "/app/revenue"},
        {"code": "projects", "nameNp": "विकास योजना र अनुगमन", "category": "पूर्वाधार", "count": cnt(Project), "route": "/app/projects"},
        {"code": "pams", "nameNp": "PAMS सम्पत्ति र डिजिटल ट्विन", "category": "पूर्वाधार", "count": cnt(PublicAsset) + cnt(UnifiedAsset), "route": "/app/assets"},
        {"code": "iemis", "nameNp": "IEMIS शिक्षा (विद्यालय/विद्यार्थी)", "category": "सामाजिक", "count": cnt(School) + cnt(Student), "route": "/app/education"},
        {"code": "hims_dhis2", "nameNp": "स्वास्थ्य अस्पताल (HIMS) र DHIS2", "category": "सामाजिक", "count": cnt(HealthFacility) + cnt(PatientRecord) + cnt(HealthDhis2Report), "route": "/app/health"},
        {"code": "vet_hims", "nameNp": "भेटेरिनरी अस्पताल र पशु स्वास्थ्य", "category": "आर्थिक", "count": cnt(VetOwnerAnimal) + cnt(VetOpdVisit), "route": "/app/vet-medicine"},
        {"code": "e_services", "nameNp": "नागरिक ई-सेवा र अनलाइन सिफारिस", "category": "नागरिक सेवा", "count": cnt(ServiceApplication) + cnt(IssuedCertificate), "route": "/app/citizen-services"},
        {"code": "darta_chalani", "nameNp": "दर्ता-चलानी र ई-अफिस", "category": "सुशासन", "count": cnt(Darta) + cnt(Chalani), "route": "/app/darta-chalani"},
        {"code": "ebps", "nameNp": "अनलाइन घरनक्सापास (e-BPS)", "category": "पूर्वाधार", "count": cnt(EBPSApplication), "route": "/app/building-permits"},
        {"code": "judicial", "nameNp": "न्यायिक समिति र मेलमिलाप", "category": "सुशासन", "count": cnt(JudicialCase), "route": "/app/judicial"},
        {"code": "verspis_ssa", "nameNp": "घटना दर्ता (VERSPIS) र भत्ता", "category": "सामाजिक", "count": cnt(VitalEvent) + cnt(SocialSecurityBeneficiary), "route": "/app/vital-events"},
        {"code": "copomis_biz", "nameNp": "सहकारी (COPOMIS) र व्यवसाय", "category": "आर्थिक", "count": cnt(Cooperative) + cnt(Business), "route": "/app/cooperatives"},
        {"code": "bipad", "nameNp": "विपद् व्यवस्थापन (BIPAD)", "category": "वातावरण/विपद्", "count": cnt(DisasterIncident), "route": "/app/disaster"},
        {"code": "gis_wards", "nameNp": "वडा प्रोफाइल र GIS ट्विन", "category": "तथ्याङ्क", "count": cnt(Ward), "route": "/app/gis-map"},
        {"code": "lgoa_reports", "nameNp": "प्रगति प्रतिवेदन र असल अभ्यास", "category": "सुशासन", "count": cnt(ProgressIndicatorRecord), "route": "/app/progress-reports"},
    ]

    for p in pillars:
        p["status"] = "operational" if p["count"] > 0 else "ready_for_data"

    active_pillars = sum(1 for p in pillars if p["count"] > 0)
    backups = get_backup_files()
    sync_events = cnt(GonSyncLog)

    base_infra_pts = 20 if db_ok else 0
    backup_pts = 10 if backups else 0
    pillar_pts = round((active_pillars / len(pillars)) * 70.0, 1)
    readiness_pct = round(min(100.0, base_infra_pts + backup_pts + pillar_pts), 1)

    return {
        "tenantId": ctx.effective_tenant_id,
        "overallReadinessPercent": readiness_pct,
        "activePillarsCount": active_pillars,
        "totalPillarsCount": len(pillars),
        "pillars": pillars,
        "securityAndOps": {
            "dbConnected": db_ok,
            "backupFilesCount": len(backups),
            "latestBackupAt": backups[0]["createdAt"] if backups else None,
            "gonSyncEventsCount": sync_events,
        },
    }
