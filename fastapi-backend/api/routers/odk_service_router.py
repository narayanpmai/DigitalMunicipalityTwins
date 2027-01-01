"""
ODK / KoboCollect OpenRosa 1.0 Survey Gateway & Service Router
- Supports KoboCollect / ODK Collect Android apps over HTTPS + HTTP Basic Auth / Bearer JWT
- Serves OpenRosa /formList, XForm XML download, HEAD/POST /submission, local pyxform XLSForm upload
- Maps nested Kobo XML & JSON submissions cleanly into Household Registry with Odd/Even Matrix Codes
"""
import logging
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Request, Response, Body

logger = logging.getLogger(__name__)
from fastapi.responses import PlainTextResponse
from sqlalchemy.orm import Session
from typing import Optional, Any, Dict, List, Tuple
from pydantic import BaseModel
from core.database import get_db
from core.security import verify_password, decode_access_token
from core.permissions import require_staff_access, require_tenant_roles
from core.tenant import TenantContext, get_tenant_context
from models.user import User, UserRole
from models.demographics import Household
from api.routers.auth import get_current_user
from utils.household_sync import (
    next_available_matrix_code,
    recompute_household_rollups,
    normalize_member,
    encode_plus_code,
)
import base64
import hashlib
import io
import os
import re
import uuid

odk_router = APIRouter(
    prefix="/api/v1/odk",
    tags=["ODK Survey Gateway (OpenRosa XForm सर्भे)"],
)

UPLOADS_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
    "uploads",
)
DEFAULT_PANCHPOKHARI_TENANT_ID = "f07c2bcc-81ad-4e27-aeff-1a65f04e9f06"
ADMIN_SURVEY_ROLES = (UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.IT_ADMIN, UserRole.CAO)


def _openrosa_headers(extra: Optional[Dict[str, str]] = None) -> Dict[str, str]:
    headers = {
        "X-OpenRosa-Version": "1.0",
        "X-OpenRosa-Accept-Content-Length": "10485760",
    }
    if extra:
        headers.update(extra)
    return headers


def _get_public_base_url(request: Request) -> str:
    proto = (request.headers.get("x-forwarded-proto") or request.url.scheme or "https").split(",")[0].strip()
    host = (
        request.headers.get("x-forwarded-host")
        or request.headers.get("x-original-host")
        or request.headers.get("host")
        or request.url.netloc
    ).split(",")[0].strip()
    if host.startswith("127.0.0.1"):
        return os.getenv("PUBLIC_BASE_URL", "https://digitaltwin.smartptrm.com").rstrip("/")
    if "smartptrm.com" in host and proto != "https":
        proto = "https"
    return f"{proto}://{host}"


def _read_survey_xml_and_meta() -> Tuple[str, str, str, str]:
    """Reads uploads/survey.xml and extracts (xml_text, form_id, title, md5_hash)."""
    survey_path = os.path.join(UPLOADS_DIR, "survey.xml")
    if not os.path.exists(survey_path):
        raise HTTPException(status_code=404, detail="survey.xml not found. Upload XLSForm first.")

    with open(survey_path, "r", encoding="utf-8") as f:
        xml_text = f.read()

    md5_hash = hashlib.md5(xml_text.encode("utf-8")).hexdigest()
    m_title = re.search(r"<h:title>(.*?)</h:title>", xml_text, re.DOTALL)
    title = (m_title.group(1).strip() if m_title else "Digital Twins Household Survey") or "Digital Twins Household Survey"

    # Extract instance id attribute: <something id="form_id">
    m_inst = re.search(r"<instance>\s*<([A-Za-z0-9_:-]+)[^>]*\bid=[\"']([^\"']+)[\"']", xml_text)
    form_id = m_inst.group(2).strip() if m_inst else "survey2"

    return xml_text, form_id, title, md5_hash


