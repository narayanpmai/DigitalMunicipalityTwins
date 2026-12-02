"""
Idempotent demo data seeder for Ramechhap Municipality ONLY (tenant_id = 'ramechhap').
Seeds 20 rich, domain-authentic records for each of all 33 thematic modules (33 x 20 = 660 records)
across Wards 1-9 and 10 fiscal years (२०७४/०७५ to २०८३/०८४).

Strict tenant isolation: ONLY modifies records for tenant_id = 'ramechhap'.
"""
import os
import sys
import uuid
from datetime import datetime, timedelta

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from core.database import SessionLocal
from models.report import ProgressIndicatorRecord

TENANT_ID = "ramechhap"
RECORDS_PER_MODULE = 20

FISCAL_YEARS = [
    "२०७४/०७५", "२०७५/०७६", "२०७६/०७७", "२०७७/०७८", "२०७८/०७९",
    "२०७९/०८०", "२०८०/०८१", "२०८१/०८२", "२०८२/०८३", "२०८३/०८४",
]

WARDS = [
    {"ward": 1, "name": "गोठगाउँ", "toles": ["पँधेराटोल", "चौताराडाँडा", "माथिल्लो गोठगाउँ", "सिमखर्क"], "lat": 27.3580, "lng": 86.0420, "elev": 1480},
    {"ward": 2, "name": "देउराली", "toles": ["देउराली भञ्ज्याङ", "पिपलटार", "डाँडागाउँ", "तल्लो देउराली"], "lat": 27.3450, "lng": 86.0650, "elev": 1360},
    {"ward": 3, "name": "साँघुटार", "toles": ["साँघुटार बजार", "तामाकोशी किनार", "सिमपानी", "कोइरालाटार"], "lat": 27.3120, "lng": 86.1420, "elev": 680},
    {"ward": 4, "name": "हिमगंगा", "toles": ["हिमगंगा", "थामीडाँडा", "साल्मे", "खर्कटोल"], "lat": 27.3620, "lng": 86.1180, "elev": 1620},
    {"ward": 5, "name": "रामपुर", "toles": ["रामपुर टार", "कोलञ्जोर", "बेँसीटोल", "पाखाटोल"], "lat": 27.3050, "lng": 86.0980, "elev": 890},
    {"ward": 6, "name": "ओख्रेनी", "toles": ["ओख्रेनी बजार", "ताराखसे", "भालुखोप", "माथिल्लो टोल"], "lat": 27.3380, "lng": 86.0950, "elev": 1540},
    {"ward": 7, "name": "सुकाजोर", "toles": ["सुकाजोर", "धोबीखोला", "गढीटोल", "तिल्केस्थान"], "lat": 27.3180, "lng": 86.0580, "elev": 1120},
    {"ward": 8, "name": "रामेछाप बजार", "toles": ["पुरानो बजार", "गौरीशंकर टोल", "टुँडिखेल", "सिमलचौर"], "lat": 27.3256, "lng": 86.0875, "elev": 1218},
    {"ward": 9, "name": "ल्याङ्ल्याङ", "toles": ["ल्याङ्ल्याङ", "भिमसेन टोल", "माझीगाउँ", "सुनकोशी बेँसी"], "lat": 27.2890, "lng": 86.1220, "elev": 740},
]

CONDITIONS = ["excellent", "good", "good", "fair", "good", "excellent", "needs_repair", "good", "fair", "good"]

BEFORE_PHOTOS = [
    "https://images.unsplash.com/photo-1541888946425-d0fbb186156a?w=600",
    "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=600",
    "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600",
    "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=600",
]
AFTER_PHOTOS = [
    "https://images.unsplash.com/photo-1545558014-8692077e9b5c?w=600",
    "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=600",
    "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=600",
    "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=600",
]

