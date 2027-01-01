from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import List, Optional, Dict, Any, Tuple
from core.database import get_db
from core.tenant import TenantContext, get_tenant_context
from api.routers.auth import get_current_user
from core.permissions import require_tenant_roles
from models.user import User, UserRole
from models.employee import Employee
from schemas.employee import EmployeeSchema, EmployeeCreate, EmployeeUpdate
import logging, uuid, os, shutil, io, csv, re
from html.parser import HTMLParser
from pydantic import BaseModel

logger = logging.getLogger(__name__)

HRMS_ADMIN_ROLES = (UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.IT_ADMIN, UserRole.CAO)

class EmployeeRoleUpdate(BaseModel):
    role: str


class EmployeePriorityUpdate(BaseModel):
    displayOrder: int

router = APIRouter(
    prefix="/api/v1/employees",
    tags=["Employees"],
    dependencies=[Depends(get_current_user)],
)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads", "employees")
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.get("", response_model=List[EmployeeSchema])
def get_employees(
    department: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db)
):
    try:
        from api.routers.branch import ensure_initial_branches_seeded
        ensure_initial_branches_seeded(db, ctx.effective_tenant_id)
    except Exception as exc:
        logger.warning("Failed to seed initial branches for tenant %s: %s", ctx.effective_tenant_id, exc)

    query = ctx.filter_query(db.query(Employee), Employee)
    if department:
        query = query.filter(Employee.department == department)
    if status:
        query = query.filter(Employee.status == status)
    return query.order_by(Employee.display_order.asc().nullslast(), Employee.employee_id.asc()).all()


class _HtmlTableParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_tr = False
        self.in_cell = False
        self.rows: List[List[str]] = []
        self.cur_row: List[str] = []
        self.cur_cell: List[str] = []

    def handle_starttag(self, tag, attrs):
        t = tag.lower()
        if t == "tr":
            self.in_tr = True
            self.cur_row = []
        elif t in ("td", "th") and self.in_tr:
            self.in_cell = True
            self.cur_cell = []
        elif t == "br" and self.in_cell:
            self.cur_cell.append(" ")

    def handle_endtag(self, tag):
        t = tag.lower()
        if t in ("td", "th") and self.in_cell:
            self.in_cell = False
            txt = re.sub(r"\s+", " ", "".join(self.cur_cell)).strip()
            self.cur_row.append(txt)
        elif t == "tr" and self.in_tr:
            self.in_tr = False
            if any(c for c in self.cur_row):
                self.rows.append(self.cur_row)

    def handle_data(self, data):
        if self.in_cell:
            self.cur_cell.append(data)