def _authenticate_odk_user(request: Request, db: Session) -> User:
    """Supports HTTP Basic Auth (used by KoboCollect Android) and Bearer JWT."""
    auth_header = request.headers.get("Authorization") or request.headers.get("authorization") or ""
    if auth_header.lower().startswith("bearer "):
        token = auth_header[7:].strip()
        payload = decode_access_token(token)
        if payload and payload.get("sub"):
            user = db.query(User).filter(User.id == str(payload["sub"]), User.deleted_at == None, User.is_active == True).first()
            if user:
                return user

    if auth_header.lower().startswith("basic "):
        try:
            decoded = base64.b64decode(auth_header[6:].strip()).decode("utf-8")
            username, password = decoded.split(":", 1)
            user = (
                db.query(User)
                .filter(User.email.ilike(username.strip()), User.deleted_at == None, User.is_active == True)
                .first()
            )
            if user and user.password and verify_password(password, user.password):
                return user
        except Exception as exc:
            logger.warning("Failed to parse HTTP Basic credentials for ODK gateway: %s", exc)

    raise HTTPException(
        status_code=401,
        detail="KoboCollect प्रमाणीकरण आवश्यक छ। कृपया आफ्नो इमेल र पासवर्ड प्रयोग गर्नुहोस्।",
        headers=_openrosa_headers({"WWW-Authenticate": 'Basic realm="Digital Twins KoboCollect"'}),
    )


def _resolve_user_tenant(user: Optional[User], header_tenant: Optional[str] = None) -> str:
    # Only central admins may override target tenant via X-Tenant-Id
    from core.permissions import is_central_admin
    if user and is_central_admin(user) and header_tenant and header_tenant not in ("all", "*", "digitaltwin", "default"):
        return header_tenant
    if user and user.tenant_id and user.tenant_id not in ("all", "*"):
        return str(user.tenant_id)
    if header_tenant and header_tenant not in ("all", "*", "digitaltwin", "default", "panchpokhari"):
        return header_tenant
    return DEFAULT_PANCHPOKHARI_TENANT_ID


def _flatten_kobo_dict(node: Any, out: Dict[str, Any], repeat_rows: List[Dict[str, Any]]) -> None:
    """Recursively extracts leaf scalar values and repeat member arrays from nested Kobo XML/JSON."""
    if isinstance(node, dict):
        for k, v in node.items():
            if k.startswith("@") or k.startswith("#"):
                continue
            if k in ("family_members_details", "familyMembers") and v is not None:
                if isinstance(v, list):
                    for item in v:
                        if isinstance(item, dict):
                            repeat_rows.append(item)
                elif isinstance(v, dict):
                    repeat_rows.append(v)
                continue
            if isinstance(v, (dict, list)):
                _flatten_kobo_dict(v, out, repeat_rows)
            elif v is not None and str(v).strip() != "":
                if k not in out:
                    out[k] = v
    elif isinstance(node, list):
        for item in node:
            _flatten_kobo_dict(item, out, repeat_rows)


