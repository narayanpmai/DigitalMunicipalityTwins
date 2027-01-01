from fastapi import APIRouter, Depends, HTTPException, Query, Header, Request
from sqlalchemy.orm import Session
from typing import List, Optional, Dict, Any
from datetime import datetime
import logging
import re
import uuid

logger = logging.getLogger(__name__)

from core.database import get_db
from core.tenant import TenantContext, get_tenant_context
from core.permissions import require_tenant_roles
from models.user import User, UserRole
from models.ward import Ward
from models.representative import Representative
from models.employee import Employee
from models.branch import Branch
from models.project import Project
from models.public_notice import PublicNoticeNews
from models.education import School
from models.health import HealthFacility
from models.tourism import Destination

WARD_EDIT_ROLES = (
    UserRole.SUPER_ADMIN,
    UserRole.ADMIN,
    UserRole.CAO,
    UserRole.IT_ADMIN,
    UserRole.PLANNING_OFFICER,
    UserRole.WARD_USER,
)
WARD_CREATE_ROLES = (UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.CAO, UserRole.IT_ADMIN)

router = APIRouter(
    prefix="/api/v1/wards",
    tags=["Wards (वडा कार्यालयहरू)"]
)


@router.get("")
@router.get("/")
def get_wards(
    request: Request,
    tenant_id: Optional[str] = Query(None),
    x_tenant_id: Optional[str] = Header(None, alias="X-Tenant-Id"),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    from core.tenant import resolve_canonical_subdomain
    eff_tenant = resolve_canonical_subdomain(
        db, tenant_id or x_tenant_id or (ctx.tenant_subdomain if not ctx.is_all else "")
    )

    query = ctx.filter_query(db.query(Ward), Ward)
    wards = query.order_by(Ward.ward_number).all()

    if not wards and eff_tenant and eff_tenant not in ["all", "*"]:
        import os as _os
        import json as _json
        from models.tenant import Tenant
        from models.municipality import MunicipalityProfile
        from models.setting import SystemSetting
        from core.nepal_master import lookup_nepal_master, load_census_summary_for_slug, canonical_district_key

        t_row = db.query(Tenant).filter((Tenant.subdomain == eff_tenant) | (Tenant.id == eff_tenant)).first()
        prof = db.query(MunicipalityProfile).filter(MunicipalityProfile.tenant_id.in_([eff_tenant, str(t_row.id) if t_row else eff_tenant])).first()
        tw_row = db.query(SystemSetting).filter(SystemSetting.tenant_id.in_([eff_tenant, str(t_row.id) if t_row else eff_tenant]), SystemSetting.key == "total_wards").first()

        dist_hint = (prof.district if prof and prof.district else "") or ""
        lookup_q = (t_row.name_np if t_row and t_row.name_np else None) or (t_row.subdomain if t_row else eff_tenant)
        master_entry = lookup_nepal_master(lookup_q, dist_hint) or lookup_nepal_master(eff_tenant, dist_hint)

        slug_for_files = (master_entry.get("slug") if master_entry else eff_tenant) or eff_tenant
        dist_key = canonical_district_key((master_entry.get("districtEn") if master_entry else "") or dist_hint)

        ward_geo_meta: Dict[int, Dict[str, Any]] = {}
        ward_geo_path = _os.path.join(_os.path.dirname(__file__), "..", "..", "data", "nepal_wards", f"{slug_for_files}_wards.json")
        if _os.path.exists(ward_geo_path):
            try:
                with open(ward_geo_path, "r", encoding="utf-8") as wf:
                    wdata = _json.load(wf)
                for feat in wdata.get("features", []):
                    wp = feat.get("properties") or {}
                    if dist_key and wp.get("district") and canonical_district_key(str(wp.get("district"))) != dist_key:
                        continue
                    wno = int(wp.get("ward_number") or wp.get("WARD") or 0)
                    if wno > 0:
                        ward_geo_meta[wno] = wp
            except Exception as exc:
                logger.warning("Failed to parse ward GeoJSON metadata %s: %s", ward_geo_path, exc)

        ward_cnt = (
            (int(tw_row.value) if tw_row and str(tw_row.value).isdigit() else 0)
            or (int(prof.ward_count) if prof and prof.ward_count else 0)
            or (int(master_entry.get("wardCount")) if master_entry and master_entry.get("wardCount") else 0)
            or len(ward_geo_meta)
            or 7
        )
        census_data = load_census_summary_for_slug(slug_for_files, dist_hint)
        c_wards = {
            int(w.get("ward_no") or 0): w
            for w in (census_data.get("wards") or [])
            if isinstance(w, dict) and w.get("ward_no")
        } if isinstance(census_data, dict) else {}

        for w_num in range(1, ward_cnt + 1):
            cw = c_wards.get(w_num) or {}
            wp = ward_geo_meta.get(w_num) or {}
            w_tot = int(cw.get("total") or 0)
            w_male = int(cw.get("male") or 0)
            w_female = int(cw.get("female") or 0)
            w_hh = int(cw.get("households") or 0)
            w_area = round(float(wp["area_km2"]), 2) if wp.get("area_km2") is not None else None
            w_name = f"वडा नं. {w_num} ({cw['name_np']})" if cw.get("name_np") else f"वडा नं. {w_num}"
            db.add(Ward(
                id=uuid.uuid4(),
                tenant_id=eff_tenant,
                ward_number=w_num,
                name=w_name,
                area_sq_km=w_area,
                ward_chair_name=None,
                chairperson=None,
                secretary=None,
                population=w_tot,
                total_population=w_tot,
                male_population=w_male,
                female_population=w_female,
                households=w_hh,
                schools=0,
                health_posts=0,
                is_active=True
            ))
        db.commit()
        wards = query.filter(Ward.tenant_id == eff_tenant).order_by(Ward.ward_number).all()

    if ctx.allowed_tenant_ids:
        reps = db.query(Representative).filter(Representative.tenant_id.in_(ctx.allowed_tenant_ids), Representative.is_current == True).all()
    else:
        reps = ctx.filter_query(db.query(Representative), Representative).filter(Representative.is_current == True).all()

    rep_map = {}
    for r in reps:
        if r.ward_no is not None:
            rep_map[int(r.ward_no)] = r

    results = []
    for w in wards:
        d = w.to_dict()
        rep = rep_map.get(int(w.ward_number))
        if rep:
            d["wardChairName"] = rep.name
            d["chairperson"] = rep.name
            if rep.phone:
                d["phone"] = rep.phone
            if rep.email:
                d["email"] = rep.email
            if rep.photo_url:
                d["photoUrl"] = rep.photo_url
        d["wardNo"] = int(w.ward_number)
        results.append(d)
    return results


@router.get("/stats")
def get_ward_stats(
    tenant_id: Optional[str] = Query(None),
    x_tenant_id: Optional[str] = Header(None, alias="X-Tenant-Id"),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    wards = ctx.filter_query(db.query(Ward), Ward).all()

    total_pop = sum(int(w.total_population or w.population or 0) for w in wards)
    total_hh = sum(int(w.households or 0) for w in wards)
    total_schools = sum(int(w.schools or 0) for w in wards)
    total_hp = sum(int(w.health_posts or 0) for w in wards)
    total_area = sum(float(w.area_sq_km or 0) for w in wards)
    avg_literacy = round(sum(float(w.literacy_rate or 0) for w in wards) / len(wards), 1) if wards else 0.0

    return {
        "totalWards": len(wards),
        "totalPopulation": total_pop,
        "totalHouseholds": total_hh,
        "totalSchools": total_schools,
        "totalHealthPosts": total_hp,
        "totalAreaSqKm": round(total_area, 2),
        "averageLiteracyRate": avg_literacy
    }


_EN_DIGITS = str.maketrans("०१२३४५६७८९", "0123456789")
_INACTIVE_SERVICE_TOKENS = (
    "सरुवा", "अवकाश", "राजीनामा", "निलम्बन", "बर्खास्त",
    "retired", "transferred", "resigned", "suspended", "inactive", "terminated",
)


def _is_employee_active(emp: Employee) -> bool:
    st = (emp.status or "Active").strip().lower()
    if st in ("inactive", "terminated", "retired", "transferred", "resigned", "suspended", "deleted"):
        return False
    srv = (emp.service_status or "").strip().lower()
    if any(tok in srv for tok in _INACTIVE_SERVICE_TOKENS):
        return False
    return True


def _employee_belongs_to_ward(emp: Employee, ward_number: int, branch: Optional[Branch]) -> bool:
    bcode = (emp.branch_code or "").strip().upper()
    if branch and branch.code and bcode == branch.code.strip().upper():
        return True
    if bcode in (
        f"W-{ward_number:02d}",
        f"W-{ward_number}",
        f"WARD-{ward_number:02d}",
        f"WARD-{ward_number}",
        f"W{ward_number:02d}",
        f"W{ward_number}",
    ):
        return True

    dept = (emp.department or "").strip()
    if not dept:
        return False
    if branch and branch.name and dept == branch.name.strip():
        return True

    dept_norm = dept.translate(_EN_DIGITS)
    pattern = rf"(?:वडा(?:\s*नं\.?)?|\bward(?:\s*no\.?)?)\s*[-:.]?\s*0?{ward_number}(?!\d)"
    return bool(re.search(pattern, dept_norm, flags=re.IGNORECASE))


def _rep_sort_key(rep: Representative) -> tuple:
    desig = (rep.designation or "").strip()
    if "अध्यक्ष" in desig or "chair" in desig.lower():
        return (0, desig, rep.name or "")
    if "महिला" in desig and "दलित" not in desig:
        return (1, desig, rep.name or "")
    if "दलित" in desig:
        return (2, desig, rep.name or "")
    return (3, desig, rep.name or "")


def _normalize_distribution(raw: Any) -> List[Dict[str, Any]]:
    if not raw:
        return []
    if isinstance(raw, list):
        out = []
        for item in raw:
            if isinstance(item, dict):
                grp = item.get("group") or item.get("name") or item.get("label") or ""
                pct = item.get("percentage") if item.get("percentage") is not None else item.get("value", 0)
                if grp:
                    out.append({"group": str(grp), "percentage": round(float(pct or 0), 2)})
        return out
    if isinstance(raw, dict):
        items = []
        total = 0.0
        for k, v in raw.items():
            try:
                num = float(v)
            except (TypeError, ValueError):
                continue
            items.append((str(k), num))
            total += num
        # If values sum to ~100 treat as percentages; otherwise convert counts to percentages
        if 95.0 <= total <= 105.0:
            return [
                {"group": k, "percentage": round(v, 2)}
                for k, v in sorted(items, key=lambda x: x[1], reverse=True)
            ]
        if total > 0:
            return [
                {"group": k, "percentage": round((v / total) * 100.0, 2), "count": int(v)}
                for k, v in sorted(items, key=lambda x: x[1], reverse=True)
            ]
    return []


@router.get("/{ward_number}/profile")
def get_ward_full_profile(
    ward_number: int,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    """Unified public 360° Ward Profile aggregating Ward, Branch, Representatives,
    active HRMS Ward Staff, Ward Citizen Charter (Badapatra), Projects & Budget KPIs,
    Demographics, Public Notices, Schools, Health Facilities, Tourism Sites, and GeoJSON Boundary."""
    ward = ctx.filter_query(db.query(Ward), Ward).filter(Ward.ward_number == ward_number).first()
    ward_dict: Dict[str, Any] = ward.to_dict() if ward else {
        "id": f"w_{ward_number}",
        "wardNumber": ward_number,
        "wardNo": ward_number,
        "name": f"वडा नं. {ward_number} कार्यालय",
        "wardChairName": "",
        "chairperson": "",
        "secretary": "",
        "phone": "",
        "officeLocation": f"वडा नं. {ward_number} कार्यालय",
        "population": 0,
        "totalPopulation": 0,
        "malePopulation": 0,
        "femalePopulation": 0,
        "households": 0,
        "literacyRate": 0.0,
        "casteDistribution": {},
        "ageDistribution": {},
        "motherTongues": {},
        "schools": 0,
        "healthPosts": 0,
        "areaSqKm": 0.0,
        "centerLat": None,
        "centerLng": None,
        "mainSettlement": "",
        "description": "",
        "boundaries": {},
        "isActive": True,
        "panoramaUrl": "",
    }
    ward_dict["wardNo"] = int(ward_number)

    # 1. Matching Ward Branch (from Branch SSOT)
    branch_row: Optional[Branch] = None
    branch_dict: Optional[Dict[str, Any]] = None
    try:
        branch_row = (
            ctx.filter_query(db.query(Branch), Branch)
            .filter(Branch.type == "ward", Branch.ward_number == ward_number)
            .first()
        )
        if branch_row:
            branch_dict = {
                "id": branch_row.id,
                "name": branch_row.name,
                "code": branch_row.code or f"W-{ward_number:02d}",
                "wardNumber": branch_row.ward_number,
                "description": branch_row.description or "",
                "rolesAndResponsibilities": branch_row.roles_and_responsibilities or [],
                "headEmployeeName": branch_row.head_employee_name or "",
                "contactPhone": branch_row.contact_phone or "",
                "email": branch_row.email or "",
            }
            if not ward_dict.get("phone") and branch_row.contact_phone:
                ward_dict["phone"] = branch_row.contact_phone
            if not ward_dict.get("email") and branch_row.email:
                ward_dict["email"] = branch_row.email
    except Exception as exc:
        logger.warning("Ward profile branch lookup failed for ward %s: %s", ward_number, exc)

    # 2. Elected Representatives for this ward
    representatives_list: List[Dict[str, Any]] = []
    try:
        reps = (
            ctx.filter_query(db.query(Representative), Representative)
            .filter(Representative.ward_no == ward_number, Representative.is_current == True)
            .all()
        )
        reps.sort(key=_rep_sort_key)
        for r in reps:
            representatives_list.append({
                "id": str(r.id),
                "name": r.name,
                "designation": r.designation or "वडा प्रतिनिधि",
                "contact": r.phone or "",
                "email": r.email or "",
                "politicalParty": r.political_party or "",
                "photoUrl": r.photo_url or "",
                "wardNo": int(r.ward_no or ward_number),
            })
        if reps:
            chair = reps[0]
            ward_dict["wardChairName"] = chair.name
            ward_dict["chairperson"] = chair.name
            if chair.phone:
                ward_dict["phone"] = chair.phone
            if chair.email:
                ward_dict["email"] = chair.email
    except Exception as exc:
        logger.warning("Ward profile representatives lookup failed for ward %s: %s", ward_number, exc)

    # 3. Active HRMS Employees assigned to this ward (public-safe fields only)
    employees_list: List[Dict[str, Any]] = []
    try:
        all_emps = (
            ctx.filter_query(db.query(Employee), Employee)
            .order_by(
                Employee.display_order.asc().nullslast(),
                Employee.is_department_head.desc(),
                Employee.employee_id.asc(),
            )
            .all()
        )
        for emp in all_emps:
            if not _is_employee_active(emp):
                continue
            if not _employee_belongs_to_ward(emp, ward_number, branch_row):
                continue
            employees_list.append({
                "id": str(emp.id),
                "employeeId": emp.employee_id or "",
                "fullName": emp.full_name or "",
                "designation": emp.designation or "",
                "levelGrade": emp.level_grade or "",
                "serviceGroup": emp.service_group or "",
                "employmentType": emp.employment_type or "",
                "department": emp.department or "",
                "branchCode": emp.branch_code or "",
                "contactPhone": emp.contact_phone or "",
                "email": emp.email or "",
                "photoUrl": emp.photo_url or "",
                "isDepartmentHead": bool(emp.is_department_head),
                "isInformationOfficer": bool(emp.is_information_officer),
                "isGrievanceOfficer": bool(emp.is_grievance_officer),
                "serviceStatus": emp.service_status or "कार्यरत (Active)",
                "displayOrder": emp.display_order if emp.display_order is not None else 100,
                "employeeTor": emp.employee_tor or "",
            })
    except Exception as exc:
        logger.warning("Ward profile HRMS employees lookup failed for ward %s: %s", ward_number, exc)

    # 4. Citizen Charter (Badapatra) ward-level services
    charter_list: List[Dict[str, Any]] = []
    try:
        from api.routers.badapatra import get_data_bundle, _adapt_item_for_tenant
        bundle = get_data_bundle()
        raw_ward_services = bundle.get("wardServices", [])
        for raw_srv in raw_ward_services:
            srv = _adapt_item_for_tenant(raw_srv, ctx)
            if srv.get("isActive") is False:
                continue
            s_wid = srv.get("wardId")
            s_wno = srv.get("wardNo")
            if s_wid in (None, "", "all", ward_number, str(ward_number)) or s_wno in (ward_number, str(ward_number)):
                docs = srv.get("requiredDocuments") or []
                charter_list.append({
                    "id": str(srv.get("id", "")),
                    "service": srv.get("title") or srv.get("serviceName") or "",
                    "category": srv.get("category") or srv.get("serviceCategory") or "वडा कार्यालय",
                    "timeline": srv.get("serviceTime") or srv.get("processingTime") or "सोही दिन",
                    "fee": srv.get("price") or srv.get("fee") or "निःशुल्क",
                    "official": srv.get("official") or srv.get("responsibleOfficial") or "वडा सचिव / वडा अध्यक्ष",
                    "room": srv.get("room") or srv.get("roomNo") or "वडा प्रशासन कक्ष",
                    "requiredDocuments": docs if isinstance(docs, list) else [str(docs)],
                    "docs": ", ".join(docs) if isinstance(docs, list) else str(srv.get("document") or ""),
                    "procedure": srv.get("procedure") or srv.get("remarks") or "",
                    "provider": srv.get("provider") or "वडा कार्यालय",
                })
    except Exception as exc:
        logger.warning("Ward profile badapatra lookup failed for ward %s: %s", ward_number, exc)

    # 5. Development Projects & Live Budget/Progress Summary
    projects_list: List[Dict[str, Any]] = []
    total_budget = 0.0
    progress_sum = 0.0
    completed_count = 0
    try:
        proj_rows = (
            ctx.filter_query(db.query(Project), Project)
            .filter(Project.ward_number == ward_number, Project.deleted_at.is_(None))
            .order_by(Project.created_at.desc())
            .all()
        )
        for p in proj_rows:
            if p.is_public is False:
                continue
            b_val = float(p.budget or 0)
            prog = float(p.progress_percentage or 0)
            fin_prog = float(p.financial_progress or 0)
            total_budget += b_val
            progress_sum += prog
            if prog >= 100 or (p.status or "").lower() in ("completed", "सम्पन्न"):
                completed_count += 1
            projects_list.append({
                "id": str(p.id),
                "projectCode": p.project_code or "",
                "name": p.name or "",
                "sector": p.sector or "",
                "status": p.status or "ongoing",
                "budget": b_val,
                "fiscalYear": p.fiscal_year or "",
                "progressPercentage": round(prog, 1),
                "financialProgress": round(fin_prog, 1),
                "fundingSource": p.funding_source or p.budget_source or "",
                "location": p.location or "",
                "marfat": p.marfat or "",
                "beneficiaryCount": int(p.beneficiary_count or 0),
                "latitude": p.latitude,
                "longitude": p.longitude,
            })
    except Exception as exc:
        logger.warning("Ward profile projects lookup failed for ward %s: %s", ward_number, exc)

    proj_count = len(projects_list)
    avg_progress = round(progress_sum / proj_count, 1) if proj_count > 0 else 0.0
    project_summary = {
        "totalCount": proj_count,
        "completedCount": completed_count,
        "ongoingCount": max(0, proj_count - completed_count),
        "totalBudget": round(total_budget, 2),
        "avgProgress": avg_progress,
    }

    # 6. Demographics (from Ward record)
    demographics = {
        "totalPopulation": int(ward_dict.get("totalPopulation") or 0),
        "malePopulation": int(ward_dict.get("malePopulation") or 0),
        "femalePopulation": int(ward_dict.get("femalePopulation") or 0),
        "households": int(ward_dict.get("households") or 0),
        "literacyRate": float(ward_dict.get("literacyRate") or 0),
        "ethnicDistribution": _normalize_distribution(ward_dict.get("casteDistribution")),
        "ageDistribution": _normalize_distribution(ward_dict.get("ageDistribution")),
        "motherTongues": _normalize_distribution(ward_dict.get("motherTongues")),
    }

    # 7. Ward & Relevant Public Notices
    notices_list: List[Dict[str, Any]] = []
    try:
        notice_rows = (
            ctx.filter_query(db.query(PublicNoticeNews), PublicNoticeNews)
            .filter(PublicNoticeNews.publish_status == "published")
            .order_by(PublicNoticeNews.is_pinned.desc(), PublicNoticeNews.published_at.desc())
            .limit(40)
            .all()
        )
        ward_specific = []
        palika_wide = []
        for n in notice_rows:
            if not n.is_currently_visible():
                continue
            nd = n.to_dict()
            bname_norm = (n.branch_name or "").translate(_EN_DIGITS)
            is_this_ward = (
                int(n.ward_no or 0) == ward_number
                or (branch_row and branch_row.name and n.branch_name == branch_row.name)
                or bool(re.search(rf"(?:वडा(?:\s*नं\.?)?|\bward)\s*0?{ward_number}(?!\d)", bname_norm, flags=re.IGNORECASE))
            )
            if is_this_ward:
                nd["scope"] = "ward"
                ward_specific.append(nd)
            elif int(n.ward_no or 0) == 0 and len(palika_wide) < 6:
                nd["scope"] = "palika"
                palika_wide.append(nd)
        notices_list = (ward_specific[:12] + palika_wide[:max(0, 6 - len(ward_specific))])
    except Exception as exc:
        logger.warning("Ward profile notices lookup failed for ward %s: %s", ward_number, exc)

    # 8. Ward Facilities (Schools, Health Facilities, Tourism Sites)
    schools_list: List[Dict[str, Any]] = []
    health_list: List[Dict[str, Any]] = []
    tourism_list: List[Dict[str, Any]] = []
    try:
        for s in (
            ctx.filter_query(db.query(School), School)
            .filter(School.ward_number == ward_number, School.deleted_at.is_(None))
            .all()
        ):
            schools_list.append({
                "id": str(s.id),
                "name": s.name,
                "level": s.level_details or s.level or "",
                "type": s.type or "public",
                "totalStudents": int(s.total_students or 0),
                "totalTeachers": int(s.total_teachers or 0),
                "principalName": s.principal_name or "",
                "contactPhone": s.contact_phone or "",
                "tole": s.tole or "",
                "lat": s.latitude,
                "lng": s.longitude,
            })
    except Exception as exc:
        logger.warning("Ward profile schools lookup failed for ward %s: %s", ward_number, exc)

    try:
        for h in (
            ctx.filter_query(db.query(HealthFacility), HealthFacility)
            .filter(HealthFacility.ward_number == ward_number, HealthFacility.deleted_at.is_(None))
            .all()
        ):
            health_list.append({
                "id": str(h.id),
                "name": h.name,
                "category": h.category_nepali or h.type or "स्वास्थ्य संस्था",
                "totalBeds": int(h.total_beds or 0),
                "hasAmbulance": bool(h.has_ambulance),
                "chiefName": h.chief_name or "",
                "phone": h.phone or "",
                "location": h.location or h.address or "",
                "lat": h.latitude,
                "lng": h.longitude,
            })
    except Exception as exc:
        logger.warning("Ward profile health lookup failed for ward %s: %s", ward_number, exc)

    try:
        for d in (
            ctx.filter_query(db.query(Destination), Destination)
            .filter(Destination.ward_no == ward_number)
            .all()
        ):
            tourism_list.append(d.to_dict())
    except Exception as exc:
        logger.warning("Ward profile tourism lookup failed for ward %s: %s", ward_number, exc)

    # 9. Ward GeoJSON Boundary feature (for Leaflet Polygon rendering)
    ward_geojson: Optional[Dict[str, Any]] = None
    try:
        from api.routers.demographics import _load_tenant_ward_geojson
        from api.routers.gis import resolve_boundary_slug
        from models.municipality import MunicipalityProfile
        from models.tenant import Tenant

        t_row = db.query(Tenant).filter(
            (Tenant.subdomain == ctx.effective_tenant_id) | (Tenant.id == ctx.effective_tenant_id)
        ).first()
        slug = resolve_boundary_slug(
            (t_row.subdomain if t_row else None) or ctx.tenant_subdomain or ctx.effective_tenant_id
        )
        prof = ctx.filter_query(db.query(MunicipalityProfile), MunicipalityProfile).first()
        dist_hint = (prof.district if prof and prof.district else "") or ""
        fc = _load_tenant_ward_geojson(
            db=db,
            ctx=ctx,
            explicit_tenant=ctx.tenant_subdomain or ctx.effective_tenant_id,
            slug_override=slug,
            dist_override=dist_hint,
        )
        for feat in (fc.get("features") or []):
            props = feat.get("properties") or {}
            fno = props.get("ward_number") or props.get("WARD") or props.get("wardNo") or props.get("NEW_WARD_N")
            try:
                if fno is not None and int(str(fno).translate(_EN_DIGITS)) == ward_number:
                    ward_geojson = feat
                    break
            except (TypeError, ValueError):
                continue
    except Exception as exc:
        logger.warning("Ward profile GeoJSON lookup failed for ward %s: %s", ward_number, exc)

    return {
        "ward": ward_dict,
        "branch": branch_dict,
        "representatives": representatives_list,
        "employees": employees_list,
        "citizenCharter": charter_list,
        "projects": projects_list,
        "projectSummary": project_summary,
        "demographics": demographics,
        "notices": notices_list,
        "schools": schools_list,
        "healthFacilities": health_list,
        "tourismSites": tourism_list,
        "wardGeoJson": ward_geojson,
    }


@router.get("/{ward_number}")
def get_ward(
    ward_number: int,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    ward = ctx.filter_query(db.query(Ward), Ward).filter(Ward.ward_number == ward_number).first()
    if not ward:
        raise HTTPException(status_code=404, detail="Ward not found")
    d = ward.to_dict()
    rep = ctx.filter_query(db.query(Representative), Representative).filter(
        Representative.ward_no == ward_number,
        Representative.is_current == True
    ).first()
    if rep:
        d["wardChairName"] = rep.name
        d["chairperson"] = rep.name
        if rep.phone:
            d["phone"] = rep.phone
        if rep.email:
            d["email"] = rep.email
        if rep.photo_url:
            d["photoUrl"] = rep.photo_url
    d["wardNo"] = int(ward.ward_number)
    return d


@router.put("/{ward_identifier}")
def update_ward(
    ward_identifier: str,
    payload: Dict[str, Any],
    current_user: User = Depends(require_tenant_roles(*WARD_EDIT_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    ward: Optional[Ward] = None
    if str(ward_identifier).isdigit():
        ward = ctx.filter_query(db.query(Ward), Ward).filter(Ward.ward_number == int(ward_identifier)).first()
    else:
        try:
            uid = uuid.UUID(str(ward_identifier))
            ward = ctx.filter_query(db.query(Ward), Ward).filter(Ward.id == uid).first()
        except ValueError:
            ward = None

    if not ward and payload.get("wardNo") or (not ward and payload.get("wardNumber")):
        wn = int(payload.get("wardNo") or payload.get("wardNumber"))
        ward = ctx.filter_query(db.query(Ward), Ward).filter(Ward.ward_number == wn).first()

    if not ward:
        raise HTTPException(status_code=404, detail="Ward not found")

    ward_number = int(ward.ward_number)
    if ctx.scoped_ward and ward_number != ctx.scoped_ward:
        raise HTTPException(status_code=403, detail="तपाईंलाई अन्य वडाको प्रोफाइल सम्पादन गर्न अनुमति छैन।")

    if "name" in payload and payload["name"] is not None:
        ward.name = str(payload["name"]).strip()
    if "wardChairName" in payload or "chairperson" in payload:
        name = payload.get("wardChairName") if payload.get("wardChairName") is not None else payload.get("chairperson")
        ward.ward_chair_name = name
        ward.chairperson = name
        # Also sync to representative table if exists in the same tenant
        rep = ctx.filter_query(db.query(Representative), Representative).filter(
            Representative.ward_no == ward_number,
            Representative.is_current == True
        ).first()
        if rep:
            if name:
                rep.name = name
            if "phone" in payload and payload["phone"] is not None:
                rep.phone = str(payload["phone"]).strip()
            if "email" in payload and payload["email"] is not None:
                rep.email = str(payload["email"]).strip()

    if "secretary" in payload:
        ward.secretary = payload["secretary"]
    if "phone" in payload:
        ward.phone = payload["phone"]
    if "officeLocation" in payload:
        ward.office_location = payload["officeLocation"]

    # Sync phone/email/description to ward Branch SSOT if present
    try:
        branch_row = ctx.filter_query(db.query(Branch), Branch).filter(
            Branch.type == "ward",
            Branch.ward_number == ward_number
        ).first()
        if branch_row:
            if "phone" in payload and payload["phone"] is not None:
                branch_row.contact_phone = str(payload["phone"]).strip()
            if "email" in payload and payload["email"] is not None:
                branch_row.email = str(payload["email"]).strip()
    except Exception as exc:
        logger.warning("Failed to sync ward branch contact for ward %s: %s", ward_number, exc)

    pop_val = payload.get("totalPopulation") if "totalPopulation" in payload else payload.get("population")
    if pop_val not in (None, ""):
        ward.population = int(float(pop_val))
        ward.total_population = int(float(pop_val))
    if "malePopulation" in payload and payload["malePopulation"] not in (None, ""):
        ward.male_population = int(float(payload["malePopulation"]))
    if "femalePopulation" in payload and payload["femalePopulation"] not in (None, ""):
        ward.female_population = int(float(payload["femalePopulation"]))
    if "households" in payload and payload["households"] not in (None, ""):
        ward.households = int(float(payload["households"]))
    if "literacyRate" in payload and payload["literacyRate"] not in (None, ""):
        ward.literacy_rate = float(payload["literacyRate"])
    if "areaSqKm" in payload and payload["areaSqKm"] not in (None, ""):
        ward.area_sq_km = float(payload["areaSqKm"])
    if "schools" in payload and payload["schools"] not in (None, ""):
        try:
            ward.schools = int(float(payload["schools"]))
        except (TypeError, ValueError):
            pass
    if "healthPosts" in payload and payload["healthPosts"] not in (None, ""):
        try:
            ward.health_posts = int(float(payload["healthPosts"]))
        except (TypeError, ValueError):
            pass
    if "description" in payload:
        ward.description = payload["description"]
    if "mainSettlement" in payload:
        ward.main_settlement = payload["mainSettlement"]
    if "boundaries" in payload and isinstance(payload["boundaries"], dict):
        ward.boundaries = {
            "east": str(payload["boundaries"].get("east") or "").strip(),
            "west": str(payload["boundaries"].get("west") or "").strip(),
            "north": str(payload["boundaries"].get("north") or "").strip(),
            "south": str(payload["boundaries"].get("south") or "").strip(),
        }
    if "centerLat" in payload and payload["centerLat"] not in (None, ""):
        ward.center_lat = float(payload["centerLat"])
    if "centerLng" in payload and payload["centerLng"] not in (None, ""):
        ward.center_lng = float(payload["centerLng"])
    if "panoramaUrl" in payload:
        ward.panorama_url = payload["panoramaUrl"] or None
    if "casteDistribution" in payload and payload["casteDistribution"] is not None:
        ward.caste_distribution = payload["casteDistribution"]
    if "ageDistribution" in payload and payload["ageDistribution"] is not None:
        ward.age_distribution = payload["ageDistribution"]
    if "motherTongues" in payload and payload["motherTongues"] is not None:
        ward.mother_tongues = payload["motherTongues"]

    ward.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(ward)
    return ward.to_dict()


@router.post("")
@router.post("/")
def create_ward(
    payload: Dict[str, Any],
    current_user: User = Depends(require_tenant_roles(*WARD_CREATE_ROLES)),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context)
):
    w_no = int(payload.get("wardNumber", 1))
    existing = ctx.filter_query(db.query(Ward), Ward).filter(Ward.ward_number == w_no).first()
    if existing:
        raise HTTPException(status_code=400, detail="Ward with this number already exists in this municipality")

    new_ward = Ward(
        id=uuid.uuid4(),
        tenant_id=ctx.effective_tenant_id,
        ward_number=w_no,
        name=payload.get("name", f"वडा नं. {w_no}"),
        ward_chair_name=payload.get("wardChairName") or payload.get("chairperson"),
        chairperson=payload.get("chairperson") or payload.get("wardChairName"),
        secretary=payload.get("secretary"),
        phone=payload.get("phone"),
        office_location=payload.get("officeLocation"),
        population=int(payload.get("population", 0)),
        total_population=int(payload.get("population", 0)),
        households=int(payload.get("households", 0)),
        area_sq_km=float(payload.get("areaSqKm", 0)),
        is_active=True,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow()
    )
    db.add(new_ward)
    db.commit()
    db.refresh(new_ward)
    return new_ward.to_dict()