MODULE_SPECS = {
    1: ("पालिकाको समग्र परिचय (Municipality Profile)", "जनसांख्यिक तथा परिचय सर्वेक्षण", 350000),
    2: ("GIS/GPS आधारित विकास योजना विवरण", "एकीकृत पूर्वाधार तथा विकास आयोजना", 4200000),
    3: ("शिक्षा क्षेत्र", "श्री माध्यमिक / आधारभूत विद्यालय", 2600000),
    4: ("स्वास्थ्य क्षेत्र", "स्वास्थ्य चौकी / आधारभूत सेवा केन्द्र", 2200000),
    5: ("कृषि तथा बाली उत्पादन", "सुन्तला, आलु तथा तरकारी पकेट क्षेत्र", 1250000),
    6: ("पशुपालन तथा डेरी उत्पादन", "व्यावसायिक पशुपालन तथा दुग्ध सहकारी", 1450000),
    7: ("पर्यटन तथा पदमार्ग", "पदमार्ग तथा भ्यु-पोइन्ट प्रवर्द्धन", 2800000),
    8: ("सडक पूर्वाधार", "नगरस्तरीय कालोपत्रे / ग्राभेल सडक स्तरोन्नति", 6500000),
    9: ("खानेपानी (एक घर एक धारा)", "लिफ्टिङ / मुहान खानेपानी आयोजना", 3800000),
    10: ("विद्युत तथा सञ्चार", "फाइबर इन्टरनेट, Wi-Fi तथा CCTV जडान", 1600000),
    11: ("वातावरण तथा जलवायु", "सामुदायिक वन तथा जलाधार संरक्षण", 1100000),
    12: ("विपद् व्यवस्थापन तथा पूर्वतयारी", "पहिरो नियन्त्रण तथा विपद् प्रतिकार्य", 1900000),
    13: ("सामाजिक समावेशीकरण", "महिला, दलित, हायू तथा माझी उत्थान कार्यक्रम", 950000),
    14: ("वित्तीय प्रगति", "वार्षिक बजेट तथा राजस्व परिचालन अभिलेख", 15000000),
    15: ("डिजिटल सुशासन", "ई-अफिस, डिजिटल बडापत्र तथा अनलाइन सेवा", 1400000),
    16: ("वडा अनुसार प्रगति", "वडा विकास कार्यसम्पादन मूल्याङ्कन", 5200000),
    17: ("नागरिक सन्तुष्टि सर्वेक्षण", "QR कोड आधारित सेवाग्राही सर्वेक्षण", 250000),
    18: ("Before vs After (२०७४–२०८४) ऐतिहासिक तुलना", "दीर्घकालीन रूपान्तरण तुलनात्मक अभिलेख", 850000),
    19: ("जनप्रतिनिधि तथा सुशासन कार्यसम्पादन", "सार्वजनिक सुनुवाइ तथा सामाजिक परीक्षण", 450000),
    20: ("झोलुङ्गे पुल (Suspension Bridge)", "खोला तथा नदी झोलुङ्गे पुल निर्माण", 4800000),
    21: ("मोटरेबल पुल (Motorable Bridge)", "आरसीसी मोटरेबल पुल तथा कल्भर्ट", 12500000),
    22: ("सामुदायिक भवन", "बहुउद्देश्यीय सामुदायिक तथा आश्रय भवन", 3400000),
    23: ("धार्मिक तथा सांस्कृतिक सम्पदा", "ऐतिहासिक मन्दिर, गढी तथा गुम्बा संरक्षण", 2100000),
    24: ("प्रतिक्षालय (Waiting Shelter)", "यात्रु प्रतिक्षालय तथा बस बिसौनी", 650000),
    25: ("पार्क तथा बाल उद्यान", "हरियाली पार्क तथा बालमैत्री उद्यान", 1850000),
    26: ("सिँचाइ कुलो पूर्वाधार", "पक्की सिँचाइ कुलो तथा मुहान निर्माण", 2400000),
    27: ("विद्युत कालो तार (ABC Cable) विस्तार", "सुरक्षित ABC केबल तथा ट्रान्सफर्मर विस्तार", 2950000),
    28: ("ताल तथा पोखरी संरक्षण (पवित्र पाँचपोखरी)", "ताराखसे / स्थानीय पोखरी तथा सिमसार संरक्षण", 1750000),
    29: ("प्राकृतिक तथा कृत्रिम झरना संरक्षण", "झरना संरक्षण तथा रेलिङ पदमार्ग", 1350000),
    30: ("चिया बगान (Tea Gardens)", "पहाडी चिया तथा कफी बगान विस्तार", 1650000),
    31: ("कोसेली घर (Souvenir Houses)", "रैथाने उत्पादन तथा महिला कोसेली घर", 1150000),
    32: ("माछा फार्म (Rainbow Trout Fisheries)", "माछापालन तथा तामाकोशी मत्स्य प्रवर्द्धन", 1550000),
    33: ("वडा तथा पालिका भवन (Municipal Buildings)", "नगरपालिका / वडा प्रशासनिक भवन", 7800000),
}