def _ingest_kobo_household(
    raw_payload: Dict[str, Any],
    db: Session,
    tenant_id: str,
    scoped_ward: Optional[int],
    enumerator_email: Optional[str],
    default_status: str = "pending",
    source_tag: str = "KoboCollect",
) -> Household:
    flat: Dict[str, Any] = {}
    repeat_members: List[Dict[str, Any]] = []
    _flatten_kobo_dict(raw_payload, flat, repeat_members)

    # Household Head / Name
    hh_name = str(
        flat.get("Household_owner")
        or flat.get("Household_owner_001")
        or flat.get("Household_owner_002")
        or flat.get("responder_person")
        or flat.get("hh_name")
        or flat.get("householdName")
        or flat.get("head_name")
        or flat.get("name")
        or "नयाँ घरधुरी सर्भे"
    ).strip()

    # Ward Number (enforce ward isolation if enumerator is a ward_user)
    if scoped_ward:
        ward_num = int(scoped_ward)
    else:
        ward_raw = flat.get("ward_number") or flat.get("Ward_No") or flat.get("wardNumber") or flat.get("ward_no") or 1
        m_w = re.search(r"(\d+)", str(ward_raw))
        ward_num = max(1, min(35, int(m_w.group(1)))) if m_w else 1

    phone = str(
        flat.get("Contact_no_of_the_responder")
        or flat.get("contact")
        or flat.get("contactPhone")
        or flat.get("phone")
        or ""
    ).strip()

    sex_raw = str(flat.get("Sex_of_the_responder") or flat.get("hh_Sex") or flat.get("gender") or "").strip().lower()
    gender = "male" if sex_raw in ("male", "पुरुष", "m") else "female"

    # GPS parsing ("lat lon alt accuracy" or "lat, lon")
    lat: Optional[float] = None
    lon: Optional[float] = None
    gps_raw = flat.get("GPS_location") or flat.get("GPS") or flat.get("gps") or flat.get("coordinates")
    if gps_raw:
        parts = str(gps_raw).replace(",", " ").split()
        if len(parts) >= 2:
            try:
                lat = float(parts[0])
                lon = float(parts[1])
            except (ValueError, TypeError):
                lat, lon = None, None

    # Risk evaluation
    river_raw = str(flat.get("is_riverbank") or flat.get("is_riverbank_house") or "").strip().lower()
    is_river = river_raw in ("yes", "true", "1", "हो", "छ")

    # Normalize repeat members if collected
    normalized_members = []
    for idx, mem in enumerate(repeat_members):
        m_name = mem.get("Family_Member_Na") or mem.get("name") or f"सदस्य {idx + 1}"
        m_age = mem.get("age_002") or mem.get("age") or 25
        m_sex = mem.get("hh_Sex") or mem.get("gender") or "male"
        normalized_members.append(
            normalize_member(
                {
                    "name": m_name,
                    "age": m_age,
                    "gender": m_sex,
                    "education": mem.get("Edu_level") or mem.get("education"),
                    "occupation": mem.get("Main_Occup") or mem.get("occupation"),
                    "hasDisability": str(mem.get("Any_disabil") or "").lower() in ("yes", "1", "छ", "हो"),
                    "receivesSocialSecurity": str(mem.get("Benefitted_by_the_Social_Security_Plan_") or "").lower() in ("yes", "1", "छ", "हो"),
                    "chronicDisease": mem.get("Any_chronic_illness_kidney_problem_etc"),
                },
                idx,
            )
        )

    # Generate valid Government Matrix Number (even infill mode for new survey additions)
    code_info = next_available_matrix_code(db, tenant_id, ward_num, mode="even")
    entered_legacy = str(
        flat.get("Enter_your_Household_No_")
        or flat.get("unique_identity")
        or flat.get("Your_household_uniqu_cal_unique_identity")
        or ""
    ).strip() or None

    meta = dict(flat)
    meta["submittedVia"] = source_tag
    if enumerator_email:
        meta["enumeratorEmail"] = enumerator_email
    if lat is not None and lon is not None:
        plus_code = encode_plus_code(lat, lon)
        if plus_code:
            meta["googlePlusCode"] = plus_code

    new_hh = Household(
        id=str(uuid.uuid4()),
        tenant_id=tenant_id,
        matrix_house_no=code_info["matrixHouseNo"],
        sequence=code_info["sequence"],
        legacy_house_no=entered_legacy,
        household_name=hh_name,
        ward_number=ward_num,
        contact_phone=phone or None,
        head_gender=gender,
        tole=str(flat.get("name_toll") or flat.get("toll_cal") or flat.get("tole") or flat.get("tole_name") or "").strip() or None,
        ethnicity=str(flat.get("ethnicity_of_family") or flat.get("caste") or flat.get("ethnicity") or "").strip() or None,
        toilet_type=str(flat.get("toilet") or flat.get("toilet_type") or "").strip() or None,
        cooking_fuel=str(flat.get("cooking_sources") or flat.get("cooking_fuel") or flat.get("fuel") or "").strip() or None,
        drinking_water_source=str(flat.get("source_of_drinking_water") or flat.get("water_source") or flat.get("drinking_water_source") or "धाराको पानी").strip(),
        family_members=normalized_members,
        gps_lat=lat,
        gps_lon=lon,
        is_riverbank_house=is_river,
        is_at_risk=is_river,
        risk_level="high" if is_river else "low",
        qr_token=uuid.uuid4().hex[:16],
        submitted_by_public=False,
        verification_status=default_status,
        meta_data=meta,
    )
    recompute_household_rollups(new_hh, force_size_from_members=bool(normalized_members))
    db.add(new_hh)
    db.commit()
    db.refresh(new_hh)
    return new_hh