def _extract_tabular_rows(filename: str, content: bytes) -> List[List[str]]:
    lower = (filename or "").lower()
    # Check HTML / Frameset / AttendanceReport HTML disguised as .xls or .htm
    head_text = content[:4096].decode("utf-8", errors="ignore").lower()
    if lower.endswith((".htm", ".html")) or "<html" in head_text or "<table" in head_text or "<frameset" in head_text:
        text_all = None
        for enc in ("utf-8-sig", "utf-8", "utf-16", "cp1252", "latin-1"):
            try:
                text_all = content.decode(enc)
                break
            except Exception:
                continue
        if text_all is None:
            text_all = content.decode("utf-8", errors="ignore")

        if "<frameset" in text_all.lower() and "sheet001.htm" in text_all.lower() and "<tr" not in text_all.lower():
            raise HTTPException(
                status_code=400,
                detail="तपाईंले Excel Web Export को बाहिरी Frameset फाइल अपलोड गर्नुभयो। कृपया सँगैको 'AttendanceReport_files/sheet001.htm' फाइल वा मूल .xlsx/.csv फाइल छान्नुहोस्।",
            )
        parser = _HtmlTableParser()
        parser.feed(text_all)
        return parser.rows

    if lower.endswith(".csv"):
        text_csv = None
        for enc in ("utf-8-sig", "utf-8", "cp1252", "latin-1"):
            try:
                text_csv = content.decode(enc)
                break
            except Exception:
                continue
        if text_csv is None:
            text_csv = content.decode("utf-8", errors="ignore")
        reader = csv.reader(io.StringIO(text_csv))
        return [[str(c or "").strip() for c in row] for row in reader if any(str(c or "").strip() for c in row)]

    if lower.endswith((".xlsx", ".xlsm")):
        import openpyxl
        wb = openpyxl.load_workbook(io.BytesIO(content), data_only=True, read_only=True)
        ws = wb.active
        rows = []
        for row in ws.iter_rows(values_only=True):
            cleaned = [str(c).strip() if c is not None else "" for c in row]
            if any(cleaned):
                rows.append(cleaned)
        wb.close()
        return rows

    if lower.endswith(".xls"):
        # Try openpyxl first or pandas/xlrd if installed
        try:
            import openpyxl
            wb = openpyxl.load_workbook(io.BytesIO(content), data_only=True, read_only=True)
            ws = wb.active
            rows = [[str(c).strip() if c is not None else "" for c in row] for row in ws.iter_rows(values_only=True)]
            wb.close()
            return [r for r in rows if any(r)]
        except Exception:
            raise HTTPException(
                status_code=400,
                detail="पुरानो बाइनरी .xls ढाँचा पढ्न सकिएन। कृपया Excel मा 'Save As -> .xlsx (वा .csv / sheet001.htm)' गरी अपलोड गर्नुहोस्।",
            )

    raise HTTPException(
        status_code=400,
        detail="अमान्य फाइल प्रकार! कृपया .xlsx, .csv, वा AttendanceReport को sheet001.htm अपलोड गर्नुहोस्।",
    )


def _map_employee_headers(rows: List[List[str]]) -> Tuple[int, Dict[str, int]]:
    """Finds header row & column mapping across Nepali, English, and Attendance report exports."""
    aliases = {
        "full_name": ["कर्मचारीको नाम", "कर्मचारी नाम", "पूरा नाम", "नाम थर", "नाम", "full name", "fullname", "employee name", "staff name", "emp name", "name"],
        "employee_id": ["कर्मचारी संकेत", "संकेत नं", "कर्मचारी नं", "कर्मचारी कोड", "pis", "employee id", "emp id", "emp code", "enroll no", "ac-no", "ac no", "user id", "badge", "code"],
        "designation": ["पद", "designation", "post", "position", "job title", "title"],
        "department": ["शाखा", "विभाग", "वडा", "कार्यालय", "कार्यरत स्थान", "department", "dept", "section", "branch", "office", "ward"],
        "level_grade": ["तह", "श्रेणी", "तह/श्रेणी", "level", "grade", "level/grade"],
        "employment_type": ["सेवा प्रकार", "नियुक्ति प्रकार", "दरबन्दी", "employment type", "job type", "staff type"],
        "contact_phone": ["सम्पर्क", "मोबाइल", "फोन", "phone", "mobile", "contact", "contact phone"],
        "email": ["इमेल", "email", "e-mail", "mail"],
        "gender": ["लिङ्ग", "gender", "sex"],
        "citizenship_no": ["नागरिकता", "citizenship", "citizenship no"],
        "join_date_bs": ["नियुक्ति मिति", "हाजिर मिति", "join date", "appointment date", "joining date"],
        "service_group": ["सेवा समूह", "समूह", "service group", "service"],
        "display_order": ["पदक्रम", "प्राथमिकता", "priority", "display order", "order", "rank"],
    }

    best_idx = -1
    best_map: Dict[str, int] = {}
    for r_idx, row in enumerate(rows[:15]):
        cur_map: Dict[str, int] = {}
        for c_idx, cell in enumerate(row):
            norm = re.sub(r"\s+", " ", str(cell or "")).strip().lower()
            if not norm:
                continue
            for field, kw_list in aliases.items():
                if field in cur_map:
                    continue
                if any(kw in norm for kw in kw_list):
                    cur_map[field] = c_idx
                    break
        if "full_name" in cur_map and len(cur_map) > len(best_map):
            best_idx = r_idx
            best_map = cur_map
    return best_idx, best_map


