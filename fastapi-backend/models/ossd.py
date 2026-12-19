from datetime import datetime
import uuid
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import relationship
from core.database import Base


# अनुसूची-३ (दफा ४ को उपदफा ४) बमोजिमका ५ न्यूनतम सेवाकक्ष / डेस्कहरू
DEFAULT_OSSD_DESKS = [
    {
        "desk_code": "help_desk",
        "desk_name_np": "सेवाग्राही सहायता तथा सूचना डेस्क",
        "desk_name_en": "Citizen Help & Information Desk",
        "counter_no": "काउन्टर १",
        "step_order": 1,
        "responsibility_np": "सेवा, प्रक्रिया र आवश्यक कागजातबारे जानकारी दिने, निवेदन तयार/रुजु गर्ने, फोटोकपी/स्क्यान र गुनासो सहयोग",
    },
    {
        "desk_code": "darta_chalani",
        "desk_name_np": "दर्ता, चलानी तथा फाइल वर्गीकरण डेस्क",
        "desk_name_en": "Registration, Dispatch & File Classification Desk",
        "counter_no": "काउन्टर २",
        "step_order": 2,
        "responsibility_np": "निवेदन दर्ता, छुट्टै दर्ता नम्बर (Unique Registration No.) र टोकन प्रदान, विषयगत शाखामा स्वचालित पठाउने तथा चलानी",
    },
    {
        "desk_code": "subject_branch",
        "desk_name_np": "फाइल सञ्चालन डेस्क / विषयगत शाखा",
        "desk_name_en": "File Operation / Subject Branch Desk",
        "counter_no": "काउन्टर ३",
        "step_order": 3,
        "responsibility_np": "नागरिक बडापत्र बमोजिम कार्यसम्पादन, अन्तर-शाखा समन्वय र प्रगति अद्यावधिक",
    },
    {
        "desk_code": "revenue_desk",
        "desk_name_np": "राजस्व / आर्थिक प्रशासन डेस्क",
        "desk_name_en": "Revenue & Finance Administration Desk",
        "counter_no": "काउन्टर ४",
        "step_order": 4,
        "responsibility_np": "सेवा शुल्क र दस्तुर संकलन, POS / e-Payment वा बैंक काउन्टर मार्फत भुक्तानी र रसिद",
    },
    {
        "desk_code": "delivery_desk",
        "desk_name_np": "सेवा वितरण डेस्क",
        "desk_name_en": "Service Delivery Desk",
        "counter_no": "काउन्टर ५",
        "step_order": 5,
        "responsibility_np": "तयार भएका पत्र, सिफारिस तथा प्रमाणपत्र हस्तान्तरण र सेवाग्राही सन्तुष्टि संकलन",
    },
]

# दफा ५(४) र अनुसूची-१(ख) बमोजिमका प्राथमिकता वर्गहरू
PRIORITY_CATEGORIES = {
    "normal": {"label_np": "सामान्य सेवाग्राही", "label_en": "General Citizen", "is_priority": False, "prefix": "T"},
    "pregnant_lactating": {"label_np": "गर्भवती तथा सुत्केरी महिला", "label_en": "Pregnant / Lactating Woman", "is_priority": True, "prefix": "P"},
    "senior_citizen": {"label_np": "ज्येष्ठ नागरिक", "label_en": "Senior Citizen", "is_priority": True, "prefix": "P"},
    "disability": {"label_np": "अपाङ्गता भएका व्यक्ति", "label_en": "Person with Disability", "is_priority": True, "prefix": "P"},
    "infirm": {"label_np": "अशक्त व्यक्ति", "label_en": "Infirm / Differently Abled", "is_priority": True, "prefix": "P"},
    "woman_with_child_under_5": {"label_np": "५ वर्ष मुनिका नाबालक साथमा आएका महिला", "label_en": "Woman with Child Under 5", "is_priority": True, "prefix": "P"},
}