@odk_router.get("/formList", response_class=PlainTextResponse)
def get_form_list(request: Request):
    """OpenRosa 1.0 compatible XForm manifest / formList for KoboCollect."""
    _, form_id, title, md5_hash = _read_survey_xml_and_meta()
    host = _get_public_base_url(request)
    safe_title = title.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    xml = f"""<?xml version='1.0' encoding='UTF-8' ?>
<xforms xmlns="http://openrosa.org/xforms/xformsList">
  <xform>
    <formID>{form_id}</formID>
    <name>{safe_title}</name>
    <version>2083.1</version>
    <hash>md5:{md5_hash}</hash>
    <downloadUrl>{host}/api/v1/odk/forms/{form_id}</downloadUrl>
  </xform>
</xforms>"""
    return PlainTextResponse(content=xml, media_type="text/xml", headers=_openrosa_headers())


@odk_router.get("/forms/{form_id}", response_class=PlainTextResponse)
@odk_router.get("/survey.xml", response_class=PlainTextResponse)
def get_form_survey(form_id: Optional[str] = None):
    """Downloads active XForm XML (uploads/survey.xml)."""
    xml_text, _, _, _ = _read_survey_xml_and_meta()
    return PlainTextResponse(content=xml_text, media_type="text/xml", headers=_openrosa_headers())


@odk_router.post("/survey/upload")
async def upload_survey(
    file: UploadFile = File(...),
    current_user: User = Depends(require_tenant_roles(*ADMIN_SURVEY_ROLES)),
):
    """
    Uploads an XLSForm (.xlsx/.xls) or XForm (.xml) and converts Excel to OpenRosa XForm XML locally via pyxform.
    """
    raw_name = file.filename or "survey.xlsx"
    lower_name = raw_name.lower()
    if not lower_name.endswith((".xlsx", ".xls", ".xml")):
        raise HTTPException(status_code=400, detail="केवल .xlsx, .xls (XLSForm) वा .xml (XForm) फाइल मात्र अपलोड गर्न सकिन्छ।")

    content = await file.read()
    if len(content) > 20 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="फाइल आकार २० MB भन्दा कम हुनुपर्छ।")

    os.makedirs(UPLOADS_DIR, exist_ok=True)
    survey_path = os.path.join(UPLOADS_DIR, "survey.xml")
    survey2_path = os.path.join(UPLOADS_DIR, "survey2.xml")

    if lower_name.endswith(".xml"):
        xml_text = content.decode("utf-8")
        with open(survey_path, "w", encoding="utf-8") as f:
            f.write(xml_text)
        with open(survey2_path, "w", encoding="utf-8") as f:
            f.write(xml_text)
        return {"message": "XForm XML सफलतापूर्वक अद्यावधिक भयो।", "success": True}

    # Local conversion via pyxform (works offline without external ai_service)
    try:
        from pyxform.xls2json import parse_file_to_json
        from pyxform.builder import create_survey_element_from_dict

        tmp_xls = os.path.join(UPLOADS_DIR, f"tmp_xlsform_{uuid.uuid4().hex[:8]}.xlsx")
        try:
            with open(tmp_xls, "wb") as f:
                f.write(content)
            json_survey = parse_file_to_json(tmp_xls, default_name="household_survey")
            survey_obj = create_survey_element_from_dict(json_survey)
            xml_text = survey_obj.to_xml(validate=False, warnings=None)
        finally:
            if os.path.exists(tmp_xls):
                os.remove(tmp_xls)

        with open(survey_path, "w", encoding="utf-8") as f:
            f.write(xml_text)
        with open(survey2_path, "w", encoding="utf-8") as f:
            f.write(xml_text)
        return {"message": "XLSForm सफलतापूर्वक XForm XML मा रूपान्तरण भई सर्भरमा अद्यावधिक भयो।", "success": True}
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"XLSForm रूपान्तरण त्रुटि: {str(exc)}")


@odk_router.head("/submission")
def head_odk_submission(request: Request, db: Session = Depends(get_db)):
    """OpenRosa 1.0 pre-flight HEAD check used by KoboCollect before uploading submissions."""
    _authenticate_odk_user(request, db)
    return Response(status_code=204, headers=_openrosa_headers())


@odk_router.post("/submission", response_class=PlainTextResponse)
async def handle_odk_submission(request: Request, db: Session = Depends(get_db)):
    """
    OpenRosa 1.0 KoboCollect / ODK Collect survey submission endpoint.
    Authenticates via Basic/Bearer, flattens nested XForm XML, enforces ward scope, and saves Household.
    """
    import xmltodict

    user = _authenticate_odk_user(request, db)
    form = await request.form()
    xml_file = form.get("xml_submission_file")
    if not xml_file:
        return PlainTextResponse(
            content='<OpenRosaResponse xmlns="http://openrosa.org/http/response"><message nature="submit_error">No xml_submission_file found</message></OpenRosaResponse>',
            status_code=400,
            media_type="text/xml",
            headers=_openrosa_headers(),
        )

    try:
        max_xml_bytes = 5 * 1024 * 1024
        xml_bytes = await xml_file.read(max_xml_bytes + 1)
        if len(xml_bytes) > max_xml_bytes:
            raise ValueError("Submission XML exceeds 5 MB limit")
        parsed = xmltodict.parse(xml_bytes.decode("utf-8"))
        root_key = next((k for k in parsed if not k.startswith("?") and isinstance(parsed[k], dict)), None)
        if not root_key:
            raise ValueError("Invalid XForm submission root XML")

        tenant_id = _resolve_user_tenant(user, request.headers.get("X-Tenant-Id"))
        scoped_ward = user.ward_number if (str(user.role).lower() == UserRole.WARD_USER.value and user.ward_number) else None

        hh = _ingest_kobo_household(
            raw_payload=parsed[root_key],
            db=db,
            tenant_id=tenant_id,
            scoped_ward=scoped_ward,
            enumerator_email=user.email,
            default_status="pending",
            source_tag="KoboCollect",
        )

        success_xml = f"""<?xml version='1.0' encoding='UTF-8' ?>
<OpenRosaResponse xmlns="http://openrosa.org/http/response">
  <message nature="submit_success">Saved Household {hh.matrix_house_no}</message>
</OpenRosaResponse>"""
        return PlainTextResponse(content=success_xml, status_code=201, media_type="text/xml", headers=_openrosa_headers())

    except Exception as e:
        db.rollback()
        safe_err = str(e).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")[:180]
        error_xml = f"""<?xml version='1.0' encoding='UTF-8' ?>
<OpenRosaResponse xmlns="http://openrosa.org/http/response">
  <message nature="submit_error">Submission error: {safe_err}</message>
</OpenRosaResponse>"""
        return PlainTextResponse(content=error_xml, status_code=500, media_type="text/xml", headers=_openrosa_headers())