@router.get("/import-template")
def download_employee_import_template(
    current_user: User = Depends(require_tenant_roles(*HRMS_ADMIN_ROLES)),
):
    """Downloads a ready-to-fill .xlsx template for HRMS Employee Bulk Import."""
    import openpyxl
    from openpyxl.styles import Font, PatternFill

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Employees_Import"
    headers = [
        "कर्मचारी संकेत नं (Employee ID)",
        "पूरा नाम (Full Name) *",
        "पद (Designation)",
        "शाखा / वडा (Department)",
        "तह / श्रेणी (Level/Grade)",
        "सेवा प्रकार (Employment Type)",
        "सम्पर्क फोन (Phone)",
        "इमेल (Email)",
        "लिङ्ग (Gender)",
        "नियुक्ति मिति (BS)",
        "पदक्रम / प्राथमिकता (Priority)",
    ]
    ws.append(headers)
    fill = PatternFill(start_color="2460B9", end_color="2460B9", fill_type="solid")
    font = Font(color="FFFFFF", bold=True)
    for col_idx in range(1, len(headers) + 1):
        c = ws.cell(row=1, column=col_idx)
        c.fill = fill
        c.font = font
        ws.column_dimensions[openpyxl.utils.get_column_letter(col_idx)].width = 24

    ws.append(["EMP-0101", "रामबहादुर तामाङ", "प्रमुख प्रशासकीय अधिकृत", "कार्यपालिका तथा प्रमुख प्रशासकीय अधिकृत", "नवौँ तह", "स्थायी (Permanent)", "9841000000", "ram@panchpokhari.gov.np", "पुरुष", "२०८०/०१/१५", "1"])
    ws.append(["EMP-0102", "सीता शर्मा", "नायब सुब्बा / वडा सचिव", "वडा नं. १ कार्यालय", "पाँचौँ तह", "स्थायी (Permanent)", "9841000001", "sita@panchpokhari.gov.np", "महिला", "२०८१/०४/०१", "20"])

    out = io.BytesIO()
    wb.save(out)
    out.seek(0)
    return StreamingResponse(
        out,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="HRMS_Employee_Import_Template.xlsx"'},
    )