SPECIFIC_ASSET_NAMES = {
    1: [
        "रामेछाप नगरपालिका वडा १ गोठगाउँ जनसांख्यिक प्रोफाइल", "वडा २ देउराली घरधुरी तथा जनसंख्या लगत",
        "वडा ३ साँघुटार सामाजिक-आर्थिक आधारभूत सर्वेक्षण", "वडा ४ हिमगंगा जनगणना समन्वय अभिलेख",
        "वडा ५ रामपुर बस्ती तथा परिवार लगत", "वडा ६ ओख्रेनी जनसांख्यिक अद्यावधिक",
        "वडा ७ सुकाजोर घरधुरी म्यापिङ प्रतिवेदन", "वडा ८ रामेछाप बजार शहरी जनसंख्या अभिलेख",
        "वडा ९ ल्याङ्ल्याङ अल्पसंख्यक हायू/माझी लगत", "नगर स्तरीय एकीकृत परिचय अद्यावधिक",
    ],
    2: [
        "रामेछाप बजार–सुकाजोर कालोपत्रे सडक", "साँघुटार बजार ढल तथा नाला व्यवस्थापन",
        "गोठगाउँ एक घर एक धारा खानेपानी", "देउराली–भालुखोप पर्यटन पदमार्ग",
        "हिमगंगा आधारभूत विद्यालय भवन", "रामपुर कृषि संकलन केन्द्र निर्माण",
        "ओख्रेनी ताराखसे पोखरी संरक्षण", "ल्याङ्ल्याङ भिमसेन मन्दिर जिर्णोद्धार",
        "रामेछाप अस्पताल प्रयोगशाला विस्तार", "तिल्केस्थान गढी ऐतिहासिक संरक्षण",
    ],
    3: [
        "श्री गौरीशंकर माध्यमिक विद्यालय", "श्री महेन्द्रोदय मावि, साँघुटार",
        "श्री शारदा मावि, रामपुर", "श्री कालिका आधारभूत विद्यालय, गोठगाउँ",
        "श्री जनकल्याण मावि, हिमगंगा", "श्री सरस्वती मावि, सुकाजोर",
        "श्री भूमेथान आवि, ओख्रेनी", "श्री देउराली माध्यमिक विद्यालय",
        "श्री पशुपति आधारभूत विद्यालय, ल्याङ्ल्याङ", "श्री बालमन्दिर आवि, रामेछाप बजार",
    ],
    4: [
        "रामेछाप आधारभूत अस्पताल (बजार)", "गोठगाउँ स्वास्थ्य चौकी (वडा १)",
        "देउराली स्वास्थ्य चौकी (वडा २)", "साँघुटार स्वास्थ्य चौकी (वडा ३)",
        "हिमगंगा स्वास्थ्य चौकी (वडा ४)", "रामपुर स्वास्थ्य चौकी (वडा ५)",
        "ओख्रेनी स्वास्थ्य चौकी (वडा ६)", "सुकाजोर स्वास्थ्य चौकी (वडा ७)",
        "ल्याङ्ल्याङ स्वास्थ्य चौकी (वडा ९)", "आयुर्वेद तथा वैकल्पिक चिकित्सा केन्द्र",
    ],
    5: [
        "रामेछाप जुनार तथा सुन्तला पकेट क्षेत्र", "ओख्रेनी हिउँदे आलु तथा तरकारी जोन",
        "रामपुर टार बेमौसमी तरकारी टनेल", "गोठगाउँ किबी तथा फलफूल बगैँचा",
        "सुकाजोर मकै तथा कोदो बीउ उत्पादक समूह", "देउराली अदुवा र बेसार प्रशोधन समूह",
        "साँघुटार केरा र आँप पकेट कार्यक्रम", "हिमगंगा अर्गानिक तरकारी कृषि सहकारी",
        "ल्याङ्ल्याङ लिची र कागती बगान", "नगर स्तरीय आधुनिक कृषि यान्त्रिकरण केन्द्र",
    ],
    6: [
        "रामेछाप दुग्ध उत्पादक सहकारी संस्था", "रामपुर उन्नत गाईभैंसी पालन फार्म",
        "हिमगंगा बाख्रा विकास तथा नस्ल सुधार स्रोत केन्द्र", "गोठगाउँ व्यावसायिक बाख्रा फार्म",
        "देउराली डेरी चिलिङ सेन्टर", "सुकाजोर पशुपन्छी तथा बङ्गुर फार्म",
        "साँघुटार कुखुरा तथा अण्डा उत्पादन पकेट", "ओख्रेनी भैंसी प्रवर्द्धन कृषक समूह",
        "ल्याङ्ल्याङ पशु बीमा तथा खोप केन्द्र", "नगर पशु सेवा तथा नस्ल सुधार प्रयोगशाला",
    ],
    7: [
        "भालुखोप भ्युटावर–गौरीशंकर हिमदृश्य पदमार्ग", "ताराखसे पोखरी पर्यावरण पर्यटन क्षेत्र",
        "तिल्केस्थान गढी–रामेछाप बजार हेरिटेज ट्रेल", "साँघुटार तामाकोशी रिभर साइड पदमार्ग",
        "ल्याङ्ल्याङ भिमसेन मन्दिर–सुनकोशी पदमार्ग", "हिमगंगा सामुदायिक होमस्टे क्लस्टर",
        "देउराली भञ्ज्याङ इको–ट्रेक रुट", "गोठगाउँ दृश्यवलोकन डाँडा र होमस्टे",
        "रामपुर सांस्कृतिक ग्राम पर्यटन मार्ग", "सुकाजोर चमेरा गुफा तथा पैदल मार्ग",
    ],
    8: [
        "मन्थली–रामेछाप बजार मुख्य कालोपत्रे सडक", "रामेछाप बजार–साँघुटार–ओखलढुंगा लिंक रोड",
        "रामेछाप–सुकाजोर–रामपुर कृषि सडक", "गोठगाउँ–देउराली वडा जोड्ने मोटरबाटो",
        "ओख्रेनी–भालुखोप भ्युटावर पहुँच सडक", "हिमगंगा–थामीडाँडा ग्रामीण सडक स्तरोन्नति",
        "बजार चक्रपथ तथा ढलसहित पिच सडक", "ल्याङ्ल्याङ–सुनकोशी बेँसी सडक",
        "रामपुर–कोलञ्जोर ग्राभेल सडक खण्ड", "साँघुटार बजार–सिमपानी लिंक सडक",
    ],
    9: [
        "तामाकोशी–रामेछाप बजार बृहत लिफ्ट खानेपानी", "सुकाजोर एक घर एक धारा खानेपानी",
        "गोठगाउँ मूलखर्क मुहान खानेपानी आयोजना", "देउराली पिपलटार लिफ्टिङ खानेपानी",
        "रामपुर टार सौर्य लिफ्ट खानेपानी", "ओख्रेनी ताराखसे मुहान खानेपानी",
        "हिमगंगा साल्मे खानेपानी वितरण प्रणाली", "साँघुटार सिमपानी शुद्ध खानेपानी",
        "ल्याङ्ल्याङ माझीगाउँ लिफ्ट खानेपानी", "टुँडिखेल ट्याङ्की तथा पाइपलाइन विस्तार",
    ],
    20: [
        "तामाकोशी साँघुटार झोलुङ्गे पुल", "सुकाजोर खोला गढी झोलुङ्गे पुल",
        "धोबीखोला–रामपुर झोलुङ्गे पुल", "सुनकोशी ल्याङ्ल्याङ झोलुङ्गे पुल",
        "कोलञ्जोर खोला झोलुङ्गे पुल", "गोठगाउँ–देउराली खहरे झोलुङ्गे पुल",
        "हिमगंगा–साँघुटार जोड्ने झोलुङ्गे पुल", "तल्लो सुकाजोर विद्यालय पहुँच झोलुङ्गे पुल",
        "ओख्रेनी–सिमखर्क झोलुङ्गे पुल", "सिमपानी तामाकोशी झोलुङ्गे पुल",
    ],
    21: [
        "तामाकोशी साँघुटार मोटरेबल आरसीसी पुल", "सुकाजोर खोला पक्की मोटरेबल पुल",
        "रामेछाप–रामपुर खण्ड धोबीखोला मोटरेबल पुल", "गोठगाउँ सिमखोला बक्स कल्भर्ट पुल",
        "देउराली पिपलटार खोला मोटरेबल पुल", "कोलञ्जोर बेँसी मोटरेबल पुल",
        "हिमगंगा खर्कखोला आरसीसी पुल", "साँघुटार बजार प्रवेश स्टील ट्रस पुल",
        "ल्याङ्ल्याङ भिमसेनखोला मोटरेबल पुल", "ओख्रेनी पाखाखोला कल्भर्ट पुल",
    ],
    23: [
        "भिमसेन मन्दिर (रामेछाप न.पा.-९, ल्याङ्ल्याङ)", "ऐतिहासिक तिल्केस्थान गढी तथा कोट",
        "रामेछाप बजार कालिका तथा भिमसेन मन्दिर", "गौरीशंकर महादेव मन्दिर (रामेछाप बजार)",
        "ताराखसे पोखरी धार्मिक स्थल (ओख्रेनी)", "हिमगंगा बौद्ध छोर्तेन तथा गुम्बा",
        "गोठगाउँ पञ्चकन्या देवी मन्दिर", "देउराली सिद्धबाबा धाम तथा पाटी",
        "रामपुर लक्ष्मीनारायण मन्दिर", "साँघुटार शिवालय तथा ऐतिहासिक सत्तल",
    ],
    28: [
        "ताराखसे पोखरी संरक्षण तथा सौन्दर्यीकरण (ओख्रेनी)", "रामेछाप बजार टुँडिखेल ऐतिहासिक पोखरी",
        "देउराली भञ्ज्याङ जलपुनर्भरण पोखरी", "गोठगाउँ सिमखर्क सिमसार पोखरी",
        "हिमगंगा थामीडाँडा पानी पोखरी", "रामपुर टार सिँचाइ तथा मत्स्य पोखरी",
        "सुकाजोर गढी आहाल पोखरी संरक्षण", "ल्याङ्ल्याङ भिमसेन कुण्ड संरक्षण",
        "साँघुटार कोइरालाटार जलाशय पोखरी", "भालुखोप रिचार्ज पोखरी निर्माण",
    ],
    33: [
        "रामेछाप नगरपालिका केन्द्रीय प्रशासनिक भवन (वडा ८)", "वडा नं. १ (गोठगाउँ) वडा कार्यालय भवन",
        "वडा नं. २ (देउराली) वडा कार्यालय भवन", "वडा नं. ३ (साँघुटार) वडा कार्यालय भवन",
        "वडा नं. ४ (हिमगंगा) वडा कार्यालय भवन", "वडा नं. ५ (रामपुर) वडा कार्यालय भवन",
        "वडा नं. ६ (ओख्रेनी) वडा कार्यालय भवन", "वडा नं. ७ (सुकाजोर) वडा कार्यालय भवन",
        "वडा नं. ८ (रामेछाप बजार) वडा कार्यालय भवन", "वडा नं. ९ (ल्याङ्ल्याङ) वडा कार्यालय भवन",
    ],
}


