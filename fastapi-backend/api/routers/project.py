from fastapi import APIRouter, Depends, HTTPException, Query, status, Body
from sqlalchemy.orm import Session
from typing import List, Optional, Any, Dict
from core.database import get_db
from core.fiscal_year import get_tenant_active_fiscal_year, normalize_nepali_fy
from core.tenant import get_tenant_context, TenantContext
from core.budget_cascade import (
    cascade_budget_virement,
    get_works_sync_candidates,
    sync_works_action_plans_to_projects,
)
from models.project import Project
import logging
import uuid
import re
from datetime import datetime
from core.permissions import require_staff_access

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/v1/projects",
    tags=["Projects & Infrastructure (योजना तथा पूर्वाधार विकास)"]
)


@router.get('/stats')
def get_projects_stats(
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    rows = ctx.filter_query(db.query(Project).filter(Project.deleted_at.is_(None)), Project).all()
    total = len(rows)
    completed = sum(
        1 for p in rows
        if "सम्पन्न" in str(p.status or "") or float(getattr(p, "progress_percentage", 0) or 0) >= 100
    )
    ongoing = sum(
        1 for p in rows
        if 0 < float(getattr(p, "progress_percentage", 0) or 0) < 100 or "सञ्चालन" in str(p.status or "")
    )
    total_budget = sum(float(p.budget or 0) for p in rows)
    total_spent = sum(float(getattr(p, "paid_amount", 0) or 0) for p in rows)
    return {
        "total": total,
        "completed": completed,
        "ongoing": ongoing,
        "notStarted": max(0, total - completed - ongoing),
        "totalBudget": round(total_budget, 2),
        "totalSpentBudget": round(total_spent, 2),
    }

# ---------------------------------------------------------------------------
# Realistic Seed Dataset for Panchpokhari Thangpal Gaupalika (Wards 1 - 8)
# Legal basis: LGOA 2074 Schedule 8 (स्थानीय स्तरका विकास आयोजना तथा परियोजनाहरू)
# ---------------------------------------------------------------------------

INITIAL_PROJECTS = [
    {
        "id": "proj-w1-01",
        "projectCode": "PPK-W01-2081-RD01",
        "project_code": "PPK-W01-2081-RD01",
        "name": "बासखर्क किबी पकेट कृषि सडक स्तरोन्नति तथा ग्राभेल कार्य",
        "nameEn": "Baaskharka Kiwi Pocket Agro-Road Upgrade",
        "wardNumber": 1,
        "ward_number": 1,
        "sector": "पूर्वाधार (सडक)",
        "status": "ongoing",
        "budget": 2500000.0,
        "allocatedBudget": 2500000.0,
        "expenditureAmount": 1850000.0,
        "fundingSource": "गाउँपालिका आन्तरिक स्रोत",
        "budgetSource": "गाउँपालिका आन्तरिक स्रोत",
        "budget_source": "गाउँपालिका आन्तरिक स्रोत",
        "fiscalYear": "२०८१/०८२",
        "fiscal_year": "२०८१/०८२",
        "level": "गाउँपालिकास्तरीय",
        "marfat": "उपभोक्ता समिति",
        "startDateBs": "२०८१-०४-१५",
        "completionDateBs": "२०८१-०९-३०",
        "agreementDateBs": "२०८१-०४-१०",
        "agreementStatus": "सम्झौता भई कार्य प्रारम्भ",
        "committeeName": "बासखर्क किबी सडक निर्माण उपभोक्ता समिति",
        "committeeChair": "सरिता तामाङ",
        "committeeSecretary": "राम प्रसाद सापकोटा",
        "committeeTreasurer": "चमेली तामाङ",
        "committeePhone": "९८४१२२३३४४",
        "palikaGrant": 2200000.0,
        "communityContribution": 300000.0,
        "totalAgreementAmount": 2500000.0,
        "paidAmount": 1500000.0,
        "financialProgress": 60.0,
        "progressPercentage": 75.0,
        "physicalProgressPercent": 75.0,
        "physicalProgress": 75.0,
        "beneficiaryCount": 420,
        "householdsCount": 85,
        "location": "बासखर्क किबी बगैँचा क्षेत्र",
        "latitude": 27.9450,
        "longitude": 85.6130,
        "responsibleEngineer": "ई. सन्तोष अर्याल",
        "engineerPhone": "९८५१०२२३३४",
        "monitoringRecommendation": "approved_for_installment",
        "remarks": "दोस्रो किस्ता भुक्तानीका लागि प्राविधिक नापी किताब (MB) स्वीकृत",
    },
    {
        "id": "proj-w2-01",
        "projectCode": "PPK-W02-2081-WS02",
        "project_code": "PPK-W02-2081-WS02",
        "name": "बरुवा खानेपानी मुहान संरक्षण तथा एक घर एक धारा विस्तार",
        "nameEn": "Baruwa Drinking Water Source Protection & Tap Extension",
        "wardNumber": 2,
        "ward_number": 2,
        "sector": "खानेपानी तथा सरसफाइ",
        "status": "ongoing",
        "budget": 3500000.0,
        "allocatedBudget": 3500000.0,
        "expenditureAmount": 2400000.0,
        "fundingSource": "प्रदेश समपूरक अनुदान",
        "budgetSource": "प्रदेश समपूरक अनुदान",
        "budget_source": "प्रदेश समपूरक अनुदान",
        "fiscalYear": "२०८१/०८२",
        "fiscal_year": "२०८१/०८२",
        "level": "गाउँपालिकास्तरीय",
        "marfat": "उपभोक्ता समिति",
        "startDateBs": "२०८१-०५-०१",
        "completionDateBs": "२०८१-१०-१५",
        "agreementDateBs": "२०८१-०४-२५",
        "agreementStatus": "सम्झौता भई कार्य प्रारम्भ",
        "committeeName": "बरुवा खानेपानी उपभोक्ता तथा सरसफाइ समिति",
        "committeeChair": "दावा छिरिङ शेर्पा",
        "committeeSecretary": "कमला गुरुङ",
        "committeeTreasurer": "निमा शेर्पा",
        "committeePhone": "९८६००१२३४५",
        "palikaGrant": 3000000.0,
        "communityContribution": 500000.0,
        "totalAgreementAmount": 3500000.0,
        "paidAmount": 2100000.0,
        "financialProgress": 60.0,
        "progressPercentage": 68.0,
        "physicalProgressPercent": 68.0,
        "physicalProgress": 68.0,
        "beneficiaryCount": 650,
        "householdsCount": 130,
        "location": "बरुवा मुख्य बस्ती",
        "latitude": 27.9880,
        "longitude": 85.6310,
        "responsibleEngineer": "ई. सुवास खतिवडा",
        "engineerPhone": "९८४१५५६६७७",
        "monitoringRecommendation": "approved_for_installment",
        "remarks": "रिजर्भ्वायर ट्यांकी निर्माण सम्पन्न, पाइपलाइन बिछ्याउने कार्य जारी",
    },
    {
        "id": "proj-w3-01",
        "projectCode": "PPK-W03-2081-TR03",
        "project_code": "PPK-W03-2081-TR03",
        "name": "भोताङ-छिमिटि-पाँचपोखरी पदमार्ग स्तरोन्नति तथा रेलिङ निर्माण",
        "nameEn": "Bhotang-Panchpokhari Trekking Trail Safety Upgrade",
        "wardNumber": 3,
        "ward_number": 3,
        "sector": "पर्यटन तथा पूर्वाधार",
        "status": "ongoing",
        "budget": 4500000.0,
        "allocatedBudget": 4500000.0,
        "expenditureAmount": 3800000.0,
        "fundingSource": "संघीय विशेष अनुदान",
        "budgetSource": "संघीय विशेष अनुदान",
        "budget_source": "संघीय विशेष अनुदान",
        "fiscalYear": "२०८१/०८२",
        "fiscal_year": "२०८१/०८२",
        "level": "गाउँपालिकास्तरीय",
        "marfat": "उपभोक्ता समिति",
        "startDateBs": "२०८१-०४-०१",
        "completionDateBs": "२०८१-०८-३०",
        "agreementDateBs": "२०८१-०३-२५",
        "agreementStatus": "सम्पन्न हुने चरणमा",
        "committeeName": "पाँचपोखरी पदमार्ग निर्माण समिति",
        "committeeChair": "पासाङ दोर्जे ह्योल्मो",
        "committeeSecretary": "सूर्य बहादुर तामाङ",
        "committeeTreasurer": "डोल्मा शेर्पा",
        "committeePhone": "९८५१०९८७६५",
        "palikaGrant": 4000000.0,
        "communityContribution": 500000.0,
        "totalAgreementAmount": 4500000.0,
        "paidAmount": 3600000.0,
        "financialProgress": 80.0,
        "progressPercentage": 88.0,
        "physicalProgressPercent": 88.0,
        "physicalProgress": 88.0,
        "beneficiaryCount": 12000,
        "householdsCount": 240,
        "location": "छिमिटि देखि पाँचपोखरी क्षेत्र",
        "latitude": 27.9789,
        "longitude": 85.6123,
        "responsibleEngineer": "ई. सन्तोष अर्याल",
        "engineerPhone": "९८५१०२२३३४",
        "monitoringRecommendation": "approved_for_installment",
        "remarks": "भीमढुङ्गा क्षेत्रमा स्टिल रेलिङ तथा ढुङ्गाको सिँढी निर्माण ८८% सम्पन्न",
    },
    {
        "id": "proj-w4-01",
        "projectCode": "PPK-W04-2081-BD04",
        "project_code": "PPK-W04-2081-BD04",
        "name": "थाङपालकोट मानेखर्क आधारभूत स्वास्थ्य सेवा केन्द्र भवन निर्माण",
        "nameEn": "Manekharka Basic Health Center Building Construction",
        "wardNumber": 4,
        "ward_number": 4,
        "sector": "भवन तथा सहरी विकास",
        "status": "completed",
        "budget": 6000000.0,
        "allocatedBudget": 6000000.0,
        "expenditureAmount": 5950000.0,
        "fundingSource": "गाउँपालिका समपूरक कोष",
        "budgetSource": "गाउँपालिका समपूरक कोष",
        "budget_source": "गाउँपालिका समपूरक कोष",
        "fiscalYear": "२०८१/०८२",
        "fiscal_year": "२०८१/०८२",
        "level": "गाउँपालिकास्तरीय",
        "marfat": "ठेक्का (Contract)",
        "startDateBs": "२०८०-१०-१५",
        "completionDateBs": "२०८१-०४-३०",
        "agreementDateBs": "२०८०-१०-०५",
        "agreementStatus": "सम्पन्न (फरफारक प्रमाणित)",
        "committeeName": "जुगल कन्स्ट्रक्सन प्रा.लि.",
        "committeeChair": "ठेकेदार प्रतिनिधि: विजय लामा",
        "committeePhone": "९८४१००८८९९",
        "palikaGrant": 6000000.0,
        "communityContribution": 0.0,
        "totalAgreementAmount": 5950000.0,
        "paidAmount": 5950000.0,
        "financialProgress": 100.0,
        "progressPercentage": 100.0,
        "physicalProgressPercent": 100.0,
        "physicalProgress": 100.0,
        "beneficiaryCount": 1850,
        "householdsCount": 380,
        "location": "मानेखर्क बजार",
        "latitude": 27.9610,
        "longitude": 85.5980,
        "responsibleEngineer": "ई. सुवास खतिवडा",
        "engineerPhone": "९८४१५५६६७७",
        "monitoringRecommendation": "approved_for_installment",
        "remarks": "भवन निर्माण सम्पन्न, प्राविधिक परीक्षण तथा फरफारक अनुमोदन",
    },
    {
        "id": "proj-w5-01",
        "projectCode": "PPK-W05-2081-IR05",
        "project_code": "PPK-W05-2081-IR05",
        "name": "गुन्सा सिँचाइ कुलो निर्माण तथा कृषि उत्पादकत्व वृद्धि आयोजना",
        "nameEn": "Gunsa Irrigation Canal Construction & Agro Support",
        "wardNumber": 5,
        "ward_number": 5,
        "sector": "सिँचाइ तथा ऊर्जा",
        "status": "ongoing",
        "budget": 1800000.0,
        "allocatedBudget": 1800000.0,
        "expenditureAmount": 1200000.0,
        "fundingSource": "वडास्तरीय बजेट",
        "budgetSource": "वडास्तरीय बजेट",
        "budget_source": "वडास्तरीय बजेट",
        "fiscalYear": "२०८१/०८२",
        "fiscal_year": "२०८१/०८२",
        "level": "वडास्तरीय",
        "marfat": "उपभोक्ता समिति",
        "startDateBs": "२०८१-०५-१०",
        "completionDateBs": "२०८१-१०-३०",
        "agreementDateBs": "२०८१-०५-०१",
        "agreementStatus": "सम्झौता भई कार्य प्रारम्भ",
        "committeeName": "गुन्सा सिँचाइ कुलो उपभोक्ता समिति",
        "committeeChair": "कृष्ण बहादुर पण्डित",
        "committeeSecretary": "गीता न्यौपाने",
        "committeeTreasurer": "हरि प्रसाद पराजुली",
        "committeePhone": "९८४१६६७७८८",
        "palikaGrant": 1600000.0,
        "communityContribution": 200000.0,
        "totalAgreementAmount": 1800000.0,
        "paidAmount": 900000.0,
        "financialProgress": 50.0,
        "progressPercentage": 62.0,
        "physicalProgressPercent": 62.0,
        "physicalProgress": 62.0,
        "beneficiaryCount": 380,
        "householdsCount": 75,
        "location": "गुन्सा फाँट",
        "latitude": 27.9234,
        "longitude": 85.5801,
        "responsibleEngineer": "ई. सन्तोष अर्याल",
        "engineerPhone": "९८५१०२२३३४",
        "monitoringRecommendation": "approved_for_installment",
        "remarks": "६०० मिटर पक्की कुलो ढलान सम्पन्न",
    },
    {
        "id": "proj-w6-01",
        "projectCode": "PPK-W06-2081-AD06",
        "project_code": "PPK-W06-2081-AD06",
        "name": "थाङपालधाप गाउँपालिका प्रशासनिक परिसर पर्खाल तथा ल्यान्डस्केपिङ",
        "nameEn": "Thangpaldhap Municipal Complex Compound Wall & Landscaping",
        "wardNumber": 6,
        "ward_number": 6,
        "sector": "भवन तथा सहरी विकास",
        "status": "ongoing",
        "budget": 2800000.0,
        "allocatedBudget": 2800000.0,
        "expenditureAmount": 1950000.0,
        "fundingSource": "गाउँपालिका आन्तरिक स्रोत",
        "budgetSource": "गाउँपालिका आन्तरिक स्रोत",
        "budget_source": "गाउँपालिका आन्तरिक स्रोत",
        "fiscalYear": "२०८१/०८२",
        "fiscal_year": "२०८१/०८२",
        "level": "गाउँपालिकास्तरीय",
        "marfat": "उपभोक्ता समिति",
        "startDateBs": "२०८१-०४-२५",
        "completionDateBs": "२०८१-०९-१५",
        "agreementDateBs": "२०८१-०४-१५",
        "agreementStatus": "सम्झौता भई कार्य प्रारम्भ",
        "committeeName": "प्रशासनिक परिसर सौन्दर्यीकरण समिति",
        "committeeChair": "सुरेश कुमार श्रेष्ठ",
        "committeeSecretary": "सुनिता तामाङ",
        "committeeTreasurer": "चन्द्र बहादुर थापा",
        "committeePhone": "९८४१२२९९००",
        "palikaGrant": 2500000.0,
        "communityContribution": 300000.0,
        "totalAgreementAmount": 2800000.0,
        "paidAmount": 1600000.0,
        "financialProgress": 57.0,
        "progressPercentage": 70.0,
        "physicalProgressPercent": 70.0,
        "physicalProgress": 70.0,
        "beneficiaryCount": 21000,
        "householdsCount": 4200,
        "location": "थाङपालधाप गाउँपालिका केन्द्र",
        "latitude": 27.9398,
        "longitude": 85.5921,
        "responsibleEngineer": "ई. सुवास खतिवडा",
        "engineerPhone": "९८४१५५६६७७",
        "monitoringRecommendation": "approved_for_installment",
        "remarks": "पर्खाल तथा मुख्य प्रवेशद्वार निर्माण कार्य अन्तिम चरणमा",
    },
    {
        "id": "proj-w7-01",
        "projectCode": "PPK-W07-2081-RD07",
        "project_code": "PPK-W07-2081-RD07",
        "name": "भोटेनाम्लाङ-तिपेनी बजार मुख्य सडक पक्की नाली तथा आरसीसी ढलान",
        "nameEn": "Bhotenamlang-Tipeni Market Road Drainage & RCC Pavement",
        "wardNumber": 7,
        "ward_number": 7,
        "sector": "पूर्वाधार (सडक)",
        "status": "ongoing",
        "budget": 3200000.0,
        "allocatedBudget": 3200000.0,
        "expenditureAmount": 2100000.0,
        "fundingSource": "प्रदेश विशेष अनुदान",
        "budgetSource": "प्रदेश विशेष अनुदान",
        "budget_source": "प्रदेश विशेष अनुदान",
        "fiscalYear": "२०८१/०८२",
        "fiscal_year": "२०८१/०८२",
        "level": "गाउँपालिकास्तरीय",
        "marfat": "उपभोक्ता समिति",
        "startDateBs": "२०८१-०५-०१",
        "completionDateBs": "२०८१-१०-२०",
        "agreementDateBs": "२०८१-०४-२०",
        "agreementStatus": "सम्झौता भई कार्य प्रारम्भ",
        "committeeName": "तिपेनी बजार ढलान उपभोक्ता समिति",
        "committeeChair": "टेक बहादुर तामाङ",
        "committeeSecretary": "राजु दनुवार",
        "committeeTreasurer": "सविता श्रेष्ठ",
        "committeePhone": "९८४९३३२२११",
        "palikaGrant": 2800000.0,
        "communityContribution": 400000.0,
        "totalAgreementAmount": 3200000.0,
        "paidAmount": 1800000.0,
        "financialProgress": 56.0,
        "progressPercentage": 65.0,
        "physicalProgressPercent": 65.0,
        "physicalProgress": 65.0,
        "beneficiaryCount": 1400,
        "householdsCount": 280,
        "location": "तिपेनी मुख्य बजार",
        "latitude": 27.9117,
        "longitude": 85.5692,
        "responsibleEngineer": "ई. सन्तोष अर्याल",
        "engineerPhone": "९८५१०२२३३४",
        "monitoringRecommendation": "approved_for_installment",
        "remarks": "बजार क्षेत्रमा ३५० मिटर नाली र ढलान कार्य जारी",
    },
    {
        "id": "proj-w8-01",
        "projectCode": "PPK-W08-2081-BR08",
        "project_code": "PPK-W08-2081-BR08",
        "name": "लाँगर्चे खोला झोलुङ्गे पुल तथा सुरक्षित गोरेटो बाटो निर्माण",
        "nameEn": "Langarche Suspension Bridge & Safe Trail Construction",
        "wardNumber": 8,
        "ward_number": 8,
        "sector": "पूर्वाधार (पुल/पदमार्ग)",
        "status": "planned",
        "budget": 2000000.0,
        "allocatedBudget": 2000000.0,
        "expenditureAmount": 0.0,
        "fundingSource": "गाउँपालिका आन्तरिक स्रोत",
        "budgetSource": "गाउँपालिका आन्तरिक स्रोत",
        "budget_source": "गाउँपालिका आन्तरिक स्रोत",
        "fiscalYear": "२०८१/०८२",
        "fiscal_year": "२०८१/०८२",
        "level": "वडास्तरीय",
        "marfat": "उपभोक्ता समिति",
        "startDateBs": "२०८१-०६-०१",
        "completionDateBs": "२०८१-११-३०",
        "agreementDateBs": "२०८१-०५-२५",
        "agreementStatus": "सम्झौता हुन बाँकी",
        "committeeName": "लाँगर्चे खोला झोलुङ्गे पुल उपभोक्ता समिति",
        "committeeChair": "ईश्वर पाण्डे",
        "committeeSecretary": "कमल गुरुङ",
        "committeeTreasurer": "पार्वती खत्री",
        "committeePhone": "९८५१०१२३०९",
        "palikaGrant": 1800000.0,
        "communityContribution": 200000.0,
        "totalAgreementAmount": 2000000.0,
        "paidAmount": 0.0,
        "financialProgress": 0.0,
        "progressPercentage": 0.0,
        "physicalProgressPercent": 0.0,
        "physicalProgress": 0.0,
        "beneficiaryCount": 520,
        "householdsCount": 105,
        "location": "लाँगर्चे खोला दोभान",
        "latitude": 27.9087,
        "longitude": 85.5745,
        "responsibleEngineer": "ई. सुवास खतिवडा",
        "engineerPhone": "९८४१५५६६७७",
        "monitoringRecommendation": "pending",
        "remarks": "उपभोक्ता भेला सम्पन्न भई सम्झौताको प्रक्रियामा रहेको",
    }
]

def _to_camel_project(p: Any) -> Dict[str, Any]:
    if isinstance(p, dict):
        d = dict(p)
    else:
        d = {
            "id": getattr(p, "id", str(uuid.uuid4())),
            "projectCode": getattr(p, "project_code", ""),
            "name": getattr(p, "name", ""),
            "nameEn": getattr(p, "name_en", None),
            "description": getattr(p, "description", None),
            "wardNumber": getattr(p, "ward_number", 1),
            "sector": getattr(p, "sector", "पूर्वाधार"),
            "status": getattr(p, "status", "planned"),
            "budget": float(getattr(p, "budget", 0) or 0),
            "allocatedBudget": float(getattr(p, "budget", 0) or 0),
            "fundingSource": getattr(p, "funding_source", None),
            "fiscalYear": getattr(p, "fiscal_year", "२०८१/०८२"),
            "startDate": str(getattr(p, "start_date", "") or ""),
            "completionDate": str(getattr(p, "completion_date", "") or ""),
            "contractor": getattr(p, "contractor", None),
            "contractorName": getattr(p, "contractor", None),
            "contractorPan": getattr(p, "contractor_pan", None),
            "startDateBs": getattr(p, "start_date_bs", None),
            "workOrderNumber": getattr(p, "work_order_number", None),
            "workOrderDateBs": getattr(p, "work_order_date_bs", None),
            "contingencyRatePercent": float(getattr(p, "contingency_rate_percent", 3.0) or 3.0),
            "contingencyAmount": float(getattr(p, "contingency_amount", 0) or 0),
            "maintenanceFundPercent": float(getattr(p, "maintenance_fund_percent", 3.0) or 3.0),
            "objective": getattr(p, "objective", None),
            "chalaniNo": getattr(p, "chalani_no", None),
            "committeeViceChair": getattr(p, "committee_vice_chair", None),
            "committeeFormationDateBs": getattr(p, "committee_formation_date_bs", None),
            "committeeFormationAttendees": getattr(p, "committee_formation_attendees", 0),
            "monitoringCommitteeMembers": getattr(p, "monitoring_committee_members", None) or [],
            "signatories": getattr(p, "signatories", None),
            "agreementTerms": getattr(p, "agreement_terms", None),
            "beneficiaryHouseholds": getattr(p, "beneficiary_households", 0),
            "beneficiaryFemale": getattr(p, "beneficiary_female", 0),
            "beneficiaryMale": getattr(p, "beneficiary_male", 0),
            "progressPercentage": float(getattr(p, "progress_percentage", 0) or 0),
            "physicalProgressPercent": float(getattr(p, "progress_percentage", 0) or 0),
            "physicalProgress": float(getattr(p, "progress_percentage", 0) or 0),
            "beneficiaryCount": getattr(p, "beneficiary_count", 0),
            "latitude": getattr(p, "latitude", None),
            "longitude": getattr(p, "longitude", None),
            "location": getattr(p, "location", None),
            "isPublic": getattr(p, "is_public", True),
            "marfat": getattr(p, "marfat", "उपभोक्ता समिति"),
            "executionMethod": getattr(p, "execution_method", None) or getattr(p, "marfat", "उपभोक्ता समिति"),
            "level": getattr(p, "level", "गाउँपालिकास्तरीय"),
            "officeCost": float(getattr(p, "office_cost", 0) or getattr(p, "budget", 0) or 0),
            "committeeCost": float(getattr(p, "committee_cost", 0) or 0),
            "agreementDateBs": getattr(p, "agreement_date_bs", None),
            "completionDateBs": getattr(p, "completion_date_bs", None),
            "committeeName": getattr(p, "committee_name", None),
            "committeeChair": getattr(p, "committee_chair", None),
            "committeeSecretary": getattr(p, "committee_secretary", None),
            "committeeTreasurer": getattr(p, "committee_treasurer", None),
            "committeePhone": getattr(p, "committee_phone", None),
            "palikaGrant": float(getattr(p, "palika_grant", 0) or 0),
            "communityContribution": float(getattr(p, "community_contribution", 0) or 0),
            "totalAgreementAmount": float(getattr(p, "total_agreement_amount", 0) or 0),
            "paidAmount": float(getattr(p, "paid_amount", 0) or 0),
            "financialProgress": float(getattr(p, "financial_progress", 0) or 0),
            "agreementStatus": getattr(p, "agreement_status", "सम्झौता हुन बाँकी"),
            "budgetSource": getattr(p, "budget_source", None),
            "budgetSubHead": getattr(p, "budget_sub_head", None),
            "budgetId": getattr(p, "budget_id", None),
            "procurementId": getattr(p, "procurement_id", None),
            "procurementNo": getattr(p, "procurement_no", None),
            "contractDetails": getattr(p, "contract_details", None),
            "sourceActionPlanId": (
                (getattr(p, "contract_details", None) or {}).get("sourceActionPlanId")
                if isinstance(getattr(p, "contract_details", None), dict)
                else None
            ),
            "remarks": getattr(p, "remarks", None),
            "responsibleEngineer": getattr(p, "responsible_engineer", None),
            "engineerPhone": getattr(p, "engineer_phone", None),
            "monitoringRecommendation": getattr(p, "monitoring_recommendation", "pending"),
            "approvalStage": getattr(p, "approval_stage", "draft") or "draft",
            "approvalHistory": getattr(p, "approval_history", None) or [],
            "boqItems": getattr(p, "boq_items", None) or [],
            "installmentDetails": getattr(p, "installment_details", None) or [],
            "installments": getattr(p, "installment_details", None) or [],
            "monitoringRecords": getattr(p, "monitoring_records", None) or [],
            "measurementBook": getattr(p, "measurement_book", None) or [],
            "measurementBooks": getattr(p, "measurement_book", None) or [],
            "socialAudit": getattr(p, "social_audit", None),
            "farfarakDetails": getattr(p, "farfarak_details", None),
            "virementDetails": getattr(p, "virement_details", None),
            "committeeBankDetails": getattr(p, "committee_bank_details", None),
            "committeeMembers": getattr(p, "committee_members", None) or [],
            "technicalEstimateAmount": float(getattr(p, "technical_estimate_amount", 0) or 0),
            "expenditureAmount": float(getattr(p, "paid_amount", 0) or 0),
            "photos": getattr(p, "photos", None) or [],
            "documents": getattr(p, "documents", None) or [],
            "timeExtensions": getattr(p, "time_extensions", None) or [],
            "smsLogs": getattr(p, "sms_logs", None) or [],
            "createdAt": getattr(p, "created_at", datetime.utcnow()).isoformat() if hasattr(getattr(p, "created_at", None), "isoformat") else str(getattr(p, "created_at", "")),
        }

    # Ensure camelCase aliases exist
    if "ward_number" in d and "wardNumber" not in d: d["wardNumber"] = d["ward_number"]
    if "project_code" in d and "projectCode" not in d: d["projectCode"] = d["project_code"]
    if "funding_source" in d and "fundingSource" not in d: d["fundingSource"] = d["funding_source"]
    if "fiscal_year" in d and "fiscalYear" not in d: d["fiscalYear"] = d["fiscal_year"]
    if "budget_source" in d and "budgetSource" not in d: d["budgetSource"] = d["budget_source"]
    if "budget" in d and "allocatedBudget" not in d: d["allocatedBudget"] = d["budget"]
    if "progress_percentage" in d and "progressPercentage" not in d: d["progressPercentage"] = d["progress_percentage"]
    if "progressPercentage" in d and "physicalProgressPercent" not in d: d["physicalProgressPercent"] = d["progressPercentage"]
    if "progressPercentage" in d and "physicalProgress" not in d: d["physicalProgress"] = d["progressPercentage"]
    return d

def _get_projects_dataset(db: Session, ctx: TenantContext) -> List[Dict[str, Any]]:
    """Returns strictly live database Project records scoped to TenantContext (zero demo/hardcoded fallback)."""
    try:
        query = db.query(Project).filter(Project.deleted_at.is_(None))
        query = ctx.filter_query(query, Project)
        results = query.order_by(Project.created_at.desc()).all()
        return [_to_camel_project(p) for p in results]
    except Exception as exc:
        logger.warning("Failed to fetch projects dataset for tenant %s: %s", ctx.effective_tenant_id, exc)
        db.rollback()
        return []


# ---------------------------------------------------------------------------
# API Endpoints
# ---------------------------------------------------------------------------

@router.get("/stats/summary")
def get_project_stats_summary(
    fiscalYear: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    """Return municipal project summary statistics for dashboard and reports"""
    dataset = _get_projects_dataset(db, ctx)
    if fiscalYear and fiscalYear.lower() != "all":
        dataset = [p for p in dataset if str(p.get("fiscalYear", "")).strip() == fiscalYear.strip()]
    total_projects = len(dataset)
    completed = len([p for p in dataset if p.get("status") == "completed"])
    ongoing = len([p for p in dataset if p.get("status") == "ongoing"])
    planned = len([p for p in dataset if p.get("status") == "planned"])
    
    total_budget = sum(float(p.get("allocatedBudget", 0) or p.get("budget", 0) or 0) for p in dataset)
    total_expenditure = sum(float(p.get("expenditureAmount", 0) or p.get("paidAmount", 0) or 0) for p in dataset)
    avg_physical = (sum(float(p.get("progressPercentage", 0) or 0) for p in dataset) / total_projects) if total_projects else 0
    avg_financial = (total_expenditure / total_budget * 100) if total_budget else 0

    return {
        "totalProjects": total_projects,
        "completedProjects": completed,
        "ongoingProjects": ongoing,
        "plannedProjects": planned,
        "totalBudget": total_budget,
        "totalExpenditure": total_expenditure,
        "avgPhysicalProgress": round(avg_physical, 1),
        "avgFinancialProgress": round(avg_financial, 1),
    }


@router.get("", response_model=Dict[str, Any])
@router.get("/", response_model=Dict[str, Any])
def get_projects(
    fiscalYear: Optional[str] = Query(None, alias="fiscalYear"),
    level: Optional[str] = Query(None),
    budgetSource: Optional[str] = Query(None, alias="budgetSource"),
    search: Optional[str] = Query(None),
    wardNumber: Optional[int] = Query(None, alias="wardNumber"),
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    """
    Get filtered list of municipal projects.
    Returns: { "data": [...projects], "total": count }
    """
    dataset = _get_projects_dataset(db, ctx)

    filtered = dataset
    if fiscalYear and fiscalYear.lower() != "all":
        filtered = [p for p in filtered if str(p.get("fiscalYear", "")).strip() == fiscalYear.strip()]
    if level and level.lower() != "all":
        filtered = [p for p in filtered if str(p.get("level", "")).strip() == level.strip()]
    if budgetSource and budgetSource.lower() != "all":
        filtered = [p for p in filtered if budgetSource.lower() in str(p.get("budgetSource", "")).lower() or budgetSource.lower() in str(p.get("fundingSource", "")).lower()]
    if wardNumber and wardNumber > 0:
        filtered = [p for p in filtered if p.get("wardNumber") == wardNumber or p.get("ward_number") == wardNumber]
    if status and status.lower() != "all":
        filtered = [p for p in filtered if str(p.get("status", "")).lower() == status.lower()]
    if search:
        s = search.strip().lower()
        filtered = [
            p for p in filtered
            if s in str(p.get("name", "")).lower()
            or s in str(p.get("projectCode", "")).lower()
            or s in str(p.get("location", "")).lower()
            or s in str(p.get("committeeName", "")).lower()
            or s in str(p.get("committeeChair", "")).lower()
            or s in str(p.get("sector", "")).lower()
        ]

    return {
        "data": filtered,
        "total": len(filtered),
    }


@router.get("/procurement-works-candidates", dependencies=[Depends(require_staff_access)])
def get_project_procurement_works_candidates(
    fiscalYear: Optional[str] = Query(None),
    fiscal_year: Optional[str] = Query(None),
    includeScope: Optional[str] = Query(None),
    include_scope: str = Query("all_works"),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Convenience mirror on `/api/v1/projects` returning construction Works candidates."""
    return get_works_sync_candidates(
        db=db,
        ctx=ctx,
        fiscal_year=fiscal_year or fiscalYear,
        include_scope=includeScope or include_scope or "all_works",
    )


@router.post("/sync-from-procurement", dependencies=[Depends(require_staff_access)])
def sync_projects_from_procurement_works(
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Convenience mirror on `/api/v1/projects` to sync Annual Procurement Plan Works into Projects."""
    fy = payload.get("fiscalYear") or payload.get("fiscal_year")
    plan_ids = payload.get("planIds") or payload.get("plan_ids")
    sync_all = bool(payload.get("syncAll", payload.get("sync_all", False)))
    include_scope = str(payload.get("includeScope") or payload.get("include_scope") or "all_works")
    update_existing = bool(payload.get("updateExistingBudget", False))
    if not plan_ids and not sync_all:
        raise HTTPException(
            status_code=400,
            detail="कम्तीमा एक निर्माण कार्य योजना (planIds) छान्नुहोस् वा syncAll: true पठाउनुहोस्।",
        )
    return sync_works_action_plans_to_projects(
        db=db,
        ctx=ctx,
        fiscal_year=str(fy).strip() if fy else None,
        plan_ids=plan_ids,
        sync_all=sync_all,
        include_scope=include_scope,
        update_existing_budget=update_existing,
        commit=True,
    )


@router.get("/{id}")
def get_project_by_id(id: str, db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    """Get project details by UUID or projectCode"""
    try:
        query = db.query(Project).filter(Project.deleted_at.is_(None), (Project.id == id) | (Project.project_code == id))
        query = ctx.filter_query(query, Project)
        p = query.first()
        if p:
            return _to_camel_project(p)
    except Exception as exc:
        logger.warning("Failed to load project %s: %s", id, exc)
        db.rollback()

    raise HTTPException(status_code=404, detail="Project not found (आयोजना फेला परेन)")



@router.post("", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_staff_access)])
@router.post("/", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_staff_access)])
def create_project(data: Dict[str, Any], db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    """Register a new municipal project or agreement"""
    proj_id = str(uuid.uuid4())
    ward_num = int(data.get("wardNumber") or data.get("ward_number") or 1)
    from core.permissions import is_central_admin
    short_hash = uuid.uuid4().hex[:4].upper()
    eff_tenant = (
        (data.get("tenant_id") or data.get("tenantId") or (None if ctx.is_all else ctx.tenant_subdomain))
        if (ctx.current_user and is_central_admin(ctx.current_user))
        else (None if ctx.is_all else ctx.tenant_subdomain)
    )
    proj_code = data.get("projectCode") or data.get("project_code") or f"PRJ-W{ward_num:02d}-2081-{short_hash}"
    name = data.get("name") or "नयाँ विकास आयोजना"
    sector = data.get("sector") or "पूर्वाधार"
    budget_val = float(data.get("budget") or data.get("allocatedBudget") or 0.0)

    try:
        db_p = Project(
            id=proj_id,
            tenant_id=eff_tenant,
            project_code=proj_code,
            name=name,
            name_en=data.get("nameEn") or data.get("name_en"),
            description=data.get("description"),
            ward_number=ward_num,
            sector=sector,
            status=data.get("status", "planned"),
            budget=budget_val,
            funding_source=data.get("fundingSource") or data.get("funding_source") or data.get("budgetSource"),
            fiscal_year=normalize_nepali_fy(data.get("fiscalYear") or data.get("fiscal_year")) or get_tenant_active_fiscal_year(db, ctx),
            contractor=data.get("contractor") or data.get("contractorName"),
            contractor_pan=data.get("contractorPan") or data.get("contractor_pan"),
            progress_percentage=float(data.get("progressPercentage") or data.get("physicalProgressPercent") or 0.0),
            beneficiary_count=int(data.get("beneficiaryCount") or 0),
            latitude=float(data.get("latitude")) if data.get("latitude") is not None else None,
            longitude=float(data.get("longitude")) if data.get("longitude") is not None else None,
            location=data.get("location"),
            is_public=data.get("isPublic", True),
            marfat=data.get("marfat", "उपभोक्ता समिति"),
            execution_method=data.get("executionMethod") or data.get("marfat", "उपभोक्ता समिति"),
            level=data.get("level", "गाउँपालिकास्तरीय"),
            objective=data.get("objective"),
            chalani_no=data.get("chalaniNo"),
            start_date_bs=data.get("startDateBs") or data.get("start_date_bs"),
            agreement_date_bs=data.get("agreementDateBs") or data.get("agreement_date_bs"),
            completion_date_bs=data.get("completionDateBs") or data.get("completion_date_bs"),
            office_cost=float(data.get("officeCost") or budget_val),
            committee_cost=float(data.get("committeeCost") or 0.0),
            contingency_rate_percent=float(data.get("contingencyRatePercent") or 3.0),
            contingency_amount=float(data.get("contingencyAmount") or 0.0),
            procurement_no=data.get("procurementNo") or data.get("procurement_no"),
            procurement_id=data.get("procurementId") or data.get("procurement_id"),
            contract_details=data.get("contractDetails"),
            signatories=data.get("signatories"),
            remarks=data.get("remarks"),
            committee_name=data.get("committeeName") or data.get("committee_name"),
            committee_chair=data.get("committeeChair") or data.get("committee_chair"),
            committee_secretary=data.get("committeeSecretary") or data.get("committee_secretary"),
            committee_treasurer=data.get("committeeTreasurer") or data.get("committee_treasurer"),
            committee_phone=data.get("committeePhone") or data.get("committee_phone"),
            palika_grant=float(data.get("palikaGrant") or 0.0),
            community_contribution=float(data.get("communityContribution") or 0.0),
            total_agreement_amount=float(data.get("totalAgreementAmount") or budget_val),
            paid_amount=float(data.get("paidAmount") or 0.0),
            financial_progress=float(data.get("financialProgress") or 0.0),
            agreement_status=data.get("agreementStatus", "सम्झौता हुन बाँकी"),
            budget_source=data.get("budgetSource") or data.get("budget_source"),
            budget_sub_head=data.get("budgetSubHead") or data.get("budget_sub_head"),
            responsible_engineer=data.get("responsibleEngineer") or data.get("responsible_engineer"),
            engineer_phone=data.get("engineerPhone") or data.get("engineer_phone"),
            monitoring_recommendation=data.get("monitoringRecommendation", "pending"),
            installment_details=data.get("installmentDetails"),
            monitoring_records=data.get("monitoringRecords"),
            measurement_book=data.get("measurementBook"),
            social_audit=data.get("socialAudit"),
            farfarak_details=data.get("farfarakDetails"),
        )
        db.add(db_p)
        db.commit()
        db.refresh(db_p)
        return _to_camel_project(db_p)
    except Exception as exc:
        logger.warning("Failed to persist new project %s; using fallback payload: %s", proj_code, exc)
        db.rollback()
        new_item = {
            "id": proj_id,
            "projectCode": proj_code,
            "name": name,
            "wardNumber": ward_num,
            "sector": sector,
            "budget": budget_val,
            "allocatedBudget": budget_val,
            **data
        }
        INITIAL_PROJECTS.insert(0, new_item)
        return _to_camel_project(new_item)


@router.post("/bulk-import", dependencies=[Depends(require_staff_access)])
def bulk_import_projects(
    items: List[Dict[str, Any]],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    """
    Bulk import projects from SuTRA or planning Excel sheets.
    """
    imported = 0
    eff_tenant = ctx.effective_tenant_id
    for item in items:
        proj_id = item.get("id") or str(uuid.uuid4())
        proj_code = item.get("projectCode") or item.get("project_code") or f"PRJ-{uuid.uuid4().hex[:6].upper()}"
        budget_val = float(item.get("budget") or item.get("allocatedBudget") or 0)
        
        db_p = Project(
            id=proj_id,
            tenant_id=eff_tenant,
            project_code=proj_code,
            name=item.get("name") or "योजना",
            name_en=item.get("nameEn") or item.get("name_en"),
            description=item.get("description", ""),
            ward_number=int(item.get("wardNumber") or item.get("ward_number") or 1),
            sector=item.get("sector") or "पूर्वाधार विकास",
            status=item.get("status") or "planned",
            budget=budget_val,
            funding_source=item.get("fundingSource") or item.get("budgetSource") or "गाउँपालिका आन्तरिक स्रोत",
            fiscal_year=normalize_nepali_fy(item.get("fiscalYear") or item.get("fiscal_year")) or get_tenant_active_fiscal_year(db, ctx),
            contractor=item.get("contractor") or item.get("committeeName") or "उपभोक्ता समिति",
            progress_percentage=float(item.get("progressPercentage") or item.get("physicalProgress") or 0),
            beneficiary_count=int(item.get("beneficiaryCount") or 0),
            level=item.get("level") or "गाउँपालिकास्तरीय",
            committee_name=item.get("committeeName") or item.get("committee_name"),
            committee_chair=item.get("committeeChair") or item.get("committee_chair"),
            palika_grant=float(item.get("palikaGrant") or budget_val),
            community_contribution=float(item.get("communityContribution") or 0),
            total_agreement_amount=float(item.get("totalAgreementAmount") or budget_val),
            paid_amount=float(item.get("paidAmount") or 0),
            agreement_status=item.get("agreementStatus") or "सम्झौता सम्पन्न",
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow()
        )
        db.add(db_p)
        imported += 1

    db.commit()
    return {"success": True, "message": f"Successfully imported {imported} projects", "count": imported}


@router.put("/{id}", dependencies=[Depends(require_staff_access)])
def update_project(
    id: str, 
    data: Dict[str, Any], 
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    """Update project details, agreement, or monitoring progress"""
    try:
        query = db.query(Project).filter((Project.id == id) | (Project.project_code == id))
        query = ctx.filter_query(query, Project)
        p = query.first()
        if p:
            if "name" in data: p.name = data["name"]
            if "wardNumber" in data: p.ward_number = int(data["wardNumber"])
            if "sector" in data: p.sector = data["sector"]
            if "status" in data: p.status = data["status"]
            if "budget" in data: p.budget = float(data["budget"])
            if "allocatedBudget" in data: p.budget = float(data["allocatedBudget"])
            if "progressPercentage" in data: p.progress_percentage = float(data["progressPercentage"])
            if "physicalProgressPercent" in data: p.progress_percentage = float(data["physicalProgressPercent"])
            if "agreementDateBs" in data: p.agreement_date_bs = data["agreementDateBs"]
            if "completionDateBs" in data: p.completion_date_bs = data["completionDateBs"]
            if "startDateBs" in data: p.start_date_bs = data["startDateBs"]
            if "marfat" in data:
                p.marfat = data["marfat"]
                if "executionMethod" not in data:
                    p.execution_method = data["marfat"]
            if "executionMethod" in data: p.execution_method = data["executionMethod"]
            if "contractor" in data: p.contractor = data["contractor"]
            if "contractorName" in data: p.contractor = data["contractorName"]
            if "contractorPan" in data: p.contractor_pan = data["contractorPan"]
            if "procurementNo" in data: p.procurement_no = data["procurementNo"]
            if "procurementId" in data: p.procurement_id = data["procurementId"]
            if "contractDetails" in data and isinstance(data["contractDetails"], dict):
                merged_cd = dict(p.contract_details) if isinstance(p.contract_details, dict) else {}
                merged_cd.update(data["contractDetails"])
                p.contract_details = merged_cd
            if "location" in data: p.location = data["location"]
            if "level" in data: p.level = data["level"]
            if "objective" in data: p.objective = data["objective"]
            if "chalaniNo" in data: p.chalani_no = data["chalaniNo"]
            if "workOrderNumber" in data: p.work_order_number = data["workOrderNumber"]
            if "workOrderDateBs" in data: p.work_order_date_bs = data["workOrderDateBs"]
            if "budgetSource" in data: p.budget_source = data["budgetSource"]
            if "fundingSource" in data: p.funding_source = data["fundingSource"]
            if "budgetSubHead" in data: p.budget_sub_head = data["budgetSubHead"]
            if "officeCost" in data: p.office_cost = float(data["officeCost"] or 0)
            if "committeeCost" in data: p.committee_cost = float(data["committeeCost"] or 0)
            if "laborContribution" in data: p.labor_contribution = float(data["laborContribution"] or 0)
            if "contingencyRatePercent" in data: p.contingency_rate_percent = float(data["contingencyRatePercent"] or 0)
            if "contingencyAmount" in data: p.contingency_amount = float(data["contingencyAmount"] or 0)
            if "maintenanceFundPercent" in data: p.maintenance_fund_percent = float(data["maintenanceFundPercent"] or 0)
            if "remarks" in data: p.remarks = data["remarks"]
            if "committeeName" in data: p.committee_name = data["committeeName"]
            if "committeeChair" in data: p.committee_chair = data["committeeChair"]
            if "committeeViceChair" in data: p.committee_vice_chair = data["committeeViceChair"]
            if "committeeSecretary" in data: p.committee_secretary = data["committeeSecretary"]
            if "committeeTreasurer" in data: p.committee_treasurer = data["committeeTreasurer"]
            if "committeePhone" in data: p.committee_phone = data["committeePhone"]
            if "committeeFormationDateBs" in data: p.committee_formation_date_bs = data["committeeFormationDateBs"]
            if "committeeFormationAttendees" in data: p.committee_formation_attendees = int(data["committeeFormationAttendees"] or 0)
            if "monitoringCommitteeMembers" in data: p.monitoring_committee_members = data["monitoringCommitteeMembers"]
            if "signatories" in data: p.signatories = data["signatories"]
            if "agreementTerms" in data: p.agreement_terms = data["agreementTerms"]
            if "beneficiaryCount" in data: p.beneficiary_count = int(data["beneficiaryCount"] or 0)
            if "beneficiaryHouseholds" in data: p.beneficiary_households = int(data["beneficiaryHouseholds"] or 0)
            if "beneficiaryFemale" in data: p.beneficiary_female = int(data["beneficiaryFemale"] or 0)
            if "beneficiaryMale" in data: p.beneficiary_male = int(data["beneficiaryMale"] or 0)
            if "palikaGrant" in data: p.palika_grant = float(data["palikaGrant"])
            if "communityContribution" in data: p.community_contribution = float(data["communityContribution"])
            if "totalAgreementAmount" in data: p.total_agreement_amount = float(data["totalAgreementAmount"])
            if "paidAmount" in data: p.paid_amount = float(data["paidAmount"])
            if "financialProgress" in data: p.financial_progress = float(data["financialProgress"])
            if "agreementStatus" in data: p.agreement_status = data["agreementStatus"]
            if "responsibleEngineer" in data: p.responsible_engineer = data["responsibleEngineer"]
            if "engineerPhone" in data: p.engineer_phone = data["engineerPhone"]
            if "monitoringRecommendation" in data: p.monitoring_recommendation = data["monitoringRecommendation"]
            if "installmentDetails" in data: p.installment_details = data["installmentDetails"]
            if "installments" in data: p.installment_details = data["installments"]
            if "monitoringRecords" in data: p.monitoring_records = data["monitoringRecords"]
            if "measurementBook" in data: p.measurement_book = data["measurementBook"]
            if "measurementBooks" in data: p.measurement_book = data["measurementBooks"]
            if "boqItems" in data: p.boq_items = data["boqItems"]
            if "technicalEstimateAmount" in data: p.technical_estimate_amount = float(data["technicalEstimateAmount"] or 0)
            if "socialAudit" in data: p.social_audit = data["socialAudit"]
            if "farfarakDetails" in data: p.farfarak_details = data["farfarakDetails"]
            if "virementDetails" in data: p.virement_details = data["virementDetails"]
            if "committeeBankDetails" in data: p.committee_bank_details = data["committeeBankDetails"]
            if "committeeMembers" in data: p.committee_members = data["committeeMembers"]
            if "approvalStage" in data: p.approval_stage = data["approvalStage"]
            if "approvalHistory" in data: p.approval_history = data["approvalHistory"]
            if "photos" in data: p.photos = data["photos"]
            if "documents" in data: p.documents = data["documents"]
            if "timeExtensions" in data: p.time_extensions = data["timeExtensions"]
            if "smsLogs" in data: p.sms_logs = data["smsLogs"]
            if "completionDateBs" in data: p.completion_date_bs = data["completionDateBs"]
            db.commit()
            return _to_camel_project(p)
    except Exception as exc:
        logger.warning("Failed to update project %s: %s", id, exc)
        db.rollback()

    if "panchpokhari" in ctx.allowed_tenant_ids or ctx.is_all:
        for p in INITIAL_PROJECTS:
            if p["id"] == id or p.get("projectCode") == id or p.get("project_code") == id:
                p.update(data)
                return _to_camel_project(p)

    raise HTTPException(status_code=404, detail="Project not found")


@router.post("/{id}/time-extensions", dependencies=[Depends(require_staff_access)])
def add_project_time_extension(
    id: str,
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    """Add a formal time extension to a project"""
    new_date = payload.get("extendedCompletionDateBs") or payload.get("newCompletionDateBs")
    if not new_date:
        raise HTTPException(status_code=400, detail="थप गरिएको नयाँ म्याद मिति अनिवार्य छ।")

    try:
        query = db.query(Project).filter((Project.id == id) | (Project.project_code == id))
        query = ctx.filter_query(query, Project)
        p = query.first()
        if p:
            exts = list(p.time_extensions or [])
            record = {
                "id": f"ext-{uuid.uuid4().hex[:8]}",
                "extensionNo": len(exts) + 1,
                "applicationDateBs": payload.get("applicationDateBs", ""),
                "applicantName": payload.get("applicantName", p.committee_name or "उपभोक्ता समिति"),
                "reason": payload.get("reason", "प्रतिकूल मौसम तथा प्राविधिक कारण"),
                "decisionLevel": payload.get("decisionLevel", "palika_executive"),
                "decisionDateBs": payload.get("decisionDateBs", ""),
                "decisionNumber": payload.get("decisionNumber", ""),
                "chalaniNo": payload.get("chalaniNo", ""),
                "previousCompletionDateBs": p.completion_date_bs or payload.get("previousCompletionDateBs", ""),
                "extendedCompletionDateBs": new_date,
                "extendedDays": int(payload.get("extendedDays") or 0),
                "physicalProgressAtRequest": float(payload.get("physicalProgressAtRequest") or (p.progress_percentage or 0)),
                "financialProgressAtRequest": float(payload.get("financialProgressAtRequest") or (p.paid_amount or 0)),
                "technicalRecommendation": payload.get("technicalRecommendation", "प्राविधिक शाखाबाट काम सम्पन्न गर्न म्याद थप उपयुक्त देखिएको सिफारिस"),
                "engineerName": payload.get("engineerName", p.responsible_engineer or ""),
                "status": payload.get("status", "approved"),
                "approvedBy": payload.get("approvedBy", ""),
                "remarks": payload.get("remarks", ""),
                "createdAt": datetime.utcnow().isoformat(),
            }
            exts.append(record)
            p.time_extensions = exts
            p.completion_date_bs = new_date
            db.commit()
            return _to_camel_project(p)
    except Exception as exc:
        logger.warning("Failed to add time extension to project %s: %s", id, exc)
        db.rollback()

    if "panchpokhari" in ctx.allowed_tenant_ids or ctx.is_all:
        for p in INITIAL_PROJECTS:
            if p["id"] == id or p.get("projectCode") == id or p.get("project_code") == id:
                exts = list(p.get("timeExtensions") or [])
                record = {
                    "id": f"ext-{uuid.uuid4().hex[:8]}",
                    "extensionNo": len(exts) + 1,
                    "applicationDateBs": payload.get("applicationDateBs", ""),
                    "applicantName": payload.get("applicantName", p.get("committeeName") or "उपभोक्ता समिति"),
                    "reason": payload.get("reason", "प्रतिकूल मौसम तथा प्राविधिक कारण"),
                    "decisionLevel": payload.get("decisionLevel", "palika_executive"),
                    "decisionDateBs": payload.get("decisionDateBs", ""),
                    "decisionNumber": payload.get("decisionNumber", ""),
                    "chalaniNo": payload.get("chalaniNo", ""),
                    "previousCompletionDateBs": p.get("completionDateBs", ""),
                    "extendedCompletionDateBs": new_date,
                    "extendedDays": int(payload.get("extendedDays") or 0),
                    "physicalProgressAtRequest": float(payload.get("physicalProgressAtRequest") or (p.get("progressPercentage") or 0)),
                    "financialProgressAtRequest": float(payload.get("financialProgressAtRequest") or (p.get("paidAmount") or 0)),
                    "technicalRecommendation": payload.get("technicalRecommendation", "प्राविधिक शाखाबाट काम सम्पन्न गर्न म्याद थप उपयुक्त देखिएको सिफारिस"),
                    "engineerName": payload.get("engineerName", p.get("responsibleEngineer", "")),
                    "status": payload.get("status", "approved"),
                    "approvedBy": payload.get("approvedBy", ""),
                    "remarks": payload.get("remarks", ""),
                    "createdAt": datetime.utcnow().isoformat(),
                }
                exts.append(record)
                p["timeExtensions"] = exts
                p["completionDateBs"] = new_date
                return _to_camel_project(p)

    raise HTTPException(status_code=404, detail="Project not found")


@router.post("/{id}/sms", dependencies=[Depends(require_staff_access)])
def send_project_sms(
    id: str, 
    payload: dict = Body(...), 
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    """Dispatch simulated Nepal Telecom / Sparrow SMS to committee or engineer and record audit log."""
    phone = str(payload.get("phone", "")).strip()
    message = str(payload.get("message", "")).strip()
    if not phone or not message:
        raise HTTPException(status_code=400, detail="Phone number and message are required")

    clean_phone = re.sub(r'[^0-9]', '', phone)
    if len(clean_phone) < 10:
        raise HTTPException(status_code=400, detail="Invalid Nepali mobile number (must be at least 10 digits)")

    sms_record = {
        "id": f"sms-{uuid.uuid4().hex[:8]}",
        "phone": clean_phone[-10:],
        "message": message,
        "recipientRole": payload.get("recipientRole", "पदाधिकारी"),
        "recipientName": payload.get("recipientName", "उपभोक्ता"),
        "templateKey": payload.get("templateKey", "general"),
        "status": "DELIVERED",
        "gateway": "Nepal Telecom (NTC) & Sparrow SMS Gateway",
        "sentAt": datetime.utcnow().isoformat(),
        "sentDateBs": payload.get("sentDateBs", "२०८१-०८-१०"),
    }

    try:
        query = db.query(Project).filter((Project.id == id) | (Project.project_code == id))
        query = ctx.filter_query(query, Project)
        p = query.first()
        if p:
            current_logs = list(p.sms_logs or [])
            current_logs.append(sms_record)
            p.sms_logs = current_logs
            db.commit()
            db.refresh(p)
            return _to_camel_project(p)
    except Exception as exc:
        logger.warning("Failed to append SMS log to project %s: %s", id, exc)
        db.rollback()

    if "panchpokhari" in ctx.allowed_tenant_ids or ctx.is_all:
        for p in INITIAL_PROJECTS:
            if p["id"] == id or p.get("projectCode") == id or p.get("project_code") == id:
                current_logs = list(p.get("smsLogs") or [])
                current_logs.append(sms_record)
                p["smsLogs"] = current_logs
                return _to_camel_project(p)

    raise HTTPException(status_code=404, detail="Project not found")


def _find_project_or_seed(id: str, db: Session, ctx: TenantContext):
    """Return (db_project, None) for the requested project ID within tenant scope (strictly live DB)."""
    try:
        query = db.query(Project).filter(Project.deleted_at.is_(None), (Project.id == id) | (Project.project_code == id))
        query = ctx.filter_query(query, Project)
        p = query.first()
        if p:
            return p, None
    except Exception as exc:
        logger.warning("Database lookup failed for project %s: %s", id, exc)
        db.rollback()
    raise HTTPException(status_code=404, detail="Project not found")


@router.post("/{id}/monitoring", dependencies=[Depends(require_staff_access)])
def add_project_monitoring(
    id: str,
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Record a field monitoring visit for a project."""
    record = {
        "id": payload.get("id") or f"mon-{uuid.uuid4().hex[:8]}",
        **payload,
        "recordedAt": payload.get("recordedAt") or datetime.utcnow().isoformat(),
    }
    p, seed = _find_project_or_seed(id, db, ctx)
    if p:
        items = list(p.monitoring_records or [])
        items.insert(0, record)
        p.monitoring_records = items
        if payload.get("progressObserved") is not None:
            p.progress_percentage = float(payload["progressObserved"])
        if payload.get("recommendation"):
            p.monitoring_recommendation = str(payload["recommendation"])
        db.commit()
        db.refresh(p)
        return _to_camel_project(p)
    items = list(seed.get("monitoringRecords") or [])
    items.insert(0, record)
    seed["monitoringRecords"] = items
    if payload.get("progressObserved") is not None:
        seed["progressPercentage"] = float(payload["progressObserved"])
    return _to_camel_project(seed)


@router.post("/{id}/boq", dependencies=[Depends(require_staff_access)])
def save_project_boq(
    id: str,
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Save BOQ items and optionally sync technical estimate amount."""
    boq_items = payload.get("boqItems") if isinstance(payload.get("boqItems"), list) else []
    sync_estimate = bool(payload.get("syncEstimate", True))
    total_est = sum(float(i.get("totalAmount") or i.get("amount") or 0) for i in boq_items if isinstance(i, dict))
    p, seed = _find_project_or_seed(id, db, ctx)
    if p:
        p.boq_items = boq_items
        if sync_estimate and total_est > 0:
            p.technical_estimate_amount = total_est
        db.commit()
        db.refresh(p)
        return _to_camel_project(p)
    seed["boqItems"] = boq_items
    if sync_estimate and total_est > 0:
        seed["technicalEstimateAmount"] = total_est
    return _to_camel_project(seed)


@router.post("/{id}/measurement-book", dependencies=[Depends(require_staff_access)])
def add_project_measurement_book(
    id: str,
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Append a Measurement Book (MB) entry and update physical progress."""
    entry = {
        "id": payload.get("id") or f"mb-{uuid.uuid4().hex[:8]}",
        **payload,
        "recordedAt": payload.get("recordedAt") or datetime.utcnow().isoformat(),
    }
    p, seed = _find_project_or_seed(id, db, ctx)
    if p:
        items = list(p.measurement_book or [])
        items.append(entry)
        p.measurement_book = items
        if payload.get("cumulativePhysicalPercent") is not None:
            p.progress_percentage = float(payload["cumulativePhysicalPercent"])
        db.commit()
        db.refresh(p)
        return _to_camel_project(p)
    items = list(seed.get("measurementBook") or [])
    items.append(entry)
    seed["measurementBook"] = items
    if payload.get("cumulativePhysicalPercent") is not None:
        seed["progressPercentage"] = float(payload["cumulativePhysicalPercent"])
    return _to_camel_project(seed)


@router.post("/{id}/installments", dependencies=[Depends(require_staff_access)])
def record_project_installment(
    id: str,
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Record a project payment installment and recalculate paidAmount & financialProgress."""
    entry = {
        "id": payload.get("id") or f"inst-{uuid.uuid4().hex[:8]}",
        **payload,
        "recordedAt": payload.get("recordedAt") or datetime.utcnow().isoformat(),
    }
    p, seed = _find_project_or_seed(id, db, ctx)
    if p:
        items = list(p.installment_details or [])
        items.append(entry)
        p.installment_details = items
        total_paid = sum(float(i.get("amount") or i.get("netPayable") or 0) for i in items if isinstance(i, dict))
        p.paid_amount = total_paid
        denom = float(p.total_agreement_amount or p.budget or 0)
        if denom > 0:
            p.financial_progress = round(min(100.0, (total_paid / denom) * 100.0), 2)
        db.commit()
        db.refresh(p)
        return _to_camel_project(p)
    items = list(seed.get("installmentDetails") or [])
    items.append(entry)
    seed["installmentDetails"] = items
    total_paid = sum(float(i.get("amount") or i.get("netPayable") or 0) for i in items if isinstance(i, dict))
    seed["paidAmount"] = total_paid
    denom = float(seed.get("totalAgreementAmount") or seed.get("budget") or 0)
    if denom > 0:
        seed["financialProgress"] = round(min(100.0, (total_paid / denom) * 100.0), 2)
    return _to_camel_project(seed)


@router.post("/{id}/social-audit", dependencies=[Depends(require_staff_access)])
def save_project_social_audit(
    id: str,
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Save social audit & public hearing record for a project."""
    p, seed = _find_project_or_seed(id, db, ctx)
    if p:
        p.social_audit = payload
        db.commit()
        db.refresh(p)
        return _to_camel_project(p)
    seed["socialAudit"] = payload
    return _to_camel_project(seed)


@router.post("/{id}/farfarak", dependencies=[Depends(require_staff_access)])
def process_project_farfarak(
    id: str,
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Process final project completion & clearance (फरफारक)."""
    done = bool(payload.get("isFarfarakDone", True))
    p, seed = _find_project_or_seed(id, db, ctx)
    if p:
        p.farfarak_details = {**payload, "processedAt": datetime.utcnow().isoformat()}
        if done:
            p.approval_stage = "completed"
            p.status = "completed"
            p.progress_percentage = 100
        db.commit()
        db.refresh(p)
        return _to_camel_project(p)
    seed["farfarakDetails"] = {**payload, "processedAt": datetime.utcnow().isoformat()}
    if done:
        seed["approvalStage"] = "completed"
        seed["status"] = "completed"
        seed["progressPercentage"] = 100
    return _to_camel_project(seed)


@router.post("/{id}/transfer-budget", dependencies=[Depends(require_staff_access)])
def transfer_project_budget(
    id: str,
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Record budget virement (रकमान्तर) or budget addition on a project and cascade to ActionPlan & Budget."""
    amount = float(payload.get("amount") or 0)
    if amount <= 0:
        raise HTTPException(status_code=400, detail="रकम ० भन्दा बढी हुनुपर्छ।")
    v_type = payload.get("type", "add")
    record = {
        "id": f"vir-{uuid.uuid4().hex[:8]}",
        "type": v_type,
        "amount": amount,
        "targetProjectId": payload.get("targetProjectId"),
        "remarks": payload.get("remarks", ""),
        "recordedAt": datetime.utcnow().isoformat(),
    }
    p, _seed = _find_project_or_seed(id, db, ctx)
    if p:
        history = list(p.virement_details or []) if isinstance(p.virement_details, list) else ([] if not p.virement_details else [p.virement_details])
        history.append(record)
        p.virement_details = history
        curr_budget = float(p.budget or 0)
        new_source_budget = curr_budget + amount if v_type == "add" else max(0.0, curr_budget - amount)

        target_proj = None
        new_target_budget = None
        if v_type == "transfer" and payload.get("targetProjectId"):
            target_proj = (
                ctx.filter_query(db.query(Project).filter(Project.deleted_at.is_(None)), Project)
                .filter(Project.id == payload["targetProjectId"])
                .first()
            )
            if target_proj:
                t_hist = list(target_proj.virement_details or []) if isinstance(target_proj.virement_details, list) else ([] if not target_proj.virement_details else [target_proj.virement_details])
                t_hist.append({
                    **record,
                    "direction": "incoming",
                    "sourceProjectId": p.id,
                })
                target_proj.virement_details = t_hist
                new_target_budget = float(target_proj.budget or 0) + amount

        cascade_info = cascade_budget_virement(
            db=db,
            ctx=ctx,
            source_project=p,
            new_source_budget=new_source_budget,
            target_project=target_proj,
            new_target_budget=new_target_budget,
        )
        db.commit()
        db.refresh(p)
        res = _to_camel_project(p)
        res["virementCascade"] = cascade_info
        return res
    raise HTTPException(status_code=404, detail="Project not found")


@router.post("/{id}/photos", dependencies=[Depends(require_staff_access)])
def add_project_photo(
    id: str,
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Attach a geo-tagged progress photo to a project."""
    photo = {
        "id": payload.get("id") or f"photo-{uuid.uuid4().hex[:8]}",
        **payload,
        "uploadedAt": payload.get("uploadedAt") or datetime.utcnow().isoformat(),
    }
    p, seed = _find_project_or_seed(id, db, ctx)
    if p:
        photos = list(p.photos or [])
        photos.insert(0, photo)
        p.photos = photos
        db.commit()
        db.refresh(p)
        return _to_camel_project(p)
    photos = list(seed.get("photos") or [])
    photos.insert(0, photo)
    seed["photos"] = photos
    return _to_camel_project(seed)


@router.delete("/{id}/photos/{photo_id}", dependencies=[Depends(require_staff_access)])
def delete_project_photo(
    id: str,
    photo_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Remove a photo from a project."""
    p, seed = _find_project_or_seed(id, db, ctx)
    if p:
        p.photos = [ph for ph in (p.photos or []) if str(ph.get("id")) != photo_id]
        db.commit()
        db.refresh(p)
        return _to_camel_project(p)
    seed["photos"] = [ph for ph in (seed.get("photos") or []) if str(ph.get("id")) != photo_id]
    return _to_camel_project(seed)


@router.post("/{id}/documents", dependencies=[Depends(require_staff_access)])
def add_project_document(
    id: str,
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Attach a document to a project."""
    doc = {
        "id": payload.get("id") or f"doc-{uuid.uuid4().hex[:8]}",
        **payload,
        "uploadedAt": payload.get("uploadedAt") or datetime.utcnow().isoformat(),
    }
    p, seed = _find_project_or_seed(id, db, ctx)
    if p:
        docs = list(p.documents or [])
        docs.insert(0, doc)
        p.documents = docs
        db.commit()
        db.refresh(p)
        return _to_camel_project(p)
    docs = list(seed.get("documents") or [])
    docs.insert(0, doc)
    seed["documents"] = docs
    return _to_camel_project(seed)


@router.delete("/{id}/documents/{doc_id}", dependencies=[Depends(require_staff_access)])
def delete_project_document(
    id: str,
    doc_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Delete a document from a project."""
    p, seed = _find_project_or_seed(id, db, ctx)
    if p:
        p.documents = [d for d in (p.documents or []) if str(d.get("id")) != doc_id]
        db.commit()
        db.refresh(p)
        return _to_camel_project(p)
    seed["documents"] = [d for d in (seed.get("documents") or []) if str(d.get("id")) != doc_id]
    return _to_camel_project(seed)


@router.post("/{id}/approval", dependencies=[Depends(require_staff_access)])
def submit_project_approval(
    id: str,
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Advance or return a project's approval workflow stage."""
    stages = ["draft", "ward_recommended", "technical_verified", "committee_formed", "agreement_signed", "ongoing", "completed"]
    decision = payload.get("decision", "approve")
    target_stage = payload.get("targetStage")
    remarks = payload.get("remarks", "")
    p, seed = _find_project_or_seed(id, db, ctx)
    curr_stage = (p.approval_stage if p else seed.get("approvalStage")) or "draft"
    if not target_stage:
        idx = stages.index(curr_stage) if curr_stage in stages else 0
        next_idx = min(len(stages) - 1, idx + 1) if decision == "approve" else max(0, idx - 1)
        target_stage = stages[next_idx]
    entry = {
        "id": f"apr-{uuid.uuid4().hex[:8]}",
        "fromStage": curr_stage,
        "toStage": target_stage,
        "stage": target_stage,
        "decision": decision,
        "remarks": remarks,
        "timestamp": datetime.utcnow().isoformat(),
    }
    if p:
        hist = list(p.approval_history or [])
        hist.insert(0, entry)
        p.approval_stage = target_stage
        p.approval_history = hist
        if target_stage == "completed":
            p.status = "completed"
        elif target_stage in ("agreement_signed", "ongoing"):
            p.status = "ongoing"
        db.commit()
        db.refresh(p)
        return _to_camel_project(p)
    hist = list(seed.get("approvalHistory") or [])
    hist.insert(0, entry)
    seed["approvalStage"] = target_stage
    seed["approvalHistory"] = hist
    return _to_camel_project(seed)


@router.post("/{id}/committee-bank", dependencies=[Depends(require_staff_access)])
def update_project_committee_bank(
    id: str,
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Update consumer committee bank details."""
    p, seed = _find_project_or_seed(id, db, ctx)
    if p:
        p.committee_bank_details = payload
        db.commit()
        db.refresh(p)
        return _to_camel_project(p)
    seed["committeeBankDetails"] = payload
    return _to_camel_project(seed)


@router.post("/{id}/committee-members", dependencies=[Depends(require_staff_access)])
def update_project_committee_members(
    id: str,
    payload: Any = Body(...),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Update consumer committee members list."""
    members = payload if isinstance(payload, list) else (payload.get("members", []) if isinstance(payload, dict) else [])
    p, seed = _find_project_or_seed(id, db, ctx)
    if p:
        p.committee_members = members
        db.commit()
        db.refresh(p)
        return _to_camel_project(p)
    seed["committeeMembers"] = members
    return _to_camel_project(seed)


@router.delete("/{id}", dependencies=[Depends(require_staff_access)])
def delete_project(
    id: str, 
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    """Delete a project record"""
    try:
        query = db.query(Project).filter((Project.id == id) | (Project.project_code == id))
        query = ctx.filter_query(query, Project)
        p = query.first()
        if p:
            db.delete(p)
            db.commit()
            return {"success": True, "message": "Project deleted successfully"}
    except Exception as exc:
        logger.warning("Failed to delete project %s: %s", id, exc)
        db.rollback()

    if "panchpokhari" in ctx.allowed_tenant_ids or ctx.is_all:
        global INITIAL_PROJECTS
        INITIAL_PROJECTS = [p for p in INITIAL_PROJECTS if p["id"] != id and p.get("projectCode") != id]
        return {"success": True, "message": "Project deleted successfully"}

    raise HTTPException(status_code=404, detail="Project not found")

