"""
Idempotent configuration & seed script for Ramechhap Municipality (रामेछाप नगरपालिका).
Sources:
  1. https://ramechhapmun.gov.np/
  2. https://censusresults.nsonepal.gov.np/population?province=3&district=32&municipality=4
"""
import os
import sys
import uuid
from datetime import datetime

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from core.database import SessionLocal
from models.tenant import Tenant
from models.user import User
from models.setting import SystemSetting
from models.municipality import MunicipalityProfile
from models.ward import Ward
from models.representative import Representative

RAMECHHAP_TENANT_ID = "ramechhap"
RAMECHHAP_UUID = "c65f1379-25f3-4056-a04d-0374b0f6cf81"
OFFICIAL_LOGO_CDN = "https://lgwebprimarycdn.gov.np/media/logo/logo%20Nagar%20remove%20bg_xnpspgl.png"
OFFICIAL_PANORAMA_CDN = (
    "https://lgwebprimarycdn.gov.np/media/carousels/"
    "%E0%A4%AD%E0%A5%8D%E0%A4%AF%E0%A5%81%E0%A4%9F%E0%A4%BE%E0%A4%B5%E0%A4%B0%20"
    "%E0%A4%AC%E0%A4%BE%E0%A4%9F%20%E0%A4%97%E0%A5%8C%E0%A4%B0%E0%A5%80%E0%A4%B6%E0%A4%95%E0%A4%B0%20"
    "%E0%A4%B9%E0%A4%BF%E0%A4%AE%E0%A4%BE%E0%A4%B2%20%E0%A4%A8%E0%A5%81%E0%A4%AE%E0%A5%8D%E0%A4%AC%E0%A5%81%E0%A4%B0%20"
    "%E0%A4%B9%E0%A4%BF%E0%A4%AE%E0%A4%BE%E0%A4%B2%20%E0%A4%B0%20%E0%A4%98%E0%A5%8D%E0%A4%AF%E0%A4%BE%E0%A4%AA%E0%A5%8D%E0%A4%9A%E0%A5%87%E0%A4%95%E0%A5%8B%20"
    "%E0%A4%AA%E0%A4%B9%E0%A4%BF%E0%A4%B0%E0%A5%8B%20%E0%A4%85%E0%A4%B5%E0%A4%B2%E0%A5%8B%E0%A4%95%E0%A4%A8%20"
    "%E0%A4%97%E0%A4%B0%E0%A5%8D%E0%A4%A6%E0%A5%88%20%E0%A4%AA%E0%A4%B0%E0%A5%8D%E0%A4%AF%E0%A4%9F%E0%A4%95%E0%A4%B9%E0%A4%B0%E0%A5%81_ft801bh.jpg"
)