def build_thematic_data(module_key: int, ward_info: dict, idx: int, fy: str, cond: str, asset_name: str):
    w_no = ward_info["ward"]
    w_name = ward_info["name"]
    short_cond = "poor" if cond == "needs_repair" else ("fair" if cond == "fair" else "good")

    if module_key == 1:
        return {
            "province": "बागमती प्रदेश",
            "district": "रामेछाप",
            "localLevelName": "रामेछाप नगरपालिका",
            "surveyDate": f"{fy[:4]}/११/१५",
            "dataCollector": f"वडा {w_no} तथ्याङ्क सहायक",
            "totalPopulation": 2750 + (w_no * 110) + (idx * 5),
            "maleCount": 1300 + (w_no * 50),
            "femaleCount": 1450 + (w_no * 60) + (idx * 5),
            "otherCount": 0,
            "totalHouseholds": 720 + (w_no * 22),
            "areaSqKm": 202.45,
            "wardCount": 9,
            "density": 123.3,
        }
    if module_key == 2:
        types = ["road", "water", "building", "bridge", "irrigation", "education", "health"]
        statuses = ["completed", "completed", "ongoing", "completed"]
        contracts = ["committee", "contract", "direct"]
        return {
            "projectType": types[idx % len(types)],
            "workStatus": statuses[idx % len(statuses)],
            "contractType": contracts[idx % len(contracts)],
        }
    if module_key == 3:
        stypes = ["secondary", "basic", "primary", "technical"]
        return {
            "schoolType": stypes[idx % len(stypes)],
            "studentsCount": 180 + (idx * 18) + (w_no * 10),
            "teachersCount": 10 + (idx % 12),
            "hasIctLab": idx % 4 != 3,
            "hasSmartClassroom": idx % 3 != 2,
            "hasLibrary": True,
            "hasDrinkingWater": True,
            "hasToilet": True,
            "hasInternet": idx % 5 != 4,
            "seePassRate": round(72.5 + (idx % 20), 1),
            "enrollmentRate": round(91.0 + (idx % 8), 1),
            "dropoutRate": round(1.2 + (idx % 4) * 0.4, 1),
        }
    if module_key == 4:
        ftypes = ["health_post", "basic_center", "hospital_15bed", "ayurveda"]
        return {
            "facilityType": ftypes[idx % len(ftypes)],
            "healthWorkersCount": 5 + (idx % 10),
            "bedsCount": 15 if idx % 10 == 0 else (2 + (idx % 4)),
            "hasBirthingCenter": idx % 3 != 2,
            "hasVaccination": True,
            "hasTelemedicine": idx % 2 == 0,
            "hasAmbulance": idx % 4 == 0,
            "medicineAvailabilityPercent": 90 + (idx % 10),
            "institutionalDeliveryRate": 86 + (idx % 12),
            "immunizationRate": 94 + (idx % 6),
        }
    if module_key == 5:
        crops = ["जुनार / सुन्तला", "आलु र तरकारी", "किबी र फलफूल", "मकै र कोदो", "अदुवा र बेसार"]
        return {
            "farmerName": f"रामेछाप वडा {w_no} ({w_name}) कृषि समूह #{idx + 1}",
            "cultivableAreaRopani": 28 + (idx * 6),
            "hasIrrigation": idx % 4 != 3,
            "cropType": crops[idx % len(crops)],
            "tunnelsCount": 6 + (idx * 2),
            "seedsDistributedKg": 180 + (idx * 25),
            "equipmentDistributed": "मिनीटिलर, स्प्रेयर तथा प्लास्टिक क्रेट",
            "annualAgriIncome": 420000 + (idx * 55000),
            "productionGrowthPercent": round(14.5 + (idx % 18), 1),
        }
    if module_key == 6:
        atypes = ["cow", "buffalo", "goat_sheep", "poultry"]
        return {
            "animalType": atypes[idx % len(atypes)],
            "animalCount": 45 + (idx * 12),
            "insuredAnimalCount": 32 + (idx * 9),
            "breedImprovementCount": 15 + (idx * 4),
            "dailyMilkProductionLiters": 120 + (idx * 22),
        }
    if module_key == 7:
        return {
            "siteName": asset_name,
            "trailLengthKm": round(2.5 + (idx * 0.7), 1),
            "homestaysCount": 2 + (idx % 6),
            "annualVisitors": 1200 + (idx * 350),
            "touristGrowthPercent": round(18.0 + (idx % 25), 1),
            "annualTourismIncome": 350000 + (idx * 65000),
        }
    if module_key == 8:
        rtypes = ["main", "ward_connect", "agri_tourism"]
        total_km = round(3.2 + (idx * 0.65), 2)
        bt_km = round(total_km * (0.45 if idx % 3 == 0 else 0.15), 2)
        gr_km = round(total_km * 0.50, 2)
        dirt_km = round(max(0.0, total_km - bt_km - gr_km), 2)
        return {
            "roadType": rtypes[idx % len(rtypes)],
            "totalLengthKm": total_km,
            "widthMeters": 6.5 if idx % 3 == 0 else 5.0,
            "blacktoppedKm": bt_km,
            "gravelKm": gr_km,
            "dirtKm": dirt_km,
            "assetCondition": short_cond,
            "lastMaintenanceYear": fy[:4],
            "maintenanceFundAvailable": idx % 2 == 0,
            "estimatedRemainingLifeYears": 12 + (idx % 8),
        }
    if module_key == 9:
        sources = ["spring", "lifting", "boring", "rainwater"]
        ops = ["operational", "operational", "partial", "needs_repair"]
        return {
            "waterSource": sources[idx % len(sources)],
            "tapCount": 85 + (idx * 14),
            "beneficiaryHouseholds": 82 + (idx * 13),
            "operationalStatus": ops[idx % len(ops)],
            "coveragePercent": min(100, 78 + (idx % 22)),
            "assetCondition": short_cond,
            "lastMaintenanceYear": fy[:4],
            "maintenanceFundAvailable": idx % 3 != 2,
            "estimatedRemainingLifeYears": 15 + (idx % 10),
        }
    if module_key == 10:
        nets = ["4g_full", "4g_full", "4g_partial"]
        return {
            "isElectrified": True,
            "hasInternet": idx % 5 != 4,
            "mobileNetwork": nets[idx % len(nets)],
            "cctvCount": 4 + (idx % 12),
            "hasPublicWifi": idx % 2 == 0,
            "blackWireExtensionKm": round(2.2 + (idx * 0.5), 1),
            "transformersCount": 1 + (idx % 4),
        }
    if module_key == 11:
        return {
            "forestAreaHectares": round(45.0 + (idx * 11.5), 1),
            "plantationTreesCount": 1200 + (idx * 250),
            "riverConservationWork": f"{w_name} जलाधार ग्याबियन तथा बायो-इन्जिनियरिङ संरक्षण",
            "wasteManagementPercent": 70 + (idx % 28),
            "landslideProneArea": f"{w_name} पाखा तथा पहिरो क्षेत्र",
            "floodProneArea": "तामाकोशी / सुकाजोर नदी तटीय क्षेत्र",
        }
    if module_key == 12:
        dtypes = ["landslide", "flood", "earthquake", "fire"]
        rlevels = ["high", "medium", "low"]
        return {
            "disasterType": dtypes[idx % len(dtypes)],
            "riskLevel": rlevels[idx % len(rlevels)],
            "affectedFamiliesCount": 8 + (idx * 3),
            "reliefDistributionPercent": 92 + (idx % 9),
            "preparednessProgram": f"वडा नं. {w_no} समुदाय स्तरीय विपद् प्रतिकार्य तथा उद्धार तालिम",
        }
    if module_key == 13:
        return {
            "womenParticipationPercent": 46 + (idx % 18),
            "dalitBeneficiaries": 42 + (idx * 8),
            "janajatiBeneficiaries": 145 + (idx * 15),
            "disabilityBeneficiaries": 12 + (idx * 2),
            "inclusiveBudgetPercent": 16 + (idx % 10),
        }
    if module_key == 14:
        alloc = 8500000 + (idx * 1200000)
        exp = int(alloc * (0.86 + (idx % 12) * 0.01))
        return {
            "allocatedBudgetNpr": alloc,
            "totalExpendedNpr": exp,
            "capitalExpenditurePercent": 68 + (idx % 18),
            "recurrentExpenditurePercent": 32 - (idx % 18),
            "internalRevenueNpr": 1800000 + (idx * 145000),
            "revenueGrowthPercent": round(9.5 + (idx % 14), 1),
            "federalGrantNpr": 4800000 + (idx * 500000),
            "provincialGrantNpr": 1400000 + (idx * 180000),
        }
    if module_key == 15:
        return {
            "hasActiveWebsite": True,
            "hasMobileApp": True,
            "onlineServicesCount": 14 + (idx % 18),
            "hasEAttendance": True,
            "hasDigitalBadapatra": True,
            "grievanceResolutionPercent": 84 + (idx % 15),
            "digitalServiceIndex": 76 + (idx % 20),
        }
    if module_key == 16:
        tgt = 18 + (idx % 15)
        comp = max(10, tgt - (idx % 4))
        return {
            "targetProjectsCount": tgt,
            "completedProjectsCount": comp,
            "wardBudgetUtilizationPercent": round(88.0 + (idx % 11), 1),
            "wardDevelopmentIndex": round(81.5 + (idx % 14), 1),
        }
    if module_key == 17:
        return {
            "educationSatisfactionScore": round(4.0 + ((idx % 9) * 0.1), 1),
            "healthSatisfactionScore": round(4.1 + ((idx % 8) * 0.1), 1),
            "roadSatisfactionScore": round(3.8 + ((idx % 10) * 0.1), 1),
            "waterSatisfactionScore": round(4.0 + ((idx % 9) * 0.1), 1),
            "overallSatisfactionPercent": round(81.0 + (idx % 15), 1),
            "citizenFeedbackNotes": f"वडा {w_no} ({w_name}) मा अनलाइन दर्ता-चलानी तथा सिफारिस सेवा छिटो र प्रभावकारी भएको।",
        }
    if module_key == 18:
        return {
            "baselinePeriod": "२०७४/०७५",
            "currentPeriod": fy,
            "roadLengthBefore": 42 + w_no * 3,
            "roadLengthAfter": 145 + w_no * 8 + idx,
            "waterCoverageBefore": 48,
            "waterCoverageAfter": 88 + (idx % 9),
            "electricityCoverageBefore": 62,
            "electricityCoverageAfter": 97,
            "bridgesBuiltCount": 6 + (idx % 8),
            "seePassRateBefore": 54,
            "seePassRateAfter": 78 + (idx % 12),
            "ictLabsBefore": 2,
            "ictLabsAfter": 16 + (idx % 8),
            "institutionalDeliveryBefore": 51,
            "institutionalDeliveryAfter": 91 + (idx % 7),
            "municipalRevenueBefore": 95,
            "municipalRevenueAfter": 285 + idx * 8,
            "jobsCreatedCount": 320 + idx * 25,
            "annualTourismIncomeBefore": 35,
            "annualTourismIncomeAfter": 140 + idx * 6,
            "onlineServicesBefore": 2,
            "onlineServicesAfter": 24 + (idx % 10),
            "citizenTimeSavedHoursPerYear": 12500 + idx * 600,
            "keyTransformationsSummary": "रामेछाप नगरपालिकामा सडक कालोपत्रे, लिफ्ट खानेपानी, विद्यालय ICT ल्याब र डिजिटल ई-सेवा विस्तार।",
            "remainingChallenges": "भौगोलिक विकटता तथा सुख्खाग्रस्त क्षेत्रहरूमा बाह्रैमासे सिँचाइ व्यवस्थापन।",
        }
    if module_key == 19:
        audits = ["public_hearing", "social_audit", "performance_audit", "governance_review"]
        raised = 18 + (idx % 20)
        resolved = raised - (idx % 3)
        return {
            "auditType": audits[idx % len(audits)],
            "participantsCount": 85 + (idx * 14),
            "issuesRaisedCount": raised,
            "issuesResolvedCount": resolved,
            "performanceScorePercent": round(84.0 + (idx % 14), 1),
            "auditSummary": f"{w_name} वडा र नगरस्तरीय योजनाहरूको सार्वजनिक सुनुवाइ तथा सामाजिक परीक्षण सम्पन्न।",
        }
    if module_key == 20:
        rivers = ["तामाकोशी नदी", "सुकाजोर खोला", "धोबीखोला", "सुनकोशी नदी", "कोलञ्जोर खोला"]
        ops = ["operational", "operational", "partial", "needs_repair"]
        return {
            "bridgeName": asset_name,
            "riverName": rivers[idx % len(rivers)],
            "constructionYear": fy[:4],
            "constructingAgency": "रामेछाप नगरपालिका / सस्पेन्सन ब्रिज डिभिजन",
            "bridgeLengthMeters": 68 + (idx * 12),
            "bridgeWidthMeters": 1.2,
            "designCapacityTons": 15 + (idx % 10),
            "operationalStatus": ops[idx % len(ops)],
            "travelTimeReducedPercent": 52 + (idx % 28),
            "schoolAccessImproved": True,
            "healthAccessImproved": True,
            "assetCondition": short_cond,
            "lastInspectionYear": fy[:4],
            "maintenanceFundAvailable": idx % 2 == 0,
        }
    if module_key == 21:
        stypes = ["rcc_girder", "steel_truss", "pre_stressed"]
        return {
            "bridgeName": asset_name,
            "roadName": f"रामेछाप–{w_name} मुख्य सडक खण्ड",
            "bridgeStructureType": stypes[idx % len(stypes)],
            "lengthMeters": 24 + (idx * 4),
            "widthMeters": 7.2,
            "loadCapacityTons": 40,
            "settlementsConnectedCount": 4 + (idx % 8),
            "travelTimeSavedMinutes": 25 + (idx * 3),
            "assetCondition": short_cond,
            "lastInspectionYear": fy[:4],
            "maintenanceFundAvailable": True,
            "estimatedRemainingLifeYears": 35 + (idx % 15),
        }
    if module_key == 22:
        btypes = ["multipurpose", "evacuation", "women_group", "senior_center"]
        usage = ["regular", "regular", "occasional"]
        return {
            "buildingName": asset_name,
            "buildingType": btypes[idx % len(btypes)],
            "capacityPersons": 120 + (idx * 20),
            "isDisabilityFriendly": True,
            "hasInternet": idx % 3 != 2,
            "usageStatus": usage[idx % len(usage)],
            "assetCondition": short_cond,
            "lastMaintenanceYear": fy[:4],
            "maintenanceFundAvailable": idx % 2 == 0,
        }
    if module_key == 23:
        htypes = ["temple", "historical_fort", "gumba", "holy_pond"]
        cstats = ["fully_restored", "in_progress", "needs_restoration"]
        return {
            "heritageName": asset_name,
            "heritageType": htypes[idx % len(htypes)],
            "historicalImportance": f"रामेछाप नगरपालिका वडा {w_no} ({w_name}) को ऐतिहासिक तथा सांस्कृतिक धरोहर।",
            "conservationStatus": cstats[idx % len(cstats)],
            "annualVisitorsCount": 2400 + (idx * 450),
        }
    if module_key == 24:
        return {
            "shelterLocation": f"{w_name} ({ward_info['toles'][idx % 4]})",
            "roadName": f"रामेछाप–{w_name} सडक",
            "capacityPersons": 16 + (idx % 14),
            "busServiceAvailable": True,
            "dailyUsersCount": 65 + (idx * 11),
            "assetCondition": short_cond,
            "lastMaintenanceYear": fy[:4],
        }
    if module_key == 25:
        return {
            "parkName": asset_name,
            "areaSqMeters": 1400 + (idx * 250),
            "hasChildrenPlayground": True,
            "greeneryAreaPercent": 68 + (idx % 20),
            "hasToilet": True,
            "hasDrinkingWater": True,
            "hasCctv": idx % 2 == 0,
            "dailyVisitorsCount": 95 + (idx * 18),
        }
    if module_key == 26:
        ccond = ["rcc", "pipe", "earthen"]
        return {
            "canalName": asset_name,
            "lengthMeters": 850 + (idx * 160),
            "waterSource": "सुकाजोर खोला / तामाकोशी / स्थानीय मुहान",
            "irrigatedAreaHectares": 65 + (idx * 14),
            "beneficiaryFarmersCount": 48 + (idx * 9),
            "canalCondition": ccond[idx % len(ccond)],
            "assetCondition": short_cond,
            "lastMaintenanceYear": fy[:4],
            "maintenanceFundAvailable": idx % 2 == 0,
        }
    if module_key == 27:
        return {
            "extensionLocation": f"{w_name} - {ward_info['toles'][idx % 4]}",
            "cableLengthKm": round(2.5 + (idx * 0.6), 1),
            "transformersCount": 1 + (idx % 3),
            "polesCount": 35 + (idx * 6),
            "beneficiaryHouseholds": 90 + (idx * 16),
            "assetCondition": short_cond,
            "lastMaintenanceYear": fy[:4],
            "maintenanceFundAvailable": True,
        }
    if module_key == 28:
        return {
            "lakeName": asset_name,
            "areaSqMeters": 1850 + (idx * 300),
            "conservationWorksDone": "पर्खाल निर्माण, सफाइ, मुहान संरक्षण तथा वृक्षारोपण",
            "biodiversityStatus": "जलपन्छी, भ्यागुता तथा स्थानीय जलीय वनस्पति संरक्षित",
            "tourismActivities": "ताराखसे मेला, बोटिङ तथा इको–पर्यटन अवलोकन",
            "dronePhotographed": idx % 2 == 0,
        }
    if module_key == 29:
        wtypes = ["natural", "natural", "artificial"]
        return {
            "waterfallName": asset_name,
            "waterfallType": wtypes[idx % len(wtypes)],
            "heightMeters": 22 + (idx * 4),
            "hasSafeTrailAndRailing": idx % 3 != 2,
            "annualVisitorsCount": 1500 + (idx * 280),
        }
    if module_key == 30:
        return {
            "gardenName": asset_name,
            "areaHectares": round(4.5 + (idx * 1.2), 1),
            "farmerMembersCount": 24 + (idx * 4),
            "annualProductionKg": 950 + (idx * 140),
            "hasProcessingCenter": idx % 3 == 0,
            "jobsCreatedCount": 14 + (idx * 3),
            "isOrganicCertified": idx % 2 == 0,
        }
    if module_key == 31:
        return {
            "houseName": asset_name,
            "operationalStatus": "regular" if idx % 4 != 3 else "seasonal",
            "localProductsList": "जुनार/सुन्तलाको जुस, रातो आलु चिप्स, बाँस तथा अल्लो हस्तकला, कोदोको परिकार",
            "womenGroupsCount": 4 + (idx % 6),
            "annualTurnoverNpr": 680000 + (idx * 85000),
        }
    if module_key == 32:
        return {
            "farmName": asset_name,
            "pondsCount": 3 + (idx % 6),
            "species": "तामाकोशी लोकल असला तथा रेन्बो ट्राउट",
            "annualProductionKg": 1100 + (idx * 175),
            "annualIncomeNpr": 750000 + (idx * 95000),
            "productionGrowthPercent": round(16.0 + (idx % 14), 1),
        }
    # module_key == 33
    btypes = ["palika_central", "ward_office", "service_center"]
    return {
        "buildingName": asset_name,
        "buildingType": btypes[0] if idx == 0 else btypes[1 + (idx % 2)],
        "floorAreaSqFt": 2400 + (idx * 350),
        "storeysCount": 3 if idx == 0 else 2,
        "meetingHallCapacity": 140 if idx == 0 else (45 + (idx % 30)),
        "serviceRoomsCount": 14 if idx == 0 else (5 + (idx % 4)),
        "hasInternet": True,
        "hasCctv": True,
        "hasSolarBackup": idx % 3 != 2,
        "isDisabilityFriendly": True,
        "parkingVehiclesCapacity": 12 + (idx % 15),
        "assetCondition": short_cond,
        "constructionYear": fy[:4],
        "lastMaintenanceYear": "२०८१",
        "estimatedRemainingLifeYears": 30 + (idx % 15),
    }