class OssdDesk(Base):
    """एकद्वार सेवाकेन्द्रका सेवाकक्ष / डेस्कहरू (अनुसूची-३)."""
    __tablename__ = "ossd_desks"
    __table_args__ = {"extend_existing": True}

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    tenant_id = Column(String, index=True, nullable=True)
    ward_number = Column(Integer, default=0, index=True)  # 0 = Palika OSSD Center
    desk_code = Column(String(40), index=True, nullable=False)
    desk_name_np = Column(String(200), nullable=False)
    desk_name_en = Column(String(200), nullable=True)
    counter_no = Column(String(40), nullable=False, default="काउन्टर १")
    step_order = Column(Integer, default=1)
    responsibility_np = Column(Text, nullable=True)
    assigned_staff_name = Column(String(160), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "tenantId": self.tenant_id,
            "wardNumber": int(self.ward_number or 0),
            "deskCode": self.desk_code,
            "deskNameNp": self.desk_name_np,
            "deskNameEn": self.desk_name_en or "",
            "counterNo": self.counter_no,
            "stepOrder": int(self.step_order or 1),
            "responsibilityNp": self.responsibility_np or "",
            "assignedStaffName": self.assigned_staff_name or "",
            "isActive": bool(self.is_active),
            "updatedAt": self.updated_at.isoformat() if self.updated_at else None,
        }


