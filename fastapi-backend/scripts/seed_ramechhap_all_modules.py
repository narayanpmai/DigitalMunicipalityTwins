"""
Comprehensive Idempotent Demo Data Seeder for Ramechhap Municipality (रामेछाप नगरपालिका).
Populates all 48 municipal modules strictly with tenant_id = 'ramechhap'.
Zero cross-tenant leakage: Panchpokhari, Gaushala, and other tenants remain completely isolated.
"""

import json
import os
import sys
import uuid
from datetime import datetime, date
from sqlalchemy import text

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from core.database import engine

TENANT_ID = "ramechhap"
NOW = datetime.utcnow()
TODAY = date.today()


def uid(table: str, key: str) -> str:
    return str(uuid.uuid5(uuid.NAMESPACE_DNS, f"ramechhap:{table}:{key}"))


def insert_row(conn, table: str, data: dict, unique_col: str = None, unique_val=None) -> bool:
    if unique_col and unique_val is not None:
        exists = conn.execute(
            text(f'SELECT 1 FROM "{table}" WHERE "{unique_col}" = :v LIMIT 1'),
            {"v": unique_val},
        ).fetchone()
        if exists:
            return False

    cols_sql = ", ".join(f'"{k}"' for k in data.keys())
    vals_sql = ", ".join(f":{k}" for k in data.keys())
    params = {}
    for k, v in data.items():
        if isinstance(v, (dict, list)):
            params[k] = json.dumps(v, ensure_ascii=False)
        else:
            params[k] = v

    res = conn.execute(
        text(f'INSERT INTO "{table}" ({cols_sql}) VALUES ({vals_sql}) ON CONFLICT (id) DO NOTHING'),
        params,
    )
    return (res.rowcount or 0) > 0


WARDS = [
    (1, "गोठगाउँ", "Gothgaun", 27.383904, 86.202879),
    (2, "देउराली", "Deurali", 27.366058, 86.175799),
    (3, "साँघुटार", "Sanghutar", 27.355959, 86.207401),
    (4, "हिमगंगा", "Himganga", 27.310231, 86.205605),
    (5, "रामपुर", "Rampur", 27.272306, 86.169852),
    (6, "ओख्रेनी", "Okhreni", 27.314877, 86.150211),
    (7, "सुकाजोर", "Sukajor", 27.302287, 86.107789),
    (8, "रामेछाप बजार", "Ramechhap Bazar", 27.320147, 86.081933),
    (9, "ल्याङ्ल्याङ", "Lyanglyang", 27.326699, 86.057146),
]