def seed_ramechhap_progress_reports():
    db = SessionLocal()
    try:
        # Check existing records STRICTLY for tenant_id = 'ramechhap'
        existing = db.query(ProgressIndicatorRecord).filter(
            ProgressIndicatorRecord.tenant_id == TENANT_ID
        ).all()
        existing_by_uid = {r.asset_unique_id: r for r in existing}

        inserted = 0
        updated = 0
        now = datetime.utcnow()

        for m_key in range(1, 34):
            m_title, base_label, base_cost = MODULE_SPECS[m_key]
            specific_list = SPECIFIC_ASSET_NAMES.get(m_key)

            for i in range(RECORDS_PER_MODULE):
                ward_info = WARDS[(m_key + i) % len(WARDS)]
                w_no = ward_info["ward"]
                w_name = ward_info["name"]
                tole = ward_info["toles"][i % len(ward_info["toles"])]
                fy = FISCAL_YEARS[(i + m_key) % len(FISCAL_YEARS)]
                cond = CONDITIONS[(i + m_key) % len(CONDITIONS)]
                uid_code = f"RM-M{m_key:02d}-{(i + 1):02d}"

                if specific_list:
                    base_title = specific_list[i % len(specific_list)]
                    asset_name = base_title if i < len(specific_list) else f"{base_title} (विस्तार चरण {i - len(specific_list) + 2})"
                else:
                    asset_name = f"{w_name} {base_label} — {tole} (#{i + 1})"

                cost = float(base_cost + ((i % 7) * (base_cost * 0.12)))
                progress = 100 if cond in ("excellent", "good") else (82 if cond == "fair" else 68)
                exp = round(cost * (progress / 100.0) * 0.96, 2)
                hh = 45 + ((w_no * 18) + (i * 11))
                pop = int(hh * 3.77)

                lat = round(ward_info["lat"] + ((i - 10) * 0.0011), 6)
                lng = round(ward_info["lng"] + (((i % 5) - 2) * 0.0014), 6)

                thematic_data = build_thematic_data(m_key, ward_info, i, fy, cond, asset_name)

                rec = existing_by_uid.get(uid_code)
                if not rec:
                    rec = ProgressIndicatorRecord(
                        id=uuid.uuid4(),
                        tenant_id=TENANT_ID,
                        asset_unique_id=uid_code,
                        created_at=now - timedelta(minutes=(m_key * 30 + i)),
                    )
                    inserted += 1
                else:
                    updated += 1

                rec.tenant_id = TENANT_ID
                rec.plan_code = f"RM-W{w_no}-PLN-{m_key:02d}-{i + 1:02d}"
                rec.fiscal_year = fy
                rec.period_type = "10_year" if i % 5 == 0 else ("5_year" if i % 3 == 0 else "1_year")
                rec.module_key = m_key
                rec.module_title_nepali = m_title
                rec.asset_name = asset_name
                rec.ward_number = w_no
                rec.tole_basti = tole
                rec.lat = lat
                rec.lng = lng
                rec.gps_accuracy = 1.4
                rec.elevation_meters = ward_info["elev"]
                rec.geom_type = "line" if m_key in (7, 8, 9, 26, 27) else "point"
                rec.start_date = f"{fy[:4]}/०२/१०"
                rec.completion_date = f"{fy[:4]}/११/२५"
                rec.contractor_or_committee = f"{w_name} उपभोक्ता समिति" if i % 3 != 0 else "निर्माण सेवा / नगर साझेदारी"
                rec.construction_cost = cost
                rec.expenditure_amount = exp
                rec.physical_progress_percent = progress
                rec.beneficiary_households = hh
                rec.beneficiary_population = pop
                rec.condition = cond
                rec.last_maintenance_date = f"{fy[:4]}/१२/०५"
                rec.responsible_agency = f"रामेछाप नगर कार्यपालिकाको कार्यालय / वडा नं. {w_no}"
                rec.before_photo_url = BEFORE_PHOTOS[i % len(BEFORE_PHOTOS)]
                rec.after_photo_url = AFTER_PHOTOS[i % len(AFTER_PHOTOS)]
                rec.qr_code_token = f"RM-QR-{m_key:02d}-{i + 1:02d}"
                rec.digital_signature = "प्रमुख प्रशासकीय अधिकृत / योजना शाखा (रामेछाप नगरपालिका)"
                rec.thematic_data = thematic_data
                rec.is_verified = True

                db.add(rec)

        db.commit()
        total_rm = db.query(ProgressIndicatorRecord).filter(
            ProgressIndicatorRecord.tenant_id == TENANT_ID
        ).count()
        total_other = db.query(ProgressIndicatorRecord).filter(
            ProgressIndicatorRecord.tenant_id != TENANT_ID
        ).count()
        print(f"[SUCCESS] Ramechhap 33x20 Seed Complete! Inserted={inserted}, Updated={updated}")
        print(f"[VERIFY] Ramechhap total records: {total_rm} | Other tenants records: {total_other}")
    except Exception as e:
        db.rollback()
        print("[ERROR]", e)
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_ramechhap_progress_reports()