OFFICIAL_WARDS = [
    {"ward": 1, "name": "गोठगाउँ", "loc": "रामेछाप नगरपालिका-१, गोठगाउँ", "chair": "सन्जित कार्की", "role": "कार्यवाहक वडा अध्यक्ष", "phone": "9869621501", "email": "ramechhapmun01@gmail.com", "pop": 2754, "male": 1352, "female": 1402, "hh": 731, "area": 24.50, "schools": 6, "hp": 1},
    {"ward": 2, "name": "देउराली", "loc": "रामेछाप नगरपालिका-२, देउराली", "chair": "निर बहादुर श्रेष्ठ", "role": "वडा अध्यक्ष", "phone": "9849665334", "email": "ramechhapmun02@gmail.com", "pop": 3014, "male": 1422, "female": 1592, "hh": 800, "area": 25.10, "schools": 6, "hp": 1},
    {"ward": 3, "name": "साँघुटार", "loc": "रामेछाप नगरपालिका-३, साँघुटार", "chair": "दल बहादुर प्रधान", "role": "वडा अध्यक्ष", "phone": "9861838083", "email": "ramechhapmun03@gmail.com", "pop": 1943, "male": 916, "female": 1027, "hh": 516, "area": 18.75, "schools": 5, "hp": 1},
    {"ward": 4, "name": "हिमगंगा", "loc": "रामेछाप नगरपालिका-४, हिमगंगा", "chair": "कृपा थापा मगर", "role": "वडा अध्यक्ष", "phone": "9854040845", "email": "ramechhapmun04@gmail.com", "pop": 3399, "male": 1564, "female": 1835, "hh": 902, "area": 28.40, "schools": 7, "hp": 1},
    {"ward": 5, "name": "रामपुर", "loc": "रामेछाप नगरपालिका-५, रामपुर", "chair": "हरिश्चन्द्र श्रेष्ठ", "role": "वडा अध्यक्ष", "phone": "9844326274", "email": "ramechhapmun05@gmail.com", "pop": 3135, "male": 1465, "female": 1670, "hh": 832, "area": 26.20, "schools": 6, "hp": 1},
    {"ward": 6, "name": "ओख्रेनी", "loc": "रामेछाप नगरपालिका-६, ओख्रेनी", "chair": "राजेश तामाङ", "role": "वडा अध्यक्ष", "phone": "9851277449", "email": "ramechhapmun06@gmail.com", "pop": 2801, "male": 1304, "female": 1497, "hh": 743, "area": 22.80, "schools": 6, "hp": 1},
    {"ward": 7, "name": "सुकाजोर", "loc": "रामेछाप नगरपालिका-७, सुकाजोर", "chair": "समिर कार्की", "role": "वडा अध्यक्ष / नगर प्रवक्ता", "phone": "9854043011", "email": "ramechhapmun07@gmail.com", "pop": 3091, "male": 1450, "female": 1641, "hh": 820, "area": 23.40, "schools": 6, "hp": 1},
    {"ward": 8, "name": "रामेछाप बजार", "loc": "रामेछाप नगरपालिका-८, रामेछाप बजार", "chair": "सन्तोष कुमार तामाङ", "role": "वडा अध्यक्ष", "phone": "9841141112", "email": "ramechhapmun08@gmail.com", "pop": 3538, "male": 1690, "female": 1848, "hh": 939, "area": 19.60, "schools": 8, "hp": 2},
    {"ward": 9, "name": "ल्याङ्ल्याङ", "loc": "रामेछाप नगरपालिका-९, ल्याङ्ल्याङ", "chair": "चन्द्र बहादुर श्रेष्ठ", "role": "वडा अध्यक्ष", "phone": "9844315579", "email": "ramechhapmun09@gmail.com", "pop": 1296, "male": 595, "female": 701, "hh": 344, "area": 13.70, "schools": 4, "hp": 1},
]


def seed_ramechhap():
    db = SessionLocal()
    try:
        # 1. Update Tenant
        tenant = db.query(Tenant).filter(
            (Tenant.subdomain == RAMECHHAP_TENANT_ID) | (Tenant.id == RAMECHHAP_UUID)
        ).first()
        if tenant:
            tenant.name_np = "रामेछाप नगरपालिका"
            tenant.name_en = "Ramechhap Municipality"
            if not tenant.logo_url or "p5-logo" in tenant.logo_url:
                tenant.logo_url = OFFICIAL_LOGO_CDN
            db.add(tenant)
            print("[OK] Tenant updated: रामेछाप नगरपालिका")

        # 2. Update Ramechhap Admin User Name
        for u in db.query(User).filter(User.tenant_id.in_([RAMECHHAP_TENANT_ID, RAMECHHAP_UUID])).all():
            if u.full_name and "गाउँपालिका" in u.full_name:
                u.full_name = u.full_name.replace("गाउँपालिका", "नगरपालिका")
                db.add(u)
                print(f"[OK] User updated: {u.email} -> {u.full_name}")

        # 3. Upsert SystemSettings (preserve user-uploaded base64 logo if present)
        settings_map = {
            "palika_name": "रामेछाप नगरपालिका",
            "palika_name_en": "Ramechhap Municipality",
            "local_gov_type": "स्थानीय सरकार",
            "office_title": "नगर कार्यपालिकाको कार्यालय",
            "location": "रामेछाप बजार, रामेछाप",
            "headquarters": "रामेछाप बजार",
            "province": "बागमती प्रदेश",
            "province_country": "बागमती प्रदेश, नेपाल",
            "district": "रामेछाप",
            "address": "नगर कार्यपालिकाको कार्यालय, रामेछाप बजार, रामेछाप, बागमती प्रदेश",
            "phone": "९८५४०४३५२८ / ०४८-४००११६",
            "fax": "०४८-४००११७",
            "email": "ramechhapmun@gmail.com",
            "website": "https://ramechhapmun.gov.np/",
            "established_year": "२०७३",
            "slogan": "“शिक्षा, स्वास्थ्य, कृषि, खानेपानी, पर्यटन र पूर्वाधार, समुन्नत र समृद्ध रामेछाप निर्माणको आधार।”",
            "total_wards": "9",
            "active_fiscal_year": "२०८३/०८४",
            "patra_sankhya": "२०८३/०८४",
            "emblem_url": "/emblem-of-nepal.png",
            "letterhead_primary_color": "#dc2626",
            "letterhead_alignment": "center",
            "letterhead_font_family": "Mukta",
            "letterhead_show_nepal_sambat": "true",
            "letterhead_show_qr": "true",
            "chief_officer_title": "प्रमुख प्रशासकीय अधिकृत",
            "emergency_police": "१०० / ०४८-५४००९९",
            "emergency_ambulance": "१०२ / ०४८-५४००४३",
            "emergency_fire": "१०१",
            "emergency_disaster": "११४४ / ९८५४०५७७७७",
        }

        existing_settings = {
            s.key: s
            for s in db.query(SystemSetting).filter(SystemSetting.tenant_id == RAMECHHAP_TENANT_ID).all()
        }

        for key, val in settings_map.items():
            if key in existing_settings:
                existing_settings[key].value = val
                db.add(existing_settings[key])
            else:
                db.add(SystemSetting(
                    id=str(uuid.uuid4()),
                    tenant_id=RAMECHHAP_TENANT_ID,
                    key=key,
                    value=val,
                    description=f"Official setting for Ramechhap Municipality"
                ))

        # Preserve base64 logo if user uploaded one; otherwise set official CDN logo
        logo_setting = existing_settings.get("logo_url")
        if logo_setting:
            if not (logo_setting.value or "").startswith("data:image"):
                logo_setting.value = OFFICIAL_LOGO_CDN
                db.add(logo_setting)
        else:
            db.add(SystemSetting(
                id=str(uuid.uuid4()),
                tenant_id=RAMECHHAP_TENANT_ID,
                key="logo_url",
                value=OFFICIAL_LOGO_CDN,
                description="Official Ramechhap Municipality Logo"
            ))

        pano_setting = existing_settings.get("panoramaUrl")
        if pano_setting:
            if not pano_setting.value:
                pano_setting.value = OFFICIAL_PANORAMA_CDN
                db.add(pano_setting)
        else:
            db.add(SystemSetting(
                id=str(uuid.uuid4()),
                tenant_id=RAMECHHAP_TENANT_ID,
                key="panoramaUrl",
                value=OFFICIAL_PANORAMA_CDN,
                description="Official Ramechhap Municipality Banner"
            ))
        print("[OK] SystemSetting records synced for Ramechhap Municipality")

        # 4. Update MunicipalityProfile
        profile = db.query(MunicipalityProfile).filter(
            MunicipalityProfile.tenant_id.in_([RAMECHHAP_TENANT_ID, RAMECHHAP_UUID])
        ).first()
        if not profile:
            profile = MunicipalityProfile(id=str(uuid.uuid4()), tenant_id=RAMECHHAP_TENANT_ID)

        profile.tenant_id = RAMECHHAP_TENANT_ID
        profile.name_np = "रामेछाप नगरपालिका"
        profile.name_en = "Ramechhap Municipality"
        profile.district = "रामेछाप"
        profile.province = "बागमती प्रदेश"
        profile.type = "नगरपालिका"
        profile.headquarters = "रामेछाप बजार, रामेछाप"
        profile.area_sq_km = 202.45
        profile.ward_count = 9
        profile.elevation_meters = "४५० मी. देखि २,४०० मी. (केन्द्र: १,२१८ मी.)"
        profile.introduction = (
            "रामेछाप नगरपालिका नेपालको बागमती प्रदेश अन्तर्गत रामेछाप जिल्लामा अवस्थित एक ऐतिहासिक र प्रमुख नगरपालिका हो। "
            "साविकका रामेछाप, सुकाजोर, ओख्रेनी, गोठगाउँ, देउराली, साँघुटार, हिमगंगा र रामपुर गाविसहरूलाई समेटेर वि.सं. २०७१ मंसिर १६ मा घोषणा र "
            "वि.सं. २०७३ फागुनमा ९ वडामा पुनर्संरचना गरिएको यस नगरपालिकाको प्रशासनिक केन्द्र रामेछाप बजारमा रहेको छ। "
            "२०२.४५ वर्ग किलोमिटर क्षेत्रफलमा फैलिएको यस नगरपालिकाको वि.सं. २०७८ को जनगणना अनुसार कुल जनसंख्या २४,९७१ र घरधुरी ६,६२७ रहेको छ।"
        )
        profile.total_population = 24971
        profile.total_households = 6627
        profile.total_schools = 54
        profile.total_health_posts = 10
        profile.geography = "रामेछाप जिल्लाको मध्य-पूर्वी पहाडी तथा तामाकोशी र सुकाजोर नदी जलाधार भूभाग"
        profile.major_rivers = "तामाकोशी नदी, सुनकोशी नदी, सुकाजोर खोला, साँघुटार खोला"
        profile.major_religious_sites = "भिमसेन मन्दिर (ल्याङ्ल्याङ, रानपा-९), तिल्केस्थान गढी, रामेछाप बजार कालिका/महादेव मन्दिर, ताराखसे पोखरी"
        profile.major_tourist_sites = "भालुखोप भ्युटावर (गौरीशंकर तथा नुम्बुर हिमाल दृश्य), ताराखसे पोखरी (तारकेश्वर), तिल्केस्थान गढी, रामेछाप बजार, साँघुटार"
        profile.panorama_url = OFFICIAL_PANORAMA_CDN
        profile.annual_budget = "रु. ६८.५० करोड"
        profile.internal_revenue = "रु. २.९५ करोड"
        profile.boundaries = {
            "east": "ओखलढुंगा जिल्ला",
            "west": "मन्थली नगरपालिका",
            "north": "लिखु तामाकोशी गाउँपालिका",
            "south": "सिन्धुली जिल्ला",
        }
        profile.cultural_identity = [
            {
                "title": "ऐतिहासिक रामेछाप बजार तथा तिल्केस्थान गढी",
                "desc": "जिल्लाको पुरानो ऐतिहासिक प्रशासनिक थलो रामेछाप बजार, तिल्केस्थान गढी र ल्याङ्ल्याङको प्रसिद्ध भिमसेन मन्दिर।",
                "icon": "mountain",
                "color": "#1e40af",
            },
            {
                "title": "भालुखोप भ्युटावर र ताराखसे पोखरी",
                "desc": "गौरीशंकर, नुम्बुर र घ्याप्से हिमशृङ्खलाको मनोरम दृश्यावलोकन तथा तारकेश्वर ताराखसे पोखरी पर्यटकीय क्षेत्र।",
                "icon": "waves",
                "color": "#059669",
            },
            {
                "title": "बहुसांस्कृतिक सम्पदा र कृषि",
                "desc": "नेवार, मगर, क्षेत्री, तामाङ र अल्पसंख्यक हायू तथा माझी समुदायको मौलिक संस्कृति, बालमैत्री शासन र सुन्तला/कृषि उत्पादन।",
                "icon": "apple",
                "color": "#9d174d",
            },
        ]
        profile.good_practices = [
            {"title": "बालमैत्री स्थानीय शासनयुक्त नगर", "desc": "बालअधिकार, शिक्षा र पोषण प्रवर्द्धनमा बालमैत्री स्थानीय शासन घोषणा र कार्यान्वयन।"},
            {"title": "एकीकृत डिजिटल तथा राजस्व सेवा", "desc": "SuTRA, पञ्जीकरण, डिजिटल दर्ता-चलानी र अनलाइन राजस्व संकलन प्रणाली सञ्चालन।"},
            {"title": "किसान सूचीकरण र कृषि प्रवर्द्धन", "desc": "नगरभित्रका कृषकहरूको डिजिटल सूचीकरण तथा उत्पादनमा आधारित अनुदान कार्यक्रम।"},
        ]
        profile.leadership = {
            "mayor": {"name": "लवश्री न्यौपाने", "designation": "नगर प्रमुख", "phone": "048400117", "email": "mayor.ramechhapmun@gmail.com"},
            "deputyMayor": {"name": "बाल कुमारी कार्की थापा", "designation": "नगर उपप्रमुख", "phone": "048400118", "email": "balkumarikarki221@gmail.com"},
            "chiefOfficer": {"name": "हरिकृष्ण बुढाथोकी", "designation": "प्रमुख प्रशासकीय अधिकृत", "phone": "048400116", "email": "ramechhapmun@gmail.com"},
            "spokesperson": {"name": "समिर कार्की", "designation": "वडा अध्यक्ष / नगर प्रवक्ता (वडा ७)", "phone": "9854043011", "email": "ramechhapmun07@gmail.com"},
        }
        profile.demographics = {
            "totalPopulation": 24971,
            "male": 11758,
            "female": 13213,
            "households": 6627,
            "totalGpsHouses": 6420,
            "highRiskHouses": 84,
            "literacyRate": 68.4,
            "maleLiteracyRate": 78.2,
            "femaleLiteracyRate": 59.7,
            "economicallyActive": 10850,
            "participationRate": 64.5,
            "abroad": 1950,
            "averageFamilySize": 3.77,
            "sexRatio": 88.99,
            "density": 123.3,
            "growthRate": -1.31,
        }
        profile.ai_summary = (
            "रामेछाप नगरपालिका बागमती प्रदेशको रामेछाप जिल्लामा अवस्थित ९ वडा र २०२.४५ वर्ग कि.मि. क्षेत्रफल भएको नगरपालिका हो। "
            "राष्ट्रिय जनगणना २०७८ अनुसार यहाँ २४,९७१ जनसंख्या (पुरुष ११,७५८, महिला १३,२१३) र ६,६२७ घरधुरी रहेका छन्।"
        )
        db.add(profile)
        print("[OK] MunicipalityProfile updated for रामेछाप नगरपालिका")

        # 5. Upsert 9 Official Wards
        existing_wards = {
            w.ward_number: w
            for w in db.query(Ward).filter(Ward.tenant_id.in_([RAMECHHAP_TENANT_ID, RAMECHHAP_UUID])).all()
        }
        for w in OFFICIAL_WARDS:
            row = existing_wards.get(w["ward"])
            if not row:
                row = Ward(id=uuid.uuid4(), tenant_id=RAMECHHAP_TENANT_ID, ward_number=w["ward"])
            row.tenant_id = RAMECHHAP_TENANT_ID
            row.name = f"वडा नं. {w['ward']} ({w['name']})"
            row.ward_chair_name = w["chair"]
            row.chairperson = w["chair"]
            row.secretary = "वडा सचिव"
            row.phone = w["phone"]
            row.office_location = w["loc"]
            row.main_settlement = w["name"]
            row.population = w["pop"]
            row.total_population = w["pop"]
            row.male_population = w["male"]
            row.female_population = w["female"]
            row.households = w["hh"]
            row.area_sq_km = w["area"]
            row.literacy_rate = 68.4
            row.schools = w["schools"]
            row.health_posts = w["hp"]
            row.is_active = True
            db.add(row)
        print("[OK] 9 Official Wards synced with NSO Census 2078 population & chairpersons")

        # 6. Upsert Official Representatives
        existing_reps = db.query(Representative).filter(
            Representative.tenant_id.in_([RAMECHHAP_TENANT_ID, RAMECHHAP_UUID])
        ).all()

        def upsert_rep(name, designation, ward_no, phone, email):
            match = next(
                (r for r in existing_reps if r.ward_no == ward_no and r.designation == designation and (ward_no is not None or r.name == name)),
                None
            )
            if not match and ward_no is not None:
                match = next((r for r in existing_reps if r.ward_no == ward_no), None)
            if not match:
                match = Representative(id=str(uuid.uuid4()), tenant_id=RAMECHHAP_TENANT_ID)
            match.tenant_id = RAMECHHAP_TENANT_ID
            match.name = name
            match.designation = designation
            match.ward_no = ward_no
            match.phone = phone
            match.email = email
            match.is_current = True
            db.add(match)

        upsert_rep("लवश्री न्यौपाने", "नगर प्रमुख", None, "048400117", "mayor.ramechhapmun@gmail.com")
        upsert_rep("बाल कुमारी कार्की थापा", "नगर उपप्रमुख", None, "048400118", "balkumarikarki221@gmail.com")
        upsert_rep("हरिकृष्ण बुढाथोकी", "प्रमुख प्रशासकीय अधिकृत", None, "048400116", "ramechhapmun@gmail.com")
        for w in OFFICIAL_WARDS:
            upsert_rep(w["chair"], w["role"], w["ward"], w["phone"], w["email"])

        exec_members = [
            ("रुकुम हायू", "9854040271"),
            ("राम बहादुर माझी", "9862209024"),
            ("रमेश कामी", "9742851230"),
            ("याम कुमारी मगर", "9863857265"),
            ("सर्मिला वि.क.", "9741669019"),
            ("शान्ती तामाङ", "9863023433"),
            ("लक्ष्मी नेपाली", "9844250780"),
            ("सविना मोक्तान", "9746467435"),
        ]
        for m_name, m_phone in exec_members:
            upsert_rep(m_name, "कार्यपालिका सदस्य", None, m_phone, None)

        db.commit()
        print("[SUCCESS] Ramechhap Municipality seeded and configured completely!")
    except Exception as e:
        db.rollback()
        print("[ERROR]", e)
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_ramechhap()