class OssdToken(Base):
    """एकद्वार सेवाकेन्द्र टोकन तथा पालो व्यवस्थापन (दफा ५(४), ५(५), ५(९), अनुसूची-४)."""
    __tablename__ = "ossd_tokens"
    __table_args__ = {"extend_existing": True}

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    tenant_id = Column(String, index=True, nullable=True)
    token_no = Column(String(30), index=True, nullable=False)
    token_date = Column(String(20), index=True, nullable=False)  # YYYY-MM-DD (UTC/NPT day key)
    ward_number = Column(Integer, default=0, index=True)

    citizen_name = Column(String(160), nullable=True)
    citizen_phone = Column(String(30), nullable=True)
    citizenship_no = Column(String(60), nullable=True)
    service_name = Column(String(200), nullable=False, default="सामान्य सेवा")
    service_category = Column(String(80), nullable=True)
    application_no = Column(String(80), index=True, nullable=True)

    priority_type = Column(String(40), default="normal", nullable=False)
    is_priority = Column(Boolean, default=False, index=True)

    current_desk_code = Column(String(40), default="help_desk", index=True)
    current_counter_no = Column(String(40), nullable=True)
    assigned_branch = Column(String(160), nullable=True)

    status = Column(String(30), default="waiting", index=True)  # waiting | called | serving | completed | no_show | cancelled
    estimated_wait_minutes = Column(Integer, default=10)
    sla_target_minutes = Column(Integer, default=30)

    issued_at = Column(DateTime, default=datetime.utcnow)
    called_at = Column(DateTime, nullable=True)
    service_started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)

    wait_minutes = Column(Float, nullable=True)
    total_service_minutes = Column(Float, nullable=True)
    is_within_sla = Column(Boolean, nullable=True)
    is_offline_backentry = Column(Boolean, default=False)

    remarks = Column(Text, nullable=True)
    created_by = Column(String(120), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    logs = relationship("OssdTokenLog", back_populates="token", cascade="all, delete-orphan", order_by="OssdTokenLog.created_at")

    def to_dict(self, include_logs: bool = False):
        p_meta = PRIORITY_CATEGORIES.get(self.priority_type or "normal", PRIORITY_CATEGORIES["normal"])
        desk_meta = next((d for d in DEFAULT_OSSD_DESKS if d["desk_code"] == self.current_desk_code), None)
        data = {
            "id": self.id,
            "tenantId": self.tenant_id,
            "tokenNo": self.token_no,
            "tokenDate": self.token_date,
            "wardNumber": int(self.ward_number or 0),
            "citizenName": self.citizen_name or "सेवाग्राही",
            "citizenPhone": self.citizen_phone or "",
            "citizenshipNo": self.citizenship_no or "",
            "serviceName": self.service_name or "सामान्य सेवा",
            "serviceCategory": self.service_category or "",
            "applicationNo": self.application_no or "",
            "priorityType": self.priority_type or "normal",
            "priorityLabelNp": p_meta["label_np"],
            "isPriority": bool(self.is_priority),
            "currentDeskCode": self.current_desk_code or "help_desk",
            "currentDeskNameNp": desk_meta["desk_name_np"] if desk_meta else (self.current_desk_code or ""),
            "currentStepOrder": desk_meta["step_order"] if desk_meta else 1,
            "currentCounterNo": self.current_counter_no or (desk_meta["counter_no"] if desk_meta else "काउन्टर १"),
            "assignedBranch": self.assigned_branch or "",
            "status": self.status or "waiting",
            "estimatedWaitMinutes": int(self.estimated_wait_minutes or 0),
            "slaTargetMinutes": int(self.sla_target_minutes or 30),
            "issuedAt": self.issued_at.isoformat() if self.issued_at else None,
            "calledAt": self.called_at.isoformat() if self.called_at else None,
            "serviceStartedAt": self.service_started_at.isoformat() if self.service_started_at else None,
            "completedAt": self.completed_at.isoformat() if self.completed_at else None,
            "waitMinutes": round(float(self.wait_minutes), 1) if self.wait_minutes is not None else None,
            "totalServiceMinutes": round(float(self.total_service_minutes), 1) if self.total_service_minutes is not None else None,
            "isWithinSla": self.is_within_sla,
            "isOfflineBackentry": bool(self.is_offline_backentry),
            "remarks": self.remarks or "",
            "createdAt": self.created_at.isoformat() if self.created_at else None,
            "updatedAt": self.updated_at.isoformat() if self.updated_at else None,
        }
        if include_logs:
            data["logs"] = [l.to_dict() for l in (self.logs or [])]
        return data


class OssdTokenLog(Base):
    """एकद्वार टोकनको डेस्क-स्तर इतिहास (Desk-to-Desk Handoff & SLA Audit)."""
    __tablename__ = "ossd_token_logs"
    __table_args__ = {"extend_existing": True}

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    tenant_id = Column(String, index=True, nullable=True)
    token_id = Column(String, ForeignKey("ossd_tokens.id", ondelete="CASCADE"), index=True, nullable=False)
    from_desk_code = Column(String(40), nullable=True)
    to_desk_code = Column(String(40), nullable=True)
    action = Column(String(40), nullable=False)  # issued | called | recalled | started | transferred | completed | no_show | cancelled
    counter_no = Column(String(40), nullable=True)
    acted_by = Column(String(160), nullable=True)
    duration_minutes = Column(Float, nullable=True)
    remarks = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    token = relationship("OssdToken", back_populates="logs")

    def to_dict(self):
        return {
            "id": self.id,
            "tokenId": self.token_id,
            "fromDeskCode": self.from_desk_code or "",
            "toDeskCode": self.to_desk_code or "",
            "action": self.action,
            "counterNo": self.counter_no or "",
            "actedBy": self.acted_by or "",
            "durationMinutes": round(float(self.duration_minutes), 1) if self.duration_minutes is not None else None,
            "remarks": self.remarks or "",
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }


SATISFACTION_LEVELS = {
    "very_satisfied": {"label_np": "अति सन्तुष्ट", "score": 5},
    "satisfied": {"label_np": "सन्तुष्ट", "score": 4},
    "neutral": {"label_np": "सामान्य", "score": 3},
    "dissatisfied": {"label_np": "असन्तुष्ट", "score": 1},
}

FEEDBACK_CHANNELS = {
    "qr": "QR कोड",
    "online": "अनलाइन प्रणाली",
    "feedback_box": "पृष्ठपोषण पेटिका (भौतिक)",
    "help_desk": "सहायता डेस्क",
}


class OssdFeedback(Base):
    """सेवाग्राही सन्तुष्टि मापन तथा स्तर छुट्याइएको पृष्ठपोषण (दफा ६, अनुसूची-६)."""
    __tablename__ = "ossd_feedbacks"
    __table_args__ = {"extend_existing": True}

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    tenant_id = Column(String, index=True, nullable=True)
    ward_number = Column(Integer, default=0, index=True)

    token_no = Column(String(30), index=True, nullable=True)
    application_no = Column(String(80), nullable=True)
    service_name = Column(String(200), nullable=True)
    desk_code = Column(String(40), nullable=True)

    citizen_name = Column(String(160), nullable=True)
    citizen_phone = Column(String(30), nullable=True)
    is_anonymous = Column(Boolean, default=False)

    satisfaction_level = Column(String(30), default="satisfied", index=True)  # very_satisfied | satisfied | neutral | dissatisfied
    rating_score = Column(Integer, default=4)  # 1..5
    channel = Column(String(30), default="qr", index=True)  # qr | online | feedback_box | help_desk
    feedback_type = Column(String(30), default="feedback")  # feedback | suggestion | grievance
    comment = Column(Text, nullable=True)

    fiscal_year = Column(String(20), default="२०८३/०८४", index=True)
    quarter = Column(String(10), default="Q1", index=True)  # Q1 | Q2 | Q3 | Q4

    status = Column(String(30), default="received", index=True)  # received | reviewed | addressed
    grievance_officer_notes = Column(Text, nullable=True)
    addressed_by = Column(String(160), nullable=True)
    addressed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    def to_dict(self):
        sat_meta = SATISFACTION_LEVELS.get(self.satisfaction_level or "satisfied", SATISFACTION_LEVELS["satisfied"])
        return {
            "id": self.id,
            "tenantId": self.tenant_id,
            "wardNumber": int(self.ward_number or 0),
            "tokenNo": self.token_no or "",
            "applicationNo": self.application_no or "",
            "serviceName": self.service_name or "सामान्य सेवा",
            "deskCode": self.desk_code or "",
            "citizenName": "गोप्य (Anonymous)" if self.is_anonymous else (self.citizen_name or "सेवाग्राही"),
            "citizenPhone": "" if self.is_anonymous else (self.citizen_phone or ""),
            "isAnonymous": bool(self.is_anonymous),
            "satisfactionLevel": self.satisfaction_level or "satisfied",
            "satisfactionLabelNp": sat_meta["label_np"],
            "ratingScore": int(self.rating_score or sat_meta["score"]),
            "channel": self.channel or "qr",
            "channelLabelNp": FEEDBACK_CHANNELS.get(self.channel or "qr", self.channel or "qr"),
            "feedbackType": self.feedback_type or "feedback",
            "comment": self.comment or "",
            "fiscalYear": self.fiscal_year or "२०८३/०८४",
            "quarter": self.quarter or "Q1",
            "status": self.status or "received",
            "grievanceOfficerNotes": self.grievance_officer_notes or "",
            "addressedBy": self.addressed_by or "",
            "addressedAt": self.addressed_at.isoformat() if self.addressed_at else None,
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }


class OssdAnnualAssessment(Base):
    """
    अनुसूची-६ (दफा १४) का ८-क्षेत्र KPI आधारभूत विवरण/चेकलिस्ट तथा
    अनुसूची-७ (दफा १५) को २०-बुँदे वार्षिक प्रगति प्रतिवेदनको भण्डारण।
    """
    __tablename__ = "ossd_annual_assessments"
    __table_args__ = {"extend_existing": True}

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    tenant_id = Column(String, index=True, nullable=True)
    fiscal_year = Column(String(20), default="२०८३/०८४", index=True)
    ward_number = Column(Integer, default=0, index=True)

    # १. स्थापना अघिको आधारभूत औसत सेवा समय (मिनेटमा)
    pre_ossd_avg_service_minutes = Column(Float, default=95.0)
    total_palika_services_count = Column(Integer, default=45)
    ossd_covered_services_count = Column(Integer, default=35)

    # ३. पारदर्शिता तथा उत्तरदायित्व चेकलिस्ट (छ/छैन)
    transparency_checklist = Column(JSON, default=dict)
    # ४. मानव स्रोत तथा आन्तरिक कार्यक्षमता
    hr_metrics = Column(JSON, default=dict)
    # ५. डिजिटल प्रणाली तथा ICT प्रयोग
    ict_metrics = Column(JSON, default=dict)
    # ६. समावेशिता तथा नागरिकमैत्री सेवा
    inclusion_checklist = Column(JSON, default=dict)
    # ७. वित्तीय दिगोपना
    financial_metrics = Column(JSON, default=dict)
    # ८. समन्वय, अनुगमन तथा सुधार
    coordination_metrics = Column(JSON, default=dict)
    # अनुसूची-७ (५) सेवाग्राहीको प्रकार (लिङ्ग, जातियता, अपाङ्गता, उमेर समूह आदि)
    demographics_breakdown = Column(JSON, default=dict)
    # अनुसूची-७ का विवरणात्मक बुँदाहरू (परिचय, पूर्वाधार, उपलब्धि, चुनौती, सुधार योजना, निष्कर्ष)
    narrative_sections = Column(JSON, default=dict)

    updated_by = Column(String(160), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "tenantId": self.tenant_id,
            "fiscalYear": self.fiscal_year or "२०८३/०८४",
            "wardNumber": int(self.ward_number or 0),
            "preOssdAvgServiceMinutes": float(self.pre_ossd_avg_service_minutes or 95.0),
            "totalPalikaServicesCount": int(self.total_palika_services_count or 45),
            "ossdCoveredServicesCount": int(self.ossd_covered_services_count or 35),
            "transparencyChecklist": self.transparency_checklist or {
                "charterPubliclyDisplayed": True,
                "feeTimeProcessPublic": True,
                "charterAccessibleToAll": True,
                "periodicReportPublic": True,
            },
            "hrMetrics": self.hr_metrics or {
                "permanentStaff": 4,
                "contractStaff": 2,
                "otherStaff": 1,
                "trainedStaffPct": 85.0,
                "preOssdStaffAvgMinutes": 45.0,
                "absenteeRatePct": 4.5,
                "staffSatisfactionPct": 82.0,
            },
            "ictMetrics": self.ict_metrics or {
                "digitalDeliveryPct": 78.0,
                "onlineApplicationServicesCount": 28,
                "onlinePaymentServicesCount": 18,
                "systemRelatedGrievancesCount": 2,
            },
            "inclusionChecklist": self.inclusion_checklist or {
                "disabilityFriendlyInfra": True,
                "genderSeniorFriendlyFacility": True,
                "helpDeskAssistantAvailable": True,
                "assistedCitizensCount": 0,
            },
            "financialMetrics": self.financial_metrics or {
                "annualBudgetNpr": 1500000,
                "annualExpenseNpr": 1120000,
                "localSourceSharePct": 70.0,
                "serviceFeeRevenueNpr": 485000,
                "hasBusinessPlan": True,
            },
            "coordinationMetrics": self.coordination_metrics or {
                "quarterlyMeetingsCount": 4,
                "monitoringVisitsCount": 3,
                "identifiedImprovements": 12,
                "implementedImprovementsPct": 83.3,
                "federalProvincialActivitiesCount": 3,
            },
            "demographicsBreakdown": self.demographics_breakdown or {
                "femalePct": 48.0,
                "malePct": 51.5,
                "otherGenderPct": 0.5,
                "dalitJanajatiPct": 42.0,
                "disabilityAssistedCount": 0,
                "seniorCitizenAssistedCount": 0,
            },
            "narrativeSections": self.narrative_sections or {
                "introduction": "स्थानीय तहबाट प्रदान गरिने सार्वजनिक सेवालाई सहज, सरल, शीघ्र, पारदर्शी एवं नतिजामुखी बनाउन एकद्वार सेवाकेन्द्र (OSSD) सञ्चालन गरिएको छ।",
                "centerNameAndLocation": "पालिका एकद्वार सेवाकेन्द्र, मुख्य प्रशासनिक भवन",
                "operationalStatusAndPeriod": "नियमित सञ्चालनमा रहेको (वार्षिक प्रतिवेदन अवधि)",
                "orgStructure": "प्रमुख प्रशासकीय अधिकृतको नेतृत्वमा ५ सेवाकक्ष (सहायता, दर्ता/चलानी, विषयगत शाखा, राजस्व, सेवा वितरण) मार्फत कार्यसम्पादन।",
                "physicalInfra": "प्रतीक्षा कक्ष, स्तनपान कक्ष, शुद्ध खानेपानी, लैङ्गिक/अपाङ्गता मैत्री शौचालय, डिजिटल डिस्प्ले र टोकन प्रणाली।",
                "ictSetup": "नियमित इन्टरनेट, ब्याकअप विद्युत, डिजिटल नागरिक बडापत्र, OSSD प्रणाली र SMS सूचना।",
                "keyAchievements": "औसत सेवा प्रवाह समयमा उल्लेख्य कमी, प्राथमिकता वर्गलाई छिटो सेवा र पारदर्शी टोकन प्रणालीको कार्यान्वयन।",
                "challengesAndRisks": "इन्टरनेट अवरुद्धता, प्राविधिक जनशक्ति अभाव र सबै शाखामा पूर्ण डिजिटल हस्ताक्षर विस्तारको चुनौती।",
                "improvementPlan": "सबै वडामा एकद्वार सेवाकेन्द्र विस्तार, पूर्ण ई-भुक्तानी र कर्मचारीको नियमित क्षमता अभिवृद्धि तालिम।",
                "conclusion": "एकद्वार सेवाकेन्द्रको सञ्चालनबाट नागरिक सन्तुष्टि र सेवा प्रवाहको गुणस्तरमा सकारात्मक सुधार भएको छ।",
                "photosAndEvidence": "अनुगमन फोटो, बैठक माइन्युट र त्रैमासिक पृष्ठपोषण प्रतिवेदन संलग्न।",
            },
            "updatedBy": self.updated_by or "",
            "updatedAt": self.updated_at.isoformat() if self.updated_at else None,
        }


# अनुसूची-२ (दफा ३(२)(घ)) बमोजिमका ६ न्यूनतम कर्मचारी भूमिकाहरू
OSSD_STATUTORY_ROLES = {
    "ossd_chief": "एकद्वार सेवा प्रमुख (प्रमुख प्रशासकीय अधिकृत)",
    "ossd_coordinator": "एकद्वार सेवाकेन्द्र संयोजक (वडा सचिव / तोकिएको अधिकृत)",
    "grievance_officer": "गुनासो अधिकृत (गुनासो सुन्ने अधिकारी)",
    "system_admin": "प्रणाली एडमिन (सूचना प्रविधि अधिकृत)",
    "ossd_assistant": "एकद्वार सेवाकेन्द्र सहायक",
    "branch_staff": "विषयगत शाखाका कर्मचारी",
}


class OssdStaffRoster(Base):
    """अविच्छिन्न सेवा प्रवाहका लागि आलोपालो कार्यतालिका (दफा १०(३), अनुसूची-२)."""
    __tablename__ = "ossd_staff_rosters"
    __table_args__ = {"extend_existing": True}

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    tenant_id = Column(String, index=True, nullable=True)
    ward_number = Column(Integer, default=0, index=True)
    staff_name = Column(String(160), nullable=False)
    designation = Column(String(120), nullable=True)
    ossd_role = Column(String(40), default="ossd_assistant")
    desk_code = Column(String(40), default="help_desk")
    shift_label = Column(String(60), default="आइतबार–शुक्रबार (१०:००–१७:००)")
    backup_staff_name = Column(String(160), nullable=True)
    contact_phone = Column(String(30), nullable=True)
    is_trained = Column(Boolean, default=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "tenantId": self.tenant_id,
            "wardNumber": int(self.ward_number or 0),
            "staffName": self.staff_name,
            "designation": self.designation or "",
            "ossdRole": self.ossd_role or "ossd_assistant",
            "ossdRoleLabelNp": OSSD_STATUTORY_ROLES.get(self.ossd_role or "ossd_assistant", self.ossd_role or ""),
            "deskCode": self.desk_code or "help_desk",
            "shiftLabel": self.shift_label or "",
            "backupStaffName": self.backup_staff_name or "",
            "contactPhone": self.contact_phone or "",
            "isTrained": bool(self.is_trained),
            "isActive": bool(self.is_active),
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }


class OssdCommitteeMeeting(Base):
    """एकद्वार सेवाकेन्द्र समन्वय समिति बैठक तथा निर्णय अभिलेख (दफा १३)."""
    __tablename__ = "ossd_committee_meetings"
    __table_args__ = {"extend_existing": True}

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    tenant_id = Column(String, index=True, nullable=True)
    fiscal_year = Column(String(20), default="२०८३/०८४", index=True)
    meeting_no = Column(Integer, default=1)
    meeting_date_bs = Column(String(30), nullable=False)
    chairperson_name = Column(String(160), nullable=True)  # प्रमुख/अध्यक्ष (संयोजक)
    rotating_ward_chair_ward = Column(Integer, default=1)  # दफा १३(१)(घ) वर्णानुक्रम अनुसार पालोपालो वडा अध्यक्ष
    rotating_ward_chair_name = Column(String(160), nullable=True)
    female_executive_member = Column(String(160), nullable=True)  # दफा १३(१)(ङ)
    member_secretary_name = Column(String(160), nullable=True)  # दफा १३(१)(छ) प्रशासन शाखा प्रमुख
    agenda = Column(Text, nullable=True)
    decisions = Column(Text, nullable=True)
    improvements_identified = Column(Integer, default=0)
    improvements_implemented = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "tenantId": self.tenant_id,
            "fiscalYear": self.fiscal_year or "२०८३/०८४",
            "meetingNo": int(self.meeting_no or 1),
            "meetingDateBs": self.meeting_date_bs,
            "chairpersonName": self.chairperson_name or "प्रमुख / अध्यक्ष",
            "rotatingWardChairWard": int(self.rotating_ward_chair_ward or 1),
            "rotatingWardChairName": self.rotating_ward_chair_name or "",
            "femaleExecutiveMember": self.female_executive_member or "",
            "memberSecretaryName": self.member_secretary_name or "प्रशासन शाखा प्रमुख",
            "agenda": self.agenda or "",
            "decisions": self.decisions or "",
            "improvementsIdentified": int(self.improvements_identified or 0),
            "improvementsImplemented": int(self.improvements_implemented or 0),
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }


class OssdOnboardingRequest(Base):
    """अनुसूची-५ (दफा ३(३)): एकद्वार सेवाकेन्द्र सञ्चालन तथा प्रणालीमा पहुँच माग फाराम।"""
    __tablename__ = "ossd_onboarding_requests"
    __table_args__ = {"extend_existing": True}

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    tenant_id = Column(String, index=True, nullable=True)
    local_level_name = Column(String(200), nullable=False, default="")
    district = Column(String(100), default="")
    province = Column(String(100), default="")
    center_location_type = Column(String(40), default="palika")  # ward | palika | other
    ward_no = Column(String(20), nullable=True)

    # अत्यावश्यक पूर्व-तयारी चेकलिस्ट
    has_regular_internet = Column(Boolean, default=True)
    has_power_backup = Column(Boolean, default=True)
    has_basic_computers = Column(Boolean, default=True)
    has_executive_decision = Column(Boolean, default=True)

    # सम्पर्क व्यक्ति तथा प्रणाली एडमिन
    chief_name = Column(String(160), default="")
    chief_designation = Column(String(120), default="प्रमुख प्रशासकीय अधिकृत")
    chief_phone = Column(String(40), default="")
    chief_email = Column(String(120), default="")

    admin_name = Column(String(160), default="")
    admin_designation = Column(String(120), default="सूचना प्रविधि अधिकृत")
    admin_phone = Column(String(40), default="")
    admin_email = Column(String(120), default="")

    # लागत साझेदारी तथा तालिम
    cost_sharing_required = Column(Boolean, default=False)
    local_cost_share_pct = Column(Float, default=0.0)
    budget_allocated_status = Column(String(30), default="allocated")  # allocated | committed
    audit_status = Column(String(30), default="committed")  # done | committed
    training_status = Column(String(30), default="planned")  # received | planned

    certifying_cao_name = Column(String(160), default="")
    certifying_cao_contact = Column(String(40), default="")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "tenantId": self.tenant_id,
            "localLevelName": self.local_level_name or "",
            "district": self.district or "",
            "province": self.province or "",
            "centerLocationType": self.center_location_type or "palika",
            "wardNo": self.ward_no or "",
            "hasRegularInternet": bool(self.has_regular_internet),
            "hasPowerBackup": bool(self.has_power_backup),
            "hasBasicComputers": bool(self.has_basic_computers),
            "hasExecutiveDecision": bool(self.has_executive_decision),
            "chiefName": self.chief_name or "",
            "chiefDesignation": self.chief_designation or "",
            "chiefPhone": self.chief_phone or "",
            "chiefEmail": self.chief_email or "",
            "adminName": self.admin_name or "",
            "adminDesignation": self.admin_designation or "",
            "adminPhone": self.admin_phone or "",
            "adminEmail": self.admin_email or "",
            "costSharingRequired": bool(self.cost_sharing_required),
            "localCostSharePct": float(self.local_cost_share_pct or 0.0),
            "budgetAllocatedStatus": self.budget_allocated_status or "allocated",
            "auditStatus": self.audit_status or "committed",
            "trainingStatus": self.training_status or "planned",
            "certifyingCaoName": self.certifying_cao_name or "",
            "certifyingCaoContact": self.certifying_cao_contact or "",
            "updatedAt": self.updated_at.isoformat() if self.updated_at else None,
        }


class OssdMaintenanceNotice(Base):
    """दफा ९(२): प्रणाली मर्मत सम्भार पूर्व-सूचना (नागरिक र स्थानीय तहका लागि)."""
    __tablename__ = "ossd_maintenance_notices"
    __table_args__ = {"extend_existing": True}

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    tenant_id = Column(String, index=True, nullable=True)
    title = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)
    scheduled_window = Column(String(120), nullable=True)
    paper_fallback_note = Column(
        String(300),
        default="प्रणाली अवरुद्ध अवधिमा कागजी प्रक्रियाबाट सेवा प्रवाह हुनेछ र प्रणाली सुचारु भएपछि विवरण प्रविष्टि गरिनेछ (दफा ९(२)-(३))।",
    )
    is_active = Column(Boolean, default=True, index=True)
    created_by = Column(String(160), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "tenantId": self.tenant_id,
            "title": self.title,
            "message": self.message,
            "scheduledWindow": self.scheduled_window or "",
            "paperFallbackNote": self.paper_fallback_note or "",
            "isActive": bool(self.is_active),
            "createdBy": self.created_by or "",
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }
