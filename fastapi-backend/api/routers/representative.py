from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Header
from sqlalchemy.orm import Session
from typing import List, Optional
from core.database import get_db
from core.tenant import TenantContext, get_tenant_context
from core.permissions import is_central_admin, require_tenant_roles
from models.user import User, UserRole
from models.representative import Representative
from schemas.representative import RepresentativeSchema, RepresentativeCreate, RepresentativeUpdate
import logging, uuid, os, shutil

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/v1/representatives",
    tags=["Representatives"]
)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads", "representatives")
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.get("", response_model=List[RepresentativeSchema])
def get_representatives(
    ward_no: Optional[int] = Query(None, description="Filter by ward number"),
    is_current: Optional[bool] = Query(None, description="Filter by current term status"),
    tenant_id: Optional[str] = Query(None),
    x_tenant_id: Optional[str] = Header(None, alias="X-Tenant-Id"),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    try:
        from api.routers.branch import ensure_initial_branches_seeded
        ensure_initial_branches_seeded(db, ctx.effective_tenant_id)
    except Exception as exc:
        logger.warning("Failed to seed initial branches for tenant %s: %s", ctx.effective_tenant_id, exc)

    query = ctx.filter_query(db.query(Representative), Representative)

    if ward_no is not None:
        query = query.filter(Representative.ward_no == ward_no)
    if is_current is not None:
        query = query.filter(Representative.is_current == is_current)
    from sqlalchemy import nulls_first
    return query.order_by(nulls_first(Representative.ward_no.asc()), Representative.designation.asc(), Representative.name.asc()).all()

def _find_representative_for_ctx(db: Session, ctx: TenantContext, id: str) -> Optional[Representative]:
    rep = ctx.filter_query(db.query(Representative), Representative).filter(Representative.id == id).first()
    if rep:
        return rep
    if ctx.is_all:
        return db.query(Representative).filter(Representative.id == id).first()
    return None

@router.get("/{id}", response_model=RepresentativeSchema)
def get_representative(
    id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    rep = _find_representative_for_ctx(db, ctx, id)
    if not rep:
        raise HTTPException(status_code=404, detail="Representative not found")
    return rep

_REP_WRITE_ROLES = (
    UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.IT_ADMIN,
    UserRole.CAO, UserRole.PLANNING_OFFICER, UserRole.WARD_USER, UserRole.DATA_ENTRY,
)


@router.post("", response_model=RepresentativeSchema)
def create_representative(
    data: RepresentativeCreate,
    current_user: User = Depends(require_tenant_roles(*_REP_WRITE_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    dump = data.model_dump(exclude_unset=True)
    if not is_central_admin(current_user) or not dump.get("tenant_id"):
        dump["tenant_id"] = ctx.write_tenant_id
    db_rep = Representative(
        id=str(uuid.uuid4()),
        **dump
    )
    db.add(db_rep)
    if db_rep.ward_no and "वडा अध्यक्ष" in (db_rep.designation or ""):
        try:
            from models.ward import Ward
            ward = ctx.filter_query(db.query(Ward), Ward).filter(Ward.ward_number == db_rep.ward_no).first()
            if ward:
                ward.ward_chair_name = db_rep.name
                ward.chairperson = db_rep.name
                if db_rep.phone is not None:
                    ward.phone = db_rep.phone
        except Exception as exc:
            logger.warning("Failed to sync new ward chair %s to Ward table: %s", db_rep.id, exc)
        try:
            from models.branch import Branch
            for br in ctx.filter_query(db.query(Branch), Branch).filter(Branch.type == 'ward', Branch.ward_number == db_rep.ward_no).all():
                br.head_employee_id = db_rep.id
                br.head_employee_name = f"{db_rep.name} (वडा अध्यक्ष)"
                if db_rep.phone is not None:
                    br.contact_phone = db_rep.phone
                if db_rep.email is not None:
                    br.email = db_rep.email
        except Exception as exc:
            logger.warning("Failed to sync new ward chair %s to Branch table: %s", db_rep.id, exc)
    db.commit()
    db.refresh(db_rep)
    return db_rep

@router.put("/{id}", response_model=RepresentativeSchema)
def update_representative(
    id: str,
    data: RepresentativeUpdate,
    current_user: User = Depends(require_tenant_roles(*_REP_WRITE_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    rep = _find_representative_for_ctx(db, ctx, id)
    if not rep:
        raise HTTPException(status_code=404, detail="Representative not found")

    update_data = data.model_dump(exclude_unset=True)
    if not is_central_admin(current_user):
        update_data.pop("tenant_id", None)
    for key, value in update_data.items():
        setattr(rep, key, value)

    # Sync to Ward table if representative is assigned to a ward
    if rep.ward_no and "वडा अध्यक्ष" in (rep.designation or ""):
        try:
            from models.ward import Ward
            ward = ctx.filter_query(db.query(Ward), Ward).filter(Ward.ward_number == rep.ward_no).first()
            if ward:
                ward.ward_chair_name = rep.name
                ward.chairperson = rep.name
                if rep.phone is not None:
                    ward.phone = rep.phone
        except Exception as exc:
            logger.warning("Failed to sync updated ward chair %s to Ward table: %s", rep.id, exc)

    # Sync to Branch table (Ward office linked via head_employee_id or ward_number)
    try:
        from models.branch import Branch
        linked_branches = ctx.filter_query(db.query(Branch), Branch).filter(Branch.head_employee_id == rep.id).all()
        if not linked_branches and rep.ward_no and "वडा अध्यक्ष" in (rep.designation or ""):
            linked_branches = ctx.filter_query(db.query(Branch).filter(Branch.type == 'ward', Branch.ward_number == rep.ward_no), Branch).all()
        for br in linked_branches:
            br.head_employee_id = rep.id
            br.head_employee_name = f"{rep.name} ({rep.designation})" if rep.designation and rep.designation not in (rep.name or "") else rep.name
            if rep.phone is not None:
                br.contact_phone = rep.phone
            if rep.email is not None:
                br.email = rep.email
    except Exception as exc:
        logger.warning("Failed to sync updated representative %s to Branch table: %s", rep.id, exc)

    db.commit()
    db.refresh(rep)
    return rep

@router.delete("/{id}")
def delete_representative(
    id: str,
    current_user: User = Depends(require_tenant_roles(*_REP_WRITE_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    rep = _find_representative_for_ctx(db, ctx, id)
    if not rep:
        raise HTTPException(status_code=404, detail="Representative not found")

    # Clear reference from tenant branches cleanly before deleting
    try:
        from models.branch import Branch
        for br in ctx.filter_query(db.query(Branch).filter(Branch.head_employee_id == id), Branch).all():
            br.head_employee_id = None
    except Exception as exc:
        logger.warning("Failed to unlink branches for deleted representative %s: %s", id, exc)

    db.delete(rep)
    db.commit()
    return {"success": True, "message": "Representative deleted successfully"}

@router.post("/{id}/upload-photo")
def upload_representative_photo(
    id: str,
    file: UploadFile = File(...),
    current_user: User = Depends(require_tenant_roles(*_REP_WRITE_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    rep = _find_representative_for_ctx(db, ctx, id)
    if not rep:
        raise HTTPException(status_code=404, detail="Representative not found")

    allowed = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif"}
    if file.content_type not in allowed:
        raise HTTPException(status_code=400, detail="Only JPEG, PNG, WebP or GIF images allowed")

    raw_ext = os.path.splitext(os.path.basename(file.filename or ""))[1].lower()
    ext = raw_ext if raw_ext in (".jpg", ".jpeg", ".png", ".webp", ".gif") else allowed[file.content_type]
    safe_id = "".join(c for c in str(rep.id) if c.isalnum() or c in ("-", "_"))
    filename = f"{safe_id}{ext}"
    filepath = os.path.join(UPLOAD_DIR, filename)

    with open(filepath, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    photo_url = f"/uploads/representatives/{filename}"
    rep.photo_url = photo_url
    db.commit()
    db.refresh(rep)
    return {"photoUrl": photo_url}


@router.post("/sync-from-website")
@router.post("/sync-elected")
def sync_elected_from_website(
    website_url: Optional[str] = Query(None, description="Optional override URL for <palika>mun.gov.np/electedmember"),
    current_user: User = Depends(require_tenant_roles(*_REP_WRITE_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """
    Active Palika को आधिकारिक <palika>mun.gov.np/electedmember बाट निर्वाचित जनप्रतिनिधिहरू सिङ्क गर्ने।
    कहिल्यै अर्को पालिका वा डमी नाम इन्जेक्ट गर्दैन।
    """
    import ssl, urllib.request, urllib.parse, socket, ipaddress, re
    from models.municipality import MunicipalityProfile
    from models.setting import SystemSetting
    from models.ward import Ward
    from core.nepal_master import official_domain_for

    eff_tid = ctx.write_tenant_id
    prof = ctx.filter_query(db.query(MunicipalityProfile), MunicipalityProfile).first()
    setting_web = ctx.filter_query(db.query(SystemSetting).filter(SystemSetting.key == "website"), SystemSetting).first()

    raw_base = (website_url or "").strip()
    if not raw_base and prof and isinstance(prof.leadership, dict):
        raw_base = str(prof.leadership.get("website") or "").strip()
    if not raw_base and setting_web and setting_web.value:
        raw_base = str(setting_web.value).strip()
    if not raw_base:
        raw_base = f"https://www.{official_domain_for(eff_tid)}"

    raw_base = raw_base.rstrip("/")
    if not raw_base.startswith("http"):
        raw_base = "https://" + raw_base

    # SSRF protection: only allow public official *.gov.np (or configured palika domain)
    parsed_url = urllib.parse.urlparse(raw_base)
    host = (parsed_url.hostname or "").strip().lower()
    allowed_domain = official_domain_for(eff_tid).lower().lstrip("www.")
    if parsed_url.scheme not in ("http", "https") or not host or not (
        host.endswith(".gov.np") or host == allowed_domain or host.endswith("." + allowed_domain)
    ):
        raise HTTPException(
            status_code=400,
            detail="आधिकारिक स्थानीय तहको *.gov.np वेबसाइट URL मात्र अनुमति छ।"
        )
    try:
        resolved_ips = {socket.getaddrinfo(host, None)[i][4][0] for i in range(len(socket.getaddrinfo(host, None)))}
        for ip_str in resolved_ips:
            ip_obj = ipaddress.ip_address(ip_str)
            if ip_obj.is_private or ip_obj.is_loopback or ip_obj.is_link_local or ip_obj.is_reserved or ip_obj.is_multicast:
                raise HTTPException(status_code=400, detail="अमान्य/आन्तरिक IP ठेगाना अस्वीकार गरियो।")
    except HTTPException:
        raise
    except socket.gaierror:
        raise HTTPException(status_code=400, detail=f"वेबसाइट डोमेन ({host}) पत्ता लागेन।")

    candidate_urls = (
        [raw_base]
        if any(seg in raw_base.lower() for seg in ("electedmember", "elected-officials", "representative"))
        else [
            f"{raw_base}/electedmember",
            f"{raw_base}/ne/electedmember",
            f"{raw_base}/elected-officials",
            f"{raw_base}/representative",
        ]
    )

    ssl_ctx = ssl.create_default_context()

    def _strip_tags(val: str) -> str:
        return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", val or "")).strip()

    def _to_int_ward(text_val: str) -> Optional[int]:
        trans = str.maketrans("०१२३४५६७८९", "0123456789")
        m = re.search(r"(\d{1,2})", (text_val or "").translate(trans))
        return int(m.group(1)) if m else None

    parsed_rows = []
    source_used = ""
    last_err = ""
    for url in candidate_urls:
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, context=ssl_ctx, timeout=12) as resp:
                html = resp.read().decode("utf-8", errors="ignore")
            rows = re.findall(r'<tr[^>]*>(.*?)</tr>', html, re.DOTALL | re.IGNORECASE)
            extracted = []
            for r in rows:
                if "<th" in r.lower() and "<td" not in r.lower():
                    continue
                nm = re.search(r'views-field-title[^>]*>(.*?)</td>', r, re.DOTALL | re.IGNORECASE)
                dm = re.search(r'views-field-field-designation[^>]*>(.*?)</td>', r, re.DOTALL | re.IGNORECASE)
                wm = re.search(r'views-field-field-ward[^>]*>(.*?)</td>', r, re.DOTALL | re.IGNORECASE)
                pm = re.search(r'views-field-field-phone[^>]*>(.*?)</td>', r, re.DOTALL | re.IGNORECASE)
                em = re.search(r'views-field-field-email[^>]*>(.*?)</td>', r, re.DOTALL | re.IGNORECASE)

                if nm:
                    name = _strip_tags(nm.group(1))
                    desig = _strip_tags(dm.group(1)) if dm else "जनप्रतिनिधि"
                    ward_no = _to_int_ward(_strip_tags(wm.group(1))) if wm else _to_int_ward(desig)
                    phone = _strip_tags(pm.group(1)) if pm else None
                    email = _strip_tags(em.group(1)) if (em and "@" in em.group(1)) else None
                else:
                    tds = [_strip_tags(x) for x in re.findall(r'<td[^>]*>(.*?)</td>', r, re.DOTALL | re.IGNORECASE)]
                    tds = [c for c in tds if c]
                    if len(tds) < 2:
                        continue
                    name = tds[0]
                    desig = tds[1]
                    ward_no = _to_int_ward(desig) or (next((_to_int_ward(c) for c in tds[2:] if _to_int_ward(c)), None))
                    phone = next((c for c in tds if re.search(r'\d{7,}', c.translate(str.maketrans("०१२३४५६७८९", "0123456789")))), None)
                    email = next((c for c in tds if "@" in c), None)

                if name and len(name) >= 2 and not name.isdigit():
                    extracted.append({
                        "name": name,
                        "designation": desig or "जनप्रतिनिधि",
                        "ward_no": ward_no,
                        "phone": phone,
                        "email": email,
                    })
            if extracted:
                parsed_rows = extracted
                source_used = url
                break
        except Exception as e:
            last_err = str(e)
            continue

    if not parsed_rows:
        return {
            "success": False,
            "syncedCount": 0,
            "sourceUrl": candidate_urls[0],
            "message": f"आधिकारिक वेबसाइट ({candidate_urls[0]}) बाट जनप्रतिनिधि तालिका प्राप्त हुन सकेन। कृपया म्यानुअल रूपमा प्रविष्ट गर्नुहोस्। ({last_err or 'no rows found'})",
        }

    created_cnt = 0
    updated_cnt = 0
    for item in parsed_rows:
        existing = ctx.filter_query(
            db.query(Representative).filter(Representative.name == item["name"]),
            Representative,
        ).first()
        if existing:
            existing.designation = item["designation"] or existing.designation
            if item["ward_no"] is not None:
                existing.ward_no = item["ward_no"]
            if item["phone"]:
                existing.phone = item["phone"]
            if item["email"]:
                existing.email = item["email"]
            existing.is_current = True
            updated_cnt += 1
        else:
            db.add(Representative(
                id=str(uuid.uuid4()),
                tenant_id=eff_tid,
                name=item["name"],
                designation=item["designation"],
                ward_no=item["ward_no"],
                phone=item["phone"],
                email=item["email"],
                is_current=True,
            ))
            created_cnt += 1

        if item["ward_no"]:
            ward = ctx.filter_query(
                db.query(Ward).filter(Ward.ward_number == item["ward_no"]),
                Ward,
            ).first()
            if ward and ("अध्यक्ष" in (item["designation"] or "") or not ward.chairperson):
                ward.chairperson = item["name"]
                ward.ward_chair_name = item["name"]
                if item["phone"]:
                    ward.phone = item["phone"]

    db.commit()
    return {
        "success": True,
        "syncedCount": created_cnt + updated_cnt,
        "created": created_cnt,
        "updated": updated_cnt,
        "sourceUrl": source_used,
        "message": f"वेबसाइट ({source_used}) बाट {created_cnt} नयाँ र {updated_cnt} अद्यावधिक गरी जम्मा {created_cnt + updated_cnt} जनप्रतिनिधि सिङ्क गरियो।",
    }