@router.post("/import-excel")
async def import_employees_excel(
    file: UploadFile = File(...),
    current_user: User = Depends(require_tenant_roles(*HRMS_ADMIN_ROLES)),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """
    Excel (.xlsx), CSV, वा Attendance Report (sheet001.htm) बाट कर्मचारी अभिलेख थप्दछ वा अद्यावधिक गर्दछ।
    """
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="फाइल खाली छ।")
    if len(content) > 15 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="फाइल आकार १५ MB भन्दा कम हुनुपर्छ।")

    rows = _extract_tabular_rows(file.filename or "employees.xlsx", content)
    if len(rows) < 2:
        raise HTTPException(status_code=400, detail="फाइलमा कर्मचारी तालिकाको डाटा भेटिएन।")

    hdr_idx, col_map = _map_employee_headers(rows)
    if hdr_idx < 0 or "full_name" not in col_map:
        raise HTTPException(
            status_code=400,
            detail="शीर्षक पङ्क्तिमा 'कर्मचारीको नाम / Name' कोलम फेला परेन। कृपया नमूना टेम्प्लेट डाउनलोड गरी ढाँचा हेर्नुहोस्।",
        )

    eff_tenant = ctx.tenant_subdomain if (ctx.tenant_subdomain and ctx.tenant_subdomain != "all") else "panchpokhari"
    existing_all = db.query(Employee).all()
    by_emp_id = {str(e.employee_id).strip().lower(): e for e in existing_all if e.employee_id}
    by_name = {re.sub(r"\s+", " ", str(e.full_name or "")).strip().lower(): e for e in existing_all if e.full_name}

    next_seq = len(existing_all) + 1
    created_cnt = 0
    updated_cnt = 0
    skipped_cnt = 0

    for row in rows[hdr_idx + 1:]:
        def val(key: str) -> str:
            ci = col_map.get(key)
            if ci is None or ci >= len(row):
                return ""
            return re.sub(r"\s+", " ", str(row[ci] or "")).strip()

        raw_name = val("full_name")
        low_name = raw_name.lower()
        if not raw_name or low_name in ("name", "full name", "नाम", "जम्मा", "total", "grand total", "signature"):
            skipped_cnt += 1
            continue
        if raw_name.isdigit():
            skipped_cnt += 1
            continue

        raw_emp_id = val("employee_id")
        designation = val("designation") or "कर्मचारी"
        department = val("department") or "सामान्य प्रशासन शाखा"
        level_grade = val("level_grade") or None
        emp_type = val("employment_type") or "स्थायी (Permanent)"
        phone = val("contact_phone") or None
        email = val("email") or None
        gender = val("gender") or None
        citizenship = val("citizenship_no") or None
        join_date = val("join_date_bs") or None
        service_group = val("service_group") or None
        raw_priority = val("display_order")
        parsed_priority: Optional[int] = None
        if raw_priority:
            try:
                parsed_priority = max(1, int(float(raw_priority)))
            except Exception:
                parsed_priority = None

        existing_emp = None
        if raw_emp_id and raw_emp_id.lower() in by_emp_id:
            existing_emp = by_emp_id[raw_emp_id.lower()]
        elif low_name in by_name:
            existing_emp = by_name[low_name]

        if existing_emp:
            if val("designation"):
                existing_emp.designation = designation
            if val("department"):
                existing_emp.department = department
            if level_grade:
                existing_emp.level_grade = level_grade
            if val("employment_type"):
                existing_emp.employment_type = emp_type
            if phone:
                existing_emp.contact_phone = phone
            if email:
                existing_emp.email = email
            if gender:
                existing_emp.gender = gender
            if citizenship:
                existing_emp.citizenship_no = citizenship
            if join_date:
                existing_emp.join_date_bs = join_date
                existing_emp.appointment_date_bs = join_date
            if service_group:
                existing_emp.service_group = service_group
            if parsed_priority is not None:
                existing_emp.display_order = parsed_priority
            db.add(existing_emp)
            updated_cnt += 1
        else:
            emp_code = raw_emp_id
            if not emp_code or emp_code.lower() in by_emp_id:
                emp_code = f"EMP-{next_seq:04d}"
                while emp_code.lower() in by_emp_id:
                    next_seq += 1
                    emp_code = f"EMP-{next_seq:04d}"
                next_seq += 1

            new_emp = Employee(
                id=str(uuid.uuid4()),
                tenant_id=eff_tenant,
                employee_id=emp_code,
                full_name=raw_name,
                designation=designation,
                department=department,
                level_grade=level_grade,
                service_group=service_group,
                employment_type=emp_type,
                contact_phone=phone,
                email=email,
                gender=gender or "पुरुष",
                citizenship_no=citizenship,
                join_date_bs=join_date,
                appointment_date_bs=join_date,
                display_order=parsed_priority if parsed_priority is not None else (1 if "प्रमुख प्रशासकीय अधिकृत" in designation else 100),
                service_status="कार्यरत (Active)",
                status="Active",
            )
            db.add(new_emp)
            by_emp_id[emp_code.lower()] = new_emp
            by_name[low_name] = new_emp
            created_cnt += 1

    db.commit()
    total = db.query(Employee).count()
    return {
        "success": True,
        "created": created_cnt,
        "updated": updated_cnt,
        "skipped": skipped_cnt,
        "totalEmployees": total,
        "message": f"सफलतापूर्वक {created_cnt} नयाँ थपियो र {updated_cnt} अद्यावधिक गरियो (जम्मा {total} कर्मचारी)।",
    }

@router.get("/{id}", response_model=EmployeeSchema)
def get_employee(
    id: str,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db)
):
    emp = ctx.filter_query(db.query(Employee).filter(Employee.id == id), Employee).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    return emp