@odk_router.post("/survey/submit-json")
async def submit_survey_json(
    request: Request,
    data: dict = Body(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    डिजिटल घरधुरी सर्भे (DynamicKoboForm) बाट आएको JSON डाटा सेभ गर्दछ।
    """
    try:
        tenant_id = _resolve_user_tenant(current_user, request.headers.get("X-Tenant-Id"))
        scoped_ward = (
            current_user.ward_number
            if (str(current_user.role).lower() == UserRole.WARD_USER.value and current_user.ward_number)
            else None
        )
        new_hh = _ingest_kobo_household(
            raw_payload=data,
            db=db,
            tenant_id=tenant_id,
            scoped_ward=scoped_ward,
            enumerator_email=current_user.email,
            default_status="approved",
            source_tag="SmartSurveyWeb",
        )
        return {
            "success": True,
            "message": "घरधुरी तथ्याङ्क सफलतापूर्वक सुरक्षित भयो।",
            "id": new_hh.id,
            "matrixHouseNo": new_hh.matrix_house_no,
            "householdName": new_hh.household_name,
            "wardNumber": new_hh.ward_number,
        }
    except Exception as e:
        db.rollback()
        return {"success": False, "message": f"डाटा सुरक्षित गर्न सकिएन: {str(e)}"}


# ─── Service Router ───────────────────────────────────────────────────────────

service_router_api = APIRouter(
    prefix="/api/v1/service-router",
    tags=["Service Router (एकीकृत नागरिक सेवा रूटर)"],
)

SERVICE_TYPE_MAP = {
    "RELATIONSHIP": "relationship_cert",
    "CITIZENSHIP": "citizenship_rec",
    "CHAR": "char_cert",
    "CHARACTER": "char_cert",
    "PROPERTY": "property",
    "BUSINESS": "business",
    "BIRTH": "birth_cert",
    "DEATH": "death_cert",
    "AGRICULTURE_DATA": "agriculture_data",
    "AGRICULTURE_FARMER": "agriculture_farmer",
    "HEALTH_FACILITY": "health_facility",
    "HEALTH_PATIENT": "health_patient",
}


class ServiceRequestBody(BaseModel):
    serviceType: str
    data: Optional[Any] = None


@service_router_api.post("/submit", dependencies=[Depends(require_staff_access)])
def submit_service_request(
    body: ServiceRequestBody,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """
    एकीकृत सेवा अनुरोध — serviceType अनुसार सही domain module मा route गर्दछ।
    """
    service_type = (body.serviceType or "").upper()
    data = body.data or {}

    mapped_type = "other"
    for key, val in SERVICE_TYPE_MAP.items():
        if key in service_type:
            mapped_type = val
            break

    if service_type in ("AGRICULTURE_DATA", "AGRICULTURE_FARMER"):
        from models.agriculture import AgricultureData
        record = AgricultureData(
            id=uuid.uuid4(),
            tenant_id=ctx.write_tenant_id,
            ward_number=int(data.get("wardNumber", 1)),
            crop_name=str(data.get("cropName") or data.get("subcategory") or data.get("category") or "General"),
            crop_type=str(data.get("cropType") or data.get("category") or "cereal"),
            area_hectares=float(data.get("areaHectares") or data.get("area") or 0.0),
            production_mt=float(data.get("productionMt") or data.get("value") or 0.0),
            fiscal_year=str(data.get("fiscalYear") or "2083/084"),
        )
        db.add(record)
        db.commit()
        return {"success": True, "message": "Agriculture data recorded", "data": {"id": str(record.id)}}

    from models.citizen_services import CitizenService
    service_record = CitizenService(
        id=uuid.uuid4(),
        tenant_id=ctx.write_tenant_id,
        application_no=str(data.get("applicationNo") or f"SRV-{uuid.uuid4().hex[:6].upper()}"),
        service_type=mapped_type,
        status="applied",
        applicant_name=data.get("applicantName") or data.get("fullName") or "सेवाग्राही",
        applicant_phone=data.get("phone") or data.get("applicantPhone") or data.get("contactPhone") or "",
        ward_number=int(data.get("wardNumber", 1)),
        purpose=data.get("purpose") or data.get("subject") or f"एकीकृत सेवा अनुरोध: {body.serviceType}",
        form_data=data,
        documents=data.get("documents", []),
        remarks=data.get("remarks") or "एकीकृत सेवा प्रणाली मार्फत आवेदन दर्ता भएको",
    )
    db.add(service_record)
    db.commit()
    db.refresh(service_record)

    return {
        "success": True,
        "message": f"Service request for {body.serviceType} processed successfully",
        "data": {
            "id": service_record.id,
            "serviceType": service_record.service_type,
            "status": service_record.status,
        },
    }