def seed_all():
    inserted = {}

    def bump(tbl: str, ok: bool):
        if ok:
            inserted[tbl] = inserted.get(tbl, 0) + 1

    with engine.begin() as conn:
        # ── 1. DEMOGRAPHICS & HOUSEHOLD REGISTRIES ──────────────────────────────
        demo_cat_id = uid("demographic_categories", "pop_ward")
        insert_row(conn, "demographic_categories", {
            "id": demo_cat_id, "code": "RM_WARD_POP", "name": "वडागत जनसंख्या तथा घरधुरी",
            "name_en": "Ward Population", "display_order": 1, "is_active": True, "created_at": NOW,
        }, "code", "RM_WARD_POP")
        demo_ind_id = uid("demographic_indicators", "ward_pop")
        insert_row(conn, "demographic_indicators", {
            "id": demo_ind_id, "code": "RM_IND_WARD_POP", "name": "कुल जनसंख्या (जनगणना २०७८)",
            "name_en": "Total Population", "unit_type": "जनसंख्या", "source_year": 2078,
            "display_order": 1, "is_active": True, "category_id": demo_cat_id, "created_at": NOW,
        }, "code", "RM_IND_WARD_POP")

        heads = [
            ("हरिकृष्ण श्रेष्ठ", "९८५४०२११०१", "पुरुष", "२१-०१-७०-०१२०१", "पक्की", "पाइपको धारा"),
            ("लक्ष्मी कुमारी कार्की", "९८४१६५४३२१", "महिला", "२१-०१-७२-०२३१४", "अर्ध-पक्की", "सौर्य लिफ्ट धारा"),
            ("नारायण बहादुर मगर", "९८४४१५२२३०", "पुरुष", "२१-०१-६८-०३४१८", "ढुङ्गा-माटो", "सामुदायिक मुहान"),
            ("सरस्वती घिमिरे", "९८४१७८९०१२", "महिला", "२१-०१-७४-०४५२१", "पक्की", "एक घर एक धारा"),
            ("हर्क बहादुर माझी", "९८४४११०२९३", "पुरुष", "२१-०१-६६-०५६०२", "अर्ध-पक्की", "तामाकोशी लिफ्ट धारा"),
            ("दावा छिरिङ तामाङ", "९८६०५५४४३३", "पुरुष", "२१-०१-७१-०६७१०", "ढुङ्गा-माटो", "मुहान धारा"),
            ("प्रेम बहादुर बुढाथोकी", "९८४४०९८८११", "पुरुष", "२१-०१-६९-०७८१९", "पक्की", "पाइपको धारा"),
            ("श्याम सुन्दर लामा", "९८५११२२९०१", "पुरुष", "२१-०१-७३-०८९०५", "अर्ध-पक्की", "पाइपको धारा"),
            ("मीना कुमारी खड्का", "९८४१३३४४८८", "महिला", "२१-०१-७५-०९०११", "पक्की", "एक घर एक धारा"),
        ]
        for idx, (w_no, w_np, w_en, lat, lng) in enumerate(WARDS):
            hname, phone, gender, cit, htype, water = heads[idx]
            hid = uid("household_registries", f"hh-{w_no}")
            bump("household_registries", insert_row(conn, "household_registries", {
                "id": hid, "tenant_id": TENANT_ID,
                "matrixHouseNo": f"RM-W{w_no}-00{w_no}1",
                "legacyHouseNo": f"RMC-{w_no}0{w_no}",
                "formerVdc": w_np, "citizenshipNo": cit, "ethnicity": "जनजाति / क्षेत्री",
                "storeys": 2 if idx % 2 == 0 else 3, "toiletType": "सुधारिएको सेप्टिक ट्याङ्क",
                "cookingFuel": "एलपी ग्यास / विद्युतीय", "cadastralParcelNo": f"{100 + w_no}",
                "landOwnership": "निजी लालपुर्जा", "buildingPermitStatus": "स्वीकृत",
                "reconstructionStatus": "सम्पन्न", "waterPurification": "फिल्टर / उमालेर",
                "safeShelterDistanceMins": 10 + w_no, "disabilityCount": 1 if w_no in (3, 7) else 0,
                "socialSecurityCount": 1 if w_no % 2 == 1 else 0, "foreignMigrantsCount": 1 if w_no in (2, 5) else 0,
                "wardNumber": w_no, "sequence": w_no, "householdName": hname,
                "contactPhone": phone, "headGender": gender,
                "familyMembers": [{"name": hname, "relation": "घरमुली", "gender": "female" if gender == "महिला" else "male", "age": 42 + w_no}],
                "gpsLat": lat, "gpsLon": lng, "tole": f"{w_np} मुख्य टोल",
                "address": f"रामेछाप नगरपालिका-{w_no}, {w_np}", "houseType": htype,
                "drinkingWaterSource": water, "isAtRisk": w_no in (1, 7),
                "isRiverbankHouse": w_no in (3, 7), "riskScore": 72 if w_no in (1, 7) else 24,
                "riskLevel": "high" if w_no == 1 else ("medium" if w_no in (3, 7) else "low"),
                "riskDetails": "तामाकोशी तटीय क्षेत्र" if w_no == 7 else "सामान्य भू-बनोट",
                "qrToken": f"RM-QR-HH-{w_no:02d}", "verificationStatus": "approved",
                "submittedByPublic": False, "createdAt": NOW, "updatedAt": NOW,
            }, "id", hid))

            # demographic_values
            dvid = uid("demographic_values", f"ward-pop-{w_no}")
            bump("demographic_values", insert_row(conn, "demographic_values", {
                "id": dvid, "tenant_id": TENANT_ID,
                "local_level_name": "रामेछाप नगरपालिका",
                "indicator_id": demo_ind_id, "segment_key": f"ward_{w_no}",
                "segment_label": f"वडा नं. {w_no} ({w_np})", "ward_number": w_no,
                "value_number": 2400 + w_no * 180, "value_text": f"वडा {w_no} जनगणना २०७८",
                "source_note": "राष्ट्रिय जनगणना २०७८ (NSO Nepal)", "captured_on": TODAY, "updated_at": NOW,
            }))

        # ── 2. OPEN DATA, INDICATORS, RTI REQUESTS & PUBLICATIONS ───────────────
        open_data_items = [
            ("od-1", "datasets", "रामेछाप नगरपालिका वडागत जनसंख्या तथा घरधुरी तथ्याङ्क (जनगणना २०७८)", "जनसांख्यिकी", "२०८१/०८२", 0, "CSV / JSON", "1.4 MB", 6627, "योजना तथा तथ्याङ्क शाखा"),
            ("od-2", "datasets", "आ.व. २०८१/०८२ वार्षिक विकास योजना तथा बजेट विनियोजन सूची", "बजेट तथा योजना", "२०८१/०८२", 0, "XLSX / JSON", "2.1 MB", 148, "आर्थिक प्रशासन शाखा"),
            ("od-3", "datasets", "तामाकोशी–सुकाजोर र सुनकोशी कृषि तथा सिँचाइ क्षेत्रफल विवरण", "कृषि तथा पशु", "२०८१/०८२", 5, "CSV", "680 KB", 420, "कृषि विकास शाखा"),
            ("od-4", "reports", "रामेछाप नगरपालिका प्रथम चौमासिक सार्वजनिक सुनुवाइ प्रतिवेदन", "सुशासन प्रतिवेदन", "२०८१/०८२", 8, "PDF", "3.2 MB", 1, "प्रशासन शाखा"),
            ("od-5", "strategic", "रामेछाप पर्यटन सर्किट (भालुखोप–तिल्केस्थान–ताराखसे) गुरुयोजना", "आवधिक योजना", "२०८१/०८२", 8, "PDF", "4.8 MB", 12, "नगर कार्यपालिका"),
            ("od-6", "practices", "९ वटै वडामा एकीकृत ई-सिफारिस र Auto-Chalani डिजिटल प्रणाली कार्यान्वयन", "उत्कृष्ट अभ्यास", "२०८१/०८२", 0, "HTML / PDF", "950 KB", 9, "सूचना प्रविधि शाखा"),
        ]
        for key, cat, title, subc, fy, w_no, fmt, fsz, rcnt, dept in open_data_items:
            oid = uid("open_data_records", key)
            bump("open_data_records", insert_row(conn, "open_data_records", {
                "id": oid, "tenant_id": TENANT_ID, "category": cat, "title": title,
                "subCategory": subc, "fiscalYear": fy, "wardNumber": w_no,
                "description": f"रामेछाप नगरपालिका ({dept}) द्वारा खुला तथ्याङ्क पोर्टलमा प्रकाशित आधिकारिक विवरण।",
                "format": fmt, "fileSize": fsz, "recordsCount": rcnt,
                "publishDate": "२०८१-०८-०१", "authorOrDepartment": dept,
                "targetGoal": "SDG 16: सुशासन र पारदर्शिता", "budgetAllocated": 0.0, "tagBadge": subc,
                "status": "प्रकाशित (Published)", "license": "CC-BY-SA 4.0",
                "apiEndpoint": "/api/v1/open-data", "isFeatured": True, "downloadCount": 42 + w_no * 5,
                "sampleData": [{"palika": "रामेछाप नगरपालिका", "department": dept, "fiscalYear": fy}],
                "columnsSchema": ["palika", "department", "fiscalYear"],
                "createdAt": NOW, "updatedAt": NOW,
            }))

        indicators = [
            ("RM-IND-01", "शुद्ध खानेपानी (एक घर एक धारा) पहुँच प्रतिशत", "Health & WASH", "68%", "84%", "95%", "%", 88, "SDG 6"),
            ("RM-IND-02", "साक्षरता दर (५ वर्ष माथि जनसंख्या)", "Education", "71.2%", "77.4%", "90%", "%", 86, "SDG 4"),
            ("RM-IND-03", "संस्थागत प्रसूति सेवा पहुँच दर", "Health & WASH", "74%", "89%", "98%", "%", 91, "SDG 3"),
            ("RM-IND-04", "बाह्रै महिना चल्ने सडक सञ्जाल (वडा केन्द्रसम्म)", "Infrastructure", "55%", "78%", "100%", "%", 78, "SDG 9"),
            ("RM-IND-05", "बेरुजु फर्स्यौट तथा वित्तीय सुशासन सूचक", "Governance", "79%", "90.8%", "95%", "%", 95, "SDG 16"),
            ("RM-IND-06", "व्यावसायिक जुनार र तरकारी खेती विस्तार हेक्टर", "Agriculture", "410", "585", "750", "हे.", 78, "SDG 2"),
        ]
        for code, tnp, cat, base, cur, tgt, unit, prog, sdg in indicators:
            iid = uid("municipal_indicators", code)
            bump("municipal_indicators", insert_row(conn, "municipal_indicators", {
                "id": iid, "tenant_id": TENANT_ID, "indicator_code": code,
                "title_np": tnp, "title_en": tnp, "category": cat,
                "baseline_value": base, "current_value": cur, "target_value": tgt,
                "unit": unit, "progress_percent": prog, "fiscal_year": "२०८१/०८२",
                "sdg_goal": sdg, "status": "लक्ष्य उन्मुख (On Track)",
                "source_department": "रामेछाप नगरपालिका योजना शाखा",
                "last_updated": NOW, "created_at": NOW,
            }, "indicator_code", code))

        for i in range(1, 4):
            rid = uid("citizen_data_requests", f"rti-{i}")
            bump("citizen_data_requests", insert_row(conn, "citizen_data_requests", {
                "id": rid, "tenant_id": TENANT_ID,
                "full_name": ["सुजन श्रेष्ठ", "रमा कार्की", "दीपेन्द्र तामाङ"][i - 1],
                "phone": f"984401000{i}", "email": f"citizen{i}@ramechhap.org",
                "organization": "रामेछाप नागरिक सरोकार मञ्च",
                "dataset_title": ["सडक कालोपत्रे खर्च विवरण", "सौर्य लिफ्ट सिँचाइ लाभग्राही सूची", "विद्यालय छात्रवृत्ति वितरण"][i - 1],
                "purpose": "सार्वजनिक चासो र सामाजिक परीक्षण प्रयोजन",
                "ward_number": i + 2, "status": "उपलब्ध गराइएको" if i < 3 else "दर्ता भएको",
                "created_at": NOW, "updated_at": NOW,
            }))

        for idx, (dn, src, cnt) in enumerate([
            ("रामेछाप जनसांख्यिकी तथा घरधुरी数据集", "household_registries", 6627),
            ("वार्षिक योजना र बजेट पारदर्शिता", "budgets", 148),
            ("स्वास्थ्य संस्था र खोप प्रगति", "health_facilities", 9),
            ("सामुदायिक विद्यालय तथ्याङ्क", "schools", 52),
        ], 1):
            pid = uid("dash_open_data_publications", f"pub-{idx}")
            bump("dash_open_data_publications", insert_row(conn, "dash_open_data_publications", {
                "id": pid, "tenant_id": TENANT_ID, "dataset_name": dn,
                "category": "खुला तथ्याङ्क", "source_table_or_query": src,
                "format": "JSON/CSV", "record_count": cnt, "download_count": 35 * idx,
                "api_endpoint": f"/api/v1/open-data", "is_published": True,
                "published_by": "सूचना प्रविधि शाखा (रामेछाप)", "created_at": NOW, "last_updated": NOW,
            }))

        # ── 3. BRANCHES, E-OFFICE, DARTA/CHALANI, EMPLOYEES, TASKS ─────────────
        branches = [
            ("BR-RM-ADMIN", "सामान्य प्रशासन तथा योजना शाखा", "Palika", None, "नविन कुमार श्रेष्ठ", "९८५४०२१००१", True, False),
            ("BR-RM-FIN", "आर्थिक प्रशासन तथा राजस्व शाखा", "Palika", None, "कृष्ण प्रसाद घिमिरे", "९८५४०२१००२", False, False),
            ("BR-RM-INFRA", "भौतिक पूर्वाधार तथा प्राविधिक शाखा", "Palika", None, "ई. प्रकाश कार्की", "९८५४०२१००३", False, False),
            ("BR-RM-EDU", "शिक्षा, युवा तथा खेलकुद शाखा", "Palika", None, "शारदा बुढाथोकी", "९८५४०२१००४", False, False),
            ("BR-RM-HLTH", "स्वास्थ्य तथा सामाजिक विकास शाखा", "Palika", None, "सुवास श्रेष्ठ", "९८५४०२१००५", False, False),
            ("BR-RM-AGRI", "कृषि तथा पशुपक्षी विकास शाखा", "Palika", None, "रमेश अधिकारी", "९८५४०२१००६", False, False),
            ("BR-RM-IT", "सूचना प्रविधि तथा डिजिटल ट्विन शाखा", "Palika", None, "नविन बहादुर कार्की", "९८५४०४५६१२", True, False),
            ("BR-RM-JUD", "न्यायिक तथा उजुरी व्यवस्थापन शाखा", "Palika", None, "बिमला तामाङ", "९८५४०२१००८", False, True),
            ("BR-RM-W3", "वडा नं. ३ कार्यालय (साँघुटार)", "Ward", 3, "रमेश मगर (वडा सचिव)", "९८४४१५२२३१", False, False),
            ("BR-RM-W8", "वडा नं. ८ कार्यालय (रामेछाप बजार)", "Ward", 8, "कमल श्रेष्ठ (वडा सचिव)", "९८४४१८८०९९", False, False),
        ]
        for code, bname, btype, wno, head, ph, info_b, grv_b in branches:
            bid = uid("branches", code)
            bump("branches", insert_row(conn, "branches", {
                "id": bid, "tenant_id": TENANT_ID, "name": bname, "code": code,
                "type": btype, "wardNumber": wno, "description": f"रामेछाप नगरपालिका — {bname}",
                "headEmployeeName": head, "contactPhone": ph,
                "email": f"{code.lower()}@ramechhapmun.gov.np",
                "isInformationOfficerBranch": info_b, "isGrievanceOfficerBranch": grv_b,
                "status": "Active", "createdAt": NOW, "updatedAt": NOW,
            }))

        # Employees (10)
        emp_list = [
            ("RM-EMP-001", "भोला प्रसाद चापागाईं", "प्रशासन शाखा", "प्रमुख प्रशासकीय अधिकृत", "स्थायी (Permanent)", "९८५४०२०००१", "cao@ramechhapmun.gov.np", True, False, False, "अधिकृत एघारौं", "11"),
            ("RM-EMP-002", "नविन कुमार श्रेष्ठ", "सामान्य प्रशासन", "प्रशासन अधिकृत / सूचना अधिकारी", "स्थायी (Permanent)", "९८५४०२१००१", "info@ramechhapmun.gov.np", True, True, False, "अधिकृत सातौं", "7"),
            ("RM-EMP-003", "ई. प्रकाश कार्की", "पूर्वाधार शाखा", "इन्जिनियर (सिभिल)", "स्थायी (Permanent)", "९८५४०२१००३", "eng@ramechhapmun.gov.np", True, False, False, "अधिकृत छैठौं", "6"),
            ("RM-EMP-004", "कृष्ण प्रसाद घिमिरे", "आर्थिक प्रशासन", "लेखा अधिकृत", "स्थायी (Permanent)", "९८५४०२१००२", "acc@ramechhapmun.gov.np", True, False, False, "अधिकृत छैठौं", "6"),
            ("RM-EMP-005", "नविन बहादुर कार्की", "सूचना प्रविधि शाखा", "सूचना प्रविधि अधिकृत", "करार (Contract)", "९८५४०४५६१२", "ito@ramechhapmun.gov.np", True, False, False, "अधिकृत छैठौं", "6"),
            ("RM-EMP-006", "शारदा बुढाथोकी", "शिक्षा शाखा", "शिक्षा अधिकृत", "स्थायी (Permanent)", "९८५४०२१००४", "edu@ramechhapmun.gov.np", True, False, False, "अधिकृत छैठौं", "6"),
            ("RM-EMP-007", "बिमला तामाङ", "न्यायिक समिति", "कानुन तथा गुनासो अधिकृत", "स्थायी (Permanent)", "९८५४०२१००८", "legal@ramechhapmun.gov.np", False, False, True, "अधिकृत छैठौं", "6"),
            ("RM-EMP-008", "रमेश मगर", "वडा नं. ३ साँघुटार", "वडा सचिव", "स्थायी (Permanent)", "९८४४१५२२३१", "ward3@ramechhapmun.gov.np", False, False, False, "सहायक पाँचौं", "5"),
            ("RM-EMP-009", "कमल श्रेष्ठ", "वडा नं. ८ रामेछाप बजार", "वडा सचिव", "स्थायी (Permanent)", "९८४४१८८०९९", "ward8@ramechhapmun.gov.np", False, False, False, "सहायक पाँचौं", "5"),
            ("RM-EMP-010", "सन्दिप खड्का", "सूचना प्रविधि शाखा", "कम्प्युटर अपरेटर", "करार (Contract)", "९८४४११२२९९", "support@ramechhapmun.gov.np", False, False, False, "सहायक पाँचौं", "5"),
        ]
        for ecode, fname, dept, desig, etype, ph, email, is_hd, is_inf, is_grv, lvl, br in emp_list:
            eid = uid("employees", ecode)
            bump("employees", insert_row(conn, "employees", {
                "id": eid, "tenant_id": TENANT_ID, "employeeId": ecode, "fullName": fname,
                "department": dept, "designation": desig, "employmentType": etype,
                "contactPhone": ph, "email": email, "isDepartmentHead": is_hd,
                "isInformationOfficer": is_inf, "isGrievanceOfficer": is_grv,
                "permanentAddress": "रामेछाप नगरपालिका, रामेछाप", "temporaryAddress": "रामेछाप बजार",
                "levelGrade": lvl, "serviceGroup": "स्थानीय सेवा", "branchCode": f"BR-{br}",
                "serviceStatus": "सक्रिय (Active)", "status": "Active",
                "joinDateBs": "२०७८-०२-१०", "createdAt": NOW, "updatedAt": NOW,
            }, "employeeId", ecode))

        # Employee Tasks (6)
        tasks_data = [
            ("भालुखोप–तिल्केस्थान पर्यटन सडक डीपीआर मूल्याङ्कन", "पूर्वाधार विकास शाखा", "ई. प्रकाश कार्की", "High", "In Progress", "२०८१-०८-२५"),
            ("९ वटै वडाको आ.व. २०८१/०८२ प्रथम चौमासिक प्रगति संकलन", "सामान्य प्रशासन", "नविन कुमार श्रेष्ठ", "High", "Completed", "२०८१-०८-१०"),
            ("रामेछाप नगरपालिका राजस्व कर दर डिजिटल प्रणाली अद्यावधिक", "आर्थिक प्रशासन", "कृष्ण प्रसाद घिमिरे", "Medium", "In Progress", "२०८१-०८-२८"),
            ("सबै वडा कार्यालयमा Auto-Chalani QR प्रिन्ट तालिम", "सूचना प्रविधि शाखा", "नविन बहादुर कार्की", "High", "Completed", "२०८१-०८-१५"),
            ("सामुदायिक विद्यालय दिवा खाजा अनुदान निकासा रुजु", "शिक्षा शाखा", "शारदा बुढाथोकी", "Medium", "Pending", "२०८१-०९-०५"),
            ("तामाकोशी तटीय विपद् राहत सामग्री भण्डारण निरीक्षण", "सामान्य प्रशासन", "कमल श्रेष्ठ", "Medium", "In Progress", "२०८१-०८-३०"),
        ]
        for idx, (t_title, dept, assg, prio, st, due) in enumerate(tasks_data, 1):
            tid = uid("employee_tasks", f"task-{idx}")
            bump("employee_tasks", insert_row(conn, "employee_tasks", {
                "id": tid, "tenant_id": TENANT_ID, "title": t_title,
                "description": f"रामेछाप नगरपालिका {dept} अन्तर्गतको कार्यजिम्मेवारी।",
                "department": dept, "assignee_id": assg, "assignedBy": "प्रमुख प्रशासकीय अधिकृत",
                "priority": prio, "status": st, "dueDateBs": due,
                "collaborator_ids": ["प्रशासन शाखा"], "createdAt": NOW, "updatedAt": NOW,
            }))

        # E-Office Files, Tippani, Movements, Signatures
        files_data = [
            ("RM-FILE-081-001", "भालुखोप–तिल्केस्थान पर्यटन सडक कालोपत्रे योजना सम्झौता फाइल", "योजना शाखा"),
            ("RM-FILE-081-002", "सुकाजोर सौर्य लिफ्ट सिँचाइ आयोजना प्राविधिक स्वीकृति फाइल", "प्राविधिक शाखा"),
            ("RM-FILE-081-003", "रामेछाप नगरपालिका आ.व. २०८१/०८२ सफ्टवेयर तथा ई-अफिस विस्तार फाइल", "सूचना प्रविधि शाखा"),
            ("RM-FILE-081-004", "रामेछाप बजार सामुदायिक विद्यालय आईसीटी ल्याब अनुदान फाइल", "शिक्षा शाखा"),
            ("RM-FILE-081-005", "तामाकोशी नदी कटान नियन्त्रण विपद् राहत निकासा फाइल", "विपद् व्यवस्थापन"),
        ]
        for idx, (fno, subj, br) in enumerate(files_data, 1):
            fid = uid("eoffice_files", fno)
            bump("eoffice_files", insert_row(conn, "eoffice_files", {
                "id": fid, "tenant_id": TENANT_ID, "file_no": fno, "subject": subj,
                "classification": "उच्च प्राथमिकता", "status": "Open", "created_by_branch": br,
                "current_owner_id": "भोला प्रसाद चापागाईं (प्र.प्र.अ.)", "created_at": NOW, "updated_at": NOW,
            }, "file_no", fno))

            tip_id = uid("eoffice_tippani", f"tip-{idx}")
            bump("eoffice_tippani", insert_row(conn, "eoffice_tippani", {
                "id": tip_id, "tenant_id": TENANT_ID, "file_id": fid,
                "subject": f"टिप्पणी आदेश: {subj}",
                "content_html": f"<p>रामेछाप नगरपालिकाको आ.व. २०८१/०८२ अन्तर्गत <strong>{subj}</strong> कार्यान्वयनका लागि निर्णयार्थ पेश गरिएको छ।</p>",
                "status": "Approved" if idx <= 3 else "Pending Review",
                "initiated_by": f"शाखा प्रमुख ({br})", "created_at": NOW, "updated_at": NOW,
            }))

            mov_id = uid("eoffice_file_movements", f"mov-{idx}")
            bump("eoffice_file_movements", insert_row(conn, "eoffice_file_movements", {
                "id": mov_id, "tenant_id": TENANT_ID, "file_id": fid,
                "from_employee_id": br, "to_employee_id": "प्रमुख प्रशासकीय अधिकृत",
                "action_requested": "निर्णय तथा स्वीकृति", "remarks": "सम्पूर्ण कागजात संलग्न गरी पेश गरिएको",
                "is_read": True, "dispatched_at": NOW,
            }))

            if idx <= 3:
                sig_id = uid("eoffice_digital_signatures", f"sig-{idx}")
                bump("eoffice_digital_signatures", insert_row(conn, "eoffice_digital_signatures", {
                    "id": sig_id, "tenant_id": TENANT_ID, "document_id": tip_id,
                    "document_type": "TIPPANI", "signed_by": "भोला प्रसाद चापागाईं (प्रमुख प्रशासकीय अधिकृत)",
                    "cert_thumbprint": f"RM:8A:4C:21:9F:{idx:02X}:B2:C3:D4:E5",
                    "signature_payload": f"PKCS7_RAMECHHAP_VERIFIED_{idx}", "signed_at": NOW,
                }))

        # Darta & Chalani (6 each, showcasing Bi-directional Auto-Chalani links)
        darta_list = [
            ("RM-D-081-001", "२०८१-०८-०२", "बागमती प्रदेश मुख्यमन्त्री कार्यालय", "समपूरक अनुदान आयोजना छनौट पत्राचार", "सामान्य प्रशासन"),
            ("RM-D-081-002", "२०८१-०८-०५", "जिल्ला प्रशासन कार्यालय, रामेछाप", "विपद् पूर्वतयारी तथा प्रतिकार्य समन्वय बैठक", "विपद् शाखा"),
            ("RM-D-081-003", "२०८१-०८-०८", "श्री गौरीशंकर मा.वि., रामेछाप", "विज्ञान तथा कम्प्युटर प्रयोगशाला अनुदान माग", "शिक्षा शाखा"),
            ("RM-D-081-004", "२०८१-०८-१०", "भालुखोप–तिल्केस्थान उपभोक्ता समिति", "योजना सम्झौता तथा कार्यादेश निवेदन", "योजना शाखा"),
            ("RM-D-081-005", "२०८१-०८-१२", "रामेछाप बजार बचत तथा ऋण सहकारी", "वार्षिक लेखापरीक्षण र COPOMIS प्रतिवेदन", "सहकारी शाखा"),
            ("RM-D-081-006", "२०८१-०८-१५", "सडक डिभिजन कार्यालय, खुर्कोट", "मन्थली–रामेछाप खण्ड मर्मत समन्वय", "पूर्वाधार शाखा"),
        ]
        for regno, dt, sender, subj, dept in darta_list:
            did = uid("darta", regno)
            bump("darta", insert_row(conn, "darta", {
                "id": did, "tenant_id": TENANT_ID, "registrationNo": regno,
                "fiscalYear": "२०८१/०८२", "registeredDate": dt, "senderName": sender,
                "senderAddress": "रामेछाप / हेटौंडा", "subject": subj,
                "classification": "सामान्य", "department": dept, "assignedBranch": dept,
                "status": "दर्ता भएको", "approvalStatus": "Approved",
                "verificationCode": f"VER-{regno}", "createdAt": NOW, "updatedAt": NOW,
            }))

        chalani_list = [
            ("RM-CH-081-001", "२०८१-०८-०३", "भालुखोप–तिल्केस्थान सडक उपभोक्ता समिति", "योजना सम्झौता कार्यादेश तथा बैंक खाता सिफारिस", "योजना शाखा", "yojana_planning", "RM-PRJ-081-001", "कार्यदेश"),
            ("RM-CH-081-002", "२०८१-०८-०६", "राष्ट्रिय वाणिज्य बैंक, रामेछाप शाखा", "साँघुटार खानेपानी उपभोक्ता समिति खाता खोल्ने सिफारिस", "योजना शाखा", "yojana_planning", "RM-PRJ-081-002", "बैंक सिफारिस"),
            ("RM-CH-081-003", "२०८१-०८-०९", "वडा नं. ८ कार्यालय, रामेछाप बजार", "डिजिटल नागरिक सिफारिस र प्रमाणपत्र प्रमाणीकरण निर्देशन", "वडा नं ८", "ward_sifaris", "RM-ESRV-081-001", "सिफारिस पत्र"),
            ("RM-CH-081-004", "२०८१-०८-११", "नेपाल टेलिकम क्षेत्रीय कार्यालय", "रामेछाप नगर ई-अफिस फाइबर विस्तार स्वीकृत टिप्पणी कार्यान्वयन", "सूचना प्रविधि शाखा", "tippani_eoffice", "RM-FILE-081-003", "कार्यान्वयन पत्र"),
            ("RM-CH-081-005", "२०८१-०८-१३", "श्री रामेछाप बजार कोल्ड स्टोर", "सम्पत्ति तथा व्यवसाय कर चुक्ता प्रमाणपत्र", "राजस्व शाखा", "revenue", "RM-REV-081-001", "कर चुक्ता पत्र"),
            ("RM-CH-081-006", "२०८१-०८-१६", "जिल्ला अदालत, रामेछाप", "न्यायिक समिति मेलमिलाप विवरण त्रैमासिक प्रतिवेदन", "न्यायिक समिति", "judicial", "RM-CASE-081-001", "प्रतिवेदन"),
        ]
        for chno, dt, rec, subj, dept, smod, sid, ltype in chalani_list:
            cid = uid("chalani", chno)
            bump("chalani", insert_row(conn, "chalani", {
                "id": cid, "tenant_id": TENANT_ID, "dispatchNo": chno,
                "fiscalYear": "२०८१/०८२", "dispatchDate": dt, "receiverName": rec,
                "receiverAddress": "रामेछाप नगरपालिका", "subject": subj, "department": dept,
                "signedBy": "भोला प्रसाद चापागाईं (प्रमुख प्रशासकीय अधिकृत)",
                "classification": "आधिकारिक", "priority": "सामान्य",
                "verificationCode": f"RM-VRF-{chno[-3:]}", "status": "चलानी भएको",
                "approvalStatus": "Approved", "sourceModule": smod,
                "sourceRecordId": sid, "sourceTitle": subj, "letterType": ltype,
                "createdAt": NOW, "updatedAt": NOW,
            }))

        # ── 4. JUDICIAL & ORGANIZATIONS ─────────────────────────────────────────
        mediators = [
            ("RM-MED-001", "उमाकान्त खड्का", 8, "९८४४१०११२२", "जग्गा साँध-सिमाना विवाद"),
            ("RM-MED-002", "सुनिता तामाङ", 3, "९८४१३०४४५५", "पारिवारिक तथा घरेलु मेलमिलाप"),
            ("RM-MED-003", "प्रेम नारायण श्रेष्ठ", 5, "९८५४०३३२२१", "लेनदेन तथा उपभोक्ता समिति विवाद"),
            ("RM-MED-004", "संगीता कार्की", 1, "९८४४१९९८८०", "बाँझो जग्गा र पानी मुहान विवाद"),
        ]
        for mcode, mname, wno, ph, spec in mediators:
            mid = uid("judicial_mediators", mcode)
            bump("judicial_mediators", insert_row(conn, "judicial_mediators", {
                "id": mid, "tenant_id": TENANT_ID, "mediatorCode": mcode,
                "fullName": mname, "wardNo": wno, "phone": ph,
                "email": f"{mcode.lower()}@ramechhapmun.gov.np",
                "trainingInstitute": "न्यायिक प्रशिक्षण प्रतिष्ठान, बागमती प्रदेश",
                "certificateNo": f"MED-BAG-{mcode[-3:]}", "specialization": spec,
                "activeCasesCount": 1, "resolvedCasesCount": 7 + wno,
                "status": "active", "createdAt": NOW, "updatedAt": NOW,
            }, "mediatorCode", mcode))

        cases = [
            ("RM-CASE-081-001", "रामपुर वडा ५ मा सिँचाइ कुलो बाँडफाँड विवाद", "पानी/मुहान विवाद", "मेलमिलापमा (In Mediation)", "हरि बहादुर कार्की", "गोपाल श्रेष्ठ", 5),
            ("RM-CASE-081-002", "गोठगाउँ कित्ता नं. २४५ साँध सिमाना मिचाइ उजुरी", "साँध सिमाना विवाद", "सुनुवाइ (Hearing)", "सीता माया तामाङ", "दलबहादुर मगर", 1),
            ("RM-CASE-081-003", "रामेछाप बजार घरभाडा तथा पसल सम्झौता विवाद", "करार/भाडा विवाद", "मिलापत्र सम्पन्न (Resolved)", "रामशरण श्रेष्ठ", "सुदिप बुढाथोकी", 8),
            ("RM-CASE-081-004", "सुकाजोर खानेपानी पाइपलाइन विस्तार मार्ग विवाद", "सार्वजनिक बाटो/पूर्वाधार", "दर्ता भएको (Filed)", "नारायण माझी", "श्याम खड्का", 7),
            ("RM-CASE-081-005", "साँघुटार महिला कृषि समूह कोष हिनामिना उजुरी", "आर्थिक लेनदेन", "मेलमिलापमा (In Mediation)", "लक्ष्मी कुमारी मगर", "कमल तामाङ", 3),
        ]
        for cno, title, dtype, st, comp, resp, wno in cases:
            jid = uid("judicial_cases", cno)
            bump("judicial_cases", insert_row(conn, "judicial_cases", {
                "id": jid, "tenant_id": TENANT_ID, "caseNo": cno, "title": title,
                "disputeType": dtype, "status": st, "complainantName": comp,
                "complainantPhone": "९८४४१२३४००", "complainantAddress": f"रामेछाप-{wno}",
                "wardNumber": wno, "respondentName": resp, "respondentPhone": "९८४४९८७६००",
                "respondentAddress": f"रामेछाप-{wno}", "disputedKittaNo": f"{200 + wno}",
                "claimDetails": f"{title} सम्बन्धमा न्यायिक समितिमा दर्ता निवेदन।",
                "filingDateBs": "२०८१-०७-०५", "nextHearingDateBs": "२०८१-०८-२८",
                "mediatorName": "उमाकान्त खड्का", "presidedBy": "उप-प्रमुख बाल कुमारी कार्की (संयोजक)",
                "createdAt": NOW, "updatedAt": NOW,
            }, "caseNo", cno))

        orgs = [
            ("RM-ORG-001", "रामेछाप ग्रामीण विकास तथा सुशासन मञ्च", "ngo", 8, "रामेछाप बजार", "सुजन श्रेष्ठ", "सामाजिक परिचालन तथा सुशासन"),
            ("RM-ORG-002", "तामाकोशी जलवायु तथा कृषि प्रवर्द्धन समाज", "ngo", 7, "सुकाजोर", "श्याम कुमार माझी", "कृषि तथा वातावरण संरक्षण"),
            ("RM-ORG-003", "साँघुटार महिला सशक्तीकरण तथा उद्यमशीलता केन्द्र", "cbo", 3, "साँघुटार", "मीना मगर", "महिला सीप तथा उद्यम"),
            ("RM-ORG-004", "तिल्केस्थान युवा तथा खेलकुद विकास क्लब", "club", 6, "ओख्रेनी", "अर्जुन कार्की", "युवा तथा खेलकुद"),
            ("RM-ORG-005", "रामपुर सामुदायिक वन महासंघ सञ्जाल", "cbo", 5, "रामपुर", "कृष्ण खड्का", "सामुदायिक वन संरक्षण"),
        ]
        for regno, oname, otype, wno, addr, chair, sect in orgs:
            oid = uid("organizations", regno)
            bump("organizations", insert_row(conn, "organizations", {
                "id": oid, "tenant_id": TENANT_ID, "name": oname, "nameEn": oname,
                "type": otype, "registrationNo": regno, "registrationDate": "२०७९-०३-१२",
                "suchikritMiti": "२०८१-०२-१०", "registrationNikaya": "नगर कार्यपालिका / जि.प्र.का. रामेछाप",
                "chairperson": chair, "contactPerson": chair, "phone": "984412000" + str(wno),
                "email": f"{regno.lower()}@ramechhap.org", "district": "रामेछाप",
                "municipality": "रामेछाप नगरपालिका", "address": f"वडा नं. {wno}, {addr}",
                "wardNumber": wno, "sector": sect, "status": "active", "isActive": True,
                "createdAt": NOW, "updatedAt": NOW,
            }))

        # ── 5. CITIZEN 360, CITIZENS, SIFARIS, COMPLAINTS, BUSINESS, RECRUITMENT ─
        c360_citizens = []
        for idx, (w_no, w_np, w_en, lat, lng) in enumerate(WARDS):
            mwid = uid("mdm_wards", f"w-{w_no}")
            bump("mdm_wards", insert_row(conn, "mdm_wards", {
                "id": mwid, "tenant_id": TENANT_ID, "ward_number": w_no,
                "population": 2500 + w_no * 180, "area_sq_km": 22.5,
                "created_at": NOW, "updated_at": NOW,
            }))
            tid = uid("mdm_toles", f"t-{w_no}")
            bump("mdm_toles", insert_row(conn, "mdm_toles", {
                "id": tid, "tenant_id": TENANT_ID, "ward_id": mwid,
                "tole_name": f"{w_np} टोल", "tole_name_en": f"{w_en} Tole",
                "created_at": NOW, "updated_at": NOW,
            }))
            aid = uid("mdm_addresses", f"a-{w_no}")
            bump("mdm_addresses", insert_row(conn, "mdm_addresses", {
                "id": aid, "tenant_id": TENANT_ID, "ward_id": mwid, "tole_id": tid,
                "street_name": f"{w_np} मार्ग", "house_number": f"RM-{w_no}-01",
                "latitude": lat, "longitude": lng, "created_at": NOW, "updated_at": NOW,
            }))

            hname, phone, gender, cit_no, _, water = heads[idx]
            parts = hname.split()
            fn, ln = parts[0], parts[-1]
            mid_n = " ".join(parts[1:-1]) if len(parts) > 2 else None
            mcid = uid("mdm_citizens", f"mc-{w_no}")
            mhhid = uid("mdm_households", f"mhh-{w_no}")
            hh_num = f"RM-HH-0{w_no}0{w_no}"

            bump("mdm_households", insert_row(conn, "mdm_households", {
                "id": mhhid, "tenant_id": TENANT_ID, "address_id": aid,
                "head_of_household_id": None, "household_number": hh_num,
                "water_source": water, "electricity_type": "राष्ट्रिय प्रसारण",
                "fuel_type": "एलपी ग्यास", "toilet_type": "पक्की सेप्टिक",
                "meta_data": {"familyMembersCount": 4 + (w_no % 3)},
                "created_at": NOW, "updated_at": NOW,
            }, "household_number", hh_num))

            bump("mdm_citizens", insert_row(conn, "mdm_citizens", {
                "id": mcid, "tenant_id": TENANT_ID, "household_id": mhhid,
                "first_name": fn, "middle_name": mid_n, "last_name": ln,
                "full_name_en": hname, "dob_bs": f"२०३{w_no % 9}-०४-१५",
                "gender": gender, "citizenship_no": cit_no, "national_id": f"RM-NID-00{w_no}",
                "mobile_no": phone, "relationship_to_head": "घरमुली",
                "created_at": NOW, "updated_at": NOW,
            }))
            conn.execute(text("UPDATE mdm_households SET head_of_household_id = :mcid WHERE id = :mhhid"), {"mcid": mcid, "mhhid": mhhid})
            c360_citizens.append((mcid, hname, w_no, cit_no, phone, w_np))

            seid = uid("c360_household_socio_economic", f"se-{w_no}")
            bump("c360_household_socio_economic", insert_row(conn, "c360_household_socio_economic", {
                "id": seid, "tenant_id": TENANT_ID, "household_id": mhhid,
                "annual_income_bracket": "रु. ३ लाख - ६ लाख",
                "primary_occupation": "जुनार कृषि तथा व्यापार" if w_no in (5, 7, 8) else "कृषि तथा पशुपालन",
                "land_ownership_area_sqm": 3200.0 + w_no * 350,
                "livestock_count": {"cow": 2, "goat": 5},
                "has_bank_account": True, "has_health_insurance": w_no % 2 == 0,
                "has_internet_access": True, "vulnerability_score": 68 if w_no in (1, 7) else 25,
                "disaster_risk_category": "High" if w_no in (1, 7) else "Low",
                "created_at": NOW, "updated_at": NOW,
            }, "household_id", mhhid))

            # citizens table
            citid = uid("citizens", f"cit-{w_no}")
            bump("citizens", insert_row(conn, "citizens", {
                "id": citid, "tenant_id": TENANT_ID, "fullName": hname,
                "fullNameEn": hname, "citizenshipNo": cit_no,
                "nationalId": f"RM-NID-00{w_no}", "phone": phone,
                "email": f"cit{w_no}@ramechhap.org", "gender": gender,
                "wardNumber": w_no, "address": f"रामेछाप नगरपालिका-{w_no}, {w_np}",
                "tole": f"{w_np} टोल", "occupation": "कृषि / व्यवसाय",
                "education": "स्नातक / माध्यमिक", "isActive": True,
                "meta": {"citizenCode": f"RM-CIT-2081-000{w_no}", "verificationStatus": "VERIFIED", "isPublic": True},
                "createdAt": NOW, "updatedAt": NOW,
            }))

        # C360 Apps + Citizen Services + E-Service Certificates (QR Verification)
        tpls = [
            ("RM-TPL-CITIZENSHIP", "नागरिकता प्रमाणपत्र सिफारिस", 100),
            ("RM-TPL-RELATION", "नाता प्रमाणित सिफारिस", 250),
            ("RM-TPL-LAND-RES", "जग्गा घर बाटो प्रमाणित", 500),
            ("RM-TPL-BIRTH-VERIFY", "जन्म मिति तथा बसाइँसराइ सिफारिस", 100),
        ]
        for idx, (tcode, tname, fee) in enumerate(tpls, 1):
            tid = uid("esrv_service_templates", tcode)
            bump("esrv_service_templates", insert_row(conn, "esrv_service_templates", {
                "id": tid, "tenant_id": TENANT_ID, "service_code": tcode,
                "service_name_np": tname, "required_documents": ["नागरिकता प्रतिलिपि", "वडा मुचुल्का"],
                "fee_amount": fee, "html_pdf_template": f"<div>रामेछाप नगरपालिका - {tname}</div>",
                "json_schema": {"applicant_name": "string"}, "is_active": True, "created_at": NOW,
            }, "service_code", tcode))

            mcid, hname, w_no, cit_no, phone, w_np = c360_citizens[idx]
            appno = f"RM-ESRV-081-00{idx}"
            appid = uid("esrv_applications", appno)
            bump("esrv_applications", insert_row(conn, "esrv_applications", {
                "id": appid, "tenant_id": TENANT_ID, "application_no": appno,
                "service_template_id": tid, "applicant_citizen_id": mcid,
                "ward_id": str(w_no), "submitted_data": {"applicant_name": hname, "ward": w_no, "palika": "रामेछाप नगरपालिका", "tole": w_np},
                "status": "Issued", "created_at": NOW, "updated_at": NOW,
            }, "application_no", appno))

            payid = uid("esrv_payments", appno)
            bump("esrv_payments", insert_row(conn, "esrv_payments", {
                "id": payid, "tenant_id": TENANT_ID, "application_id": appid,
                "amount": fee, "payment_method": "ConnectIPS" if idx % 2 == 0 else "eSewa",
                "transaction_id": f"TXN-RM-081-00{idx}", "payment_status": "Completed",
                "receipt_url": f"/receipts/{appno}.pdf", "created_at": NOW,
            }, "application_id", appid))

            certno = f"RM-CERT-2081-00{idx}"
            qr = f"RM-QR-2081-00{idx}"
            bump("esrv_issued_certificates", insert_row(conn, "esrv_issued_certificates", {
                "id": uid("esrv_issued_certificates", certno), "tenant_id": TENANT_ID,
                "application_id": appid, "certificate_no": certno,
                "digital_signature_id": f"RM-DSIG-00{idx}",
                "pdf_url": f"/api/v1/e-services/certificates/{certno}.pdf",
                "issue_date": NOW, "qr_verification_token": qr,
            }, "certificate_no", certno))

            # C360 app log + citizen_services
            bump("c360_citizen_applications", insert_row(conn, "c360_citizen_applications", {
                "id": uid("c360_citizen_applications", appno), "tenant_id": TENANT_ID,
                "citizen_id": mcid, "service_module": tname,
                "application_ref_no": appno, "application_date": TODAY,
                "status": "Approved", "created_at": NOW,
            }))
            bump("citizen_services", insert_row(conn, "citizen_services", {
                "id": uid("citizen_services", appno), "tenant_id": TENANT_ID,
                "applicationNo": appno, "serviceType": tname, "status": "सम्पन्न (Issued)",
                "applicantName": hname, "applicantPhone": phone, "wardNumber": w_no,
                "purpose": f"रामेछाप नगरपालिका वडा नं. {w_no} डिजिटल सिफारिस",
                "processedBy": "वडा सचिव", "fee": fee, "certificateNo": certno,
                "dispatchNo": f"RM-CH-081-00{idx}", "createdAt": NOW, "updatedAt": NOW,
            }))

        # Complaints (5)
        comps = [
            ("RM-CMP-081-001", "रामेछाप बजार खानेपानी पाइप मर्मत ढिलाइ", "खानेपानी", "in_progress", 8, 27.326, 86.086),
            ("RM-CMP-081-002", "सुकाजोर–रामपुर सडकमा नाला जाम तथा पहिरो सफाइ माग", "सडक तथा पूर्वाधार", "pending", 7, 27.319, 86.082),
            ("RM-CMP-081-003", "साँघुटार स्वास्थ्य चौकीमा औषधि आपूर्ति नियमित गर्न", "स्वास्थ्य", "resolved", 3, 27.338, 86.115),
            ("RM-CMP-081-004", "गोठगाउँ सोलार सडक बत्ती मर्मत सम्बन्धी गुनासो", "विद्युत/सडक बत्ती", "in_progress", 1, 27.312, 86.058),
            ("RM-CMP-081-005", "जुनार बगैंचा रोग नियन्त्रण प्राविधिक सहयोग माग", "कृषि", "resolved", 5, 27.305, 86.098),
        ]
        for cno, title, cat, st, wno, lat, lng in comps:
            bump("complaints", insert_row(conn, "complaints", {
                "id": uid("complaints", cno), "tenant_id": TENANT_ID, "complaintNo": cno,
                "title": title, "description": title, "category": cat, "status": st,
                "complainantName": "स्थानीय सेवाग्राही", "complainantPhone": "984410000" + str(wno),
                "complainantAddress": f"रामेछाप नगरपालिका-{wno}", "wardNumber": wno,
                "assignedDepartment": f"{cat} शाखा", "priority": "High" if st == "pending" else "Medium",
                "dateReportedBs": "२०८१-०८-०५", "latitude": lat, "longitude": lng,
                "channel": "web", "createdAt": NOW, "updatedAt": NOW,
            }, "complaintNo", cno))

        # Businesses (6) + renewals + inspections
        biz_list = [
            ("RM-BUS-081-001", "रामेछाप बजार कोल्ड स्टोर एण्ड एग्रो सप्लायर्स", "कृषि तथा खाद्य", 8, "रामशरण श्रेष्ठ", 2500000),
            ("RM-BUS-081-002", "भालुखोप हिल भ्यू रिसोर्ट एण्ड होमस्टे प्रा.लि.", "पर्यटन/होटल", 8, "सुजन श्रेष्ठ", 4500000),
            ("RM-BUS-081-003", "साँघुटार कृषि तथा जुनार प्रशोधन उद्योग", "उद्योग", 3, "पदम बहादुर मगर", 3200000),
            ("RM-BUS-081-004", "तामाकोशी हार्डवेयर एण्ड निर्माण सप्लायर्स", "व्यापार", 7, "श्याम कुमार खड्का", 3800000),
            ("RM-BUS-081-005", "रामपुर डिजिटल फार्मेसी तथा क्लिनिक", "स्वास्थ्य", 5, "डा. सुदिप कार्की", 1800000),
            ("RM-BUS-081-006", "ओख्रेनी कोदो तथा अर्ग्यानिक कोसेली घर", "कृषि उद्योग", 6, "मीना तामाङ", 950000),
        ]
        for regno, bname, cat, wno, prop, cap in biz_list:
            bid = uid("businesses", regno)
            bump("businesses", insert_row(conn, "businesses", {
                "id": bid, "tenant_id": TENANT_ID, "registrationNo": regno,
                "businessName": bname, "businessNameEn": bname, "category": cat,
                "firmType": "एकलौटी / प्रा.लि.", "status": "Active", "proprietorName": prop,
                "proprietorPhone": "985405500" + str(wno), "wardNumber": wno,
                "toleAddress": f"रामेछाप-{wno}", "initialCapital": cap,
                "registrationDateBs": "२०८०-०४-१५", "expiryDateBs": "२०८२-०३-३१",
                "licenseFee": 3500, "createdAt": NOW, "updatedAt": NOW,
            }, "registrationNo", regno))

            bump("business_renewals", insert_row(conn, "business_renewals", {
                "id": uid("business_renewals", regno), "tenant_id": TENANT_ID,
                "business_id": bid, "registration_no": regno, "business_name": bname,
                "proprietor_name": prop, "ward_number": wno, "fiscal_year": "२०८१/०८२",
                "renewal_date_bs": "२०८१-०४-२०", "annual_fee_npr": 2500, "total_paid_npr": 2500,
                "receipt_no": f"RM-REN-{regno[-3:]}", "created_at": NOW,
            }))
            bump("business_inspections", insert_row(conn, "business_inspections", {
                "id": uid("business_inspections", regno), "tenant_id": TENANT_ID,
                "business_id": bid, "registration_no": regno, "business_name": bname,
                "ward_number": wno, "inspection_date_bs": "२०८१-०७-१५",
                "inspection_type": "नियमित बजार अनुगमन", "inspector_name": "उप-प्रमुख बाल कुमारी कार्की",
                "compliance_status": "सन्तोषजनक (Compliant)", "created_at": NOW,
            }))

        # Recruitment (3 vacancies + 4 apps)
        vacancies = [
            ("RM-VAC-081-01", "सिभिल सब-इन्जिनियर (पाँचौं तह)", "प्राविधिक", "सहायक पाँचौं", 2, "करार", 500, "डिप्लोमा इन सिभिल इन्जिनियरिङ"),
            ("RM-VAC-081-02", "कृषि प्राविधिक (JTA)", "कृषि सेवा", "सहायक चौथो", 3, "करार", 400, "कृषि जेटीए उत्तीर्ण"),
            ("RM-VAC-081-03", "अहेव / अनमी (वडा स्वास्थ्य चौकी)", "स्वास्थ्य", "सहायक चौथो", 2, "करार", 400, "प्राविधिक एसएलसी (CMA/ANM)"),
        ]
        for idx, (vno, title, grp, lvl, cnt, etype, fee, qual) in enumerate(vacancies, 1):
            vid = uid("recruitment_vacancies", vno)
            bump("recruitment_vacancies", insert_row(conn, "recruitment_vacancies", {
                "id": vid, "tenant_id": TENANT_ID, "vacancy_no": vno, "title": title,
                "service_group": grp, "level": lvl, "openings_count": cnt,
                "employment_type": etype, "application_fee": fee, "inclusive_group_fee": fee / 2,
                "min_qualification": qual, "publish_date_bs": "२०८१-०७-०१",
                "deadline_date_bs": "२०८१-०८-३०", "exam_date_bs": "२०८१-०९-१५",
                "exam_center": "रामेछाप नगरपालिका सभाहल, वडा ८", "status": "खुला (Open)",
                "created_at": NOW,
            }, "vacancy_no", vno))

            appno = f"RM-APP-081-0{idx}"
            bump("recruitment_applications", insert_row(conn, "recruitment_applications", {
                "id": uid("recruitment_applications", appno), "tenant_id": TENANT_ID,
                "application_no": appno, "vacancy_id": vid, "vacancy_no": vno,
                "post_title": title, "full_name_np": ["रोशन खड्का", "अनिता मगर", "सुमन कार्की"][idx - 1],
                "full_name_en": f"Candidate {idx}", "dob_bs": "२०५५-०३-१२", "gender": "महिला" if idx == 2 else "पुरुष",
                "citizenship_no": f"21-01-76-0010{idx}", "citizenship_district": "रामेछाप",
                "contact_phone": f"984405510{idx}", "email": f"applicant{idx}@ramechhap.org",
                "permanent_address": f"रामेछाप नगरपालिका-{idx + 2}",
                "qualification_title": qual, "board_university": "CTEVT", "passed_year_bs": "२०७७",
                "division_gpa": "प्रथम श्रेणी", "payment_method": "eSewa",
                "payment_status": "Paid", "receipt_no": f"RM-REC-081-0{idx}",
                "paid_amount": fee, "status": "Approved", "application_status": "स्वीकृत",
                "created_at": NOW,
            }, "application_no", appno))

        # ── 6. PROJECTS, BUDGETS, PROCUREMENTS, EBPS, ENGINEERS, ASSETS ─────────
        projects_data = [
            ("RM-PRJ-081-001", "भालुखोप–तिल्केस्थान पर्यटन चक्रपथ स्तरोन्नति तथा कालोपत्रे", 8, "भौतिक पूर्वाधार", "In Progress", 14500000, 68, "भालुखोप डाँडा, रामेछाप बजार", 27.328, 86.088),
            ("RM-PRJ-081-002", "सुनकोशी–रामेछाप बजार बृहत लिफ्टिङ खानेपानी मर्मत तथा विस्तार", 8, "खानेपानी तथा सरसफाइ", "In Progress", 9800000, 74, "रामेछाप बजार", 27.325, 86.084),
            ("RM-PRJ-081-003", "साँघुटार–हिमगंगा एक घर एक धारा खानेपानी योजना", 3, "खानेपानी तथा सरसफाइ", "Completed", 8200000, 100, "साँघुटार बजार", 27.338, 86.115),
            ("RM-PRJ-081-004", "रामपुर–सुकाजोर सौर्य लिफ्ट सिँचाइ परियोजना", 5, "कृषि तथा सिँचाइ", "In Progress", 8500000, 55, "रामपुर वडा ५", 27.305, 86.098),
            ("RM-PRJ-081-005", "श्री गौरीशंकर मा.वि. आईसीटी प्रयोगशाला र भवन निर्माण", 8, "शिक्षा", "Completed", 4200000, 100, "रामेछाप बजार", 27.326, 86.087),
            ("RM-PRJ-081-006", "गोठगाउँ–देउराली कृषि सडक ग्राभेल तथा कल्भर्ट निर्माण", 1, "भौतिक पूर्वाधार", "In Progress", 6400000, 48, "गोठगाउँ", 27.312, 86.058),
            ("RM-PRJ-081-007", "तिल्केस्थान ऐतिहासिक गढी र भिमसेन मन्दिर संरक्षण", 6, "पर्यटन तथा संस्कृति", "In Progress", 3500000, 62, "ओख्रेनी/तिल्केस्थान", 27.352, 86.076),
            ("RM-PRJ-081-008", "तामाकोशी–सुकाजोर तटीय विपद् तटबन्धन निर्माण", 7, "विपद् व्यवस्थापन", "Planned", 5500000, 15, "सुकाजोर", 27.319, 86.082),
        ]
        for pcode, pname, wno, sect, st, bdg, prog, loc, lat, lng in projects_data:
            bump("projects", insert_row(conn, "projects", {
                "id": uid("projects", pcode), "tenant_id": TENANT_ID, "projectCode": pcode,
                "name": pname, "nameEn": pname, "description": f"रामेछाप नगरपालिका वडा नं. {wno} को आ.व. २०८१/०८२ को प्राथमिकता प्राप्त आयोजना।",
                "wardNumber": wno, "sector": sect, "status": st, "budget": bdg,
                "fundingSource": "संघीय समपूरक / आन्तरिक स्रोत", "fiscalYear": "२०८१/०८२",
                "progressPercentage": prog, "beneficiaryCount": 420 + wno * 45,
                "latitude": lat, "longitude": lng, "location": loc, "isPublic": True,
                "executionMethod": "उपभोक्ता समिति" if bdg < 9000000 else "ई-बोलपत्र (e-GP)",
                "responsibleEngineer": "ई. प्रकाश कार्की", "engineerPhone": "९८५४०२१००३",
                "createdAt": NOW, "updatedAt": NOW,
            }, "projectCode", pcode))

        # Budget sources + Budgets (total 76.53 Cr NPR for Ramechhap)
        sources = ["संघीय वित्तीय समानीकरण अनुदान", "संघीय ससर्त अनुदान", "राजस्व बाँडफाँट (संघ/प्रदेश)", "प्रदेश समपूरक अनुदान", "आन्तरिक राजस्व संकलन", "सञ्चित कोष अल्या"]
        for idx, sname in enumerate(sources, 1):
            bump("budget_sources", insert_row(conn, "budget_sources", {
                "id": uid("budget_sources", f"src-{idx}"), "tenant_id": TENANT_ID,
                "sn": idx, "name": sname, "status": "Active", "createdAt": NOW, "updatedAt": NOW,
            }))

        budgets_data = [
            ("भालुखोप–तिल्केस्थान पर्यटन चक्रपथ निर्माण", "भौतिक पूर्वाधार", 8, 125000000, 92000000, 68000000, "संघीय समपूरक अनुदान", "Capital"),
            ("एक घर एक धारा तथा सौर्य लिफ्ट सिँचाइ कार्यक्रम", "खानेपानी र सिँचाइ", 5, 95000000, 74000000, 52000000, "संघीय ससर्त अनुदान", "Capital"),
            ("शिक्षा, विद्यालय अनुदान तथा आईसीटी सुदृढीकरण", "सामाजिक विकास", 0, 185000000, 148000000, 112000000, "संघीय ससर्त अनुदान", "Recurrent"),
            ("स्वास्थ्य संस्था सञ्चालन, खोप तथा निशुल्क औषधि", "स्वास्थ्य", 0, 92000000, 71000000, 54000000, "संघीय ससर्त अनुदान", "Recurrent"),
            ("कृषि, जुनार पकेट प्रवर्द्धन र पशु स्वास्थ्य कार्यक्रम", "आर्थिक विकास", 0, 48000000, 36000000, 24000000, "आन्तरिक राजस्व संकलन", "Capital"),
            ("वडा नं. १-९ वडास्तरीय सन्तुलित विकास कार्यक्रम", "पूर्वाधार", 1, 90000000, 65000000, 44000000, "संघीय वित्तीय समानीकरण अनुदान", "Capital"),
            ("विपद् व्यवस्थापन, वन संरक्षण तथा नदी नियन्त्रण", "वातावरण तथा विपद्", 7, 45300000, 31000000, 19500000, "प्रदेश समपूरक अनुदान", "Capital"),
            ("सामान्य प्रशासन, तलब भत्ता तथा डिजिटल ई-गभर्नेन्स", "सुशासन र प्रशासन", 8, 85000000, 69000000, 51000000, "राजस्व बाँडफाँट (संघ/प्रदेश)", "Recurrent"),
        ]
        for idx, (btitle, sect, wno, alloc, rel, sp, src, btype) in enumerate(budgets_data, 1):
            bump("budgets", insert_row(conn, "budgets", {
                "id": uid("budgets", f"bdg-{idx}"), "tenant_id": TENANT_ID,
                "title": btitle, "fiscalYear": "२०८१/०८२", "type": btype,
                "status": "Approved", "sector": sect, "wardNumber": wno,
                "allocatedAmount": alloc, "releasedAmount": rel, "spentAmount": sp,
                "sourceOfFund": src, "approvedBy": "१५औं नगर सभा (रामेछाप)",
                "subHeadNo": f"RM-BH-0{idx}", "level": "नगरस्तरीय",
                "createdAt": NOW, "updatedAt": NOW,
            }))

        # Procurements (5)
        procs = [
            ("RM-NCB-081-01", "भालुखोप–तिल्केस्थान पर्यटन सडक कालोपत्रे निर्माण ठेक्का", "e-Bidding (NCB)", "Contracted", "8", 14500000, 13120000, "रामेछाप कन्स्ट्रक्सन प्रा.लि."),
            ("RM-NCB-081-02", "रामपुर–सुकाजोर सौर्य लिफ्ट सिँचाइ पम्प तथा पाइप खरिद", "e-Bidding (NCB)", "Evaluated", "5", 8500000, 0, None),
            ("RM-SQ-081-03", "रामेछाप नगरपालिका स्वास्थ्य चौकी औषधि तथा उपकरण आपूर्ति", "Sealed Quotation", "Completed", "8", 1950000, 1840000, "सुनकोशी मेडिकल सप्लायर्स"),
            ("RM-SQ-081-04", "नगर सूचना प्रविधि तथा ९ वडा सर्भर नेटवर्क स्तरोन्नति", "Sealed Quotation", "Awarded", "8", 1450000, 1380000, "हिमाली आईटी सोलुसन्स"),
        ]
        for pno, ptitle, meth, st, wno, est, awd, vendor in procs:
            bump("procurements", insert_row(conn, "procurements", {
                "id": uid("procurements", pno), "tenant_id": TENANT_ID,
                "procurementNo": pno, "title": ptitle, "description": ptitle,
                "method": meth, "status": st, "fiscalYear": "२०८१/०८२",
                "sector": "पूर्वाधार / खरिद", "wardNo": wno,
                "estimatedAmount": est, "awardedAmount": awd or est,
                "awardedTo": vendor or "मूल्याङ्कन प्रक्रियामा",
                "biddersCount": 4, "createdAt": NOW, "updatedAt": NOW,
            }))

        # Engineers, Payments, Building Permits, EBPS
        engs = [
            ("RM-NEC-14201", "ई. प्रकाश कार्की", "रामेछाप इन्जिनियरिङ कन्सल्टेन्सी", "Structural / Civil", "९८५४०२१००३"),
            ("RM-NEC-18924", "ई. सुनिता श्रेष्ठ", "सुनकोशी आर्किटेक्चर एण्ड प्लानर्स", "Urban Design / Architecture", "९८४४१६७७८८"),
            ("RM-NEC-21509", "ई. रामहरि बुढाथोकी", "तामाकोशी जिओटेक प्रा.लि.", "Geotechnical / Highway", "९८५१२९०१२३"),
            ("RM-NEC-24112", "आर्किटेक्ट प्रविण मगर", "भालुखोप बिल्डर्स एण्ड डिजाइन", "Building Design (e-BPS)", "९८४४०९०११२"),
        ]
        for idx, (lno, ename, cons, spec, ph) in enumerate(engs, 1):
            egid = uid("engineers", lno)
            bump("engineers", insert_row(conn, "engineers", {
                "id": egid, "tenant_id": TENANT_ID, "fullName": ename,
                "licenseNo": lno, "consultancyName": cons, "specialization": spec,
                "contactPhone": ph, "email": f"eng{idx}@ramechhapmun.gov.np",
                "status": "active", "createdAt": NOW, "updatedAt": NOW,
            }, "licenseNo", lno))

            vno = f"RM-PAY-081-00{idx}"
            bump("payments", insert_row(conn, "payments", {
                "id": uid("payments", vno), "tenant_id": TENANT_ID, "voucherNo": vno,
                "type": "CONTRACTOR" if idx <= 2 else "CONSULTANT", "status": "PAID",
                "payeeName": cons, "payeeBank": "राष्ट्रिय वाणिज्य बैंक, रामेछाप",
                "amount": 450000 * idx, "fiscalYear": "२०८१/०८२",
                "budgetHead": "पूर्वाधार विकास खर्च", "approvedBy": "प्रमुख प्रशासकीय अधिकृत",
                "chequeNo": f"CHQ-RM-{1000 + idx}", "createdAt": NOW, "updatedAt": NOW,
            }))

        for idx in range(1, 5):
            bpno = f"RM-BP-081-00{idx}"
            w_no = [8, 3, 5, 7][idx - 1]
            _, hname, _, _, _, _ = c360_citizens[idx]
            lat, lng = WARDS[w_no - 1][3], WARDS[w_no - 1][4]
            bump("building_permits", insert_row(conn, "building_permits", {
                "id": uid("building_permits", bpno), "tenant_id": TENANT_ID,
                "applicationNo": bpno, "applicantName": hname, "applicantPhone": f"984412300{idx}",
                "landOwnerName": hname, "kittaNo": f"{300 + idx}", "sheetNo": "RM-08-A",
                "landAreaRopani": "०-६-२-०", "wardNumber": w_no,
                "toleAddress": WARDS[w_no - 1][1], "buildingClass": "C - आवासीय RCC",
                "usageType": "आवासीय / व्यावसायिक", "structureType": "RCC Frame Structure",
                "totalFloors": 3, "plinthAreaSqFt": 820.0, "totalBuiltAreaSqFt": 2350.0,
                "gpsLat": lat, "gpsLon": lng, "designerName": "ई. सुनिता श्रेष्ठ",
                "necLicenseNo": "RM-NEC-18924", "status": "APPROVED" if idx <= 2 else "SCRUTINY",
                "permitFee": 12500.0, "paymentStatus": "PAID",
                "applicationDateBs": "२०८१-०७-१०", "createdAt": NOW, "updatedAt": NOW,
            }, "applicationNo", bpno))

            ebno = f"RM-EBPS-081-00{idx}"
            bump("ebps_applications", insert_row(conn, "ebps_applications", {
                "id": uid("ebps_applications", ebno), "tenant_id": TENANT_ID,
                "application_no": ebno, "landowner_citizen_id": c360_citizens[idx][0],
                "consultant_id": uid("engineers", "RM-NEC-18924"),
                "kitta_no": f"{300 + idx}", "ward_id": str(w_no), "land_area_sqm": 320.0,
                "building_type": "आवासीय पक्की भवन", "structure_type": "RCC Pillar",
                "total_floors": 3.0, "status": "Plinth Approved" if idx <= 2 else "Technical Scrutiny",
                "created_at": NOW, "updated_at": NOW,
            }, "application_no", ebno))

        # Public Assets & Unified Digital Twin Assets
        assets = [
            ("RM-AST-001", "रामेछाप नगरपालिका मुख्य प्रशासनिक भवन (वडा ८)", "भवन तथा संरचना", 8, 45000000, "Good"),
            ("RM-AST-002", "नगर प्रमुख तथा विपद् उद्धार ४WD स्कर्पियो (बा २ झ ५४२१)", "सवारी साधन", 8, 6200000, "Good"),
            ("RM-AST-003", "जेसीबी ब्याकहो लोडर (विपद् तथा सडक मर्मत)", "हेभी मेसिनरी", 7, 5400000, "Good"),
            ("RM-AST-004", "भालुखोप भ्युटावर तथा पर्यटन सूचना केन्द्र", "पर्यटन पूर्वाधार", 8, 18500000, "Good"),
            ("RM-AST-005", "नगर डेटा सेन्टर सर्भर र नेटवर्क पूर्वाधार", "IT उपकरण", 8, 1250000, "Good"),
            ("RM-AST-006", "वडा नं. ३ साँघुटार सामुदायिक सभाहल", "भवन तथा संरचना", 3, 9800000, "Fair"),
        ]
        for acode, aname, cat, wno, cost, cond in assets:
            bump("public_assets", insert_row(conn, "public_assets", {
                "id": uid("public_assets", acode), "tenant_id": TENANT_ID,
                "assetCode": acode, "assetName": aname, "category": cat,
                "malepaForm": "म.ले.प. फा.नं. ४७", "condition": cond, "wardNumber": wno,
                "department": "जिन्सी तथा सम्पत्ति शाखा", "location": f"रामेछाप-{wno}",
                "purchaseDateBs": "२०७९-०५-१०", "purchaseCost": cost,
                "depreciationRatePercent": 5.0, "currentBookValue": cost * 0.9,
                "createdAt": NOW, "updatedAt": NOW,
            }, "assetCode", acode))
            bump("dt_unified_assets", insert_row(conn, "dt_unified_assets", {
                "id": uid("dt_unified_assets", acode), "tenant_id": TENANT_ID,
                "asset_code": acode, "asset_type": "Municipal Infrastructure",
                "category": cat, "name": aname, "acquisition_cost": cost,
                "current_condition": cond, "created_at": NOW, "updated_at": NOW,
            }, "asset_code", acode))

        # ── 7. GIS, SENSORS, CAMERAS, WASTE ─────────────────────────────────────
        for idx, (w_no, w_np, _, lat, lng) in enumerate(WARDS):
            d = 0.008
            poly = {"type": "Polygon", "coordinates": [[[lng - d, lat - d], [lng + d, lat - d], [lng + d, lat + d], [lng - d, lat + d], [lng - d, lat - d]]]}
            bump("gis_ward_boundaries", insert_row(conn, "gis_ward_boundaries", {
                "id": uid("gis_ward_boundaries", f"wb-{w_no}"), "tenant_id": TENANT_ID,
                "ward_no": w_no, "ward_name_np": f"वडा नं. {w_no} ({w_np})",
                "area_sqm": 22500000.0, "area_hectare": 2250.0,
                "center_lat": lat, "center_lng": lng, "geojson_geometry": poly,
                "created_at": NOW, "updated_at": NOW,
            }))
            zones_meta = [("AGR", "कृषि क्षेत्र", "#16a34a"), ("FOR", "वन क्षेत्र", "#15803d"), ("RES", "आवासीय क्षेत्र", "#eab308"), ("COM", "व्यावसायिक क्षेत्र", "#3b82f6")]
            zcode, znp, zcol = zones_meta[idx % 4]
            bump("gis_land_classifications", insert_row(conn, "gis_land_classifications", {
                "id": uid("gis_land_classifications", f"lc-{w_no}"), "tenant_id": TENANT_ID,
                "ward_no": w_no, "zone_code": zcode, "zone_name_np": znp, "zone_name_en": zcode,
                "color": zcol, "area_sqm": 450000.0, "area_hectare": 45.0,
                "area_ropani_str": "८८५ रोपनी", "geojson_geometry": poly,
                "rules_np": "भू-उपयोग ऐन २०७६ बमोजिम", "created_at": NOW, "updated_at": NOW,
            }))
            if idx < 6:
                pno = str(101 + idx)
                bump("gis_cadastre_parcels", insert_row(conn, "gis_cadastre_parcels", {
                    "id": uid("gis_cadastre_parcels", f"par-{pno}"), "tenant_id": TENANT_ID,
                    "parcel_key": f"RM-W{w_no}-{pno}", "parcel_no": pno, "ward_no": w_no,
                    "grid_sheet": f"RM-10{w_no}", "parcel_type": "निजी",
                    "area_sqm": 650.0, "area_ropani_str": "१-४-२-०",
                    "zoning": zcode, "landuse": znp,
                    "center_lat": lat, "center_lng": lng,
                    "min_lat": lat - 0.001, "max_lat": lat + 0.001,
                    "min_lng": lng - 0.001, "max_lng": lng + 0.001,
                    "geojson_geometry": poly, "created_at": NOW,
                }))

        for idx, (s_id, sname, stype, loc, val, unit, thr) in enumerate([
            ("RM-SENS-01", "तामाकोशी जलसतह मापन स्टेसन (सुकाजोर)", "water_level", "सुकाजोर दोभान", 2.4, "m", 4.5),
            ("RM-SENS-02", "भालुखोप स्वचालित वर्षा मापन केन्द्र", "rain_gauge", "भालुखोप डाँडा", 14.2, "mm/hr", 50.0),
            ("RM-SENS-03", "रामेछाप बजार वायु गुणस्तर AQI सेन्सर", "air_quality", "रामेछाप बजार चोक", 38.0, "AQI", 150.0),
        ], 1):
            bump("sensors", insert_row(conn, "sensors", {
                "id": uid("sensors", s_id), "tenant_id": TENANT_ID, "sensorId": s_id,
                "name": sname, "type": stype, "location": loc,
                "latitude": 27.320 + idx * 0.004, "longitude": 86.080 + idx * 0.005,
                "lastValue": val, "unit": unit, "dangerThreshold": thr,
                "status": "Normal", "createdAt": NOW, "updatedAt": NOW,
            }, "sensorId", s_id))

        for idx, (cid, cname, ctype, loc, today_v) in enumerate([
            ("RM-CAM-01", "रामेछाप बजार मुख्य चोक PTZ क्यामेरा", "ANPR/Security", "वडा नं. ८ बजार चोक", 342),
            ("RM-CAM-02", "भालुखोप भ्युटावर आगन्तुक गणना क्यामेरा", "Footfall AI", "भालुखोप पर्यटन स्थल", 185),
            ("RM-CAM-03", "साँघुटार बजार प्रवेश निगरानी क्यामेरा", "Security", "वडा नं. ३ साँघुटार", 218),
        ], 1):
            bump("ai_cameras", insert_row(conn, "ai_cameras", {
                "id": uid("ai_cameras", cid), "tenant_id": TENANT_ID, "cameraId": cid,
                "name": cname, "type": ctype, "location": loc,
                "latitude": 27.326 + idx * 0.003, "longitude": 86.086 + idx * 0.004,
                "status": "Active", "todayVisitorCount": today_v, "totalVisitorCount": today_v * 42,
                "createdAt": NOW, "updatedAt": NOW,
            }, "cameraId", cid))

        # GIS natural resources, public lands, tourism heritage, environmental risks
        for idx in range(1, 4):
            bump("gis_natural_resources", insert_row(conn, "gis_natural_resources", {
                "id": uid("gis_natural_resources", f"nr-{idx}"), "tenant_id": TENANT_ID,
                "resource_type": ["नदी/जलस्रोत", "सामुदायिक वन", "सिमसार/पोखरी"][idx - 1],
                "name": ["तामाकोशी–सुकाजोर करिडोर", "भालुखोप–तिल्केस्थान सामुदायिक वन", "ताराखसे पोखरी जलाधार"][idx - 1],
                "ward_id": str([7, 8, 6][idx - 1]), "area_or_length": 185.0 * idx,
                "conservation_status": "संरक्षित", "created_at": NOW, "updated_at": NOW,
            }))
            bump("gis_public_lands", insert_row(conn, "gis_public_lands", {
                "id": uid("gis_public_lands", f"pl-{idx}"), "tenant_id": TENANT_ID,
                "kitta_no": f"90{idx}", "ward_id": str([8, 3, 5][idx - 1]),
                "area_sqm": 2500.0 * idx, "land_type": "ऐलानी / पर्ति सरकारी जग्गा",
                "current_use": ["नगरपालिका टूँडिखेल मैदान", "साँघुटार हाटबजार", "रामपुर खेलमैदान"][idx - 1],
                "created_at": NOW, "updated_at": NOW,
            }))
            bump("gis_environmental_risks", insert_row(conn, "gis_environmental_risks", {
                "id": uid("gis_environmental_risks", f"er-{idx}"), "tenant_id": TENANT_ID,
                "risk_type": ["बाढी र नदी कटान", "पहिरो संवेदनशील", "वन डढेलो जोखिम"][idx - 1],
                "severity_level": ["उच्च", "अति उच्च", "मध्यम"][idx - 1],
                "mitigation_status": "तटबन्धन र पूर्वतयारी जारी",
                "gis_polygon": {"type": "Point", "coordinates": [86.082 + idx * 0.01, 27.319 + idx * 0.008]},
                "created_at": NOW, "updated_at": NOW,
            }))

        # Waste Management
        for idx, (sn, st, wno, loc) in enumerate([
            ("रामेछाप नगरपालिका एकीकृत सरसफाइ तथा कम्पोस्ट केन्द्र", "Sanitary Landfill / Compost", 8, "रामेछाप बजार तल्लो पाखा"),
            ("साँघुटार प्लास्टिक रिसाइकल संकलन डिपो", "MRF / Sorting Center", 3, "साँघुटार बजार"),
        ], 1):
            bump("waste_disposal_sites", insert_row(conn, "waste_disposal_sites", {
                "id": uid("waste_disposal_sites", f"wds-{idx}"), "tenant_id": TENANT_ID,
                "siteName": sn, "siteType": st, "wardNo": wno, "locationName": loc,
                "totalAreaRopani": 8.5, "dailyCapacityTons": 6.0, "currentUtilizationPercent": 48.0,
                "leachateTreatment": "जैविक फिल्टर", "status": "सक्रिय (Active)", "createdAt": NOW,
            }))
        for idx, (pl, dr, rt) in enumerate([
            ("बा २ ग ३४१८ (रामेछाप सरसफाइ ट्रिपर)", "कुमार माझी", "रामेछाप बजार–भालुखोप रुट"),
            ("बा २ ग ३४१९ (रामपुर–सुकाजोर मिनी ट्रक)", "सन्तोष तामाङ", "सुकाजोर–रामपुर रुट"),
            ("बा २ ग ३४२० (साँघुटार संकलन गाडी)", "राजेन्द्र मगर", "साँघुटार–हिमगंगा रुट"),
        ], 1):
            bump("waste_vehicles", insert_row(conn, "waste_vehicles", {
                "id": uid("waste_vehicles", pl), "tenant_id": TENANT_ID,
                "licensePlate": pl, "driverName": dr, "routeAssigned": rt,
                "currentLat": 27.326 + idx * 0.004, "currentLon": 86.086 + idx * 0.005,
                "status": "Active", "createdAt": NOW, "updatedAt": NOW,
            }))
            bump("waste_schedules", insert_row(conn, "waste_schedules", {
                "id": uid("waste_schedules", f"ws-{idx}"), "tenant_id": TENANT_ID,
                "wardNo": [8, 5, 3][idx - 1], "routeCode": f"RM-WST-0{idx}",
                "routeName": rt, "collectionDaysBio": "आइतबार, मंगलबार, बिहिबार",
                "collectionDaysNonBio": "सोमबार, शुक्रबार", "vehicleNumber": pl,
                "driverName": dr, "status": "Active", "timing": "बिहान ६:३० - १०:३०", "createdAt": NOW,
            }))
        for idx, (wt, rate, col) in enumerate([
            ("प्लास्टिक र बोतल (Recyclable Plastic)", 12.0, "#3b82f6"),
            ("कागज र कार्टुन (Paper)", 10.0, "#eab308"),
            ("फलाम र धातु (Metal)", 35.0, "#64748b"),
            ("जैविक कुहिने फोहोर (Compostable)", 3.0, "#16a34a"),
        ], 1):
            bump("waste_rates", insert_row(conn, "waste_rates", {
                "id": uid("waste_rates", f"wr-{idx}"), "tenant_id": TENANT_ID,
                "wasteType": wt, "ratePerKg": rate, "colorCode": col,
                "isActive": True, "createdAt": NOW, "updatedAt": NOW,
            }))
        for idx, (wname, wno, ph) in enumerate([
            ("राजु परियार", 8, "९८४४१०२०३०"),
            ("सरिता नेपाली", 8, "९८४४१०२०३१"),
            ("मिन बहादुर सार्की", 3, "९८४४१०२०३२"),
            ("सुनिता मिजार", 5, "९८४४१०२०३३"),
        ], 1):
            bump("waste_sanitation_workers", insert_row(conn, "waste_sanitation_workers", {
                "id": uid("waste_sanitation_workers", f"wsw-{idx}"), "tenant_id": TENANT_ID,
                "workerCode": f"RM-SAN-0{idx}", "fullName": wname, "wardNo": wno,
                "role": "सफाई कर्मचारी", "employmentType": "करार", "phone": ph,
                "ppeKitStatus": "पूर्ण वितरण (Complete)", "vaccinationStatus": "सम्पन्न",
                "createdAt": NOW,
            }))

        # ── 8. REVENUE, COOPERATIVES, VITAL, SOCIAL SECURITY, EMPLOYMENT ────────
        rev_items = [
            ("RM-REV-081-001", "सम्पत्ति तथा मालपोत कर", "रामशरण श्रेष्ठ", 8, 12500, "ConnectIPS", "सम्पत्ति कर"),
            ("RM-REV-081-002", "व्यवसाय दर्ता तथा नवीकरण कर", "भालुखोप हिल भ्यू रिसोर्ट", 8, 18000, "eSewa", "व्यवसाय कर"),
            ("RM-REV-081-003", "भवन नक्सा पास दस्तुर", "हरिकृष्ण श्रेष्ठ", 8, 24500, "Bank Deposit", "नक्सा पास शुल्क"),
            ("RM-REV-081-004", "बहाल कर (घरभाडा कर)", "साँघुटार व्यापार संघ", 3, 15600, "Khalti", "बहाल कर"),
            ("RM-REV-081-005", "नदीजन्य पदार्थ रोयल्टी", "रामेछाप कन्स्ट्रक्सन प्रा.लि.", 7, 350000, "RTGS Bank", "प्राकृतिक स्रोत कर"),
            ("RM-REV-081-006", "नाता प्रमाणित तथा सिफारिस दस्तुर", "सरस्वती घिमिरे", 4, 1500, "Cash Counter", "प्रशासनिक दस्तुर"),
            ("RM-REV-081-007", "हाटबजार तथा पार्किङ शुल्क", "रामपुर हाटबजार समिति", 5, 28000, "eSewa", "सेवा शुल्क"),
            ("RM-REV-081-008", "सवारी तथा मनोरञ्जन कर बाँडफाँट", "तामाकोशी यातायात प्रालि", 7, 42000, "Bank Deposit", "यातायात कर"),
        ]
        for rno, rtype, payer, wno, amt, pmeth, rhead in rev_items:
            bump("revenues", insert_row(conn, "revenues", {
                "id": uid("revenues", rno), "tenant_id": TENANT_ID, "receiptNo": rno,
                "type": rtype, "payerName": payer, "payerPhone": "985402000" + str(wno),
                "wardNumber": wno, "baseAmount": amt, "amount": amt,
                "paymentMethod": pmeth, "paymentStatus": "PAID", "transactionId": f"TXN-{rno}",
                "fiscalYear": "२०८१/०८२", "revenueHead": rhead,
                "collectedBy": "राजस्व शाखा (रामेछाप)", "collectedAt": NOW,
                "createdAt": NOW, "updatedAt": NOW,
            }))

        # Cooperatives (6) + Members + PEARLS reports + Inspections + Notices
        coops = [
            ("RM-COOP-001", "COP-RM-101", "रामेछाप बजार बचत तथा ऋण सहकारी संस्था लि.", "बचत तथा ऋण", 8, "रामेछाप बजार", "रामशरण श्रेष्ठ", 840, 12500000, 94500000, 72000000, "न्यून जोखिम (Low Risk)", 22.5, 2.1, 27.326, 86.086),
            ("RM-COOP-002", "COP-RM-102", "तामाकोशी बहुउद्देश्यीय सहकारी संस्था लि.", "बहुउद्देश्यीय", 7, "सुकाजोर", "नारायण खड्का", 620, 8200000, 56000000, 44000000, "मध्यम जोखिम (Moderate Risk)", 17.2, 4.8, 27.319, 86.082),
            ("RM-COOP-003", "COP-RM-103", "रामपुर जुनार तथा कृषि सहकारी संस्था लि.", "कृषि सहकारी", 5, "रामपुर", "सरस्वती बुढाथोकी", 485, 5400000, 31000000, 23500000, "न्यून जोखिम (Low Risk)", 24.0, 1.9, 27.305, 86.098),
            ("RM-COOP-004", "COP-RM-104", "सुनकोशी महिला उत्थान बचत तथा ऋण सहकारी", "महिला सहकारी", 3, "साँघुटार", "मीना कुमारी मगर", 530, 4800000, 29500000, 22000000, "न्यून जोखिम (Low Risk)", 21.8, 2.4, 27.338, 86.115),
            ("RM-COOP-005", "COP-RM-105", "देउराली दुग्ध उत्पादक सहकारी संस्था लि.", "दुग्ध उत्पादन", 2, "देउराली", "कमल बहादुर कार्की", 310, 3100000, 14500000, 10200000, "न्यून जोखिम (Low Risk)", 26.5, 1.5, 27.322, 86.071),
            ("RM-COOP-006", "COP-RM-106", "हिमगंगा किसान बहुउद्देश्यीय सहकारी लि.", "बहुउद्देश्यीय", 4, "हिमगंगा", "प्रेम बहादुर तामाङ", 390, 4200000, 28000000, 24500000, "उच्च जोखिम (High Risk / Alert)", 11.4, 11.2, 27.345, 86.102),
        ]
        for idx, (rno, copc, cname, ctype, wno, tole, chair, mems, sh, dep, loan, rsk, liq, npl, lat, lng) in enumerate(coops, 1):
            coid = uid("cooperatives", rno)
            bump("cooperatives", insert_row(conn, "cooperatives", {
                "id": coid, "tenant_id": TENANT_ID, "registrationNo": rno, "copomisCode": copc,
                "name": cname, "nameEn": cname, "coopType": ctype, "status": "सञ्चालनमा",
                "wardNumber": wno, "toleAddress": tole, "workingArea": f"वडा नं. {wno}",
                "registrationDateBs": "२०७२-०४-१०", "phone": f"985408800{wno}",
                "latitude": lat, "longitude": lng, "chairpersonName": chair,
                "chairpersonPhone": f"984418800{wno}", "managerName": "व्यवस्थापक",
                "totalMembersMale": mems // 2, "totalMembersFemale": mems - (mems // 2),
                "totalMembers": mems, "shareCapital": sh, "totalDeposit": dep,
                "totalLoanOutstanding": loan, "reserveFund": sh * 0.15,
                "riskLevel": rsk, "liquidityRatio": liq, "nplRatio": npl,
                "lastAgmDateBs": "२०८१-०६-१८", "lastAuditFiscalYear": "२०८०/०८१",
                "copomisSyncStatus": "अद्यावधिक (Synced)", "createdAt": NOW, "updatedAt": NOW,
            }, "registrationNo", rno))

            if idx <= 2:
                # Dual borrower test member across Coop 1 & 2
                bump("cooperative_members", insert_row(conn, "cooperative_members", {
                    "id": uid("cooperative_members", f"dual-{idx}"), "cooperativeId": coid,
                    "memberName": "राजकुमार तामाङ", "citizenshipNo": "२१-०१-७१-०१८४२",
                    "phone": "९८४४१५६२३०", "gender": "पुरुष", "wardNumber": 8,
                    "toleAddress": "रामेछाप बजार", "sharesCount": 50,
                    "savingsBalance": 45000, "loanBalance": 390000,
                    "loanStatus": "सक्रिय ऋण", "isDualBorrower": True, "createdAt": NOW,
                }))
            if idx <= 3:
                bump("cooperative_financial_reports", insert_row(conn, "cooperative_financial_reports", {
                    "id": uid("cooperative_financial_reports", f"rep-{idx}"), "cooperativeId": coid,
                    "fiscalYear": "२०८१/०८२", "periodType": "Quarterly", "periodName": "प्रथम त्रैमास",
                    "reportDateBs": "२०८१-०७-१५", "shareCapital": sh, "totalDeposits": dep,
                    "totalLoans": loan, "performingLoans": loan * (1 - npl / 100),
                    "nonPerformingLoans": loan * (npl / 100), "liquidAssets": dep * (liq / 100),
                    "liquidityRatio": liq, "nplRatio": npl, "copomisExported": True, "createdAt": NOW,
                }))
                bump("cooperative_inspections", insert_row(conn, "cooperative_inspections", {
                    "id": uid("cooperative_inspections", f"insp-{idx}"), "cooperativeId": coid,
                    "inspectionDateBs": "२०८१-०७-२०", "inspectorName": "सहकारी शाखा प्रमुख",
                    "inspectorDesignation": "निरीक्षण अधिकृत", "inspectionType": "नियमित अनुगमन",
                    "complianceScore": 88.5 - idx * 5, "findingsSummary": "वित्तीय अभिलेख तथा लेखापरीक्षण अद्यावधिक रहेको।",
                    "status": "सम्पन्न", "createdAt": NOW,
                }))
                nno = f"RM-COOP-DIR-2081-00{idx}"
                bump("cooperative_regulatory_notices", insert_row(conn, "cooperative_regulatory_notices", {
                    "id": uid("cooperative_regulatory_notices", nno), "cooperativeId": coid,
                    "noticeNo": nno, "noticeType": "COPOMIS अद्यावधिक ताकेता",
                    "issueDateBs": "२०८१-०८-०१", "deadlineDateBs": "२०८१-०८-३०",
                    "title": "त्रैमासिक वित्तीय विवरण पेश गर्ने सूचना", "content": "कोपोमिसमा विवरण अद्यावधिक गर्न अनुरोध छ।",
                    "status": "जारी गरिएको", "smsSent": True, "createdAt": NOW,
                }, "noticeNo", nno))

        # Vital Events (6) & Social Security Beneficiaries (6)
        vitals = [
            ("RM-VER-2081-01-0012", "जन्म दर्ता (Birth Registration)", "आर्यन श्रेष्ठ", "Aryan Shrestha", "पुरुष", 8, "२०८१-०६-१४", "रामशरण श्रेष्ठ"),
            ("RM-VER-2081-03-0025", "जन्म दर्ता (Birth Registration)", "सोनाली मगर", "Sonali Magar", "महिला", 3, "२०८१-०७-०२", "पदम मगर"),
            ("RM-VER-2081-05-0018", "विवाह दर्ता (Marriage Registration)", "नविन खड्का र सीता कार्की", "Nabin Khadka & Sita Karki", "दम्पती", 5, "२०८१-०५-२०", "नविन खड्का"),
            ("RM-VER-2081-07-0031", "बसाइँसराइ दर्ता (Migration Registration)", "हर्क बहादुर माझी परिवार", "Harka Bahadur Majhi Family", "पुरुष", 7, "२०८१-०७-१०", "हर्क बहादुर माझी"),
            ("RM-VER-2081-02-0009", "मृत्यु दर्ता (Death Registration)", "स्व. धन बहादुर कार्की", "Late Dhan Bahadur Karki", "पुरुष", 2, "२०८१-०६-०८", "रमेश कार्की"),
            ("RM-VER-2081-08-0044", "विवाह दर्ता (Marriage Registration)", "सुजन श्रेष्ठ र रमा तामाङ", "Sujan Shrestha & Rama Tamang", "दम्पती", 8, "२०८१-०७-१८", "सुजन श्रेष्ठ"),
        ]
        for rno, etype, pname, pen, gen, wno, dt, inf in vitals:
            bump("vital_events", insert_row(conn, "vital_events", {
                "id": uid("vital_events", rno), "tenant_id": TENANT_ID,
                "registrationNo": rno, "eventType": etype, "status": "प्रमाणपत्र जारी",
                "personName": pname, "personNameEn": pen, "gender": gen,
                "eventDateBs": dt, "wardNumber": wno, "applicantName": inf,
                "remarks": f"रामेछाप नगरपालिका वडा नं. {wno} कार्यालय",
                "qrCode": f"QR-{rno}", "createdAt": NOW, "updatedAt": NOW,
            }, "registrationNo", rno))

        ss_list = [
            ("RM-SSIS-2081-W08-0001", "बल बहादुर श्रेष्ठ", "जेष्ठ नागरिक (६८ वर्ष माथि)", 8, "रामेछाप बजार", "पुरुष", 4000),
            ("RM-SSIS-2081-W05-0002", "फुलमाया तामाङ", "एकल महिला / विधवा (६० वर्ष माथि)", 5, "रामपुर", "महिला", 2660),
            ("RM-SSIS-2081-W03-0003", "दिल बहादुर सार्की", "जेष्ठ नागरिक दलित (६० वर्ष माथि)", 3, "साँघुटार", "पुरुष", 2660),
            ("RM-SSIS-2081-W01-0004", "संगीता कार्की", "पूर्ण अपाङ्गता (क वर्ग - रातो कार्ड)", 1, "गोठगाउँ", "महिला", 3990),
            ("RM-SSIS-2081-W07-0005", "रीता माझी", "अति अशक्त अपाङ्गता (ख वर्ग - नीलो कार्ड)", 7, "सुकाजोर", "महिला", 2128),
            ("RM-SSIS-2081-W09-0006", "सञ्जीव तामाङ", "लोपोन्मुख आदिवासी / जनजाति", 9, "ल्याङ्ल्याङ", "पुरुष", 3990),
        ]
        for bid_no, fname, cat, wno, tole, gen, m_amt in ss_list:
            bump("social_security_beneficiaries", insert_row(conn, "social_security_beneficiaries", {
                "id": uid("social_security_beneficiaries", bid_no), "tenant_id": TENANT_ID,
                "beneficiaryId": bid_no, "fullName": fname, "category": cat,
                "wardNumber": wno, "toleVillage": tole, "gender": gen,
                "dateOfBirthBs": "२०१२-०४-०१", "bankName": "राष्ट्रिय वाणिज्य बैंक, रामेछाप",
                "bankAccountNo": f"12000{bid_no[-4:]}", "monthlyAllowanceNPR": m_amt,
                "quarterlyAllowanceNPR": m_amt * 3, "status": "सक्रिय",
                "fiscalYear": "२०८१/०८२", "renewalDateBs": "२०८१-०४-१५",
                "createdAt": NOW, "updatedAt": NOW,
            }, "beneficiaryId", bid_no))

        # Employment / PMEP (6 workers, 4 projects, 4 logs, 3 demands)
        emp_projs = [
            ("RM-PMEP-081-01", "रामेछाप बजार–भालुखोप सिँढी तथा पदमार्ग निर्माण", 8, "भालुखोप", 1200000, 1100, 620, 8),
            ("RM-PMEP-081-02", "सुकाजोर सिँचाइ कुलो सफाइ तथा मर्मत आयोजना", 7, "सुकाजोर", 850000, 800, 800, 6),
            ("RM-PMEP-081-03", "गोठगाउँ विद्यालय सुरक्षा पर्खाल निर्माण", 1, "गोठगाउँ", 950000, 900, 410, 7),
            ("RM-PMEP-081-04", "ल्याङ्ल्याङ पोखरी संरक्षण तथा वृक्षारोपण", 9, "ल्याङ्ल्याङ", 650000, 600, 290, 5),
        ]
        for pcode, ptitle, wno, tole, bdg, tpd, cpd, wcnt in emp_projs:
            bump("employment_projects", insert_row(conn, "employment_projects", {
                "id": uid("employment_projects", pcode), "tenant_id": TENANT_ID,
                "project_code": pcode, "title": ptitle, "ward_number": wno, "tole_village": tole,
                "allocated_budget": bdg, "target_person_days": tpd, "completed_person_days": cpd,
                "daily_wage_rate": 850.0, "workers_count": wcnt,
                "supervisor_name": "सन्तोष खड्का (रोजगार संयोजक)", "supervisor_phone": "९८४४१३३०११",
                "status": "सम्पन्न (Completed)" if cpd >= tpd else "सञ्चालनमा (In Progress)",
                "fiscal_year": "२०८१/०८२", "created_at": NOW,
            }, "project_code", pcode))

        workers = [
            ("RM-ESC-2081-W08-001", "राम बहादुर सार्की", "पुरुष", 8, "रामेछाप बजार", "डकर्मी/गाँठो (Mason)", 65, emp_projs[0][1]),
            ("RM-ESC-2081-W07-002", "कान्छा माझी", "पुरुष", 7, "सुकाजोर", "सामान्य निर्माण श्रमिक", 100, emp_projs[1][1]),
            ("RM-ESC-2081-W01-003", "सीता मिजार", "महिला", 1, "गोठगाउँ", "सामान्य निर्माण श्रमिक", 48, emp_projs[2][1]),
            ("RM-ESC-2081-W09-004", "दावा तामाङ", "पुरुष", 9, "ल्याङ्ल्याङ", "सिकर्मी/काठ काम", 35, emp_projs[3][1]),
            ("RM-ESC-2081-W05-005", "कमला परियार", "महिला", 5, "रामपुर", "सामान्य निर्माण श्रमिक", 72, emp_projs[0][1]),
            ("RM-ESC-2081-W03-006", "बीर बहादुर मगर", "पुरुष", 3, "साँघुटार", "जाल/ग्याबिन बुनाई", 80, emp_projs[1][1]),
        ]
        for wkid, wname, gen, wno, tole, sk, days, proj_t in workers:
            bump("employment_labour_bank", insert_row(conn, "employment_labour_bank", {
                "id": uid("employment_labour_bank", wkid), "tenant_id": TENANT_ID,
                "workerId": wkid, "fullName": wname, "citizenshipNo": f"21-01-73-00{wkid[-3:]}",
                "gender": gen, "wardNumber": wno, "toleVillage": tole,
                "contactPhone": f"9844199{wkid[-3:]}", "skillCategory": sk,
                "dailyWageRate": 850.0, "guaranteedDaysAllocated": 100,
                "totalDaysWorked": days, "totalWagePaid": days * 850.0,
                "allocatedProject": proj_t, "bankName": "राष्ट्रिय वाणिज्य बैंक, रामेछाप",
                "bankAccountNo": f"3100{wkid[-3:]}", "status": "१०० दिन सम्पन्न (Completed)" if days >= 100 else "परिचालित (Deployed)",
                "pmepFiscalYear": "२०८१/०८२", "registeredDateBs": "२०८१-०२-०१",
                "createdAt": NOW, "updatedAt": NOW,
            }, "workerId", wkid))

            if int(wkid[-1]) <= 4:
                bump("employment_work_logs", insert_row(conn, "employment_work_logs", {
                    "id": uid("employment_work_logs", wkid), "tenant_id": TENANT_ID,
                    "worker_id": wkid, "worker_name": wname, "project_title": proj_t,
                    "ward_number": wno, "work_date_bs": "२०८१-०७-२५", "days_worked": 15,
                    "daily_wage_rate": 850.0, "wage_amount": 12750.0,
                    "payout_status": "बैंक निकासा सम्पन्न (Disbursed)",
                    "voucher_no": f"RM-VCH-PMEP-{wkid[-3:]}", "created_at": NOW,
                }))

        for idx, (empr, wno, sk, cnt) in enumerate([
            ("रामेछाप कन्स्ट्रक्सन प्रा.लि.", 8, "डकर्मी/मिस्त्री", 12),
            ("साँघुटार कृषि फार्म समूह", 3, "कृषि श्रमिक", 8),
            ("तामाकोशी जलविद्युत निर्माण सेवा", 7, "सामान्य निर्माण श्रमिक", 15),
        ], 1):
            bump("employment_labour_demands", insert_row(conn, "employment_labour_demands", {
                "id": uid("employment_labour_demands", f"dem-{idx}"), "tenant_id": TENANT_ID,
                "employer_name": empr, "contact_person": "प्रमुख प्रबन्धक",
                "contact_phone": f"985407700{idx}", "ward_number": wno,
                "skill_required": sk, "required_count": cnt, "daily_wage_offered": 1000.0,
                "work_duration_days": 45, "status": "माग दर्ता (Registered)", "created_at": NOW,
            }))

        # ── 9. HEALTH, EDUCATION, AGRICULTURE, VET ──────────────────────────────
        health_facs = [
            ("जिल्ला अस्पताल / रामेछाप नगर अस्पताल", "Ramechhap Hospital", 8, "Hospital", 25, True, "डा. सुदिप खड्का"),
            ("साँघुटार प्राथमिक स्वास्थ्य केन्द्र", "Sanghutar PHCC", 3, "Health Center", 10, True, "डा. अनिता मगर"),
            ("रामपुर स्वास्थ्य चौकी", "Rampur Health Post", 5, "Health Post", 4, False, "कृष्ण कार्की (HA)"),
            ("सुकाजोर स्वास्थ्य चौकी", "Sukajor Health Post", 7, "Health Post", 4, False, "रीता माझी (ANM)"),
            ("गोठगाउँ आधारभूत स्वास्थ्य सेवा केन्द्र", "Gothgaun BHS", 1, "Health Post", 2, False, "रमेश अधिकारी"),
            ("देउराली स्वास्थ्य चौकी", "Deurali Health Post", 2, "Health Post", 3, False, "कमला श्रेष्ठ"),
            ("हिमगंगा आधारभूत स्वास्थ्य केन्द्र", "Himganga BHS", 4, "Health Post", 2, False, "सुमन तामाङ"),
            ("ओख्रेनी सामुदायिक स्वास्थ्य एकाइ", "Okhreni CHU", 6, "Health Post", 2, False, "मीना लामा"),
            ("ल्याङ्ल्याङ स्वास्थ्य चौकी", "Lyanglyang Health Post", 9, "Health Post", 3, False, "दावा शेर्पा"),
        ]
        for idx, (hname, hen, wno, htype, beds, amb, chief) in enumerate(health_facs, 1):
            lat, lng = WARDS[idx - 1][3], WARDS[idx - 1][4]
            bump("health_facilities", insert_row(conn, "health_facilities", {
                "id": uid("health_facilities", f"hf-{idx}"), "tenant_id": TENANT_ID,
                "name": hname, "nameEn": hen, "wardNumber": wno, "type": htype,
                "totalBeds": beds, "hasAmbulance": amb, "latitude": lat, "longitude": lng,
                "orderNo": idx, "address": f"रामेछाप-{wno}", "location": WARDS[idx - 1][1],
                "categoryNepali": htype, "chiefName": chief, "phone": f"048-54010{idx}",
                "createdAt": NOW, "updatedAt": NOW,
            }))

        for idx in range(1, 5):
            pno = f"RM-PAT-081-00{idx}"
            bump("health_patients", insert_row(conn, "health_patients", {
                "id": uid("health_patients", pno), "tenant_id": TENANT_ID,
                "patient_no": pno, "first_name": ["रमेश", "सीता", "गोपाल", "गीता"][idx - 1],
                "last_name": ["श्रेष्ठ", "कार्की", "माझी", "तामाङ"][idx - 1],
                "full_name": ["रमेश श्रेष्ठ", "सीता कार्की", "गोपाल माझी", "गीता तामाङ"][idx - 1],
                "age": 30 + idx * 7, "gender": "महिला" if idx % 2 == 0 else "पुरुष",
                "ward_number": [8, 5, 7, 3][idx - 1], "has_health_insurance": True,
                "health_facility_name": "रामेछाप नगर अस्पताल", "department": "OPD",
                "attending_doctor": "डा. सुदिप खड्का", "ticket_fee": 50.0,
                "ticket_status": "Checked", "createdAt": NOW, "updatedAt": NOW,
            }))
            med_names = ["Paracetamol 500mg", "Amoxicillin 500mg", "ORS Packet", "Metformin 500mg"]
            bump("health_medicines", insert_row(conn, "health_medicines", {
                "id": uid("health_medicines", f"hmed-{idx}"), "tenant_id": TENANT_ID,
                "medicineName": med_names[idx - 1], "genericName": med_names[idx - 1],
                "category": "Essential Drug", "healthFacilityName": "रामेछाप नगर अस्पताल",
                "wardNumber": 8, "batchNo": f"RM-MED-B0{idx}", "unit": "Tablets/Packs",
                "stockQuantity": 2500 * idx, "minimumRequiredStock": 500,
                "expiryDate": "२०८३-०६-३०", "status": "Available",
                "createdAt": NOW, "updatedAt": NOW,
            }))
            bump("health_dhis2_reports", insert_row(conn, "health_dhis2_reports", {
                "id": uid("health_dhis2_reports", f"dhis-{idx}"), "tenant_id": TENANT_ID,
                "fiscal_year": "२०८१/०८२", "month_nepali": ["श्रावण", "भाद्र", "आश्विन", "कार्तिक"][idx - 1],
                "health_facility_name": "रामेछाप नगर अस्पताल", "ward_number": 8,
                "total_opd_visits": 820 + idx * 45, "male_opd_visits": 390, "female_opd_visits": 430 + idx * 45,
                "institutional_deliveries": 24 + idx * 3, "fully_immunized_children": 48 + idx * 5,
                "sync_status": "Synced to DHIS2", "createdAt": NOW, "updatedAt": NOW,
            }))

        # Schools, Teachers, Students, Nutrition
        schools_list = [
            ("श्री गौरीशंकर माध्यमिक विद्यालय", "Gaurishankar Secondary School", 8, "सामुदायिक", "माध्यमिक (१-१२)", 745, 28, "२१०००१०१"),
            ("श्री रामेछाप आधारभूत तथा प्राविधिक विद्यालय", "Ramechhap Technical School", 8, "सामुदायिक", "माध्यमिक (१-१२)", 480, 19, "२१०००१०२"),
            ("श्री हिमगंगा माध्यमिक विद्यालय", "Himganga Secondary School", 3, "सामुदायिक", "माध्यमिक (१-१२)", 560, 22, "२१०००१०३"),
            ("श्री रेणुका देवी माध्यमिक विद्यालय", "Renuka Devi Secondary School", 5, "सामुदायिक", "माध्यमिक (१-१२)", 490, 18, "२१०००१०४"),
            ("श्री चण्डेश्वरी माध्यमिक विद्यालय", "Chandeshwari Secondary School", 1, "सामुदायिक", "माध्यमिक (१-१२)", 395, 16, "२१०००१०५"),
            ("श्री सुकाजोर जनकल्याण माध्यमिक विद्यालय", "Sukajor Janakalyan School", 7, "सामुदायिक", "आधारभूत (१-८)", 320, 14, "२१०००१०६"),
            ("श्री देउराली कालिका माध्यमिक विद्यालय", "Deurali Kalika School", 2, "सामुदायिक", "माध्यमिक (१-१२)", 410, 17, "२१०००१०७"),
            ("श्री तिल्केस्थान बोर्डिङ स्कूल", "Tilkeshwor Academy", 8, "संस्थागत", "माध्यमिक (१-१०)", 285, 16, "२१०००१०८"),
        ]
        for idx, (sname, sen, wno, stype, lvl, stus, tchs, emis) in enumerate(schools_list, 1):
            scid = uid("schools", emis)
            lat, lng = WARDS[wno - 1][3], WARDS[wno - 1][4]
            bump("schools", insert_row(conn, "schools", {
                "id": scid, "tenant_id": TENANT_ID, "name": sname, "nameEn": sen,
                "wardNumber": wno, "type": stype, "level": lvl, "totalStudents": stus,
                "totalTeachers": tchs, "latitude": lat, "longitude": lng, "emisCode": emis,
                "principalName": f"प्र.अ. रमेश कुमार {['श्रेष्ठ', 'कार्की', 'मगर', 'खड्का', 'तामाङ', 'माझी', 'लामा', 'अधिकारी'][idx - 1]}",
                "contactPhone": f"048-54020{idx}", "tole": WARDS[wno - 1][1],
                "maleStudents": stus // 2, "femaleStudents": stus - (stus // 2),
                "hasIctLab": True, "hasLibrary": True, "hasScienceLab": idx <= 5,
                "hasDrinkingWater": True, "hasElectricity": True,
                "createdAt": NOW, "updatedAt": NOW,
            }))
            if idx <= 6:
                bump("teachers", insert_row(conn, "teachers", {
                    "id": uid("teachers", f"tch-{idx}"), "tenant_id": TENANT_ID,
                    "fullName": ["नवराज घिमिरे", "शर्मिला श्रेष्ठ", "दीपक मगर", "अन्जना खड्का", "प्रकाश तामाङ", "रेखा बुढाथोकी"][idx - 1],
                    "schoolId": str(scid), "designation": "माध्यमिक शिक्षक", "serviceType": "स्थायी",
                    "mainSubject": ["गणित", "विज्ञान", "अंग्रेजी", "कम्प्युटर", "नेपाली", "सामाजिक"][idx - 1],
                    "qualification": "स्नातकोत्तर (M.Ed./M.Sc.)", "contactPhone": f"984402200{idx}",
                    "createdAt": NOW, "updatedAt": NOW,
                }))
                bump("students", insert_row(conn, "students", {
                    "id": uid("students", f"stu-{idx}"), "tenant_id": TENANT_ID,
                    "fullName": ["सन्देश श्रेष्ठ", "प्रिया मगर", "रोहन कार्की", "आकृति तामाङ", "बिमल माझी", "सुष्मा खड्का"][idx - 1],
                    "admissionNo": f"RM-STU-081-0{idx}", "schoolId": str(scid),
                    "classGrade": f"कक्षा {6 + (idx % 5)}", "rollNumber": idx * 2,
                    "gender": "महिला" if idx % 2 == 0 else "पुरुष",
                    "scholarshipType": "दलित/जनजाति/छात्रा छात्रवृत्ति",
                    "createdAt": NOW, "updatedAt": NOW,
                }))
            if idx <= 4:
                bump("education_nutrition", insert_row(conn, "education_nutrition", {
                    "id": uid("education_nutrition", f"nut-{idx}"), "tenant_id": TENANT_ID,
                    "schoolName": sname, "wardNumber": wno, "beneficiaryCount": 140 + idx * 20,
                    "monthlyDisbursed": (140 + idx * 20) * 15 * 22, "status": "निकासा सम्पन्न",
                    "createdAt": NOW, "updatedAt": NOW,
                }))

        # Agriculture Farmers, Crops, Vet Medicines
        farmers = [
            ("RM-FRM-001", "हरि बहादुर खड्का", "पुरुष", 5, "रामपुर", "व्यावसायिक कृषक (जुनार पकेट)", 18.5, "जुनार, सुन्तला, अलैँची"),
            ("RM-FRM-002", "लक्ष्मी कुमारी कार्की", "महिला", 2, "देउराली", "महिला अगुवा कृषक", 11.0, "मौसमी तरकारी, अदुवा"),
            ("RM-FRM-003", "पदम बहादुर मगर", "पुरुष", 3, "साँघुटार", "व्यावसायिक पशुपालक", 14.0, "मकै, कोदो, बाख्रापालन"),
            ("RM-FRM-004", "हर्क बहादुर माझी", "पुरुष", 7, "सुकाजोर", "सिँचित कृषि कृषक", 9.5, "धान, गहुँ, आलु"),
            ("RM-FRM-005", "दावा छिरिङ तामाङ", "पुरुष", 6, "ओख्रेनी", "अर्ग्यानिक कृषक", 15.0, "किवी, कोदो, फापर"),
            ("RM-FRM-006", "मीना श्रेष्ठ", "महिला", 8, "रामेछाप बजार", "दुग्ध व्यवसायी", 8.0, "गाईपालन, हरियो घाँस"),
        ]
        for fcode, fname, gen, wno, tole, cat, area, crops in farmers:
            bump("agriculture_farmers", insert_row(conn, "agriculture_farmers", {
                "id": uid("agriculture_farmers", fcode), "tenant_id": TENANT_ID,
                "farmerId": fcode, "fullName": fname, "gender": gen,
                "contactPhone": f"984414000{wno}", "wardNumber": wno, "toleVillage": tole,
                "farmerCategory": cat, "landAreaRopani": area, "majorCrops": crops,
                "status": "सूचीकृत (Verified)", "registeredDateBs": "२०८१-०२-१२",
                "createdAt": NOW, "updatedAt": NOW,
            }))
        for idx, (cname, ctype, wno, ha, mt) in enumerate([
            ("जुनार र सुन्तला (Citrus)", "फलफूल", 5, 420.0, 3850.0),
            ("धान (Paddy)", "अन्नबाली", 7, 510.0, 1785.0),
            ("मकै (Maize)", "अन्नबाली", 3, 680.0, 2040.0),
            ("कोदो र फापर (Millet)", "रैथाने बाली", 6, 340.0, 510.0),
            ("ताजा तरकारी (Vegetables)", "तरकारी", 8, 195.0, 2145.0),
            ("अदुवा र बेसार (Spices)", "मसलाबाली", 2, 125.0, 890.0),
        ], 1):
            bump("agriculture_data", insert_row(conn, "agriculture_data", {
                "id": uid("agriculture_data", f"crop-{idx}"), "tenant_id": TENANT_ID,
                "wardNumber": wno, "cropName": cname, "cropType": ctype,
                "areaHectares": ha, "productionMt": mt, "fiscalYear": "२०८१/०८२",
                "createdAt": NOW, "updatedAt": NOW,
            }))
        for idx, (mname, batch, qty, unit) in enumerate([
            ("Albendazole 1500mg (जुका र नाम्ले औषधि)", "RM-VET-01", 450, "ट्याब्लेट"),
            ("PPR Vaccine (बाख्रा खोप)", "RM-PPR-22", 200, "भाइल"),
            ("FMD (खोरेत खोप)", "RM-FMD-18", 160, "भाइल"),
            ("Oxytetracycline LA Injection", "RM-OXY-09", 95, "भाइल"),
            ("Mineral Mixture Powder (भिटामिन)", "RM-MIN-33", 180, "प्याकेट"),
        ], 1):
            bump("agriculture_vet_medicines", insert_row(conn, "agriculture_vet_medicines", {
                "id": uid("agriculture_vet_medicines", batch), "tenant_id": TENANT_ID,
                "medicineName": mname, "batchNumber": batch, "stockQuantity": qty,
                "unit": unit, "createdAt": NOW, "updatedAt": NOW,
            }))

        # ── 10. DISASTER, TOURISM, LIBRARY, HERITAGE/MUSEUM, DOCS, SOCIAL INCLUSION ─
        d_events = [
            ("सुकाजोर–तामाकोशी तटीय नदी कटान", "flood", "high", "active", 7, 27.319, 86.082, 18, 650000),
            ("गोठगाउँ उपल्लो भिर पहिरो सडक अवरोध", "landslide", "high", "active", 1, 27.312, 86.058, 12, 480000),
            ("ल्याङ्ल्याङ सामुदायिक वन डढेलो नियन्त्रण", "fire", "medium", "resolved", 9, 27.334, 86.064, 4, 220000),
            ("साँघुटार हावाहुरी तथा असिनापानी कृषि क्षति", "weather", "medium", "resolved", 3, 27.338, 86.115, 25, 510000),
        ]
        for idx, (dtitle, dtype, sev, st, wno, lat, lng, hh_a, loss) in enumerate(d_events, 1):
            bump("disaster_events", insert_row(conn, "disaster_events", {
                "id": uid("disaster_events", f"de-{idx}"), "tenant_id": TENANT_ID,
                "title": dtitle, "type": dtype, "severity": sev, "status": st,
                "description": f"रामेछाप नगरपालिका वडा नं. {wno} अन्तर्गत विपद् घटना विवरण।",
                "lat": lat, "lng": lng, "wardNumber": wno,
                "incidentDateBs": "२०८१-०६-१५", "affectedHouseholds": hh_a,
                "affectedPeople": hh_a * 4, "estimatedLossNPR": loss,
                "reliefStatus": "राहत वितरण सम्पन्न" if st == "resolved" else "उद्धार जारी",
                "createdAt": NOW, "updatedAt": NOW,
            }))
        for idx, (shname, wno, cap, lat, lng) in enumerate([
            ("रामेछाप नगरपालिका सभाहल तथा टूँडिखेल आश्रयस्थल", 8, 450, 27.326, 86.086),
            ("साँघुटार बहुउद्देश्यीय कभर्ड हल", 3, 280, 27.338, 86.115),
            ("सुकाजोर जनकल्याण मा.वि. सुरक्षित केन्द्र", 7, 220, 27.319, 86.082),
            ("रेणुका देवी मा.वि., रामपुर आश्रयस्थल", 5, 260, 27.305, 86.098),
        ], 1):
            bump("shelters", insert_row(conn, "shelters", {
                "id": uid("shelters", f"sh-{idx}"), "tenant_id": TENANT_ID,
                "name": shname, "ward_number": wno, "location": WARDS[wno - 1][1],
                "capacity": cap, "has_water": True, "has_power_backup": True,
                "contact_person": "वडा विपद् फोकल पर्सन", "contact_phone": f"985402500{idx}",
                "lat": lat, "lng": lng, "status": "active", "created_at": NOW, "updated_at": NOW,
            }))
        for idx, (ecname, role, ph, wno, cat) in enumerate([
            ("रमेश अधिकारी (विपद् फोकल पर्सन)", "विपद् व्यवस्थापन अधिकृत", "९८५४०२५१००", 8, "palika"),
            ("जिल्ला प्रहरी कार्यालय रामेछाप", "खोज तथा उद्धार कमाण्ड", "०४८-५४००९९ / १००", 8, "police"),
            ("रामेछाप नगर एम्बुलेन्स सेवा", "२४ घण्टे आकस्मिक एम्बुलेन्स", "९८५४०२११०२", 8, "health"),
            ("सशस्त्र प्रहरी बल बेस क्याम्प", "बाढी तथा पहिरो उद्धार टोली", "९८५१२९९८००", 7, "rescue"),
        ], 1):
            bump("emergency_contacts", insert_row(conn, "emergency_contacts", {
                "id": uid("emergency_contacts", f"ec-{idx}"), "tenant_id": TENANT_ID,
                "name": ecname, "role": role, "phone": ph, "wardNumber": wno,
                "department": "विपद् व्यवस्थापन", "category": cat, "isAvailable24_7": True,
                "createdAt": NOW, "updatedAt": NOW,
            }))

        # DB Disaster Relief Inventory, Funds & Vulnerable Settlements
        bump("disaster_relief_inventory", insert_row(conn, "disaster_relief_inventory", {
            "id": uid("disaster_relief_inventory", "dri-1"), "tenant_id": TENANT_ID,
            "itemName": "वाटरप्रुफ त्रिपाल तथा पारिवारिक टेन्ट सेट", "category": "shelter",
            "quantity": 520, "unit": "थान", "warehouseLocation": "रामेछाप बजार मुख्य गोदाम",
            "wardNumber": 8, "condition": "good", "lastUpdatedBs": "२०८१-०७-१५",
            "contactPerson": "राजन के.सी.", "createdAt": NOW, "updatedAt": NOW,
        }))
        bump("disaster_relief_funds", insert_row(conn, "disaster_relief_funds", {
            "id": uid("disaster_relief_funds", "drf-1"), "tenant_id": TENANT_ID,
            "disasterTitle": "सुकाजोर–तामाकोशी तटीय बाढी कटान राहत", "wardNumber": 7,
            "beneficiaryName": "हर्क बहादुर माझी", "familyCount": 5, "reliefType": "नगद राहत (DBT)",
            "amountNPR": 30000, "distributionDateBs": "२०८१-०६-१८",
            "voucherNo": "RM-VCH-DIS-001", "status": "वितरण सम्पन्न", "createdAt": NOW, "updatedAt": NOW,
        }))
        bump("vulnerable_settlements", insert_row(conn, "vulnerable_settlements", {
            "id": uid("vulnerable_settlements", "vs-1"), "tenant_id": TENANT_ID,
            "settlementName": "सुकाजोर–तामाकोशी तटीय बस्ती", "wardNumber": 7,
            "hazardType": "बाढी/कटान (Flood)", "riskLevel": "उच्च",
            "atRiskHouseholds": 54, "atRiskPopulation": 238,
            "resettlementPriority": "तटबन्धन र पूर्वसूचना प्रणाली",
            "safeShelterName": "सुकाजोर जनकल्याण मा.वि.", "createdAt": NOW, "updatedAt": NOW,
        }))

        # Tourism (5 spots, 4 hotels, 4 products, 3 packages, 3 logs)
        spots = [
            ("भालुखोप भ्युटावर (Bhalukhop View Tower)", "Bhalukhop View Tower", 8, 1750, "हिल स्टेशन / भ्यूटावर", 27.329, 86.089, "गौरीशंकर हिमश्रृङ्खला र सुनकोशी उपत्यकाको मनोरम दृश्यावलोकन।"),
            ("ताराखसे पोखरी (Tarakhase Pokhari)", "Tarakhase Lake", 6, 1980, "प्राकृतिक ताल", 27.352, 86.076, "धार्मिक तथा प्राकृतिक महत्व बोकेको ऐतिहासिक पोखरी र वनक्षेत्र।"),
            ("तिल्केस्थान गढी (Tilkeshan Gadhi)", "Tilkeshan Fort", 6, 1690, "ऐतिहासिक गढी", 27.348, 86.079, "पुरानो ऐतिहासिक कोट, गढी र युद्ध स्मारक क्षेत्र।"),
            ("रामेछाप बजार भिमसेन मन्दिर र नेवारी बस्ती", "Bhimsen Temple & Bazar", 8, 1380, "सांस्कृतिक सम्पदा", 27.326, 86.086, "पुरानो सदरमुकाम रामेछाप बजारको ऐतिहासिक काष्ठकला र मन्दिर।"),
            ("सुकाजोर–तामाकोशी र्याफ्टिङ तथा तटीय पार्क", "Tamakoshi Riverside", 7, 540, "साहसिक पर्यटन", 27.319, 86.082, "जलयात्रा, माछा तथा तटीय पर्यटन गन्तव्य।"),
        ]
        for idx, (tname, ten, wno, alt, cat, lat, lng, desc) in enumerate(spots, 1):
            bump("tourism_destinations", insert_row(conn, "tourism_destinations", {
                "id": uid("tourism_destinations", f"td-{idx}"), "tenant_id": TENANT_ID,
                "name": tname, "nameEn": ten, "wardNo": wno, "altitudeMeters": alt,
                "category": cat, "description": desc, "bestSeason": "असोज-मंसिर र चैत-वैशाख",
                "lat": lat, "lng": lng, "highlights": ["हिमालय दृश्यावलोकन", "संस्कृति र इतिहास"],
                "createdAt": NOW, "updatedAt": NOW,
            }))
        for idx, (hn, ht, wno, own, rooms, price) in enumerate([
            ("भालुखोप अर्ग्यानिक होमस्टे", "सामुदायिक होमस्टे", 8, "कमल श्रेष्ठ", 12, "रु. १,२००"),
            ("रामेछाप हेरिटेज होटल एण्ड लज", "होटल / लज", 8, "सुजन श्रेष्ठ", 18, "रु. २,२००"),
            ("ओख्रेनी ताराखसे इको होमस्टे", "सामुदायिक होमस्टे", 6, "दावा तामाङ", 8, "रु. १,०००"),
            ("साँघुटार रिभरसाइड गेस्ट हाउस", "गेस्ट हाउस", 3, "नारायण मगर", 14, "रु. १,५००"),
        ], 1):
            bump("tourism_hotels", insert_row(conn, "tourism_hotels", {
                "id": uid("tourism_hotels", f"th-{idx}"), "tenant_id": TENANT_ID,
                "name": hn, "type": ht, "homestayType": ht, "wardNo": wno,
                "ownerName": own, "contactNumber": f"985403300{idx}", "totalRooms": rooms,
                "bedCapacity": rooms * 2, "pricePerNight": price, "status": "सक्रिय (Active)",
                "createdAt": NOW, "updatedAt": NOW,
            }))
        for idx, (prn, cat, price, vend, wno) in enumerate([
            ("रामेछाप अर्ग्यानिक जुनार तथा जुस", "कृषि कोसेली", "रु. १५०/केजी", "रामपुर जुनार सहकारी", 5),
            ("रैथाने कोदो र फापरको पिठो", "रैथाने खाद्यान्न", "रु. १८०/केजी", "ओख्रेनी कोसेली घर", 6),
            ("रामेछाप हातले बुनेको ढाका टोपी र पछ्यौरा", "हस्तकला", "रु. १,२५०", "रामेछाप महिला उद्यम", 8),
            ("शुद्ध चिराइतो र जडिबुटी चिया", "वनजन्य उत्पादन", "रु. ३५०/प्याक", "भालुखोप वन समूह", 8),
        ], 1):
            bump("tourism_local_products", insert_row(conn, "tourism_local_products", {
                "id": uid("tourism_local_products", f"tlp-{idx}"), "tenant_id": TENANT_ID,
                "name": prn, "category": cat, "price": price, "vendorName": vend,
                "wardNo": wno, "inStock": True, "createdAt": NOW,
            }))
        for idx, (ptit, days, cost) in enumerate([
            ("रामेछाप बजार–भालुखोप–तिल्केस्थान २ रात ३ दिन हेरिटेज ट्रेक", 3, "रु. ६,५००"),
            ("जुनार बगैंचा र ताराखसे पोखरी अर्ग्यानिक भ्रमण", 2, "रु. ४,२००"),
        ], 1):
            bump("tourism_packages", insert_row(conn, "tourism_packages", {
                "id": uid("tourism_packages", f"tp-{idx}"), "tenant_id": TENANT_ID,
                "title": ptit, "durationDays": days, "costPerPerson": cost,
                "difficulty": "सजिलो–मध्यम", "destinations": ["भालुखोप", "ताराखसे पोखरी"],
                "guideAvailable": True, "isActive": True, "createdAt": NOW,
            }))
        for idx in range(1, 4):
            bump("tourism_tourist_logs", insert_row(conn, "tourism_tourist_logs", {
                "id": uid("tourism_tourist_logs", f"ttl-{idx}"), "tenant_id": TENANT_ID,
                "touristName": ["रबिन थापा समूह (काठमाडौं)", "Dr. Elena Weber (Germany)", "प्रकाश पौडेल परिवार"][idx - 1],
                "country": "नेपाल" if idx != 2 else "Germany", "purpose": "दृश्यावलोकन तथा होमस्टे",
                "entryDate": "२०८१-०७-२२", "destination": "भालुखोप भ्युटावर र तिल्केस्थान",
                "createdAt": NOW,
            }))

        # Library (6 books)
        books = [
            ("RM-LIB-001", "रामेछापको इतिहास, संस्कृति र भिमसेन जात्रा", "डा. रामप्रसाद श्रेष्ठ", "स्थानीय इतिहास", "नेपाली"),
            ("RM-LIB-002", "स्थानीय सरकार सञ्चालन ऐन २०७४ र नगर कार्यविधि संगालो", "कानुन किताब व्यवस्था", "कानुन/प्रशासन", "नेपाली"),
            ("RM-LIB-003", "जुनार खेती प्रविधि तथा रोग-कीरा व्यवस्थापन पुस्तिका", "कृषि विभाग नेपाल", "कृषि विज्ञान", "नेपाली"),
            ("RM-LIB-004", "माझी र तामाङ समुदायको मौलिक लोकसंस्कृति र भाषा", "तुलसी माझी", "संस्कृति/समाजशास्त्र", "नेपाली"),
            ("RM-LIB-005", "नेपालको भूगोल, जलवायु परिवर्तन र विपद् जोखिम न्यूनीकरण", "त्रिभुवन विश्वविद्यालय प्रेस", "वातावरण विज्ञान", "नेपाली"),
            ("RM-LIB-006", "Digital Twins & Smart Municipal Governance Handbook", "Municipal Tech Research", "सूचना प्रविधि", "English"),
        ]
        for bid_no, btit, auth, cat, lang in books:
            bump("library_books", insert_row(conn, "library_books", {
                "id": uid("library_books", bid_no), "tenant_id": TENANT_ID,
                "bookId": bid_no, "title": btit, "author": auth,
                "publisher": "रामेछाप नगरपालिका ई-पुस्तकालय", "publicationYear": "२०८०",
                "language": lang, "category": cat, "mediaType": "Physical & E-Book",
                "totalCopies": 5, "availableCopies": 4, "physicalLocation": "रामेछाप बजार सामुदायिक पुस्तकालय",
                "isAvailablePhysical": True, "borrowStatus": "Available",
                "verificationStatus": "Verified", "createdAt": NOW, "updatedAt": NOW,
            }))

        # Heritage Sites, Cultural Records, Museum Assets
        for idx, (sid, nnp, htype, wno, lat, lng, desc) in enumerate([
            ("RM-HER-001", "तिल्केस्थान ऐतिहासिक गढी र कोट", "ऐतिहासिक गढी", 6, 27.348, 86.079, "नेपाल एकीकरण कालदेखिको ऐतिहासिक गढी र सुरक्षा किल्ला।"),
            ("RM-HER-002", "रामेछाप बजार भिमसेन थान मन्दिर", "मन्दिर/सम्पदा", 8, 27.326, 86.086, "नेवारी काष्ठकला र परम्परागत भिमसेन जात्राको मुख्य केन्द्र।"),
            ("RM-HER-003", "तीनकन्या र चण्डेश्वरी देवी मन्दिर", "धार्मिक स्थल", 1, 27.312, 86.058, "प्राचीन शक्तिपीठ र स्थानीय आस्थाको धरोहर।"),
            ("RM-HER-004", "ताराखसे पोखरी धार्मिक तथा सांस्कृतिक स्थल", "प्राकृतिक/धार्मिक", 6, 27.352, 86.076, "परापूर्वकालदेखि पूजाआजा र मेला लाग्ने पवित्र पोखरी।"),
        ], 1):
            bump("heritage_sites", insert_row(conn, "heritage_sites", {
                "id": uid("heritage_sites", sid), "tenant_id": TENANT_ID, "siteId": sid,
                "nameNp": nnp, "nameEn": nnp, "type": htype, "wardNumber": wno,
                "description": desc, "latitude": lat, "longitude": lng, "status": "संरक्षित",
                "createdAt": NOW, "updatedAt": NOW,
            }))
        for idx, (rid, rtit, rtype, loc, desc) in enumerate([
            ("RM-CUL-001", "रामेछाप बजारको ऐतिहासिक भिमसेन र गाईजात्रा परम्परा", "चाडपर्व र जात्रा", "वडा नं. ८ रामेछाप बजार", "नेवार समुदायद्वारा मनाइने ऐतिहासिक जात्राको मौखिक इतिहास।"),
            ("RM-CUL-002", "तामाकोशी तटीय माझी समुदायको कोशी पूजा र लोकगीत", "आदिवासी संस्कृति", "वडा नं. ७ सुकाजोर", "माझी समुदायको नदी संस्कृति, लदी पूजा र गीतहरूको अभिलेखीकरण।"),
            ("RM-CUL-003", "गोठगाउँ–ओख्रेनी तामाङ डम्फु र सेलो भाका", "लोक संगीत", "वडा नं. ६ ओख्रेनी", "तामाङ समुदायको ल्होसार र सेलो संगीतको दस्तावेज।"),
        ], 1):
            bump("cultural_records", insert_row(conn, "cultural_records", {
                "id": uid("cultural_records", rid), "tenant_id": TENANT_ID, "recordId": rid,
                "title": rtit, "type": rtype, "description": desc, "location": loc,
                "verificationStatus": "Verified", "createdAt": NOW, "updatedAt": NOW,
            }, "recordId", rid))
        for idx, (aid, aname, cat, orig, period, mat) in enumerate([
            ("RM-MUS-001", "तिल्केस्थान गढीको प्राचीन तरवार र ढाल", "ऐतिहासिक शस्त्र", "तिल्केस्थान, वडा ६", "१८औं शताब्दी", "फलाम र छाला"),
            ("RM-MUS-002", "परम्परागत नेवारी काठको कलात्मक झ्याल नमुना", "काष्ठकला", "रामेछाप बजार, वडा ८", "१०० वर्ष पुरानो", "सालको काठ"),
            ("RM-MUS-003", "माझी समुदायको परम्परागत माछा मार्ने जाल र डुङ्गा प्रतिरूप", "जनजाति सामग्री", "सुकाजोर, वडा ७", "परम्परागत", "बाँस र काठ"),
            ("RM-MUS-004", "ऐतिहासिक तामाको माना, पाथी र पुरानो मुद्रा संग्रह", "नापतौल तथा मुद्रा", "रामेछाप बजार संग्रहालय", "राणाकाल/मल्लकाल", "तामा र पित्तल"),
        ], 1):
            bump("museum_assets", insert_row(conn, "museum_assets", {
                "id": uid("museum_assets", aid), "tenant_id": TENANT_ID, "assetId": aid,
                "nameNp": aname, "nameEn": aname, "category": cat, "origin": orig,
                "estimatedPeriod": period, "material": mat, "condition": "सुरक्षित (Preserved)",
                "museumLocation": "रामेछाप नगर संग्रहालय, वडा ८",
                "verificationStatus": "Verified", "createdAt": NOW, "updatedAt": NOW,
            }))

        # Document Archive
        for idx, (dtitle, fy, fname) in enumerate([
            ("रामेछाप नगरपालिका आ.व. २०८१/०८२ वार्षिक बजेट तथा कार्यक्रम पुस्तिका", "२०८१/०८२", "Ramechhap_Budget_2081_82.pdf"),
            ("रामेछाप नगरपालिका वस्तुगत विवरण (प्रोफाइल र जनगणना २०७८)", "२०८१/०८२", "Ramechhap_Profile_2078.pdf"),
            ("रामेछाप नगरपालिका आर्थिक ऐन तथा विनियोजन ऐन, २०८१", "२०८१/०८२", "Ramechhap_Finance_Act_2081.pdf"),
            ("रामेछाप अनलाइन नक्सा पास (e-BPS) र भवन मापदण्ड कार्यविधि", "२०८०/०८१", "Ramechhap_EBPS_Guideline.pdf"),
        ], 1):
            bump("document_archive", insert_row(conn, "document_archive", {
                "id": uid("document_archive", f"da-{idx}"), "tenant_id": TENANT_ID,
                "title": dtitle, "fiscalYear": fy, "fileName": fname,
                "fileUrl": f"/uploads/{fname}", "status": "Indexed", "uploadedAt": NOW,
            }))

        # Social Inclusion Records (8 across all 5 categories & wards 1-9)
        si_rows = [
            ("rm-si-001", "women_children", 8, "रामेछाप बजार महिला उद्यमशीलता तथा ढाका बुनाई तालिम", "महिला उद्यमशीलता", 64, 64, 0, None, 450000, 410000, "संगीता श्रेष्ठ", "रामेछाप बजार"),
            ("rm-si-002", "women_children", 5, "रामपुर सुनौला १००० दिनका आमा र शिशु पोषण सहयोग कार्यक्रम", "मातृशिशु पोषण", 135, 110, 25, None, 520000, 495000, "सीता कार्की", "रामपुर"),
            ("rm-si-003", "senior", 3, "साँघुटार जेष्ठ नागरिक दिवा सेवा केन्द्र तथा स्वास्थ्य परीक्षण", "जेष्ठ नागरिक सम्मान", 280, 145, 135, None, 600000, 560000, "रमेश मगर", "साँघुटार"),
            ("rm-si-004", "senior", 1, "गोठगाउँ–देउराली जेष्ठ नागरिक न्यानो कपडा तथा परिचयपत्र वितरण", "सामाजिक सुरक्षा सहयोग", 215, 112, 103, None, 380000, 365000, "प्रेम कार्की", "गोठगाउँ"),
            ("rm-si-005", "disability", 8, "रामेछाप नगरपालिका अपाङ्गता परिचयपत्र (क र ख वर्ग) सहायक सामग्री", "अपाङ्गता परिचयपत्र", 58, 26, 32, "ka", 480000, 445000, "बिमला तामाङ", "रामेछाप बजार"),
            ("rm-si-006", "disability", 4, "हिमगंगा समुदायमा आधारित अपाङ्गता पुनर्स्थापना शिविर", "सहायक सामग्री वितरण", 44, 21, 23, "kha", 320000, 290000, "कमल तामाङ", "हिमगंगा"),
            ("rm-si-007", "economic", 7, "सुकाजोर माझी र विपन्न समुदाय आयआर्जन तथा बाख्रापालन अनुदान", "विपन्न आयआर्जन", 76, 48, 28, None, 750000, 690000, "हर्क बहादुर माझी", "सुकाजोर"),
            ("rm-si-008", "marginalized", 9, "ल्याङ्ल्याङ तथा ओख्रेनी दलित र जनजाति बालबालिका छात्रवृत्ति", "लक्षित वर्ग शिक्षा", 142, 74, 68, None, 580000, 540000, "दावा तामाङ", "ल्याङ्ल्याङ"),
        ]
        for rid, cat, wno, rtit, stype, totb, fb, mb, dtype, ba, bs, coord, loc in si_rows:
            lat, lng = WARDS[wno - 1][3], WARDS[wno - 1][4]
            bump("social_inclusion_records", insert_row(conn, "social_inclusion_records", {
                "id": rid, "tenant_id": TENANT_ID, "category": cat, "wardNumber": wno,
                "fiscalYear": "२०८१/०८२", "title": rtit, "serviceType": stype,
                "subCategory": stype, "beneficiariesCount": totb,
                "femaleBeneficiaries": fb, "maleBeneficiaries": mb,
                "disabilityCardType": dtype, "budgetAllocated": ba, "budgetSpent": bs,
                "coordinatorName": coord, "coordinatorPhone": f"984417000{wno}",
                "location": loc, "address": f"रामेछाप नगरपालिका वडा नं. {wno}",
                "latitude": lat, "longitude": lng, "status": "ongoing",
                "remarks": "रामेछाप नगरपालिका आ.व. २०८१/०८२ सामाजिक विकास कार्यक्रम",
                "createdAt": NOW, "updatedAt": NOW,
            }))

    print("RAMECHHAP ALL-MODULES SEEDING COMPLETE!")
    for tbl in sorted(inserted.keys()):
        print(f"  {tbl}: +{inserted[tbl]} rows inserted")
    if not inserted:
        print("  0 new rows (100% idempotent - already seeded)")


if __name__ == "__main__":
    seed_all()