@router.post("", response_model=EmployeeSchema)
def create_employee(
    employee: EmployeeCreate,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db)
):
    eff_tenant = ctx.write_tenant_id
    prefix = "EMP" if ctx.is_panchpokhari else f"{eff_tenant[:4].upper()}-EMP"
    emp_data = employee.model_dump(exclude_unset=True)
    if not emp_data.get("employee_id"):
        idx = ctx.filter_query(db.query(Employee), Employee).count() + 1
        candidate = f"{prefix}-{idx:04d}"
        while db.query(Employee).filter(Employee.employee_id == candidate).first():
            idx += 1
            candidate = f"{prefix}-{idx:04d}"
        emp_data["employee_id"] = candidate
    else:
        existing_id = db.query(Employee).filter(Employee.employee_id == emp_data["employee_id"]).first()
        if existing_id:
            raise HTTPException(status_code=400, detail="यो कर्मचारी संकेत नम्बर (Employee ID) पहिले नै दर्ता भइसकेको छ।")

    emp_data["tenant_id"] = eff_tenant

    db_emp = Employee(
        id=str(uuid.uuid4()),
        **emp_data
    )
    db.add(db_emp)
    db.commit()
    db.refresh(db_emp)
    return db_emp

@router.put("/{id}", response_model=EmployeeSchema)
def update_employee(
    id: str,
    employee: EmployeeUpdate,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    emp = ctx.filter_query(db.query(Employee).filter(Employee.id == id), Employee).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")

    update_data = employee.model_dump(exclude_unset=True)
    if "employee_id" in update_data and update_data["employee_id"]:
        conflict = db.query(Employee).filter(
            Employee.employee_id == update_data["employee_id"],
            Employee.id != id
        ).first()
        if conflict:
            raise HTTPException(status_code=400, detail="यो कर्मचारी संकेत नम्बर (Employee ID) अर्को कर्मचारीमा प्रयोग भइसकेको छ।")

    for key, value in update_data.items():
        setattr(emp, key, value)

    # Sync changes to any linked Branch within same tenant (SSOT bi-directional update)
    try:
        from models.branch import Branch
        linked_branches = ctx.filter_query(db.query(Branch).filter(Branch.head_employee_id == emp.id), Branch).all()
        if not linked_branches and emp.is_department_head and emp.department:
            linked_branches = ctx.filter_query(
                db.query(Branch).filter(Branch.name == emp.department, Branch.type == 'palika'),
                Branch,
            ).all()
        for br in linked_branches:
            br.head_employee_id = emp.id
            if emp.full_name:
                br.head_employee_name = emp.full_name
            if emp.contact_phone is not None:
                br.contact_phone = emp.contact_phone
            if emp.email is not None:
                br.email = emp.email
    except Exception as exc:
        logger.warning("Failed to sync updated employee %s to Branch table: %s", emp.id, exc)

    db.commit()
    db.refresh(emp)
    return emp

@router.delete("/{id}")
def delete_employee(
    id: str,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    emp = ctx.filter_query(db.query(Employee).filter(Employee.id == id), Employee).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")

    # Clear reference from tenant's branches cleanly before deleting
    try:
        from models.branch import Branch
        for br in ctx.filter_query(db.query(Branch).filter(Branch.head_employee_id == id), Branch).all():
            br.head_employee_id = None
    except Exception as exc:
        logger.warning("Failed to unlink branches for deleted employee %s: %s", id, exc)

    db.delete(emp)
    db.commit()
    return {"success": True, "message": "Employee deleted successfully"}

@router.post("/{id}/upload-photo")
def upload_employee_photo(
    id: str,
    file: UploadFile = File(...),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db)
):
    emp = ctx.filter_query(db.query(Employee).filter(Employee.id == id), Employee).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")

    allowed = {"image/jpeg", "image/png", "image/webp", "image/gif"}
    if file.content_type not in allowed:
        raise HTTPException(status_code=400, detail="Only JPEG, PNG, WebP or GIF images allowed")

    ext = file.filename.split(".")[-1]
    filename = f"{id}.{ext}"
    filepath = os.path.join(UPLOAD_DIR, filename)

    with open(filepath, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    photo_url = f"/uploads/employees/{filename}"
    emp.photo_url = photo_url
    db.commit()
    db.refresh(emp)
    return {"photoUrl": photo_url}

@router.put("/{id}/role")
def assign_employee_role(
    id: str,
    role_update: EmployeeRoleUpdate,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db)
):
    emp = ctx.filter_query(db.query(Employee).filter(Employee.id == id), Employee).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")

    if not emp.user_id:
        raise HTTPException(status_code=400, detail="प्रयोगकर्ता खाता लिङ्क भएको छैन। कृपया पहिले प्रयोगकर्ता व्यवस्थापनबाट खाता बनाउनुहोस्।")

    from models.user import User
    user = ctx.filter_query(db.query(User).filter(User.id == emp.user_id), User).first()
    if not user:
        raise HTTPException(status_code=400, detail="Linked user account not found")

    user.role = role_update.role
    db.commit()

    return {"success": True, "message": "भूमिका सफलतापूर्वक प्रदान गरियो"}


@router.patch("/{id}/priority")
def update_employee_priority(
    id: str,
    priority_update: EmployeePriorityUpdate,
    current_user: User = Depends(require_tenant_roles(*HRMS_ADMIN_ROLES)),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Updates an employee's display/protocol priority rank (1 = highest, e.g. CAO)."""
    emp = ctx.filter_query(db.query(Employee).filter(Employee.id == id), Employee).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    emp.display_order = max(1, int(priority_update.displayOrder))
    db.commit()
    db.refresh(emp)
    return {"success": True, "id": emp.id, "displayOrder": emp.display_order}

@router.post("/sync-from-old-portal")
def sync_from_old_portal(db: Session = Depends(get_db)):
    """Scrapes official staff from old.panchpokharithangpalmun.gov.np/staff and syncs to database."""
    import ssl, urllib.request, re
    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE
    ctx.set_ciphers('DEFAULT@SECLEVEL=1')

    def fetch_url(url):
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, context=ctx, timeout=30) as resp:
            return resp.read().decode('utf-8', errors='ignore')

    def download_photo(url, emp_id):
        if not url: return None
        try:
            if url.startswith('/'): url = "https://old.panchpokharithangpalmun.gov.np" + url
            elif not url.startswith('http'): url = "https://old.panchpokharithangpalmun.gov.np/" + url
            clean_url = url.replace(' ', '%20')
            req = urllib.request.Request(clean_url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, context=ctx, timeout=15) as resp:
                data = resp.read()
                if len(data) > 500:
                    ext = "png" if ".png" in url.lower() else "jpg"
                    filename = f"{emp_id}.{ext}"
                    filepath = os.path.join(UPLOAD_DIR, filename)
                    with open(filepath, "wb") as f:
                        f.write(data)
                    return f"/uploads/employees/{filename}"
        except Exception as exc:
            logger.warning("Failed to mirror employee photo %s for %s: %s", url, emp_id, exc)
        return url

    def strip_tags(html):
        return re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', html)).strip()

    all_staff = []
    page = 0
    while True:
        url = f"https://old.panchpokharithangpalmun.gov.np/staff?page={page}" if page > 0 else "https://old.panchpokharithangpalmun.gov.np/staff"
        html = fetch_url(url)
        m = re.search(r'<div class="view view-elected-officials[^"]*">(.*?)(?:<!--\s*/\.view\s*-->|<div class="view view-|<div class="item-list">)', html, re.DOTALL)
        content = m.group(1) if m else html
        rows = re.findall(r'<tr class="(?:odd|even)[^"]*">(.*?)</tr>', content, re.DOTALL)
        
        page_staff = []
        for r in rows:
            if 'views-field-title' not in r: continue
            nm = re.search(r'<td class="views-field views-field-title"[^>]*>(.*?)</td>', r, re.DOTALL)
            name = strip_tags(nm.group(1)) if nm else ""
            if not name: continue
                
            img_full_m = re.search(r'<a href="([^"]+\.(?:jpg|jpeg|png|webp))"', r, re.IGNORECASE)
            img_thumb_m = re.search(r'<img[^>]+src="([^">]+)"', r)
            photo_url = img_full_m.group(1) if img_full_m else (img_thumb_m.group(1) if img_thumb_m else None)
            
            dm = re.search(r'<td class="views-field views-field-field-designation"[^>]*>(.*?)</td>', r, re.DOTALL)
            sm = re.search(r'<td class="views-field views-field-field-section"[^>]*>(.*?)</td>', r, re.DOTALL)
            em = re.search(r'<td class="views-field views-field-field-email"[^>]*>(.*?)</td>', r, re.DOTALL)
            pm = re.search(r'<td class="views-field views-field-field-phone"[^>]*>(.*?)</td>', r, re.DOTALL)
            
            page_staff.append({
                "name": name,
                "designation": strip_tags(dm.group(1)) if dm else "",
                "department": strip_tags(sm.group(1)) if sm else "प्रशासन तथा योजना",
                "email": strip_tags(em.group(1)) if (em and "@" in em.group(1)) else None,
                "phone": strip_tags(pm.group(1)) if pm else "",
                "photo_url": photo_url
            })
            
        all_staff.extend(page_staff)
        pager_m = re.search(r'<ul class="pager">(.*?)</ul>', content, re.DOTALL)
        if not (pager_m and 'pager-next' in pager_m.group(1)) or len(page_staff) == 0:
            break
        page += 1

    # Remove dummy placeholders
    dummy_names = {"कृष्ण प्रसाद सापकोटा", "दिनेश तामाङ", "इ. रमेश खड्का", "प्रकाश पौडेल", "विष्णुहरि घिमिरे"}
    db.query(Employee).filter(Employee.full_name.in_(dummy_names)).delete(synchronize_session=False)

    existing = {e.full_name.strip(): e for e in db.query(Employee).all()}
    count_new = 0
    count_updated = 0

    for idx, s in enumerate(all_staff):
        emp_name = s['name'].strip()
        clean_phone = s['phone'].split('/')[0].split(',')[0].strip() if s['phone'] else ''
        is_cao = 'प्रमुख प्रशाासकिय' in s['designation'] or 'प्रमुख प्रशासकीय' in s['designation']
        is_head = is_cao or 'प्रमुख' in s['designation'] or 'संयोजक' in s['designation'] or 'अधिकृत आठौं' in s['designation']
        is_info_officer = 'सूचना अधिकारी' in s['designation'] or 'सुचना अधिकारी' in s['designation']

        dept = s['department'].strip()
        if not dept or dept == 'प्रशासन':
            dept = "कार्यपालिका तथा प्रमुख प्रशासकीय अधिकृत" if is_cao else "सामान्य प्रशासन तथा योजना शाखा"
        elif 'वडा' in dept:
            dept = dept.replace('वडासचिब', '(वडा सचिव)').replace('वडा सचिब', '(वडा सचिव)')

        if emp_name in existing:
            emp = existing[emp_name]
            emp.designation = s['designation'] or emp.designation
            emp.department = dept
            if s['email']: emp.email = s['email']
            if clean_phone: emp.contact_phone = clean_phone
            if is_head: emp.is_department_head = True
            if is_info_officer: emp.is_information_officer = True
            if s['photo_url'] and (not emp.photo_url or 'http' in emp.photo_url):
                p = download_photo(s['photo_url'], emp.id)
                if p: emp.photo_url = p
            count_updated += 1
        else:
            new_id = str(uuid.uuid4())
            p = download_photo(s['photo_url'], new_id) if s['photo_url'] else None
            emp = Employee(
                id=new_id,
                employee_id=f"EMP-{len(existing) + count_new + 1:04d}",
                full_name=emp_name,
                designation=s['designation'] or "सहायक स्तर",
                department=dept,
                employment_type="स्थायी (Permanent)" if ("अधिकृत" in s['designation'] or "सहायक" in s['designation']) else "करार (Contract)",
                contact_phone=clean_phone or "९७४९३२६६०६",
                email=s['email'] or "info@panchpokharithangpalmun.gov.np",
                photo_url=p,
                is_department_head=is_head,
                is_information_officer=is_info_officer,
                service_status="कार्यरत (Active)",
                status="Active",
                join_date_bs="२०७९-०४-०१"
            )
            db.add(emp)
            count_new += 1

    db.commit()
    total = db.query(Employee).count()
    return {
        "success": True,
        "message": f"सफलतापूर्वक {len(all_staff)} कर्मचारी सिङ्क गरियो ({count_new} नयाँ, {count_updated} अद्यावधिक)।",
        "totalEmployees": total
    }


