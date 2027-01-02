from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from schemas.gis import BufferRequest, RiskAnalysisRequest, GeoJSONFeatureCollection, Coordinate
from shapely.geometry import Point
from core.database import get_db
from core.tenant import get_current_tenant, get_tenant_context, TenantContext
from models.tenant import Tenant
from models.municipality import MunicipalityProfile
from models.gis_resources import NaturalResourceMaster, EnvironmentalRiskZone, TourismHeritageMaster, PublicLandMaster
from core.permissions import require_staff_access
from models.infrastructure import Infrastructure
from models.education import School
from models.health import HealthFacility
from models.demographics import Household
from typing import Optional, List, Dict, Any
from fastapi import Body
from sqlalchemy import func, or_
import logging
import math

logger = logging.getLogger(__name__)
import uuid
from datetime import datetime

router = APIRouter(
    prefix="/api/v1/gis",
    tags=["GIS"]
)

import os
import json

DATA_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "data"))
BOUNDARIES_DIR = os.path.join(DATA_DIR, "boundaries")

def resolve_boundary_slug(val: str) -> str:
    import re
    s = (val or "").strip().lower()
    if any(k in s for k in ("gaushala", "7c9f1805")):
        return "gaushala"
    if any(k in s for k in ("benighat", "050b8da4")):
        return "benighatrorang"
    if any(k in s for k in ("galchhi", "galchi", "0cea29fe")):
        return "galchhi"
    if any(k in s for k in ("khadadevi", "khandadevi", "94bf02d3")):
        return "khadadevi"
    if any(k in s for k in ("helambu", "a18b3cde")):
        return "helambu"
    if any(k in s for k in ("melamchi", "e4a22081", "c7a7e816")):
        return "melamchi"
    if any(k in s for k in ("ramechhap", "ramechhapmun", "c65f1379")):
        return "ramechhap"
    if any(k in s for k in ("panchpokhari", "p5digital", "panchpokharimun")):
        return "panchpokhari"
    for suffix in ("rural municipality", "sub-metropolitan", "metropolitan", "municipality", "gaunpalika", "nagarpalika"):
        s = s.replace(suffix, "")
    from core.nepal_master import lookup_nepal_master
    hit = lookup_nepal_master(s)
    if hit and hit.get("slug"):
        return str(hit["slug"])
    clean = re.sub(r"[^a-z0-9]+", "", s)
    return clean

@router.get("/boundary")
def get_tenant_boundary(
    tenant: Tenant = Depends(get_current_tenant),
    db: Session = Depends(get_db)
):
    slug = resolve_boundary_slug(tenant.subdomain or tenant.name_en or str(tenant.id))
    outer_path = os.path.join(BOUNDARIES_DIR, f"{slug}_outer.json")
    
    if os.path.exists(outer_path):
        try:
            with open(outer_path, "r", encoding="utf-8") as f:
                outer_feat = json.load(f)
            return {
                "type": "FeatureCollection",
                "tenant_id": slug,
                "palika_name": tenant.name_np or tenant.name_en,
                "features": [outer_feat]
            }
        except Exception as exc:
            logger.warning("Failed to load GIS outer boundary GeoJSON %s: %s", outer_path, exc)

    # Resolve district hint so duplicate palika names (e.g., Sunkoshi, Tribeni, Madi, Kalika) isolate accurately
    prof = db.query(MunicipalityProfile).filter(
        (MunicipalityProfile.tenant_id == tenant.subdomain) | (MunicipalityProfile.tenant_id == str(tenant.id))
    ).first()
    dist_hint = (prof.district if prof and prof.district else "") or ""

    # Fallback to Nepal 753 outer boundaries dataset
    from api.routers.demographics import _lookup_753_municipality
    feat_753 = _lookup_753_municipality(slug, dist_hint)
    if feat_753:
        return {
            "type": "FeatureCollection",
            "tenant_id": slug,
            "palika_name": tenant.name_np or tenant.name_en,
            "features": [feat_753],
        }

    # Fallback to MunicipalityProfile table if present
    profile = db.query(MunicipalityProfile).filter(MunicipalityProfile.tenant_id == tenant.id).first()
    if profile and isinstance(profile.boundaries, dict) and "coordinates" in str(profile.boundaries):
        return {
            "type": "FeatureCollection",
            "tenant_id": slug,
            "palika_name": tenant.name_np or tenant.name_en,
            "features": [profile.boundaries]
        }
    
    return {
        "type": "FeatureCollection",
        "tenant_id": slug,
        "palika_name": tenant.name_np or tenant.name_en,
        "features": []
    }

@router.get("/ward-boundaries")
def get_ward_boundaries(
    tenant: Tenant = Depends(get_current_tenant),
    db: Session = Depends(get_db)
):
    from api.routers.demographics import _load_tenant_ward_geojson
    slug = resolve_boundary_slug(tenant.subdomain or tenant.name_en or str(tenant.id))
    prof = db.query(MunicipalityProfile).filter(
        (MunicipalityProfile.tenant_id == tenant.subdomain) | (MunicipalityProfile.tenant_id == str(tenant.id))
    ).first()
    dist_hint = (prof.district if prof and prof.district else "") or ""

    return _load_tenant_ward_geojson(
        db=db,
        ctx=None,
        explicit_tenant=tenant.subdomain or str(tenant.id),
        slug_override=slug,
        dist_override=dist_hint,
    )

@router.get("/infrastructure", response_model=GeoJSONFeatureCollection)
def get_infrastructure(
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db)
):
    records = (
        ctx.filter_query(db.query(Infrastructure), Infrastructure)
        .filter(Infrastructure.deleted_at.is_(None))
        .all()
    )
    features = []
    for rec in records:
        if rec.lat is None or rec.lng is None:
            continue
        features.append({
            "type": "Feature",
            "geometry": {
                "type": "Point",
                "coordinates": [float(rec.lng), float(rec.lat)],
            },
            "properties": rec.to_dict(),
        })
    return {
        "type": "FeatureCollection",
        "features": features
    }

@router.get("/facilities")
def get_facilities(
    ward_no: Optional[int] = Query(None),
    facility_type: Optional[str] = Query(None, alias="type"),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db)
):
    results: List[Dict[str, Any]] = []

    if not facility_type or facility_type in ("all", "school"):
        school_q = ctx.filter_query(db.query(School), School).filter(School.deleted_at.is_(None))
        if ward_no is not None:
            school_q = school_q.filter(School.ward_number == ward_no)
        for s in school_q.all():
            if s.latitude is None or s.longitude is None:
                continue
            results.append({
                "id": str(s.id),
                "name": s.name,
                "nameEn": s.name_en or "",
                "code": s.emis_code or "",
                "type": "school",
                "wardNo": s.ward_number or 1,
                "wardNumber": s.ward_number or 1,
                "lat": float(s.latitude),
                "lng": float(s.longitude),
                "contact": s.contact_phone or "",
                "categoryNepali": s.level_details or "विद्यालय",
            })

    if not facility_type or facility_type in ("all", "health", "health_post"):
        health_q = ctx.filter_query(db.query(HealthFacility), HealthFacility).filter(HealthFacility.deleted_at.is_(None))
        if ward_no is not None:
            health_q = health_q.filter(HealthFacility.ward_number == ward_no)
        for h in health_q.all():
            if h.latitude is None or h.longitude is None:
                continue
            results.append({
                "id": str(h.id),
                "name": h.name,
                "nameEn": h.name_en or "",
                "code": str(h.id),
                "type": "health_post",
                "wardNo": h.ward_number or 1,
                "wardNumber": h.ward_number or 1,
                "lat": float(h.latitude),
                "lng": float(h.longitude),
                "contact": h.phone or "",
                "categoryNepali": h.category_nepali or "स्वास्थ्य संस्था",
            })

    if not facility_type or facility_type in ("all", "infrastructure", "bridge"):
        infra_q = ctx.filter_query(db.query(Infrastructure), Infrastructure).filter(Infrastructure.deleted_at.is_(None))
        if ward_no is not None:
            infra_q = infra_q.filter(Infrastructure.ward_number == ward_no)
        for inf in infra_q.all():
            if inf.lat is None or inf.lng is None:
                continue
            results.append({
                "id": str(inf.id),
                "name": inf.name,
                "nameEn": inf.name_en or "",
                "code": inf.project_id or "",
                "type": inf.type or "infrastructure",
                "wardNo": inf.ward_number or 1,
                "wardNumber": inf.ward_number or 1,
                "lat": float(inf.lat),
                "lng": float(inf.lng),
                "contact": "",
                "categoryNepali": inf.condition or "सार्वजनिक पूर्वाधार",
            })

    if not facility_type or facility_type in ("all", "ward_office"):
        from api.routers.demographics import _fetch_tenant_ward_map, _load_tenant_ward_geojson
        ward_map = _fetch_tenant_ward_map(db, ctx)
        geo_centers: Dict[int, List[float]] = {}
        try:
            geo = _load_tenant_ward_geojson(db, ctx)
            for ft in geo.get("features") or []:
                p = ft.get("properties") or {}
                wno = p.get("ward_no")
                ctr = p.get("center")
                if wno and isinstance(ctr, list) and len(ctr) >= 2:
                    geo_centers[int(wno)] = [float(ctr[0]), float(ctr[1])]
        except Exception as exc:
            logger.warning("Failed to extract ward centers from GeoJSON for tenant %s: %s", ctx.effective_tenant_id, exc)

        for wno, w_dict in sorted(ward_map.items()):
            if ward_no is not None and wno != ward_no:
                continue
            lat_val = w_dict.get("centerLat")
            lng_val = w_dict.get("centerLng")
            if (lat_val is None or lng_val is None) and wno in geo_centers:
                lat_val, lng_val = geo_centers[wno][0], geo_centers[wno][1]
            if lat_val is None or lng_val is None:
                continue
            results.append({
                "id": f"w_{wno}",
                "name": w_dict.get("name") or f"वडा नं. {wno} कार्यालय",
                "nameEn": f"Ward {wno} Office",
                "code": f"WARD-{wno:02d}",
                "type": "ward_office",
                "wardNo": wno,
                "wardNumber": wno,
                "lat": float(lat_val),
                "lng": float(lng_val),
                "contact": w_dict.get("phone") or "",
                "chairperson": w_dict.get("wardChairName") or w_dict.get("chairperson") or "",
                "categoryNepali": w_dict.get("officeLocation") or "वडा कार्यालय",
            })

    overrides = _load_point_overrides(db, ctx)
    if overrides:
        for item in results:
            ov = overrides.get(item.get("id"))
            if isinstance(ov, dict) and ov.get("lat") is not None and ov.get("lng") is not None:
                item["lat"] = float(ov["lat"])
                item["lng"] = float(ov["lng"])

    return results


@router.get("/facilities/{facility_id}")
def get_facility_by_id(
    facility_id: str,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Fetch a single GIS facility by ID or code within the active tenant."""
    all_items = get_facilities(ward_no=None, facility_type="all", ctx=ctx, db=db)
    target = facility_id.strip()
    for item in all_items:
        if (
            str(item.get("id")) == target
            or str(item.get("code")) == target
            or f"school-{item.get('id')}" == target
            or f"health-{item.get('id')}" == target
            or f"infra-{item.get('id')}" == target
        ):
            return item
    raise HTTPException(status_code=404, detail="Facility not found")


_GIS_OVERRIDES_KEY = "gis_point_overrides"


def _load_point_overrides(db: Session, ctx: TenantContext) -> Dict[str, Dict[str, Any]]:
    from models.setting import SystemSetting
    row = (
        ctx.filter_query(db.query(SystemSetting), SystemSetting)
        .filter(SystemSetting.key == _GIS_OVERRIDES_KEY)
        .first()
    )
    if not row or not row.value:
        return {}
    try:
        parsed = json.loads(row.value)
        return parsed if isinstance(parsed, dict) else {}
    except Exception:
        return {}


def _set_point_override(
    db: Session,
    ctx: TenantContext,
    point_id: str,
    lat: Optional[float] = None,
    lng: Optional[float] = None,
    remove: bool = False,
) -> None:
    from models.setting import SystemSetting
    row = (
        ctx.filter_query(db.query(SystemSetting), SystemSetting)
        .filter(SystemSetting.key == _GIS_OVERRIDES_KEY)
        .first()
    )
    overrides: Dict[str, Any] = {}
    if row and row.value:
        try:
            parsed = json.loads(row.value)
            if isinstance(parsed, dict):
                overrides = parsed
        except Exception:
            overrides = {}

    if remove:
        if point_id not in overrides:
            return
        overrides.pop(point_id, None)
    else:
        overrides[point_id] = {
            "lat": round(float(lat), 6),
            "lng": round(float(lng), 6),
            "updatedAt": datetime.utcnow().isoformat(),
        }

    serialized = json.dumps(overrides, ensure_ascii=False)
    if row:
        row.value = serialized
        row.updated_at = datetime.utcnow()
        db.add(row)
    else:
        eff_tid = ctx.effective_tenant_id
        if eff_tid in ("all", "*"):
            eff_tid = ctx.tenant_subdomain if (ctx.tenant_subdomain and ctx.tenant_subdomain not in ("all", "*")) else ""
            if not eff_tid:
                raise HTTPException(status_code=400, detail="GIS स्थान सुरक्षित गर्न स्पष्ट पालिका छान्नुहोस्।")
        db.add(
            SystemSetting(
                id=str(uuid.uuid4()),
                tenant_id=eff_tid,
                key=_GIS_OVERRIDES_KEY,
                value=serialized,
                description="Tenant-isolated GIS 2D & 3D point location overrides",
            )
        )


@router.get("/location-overrides")
def get_location_overrides(
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """सक्रिय पालिकाका सम्पादित 2D/3D GIS बिन्दु स्थानहरू प्राप्त गर्नुहोस्"""
    return _load_point_overrides(db, ctx)

@router.post("/buffer-analysis")
def calculate_buffer(request: BufferRequest):
    # Geodesic buffer calculation using shapely
    # Note: A real implementation would project to a local CRS, buffer, and project back
    # Here we do a simplified buffer for demonstration
    point = Point(request.lng, request.lat)
    # Approx degrees for meters
    buffer_degrees = request.buffer_meters / 111320.0 
    buffered_polygon = point.buffer(buffer_degrees)
    
    return {
        "type": "Polygon",
        "coordinates": [list(buffered_polygon.exterior.coords)]
    }

@router.post("/risk-zoning")
def analyze_risk(
    request: RiskAnalysisRequest,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db)
):
    hh_base = ctx.filter_query(db.query(Household), Household).filter(
        Household.deleted_at.is_(None),
        Household.ward_number == request.ward_no
    )
    total_households = hh_base.count()
    affected_households = hh_base.filter(
        or_(
            Household.is_at_risk.is_(True),
            Household.is_riverbank_house.is_(True),
            func.lower(func.coalesce(Household.risk_level, "")).in_(["high", "critical", "medium"])
        )
    ).count()

    risk_q = ctx.filter_query(db.query(EnvironmentalRiskZone), EnvironmentalRiskZone)
    if request.hazard_type and request.hazard_type.lower() != "all":
        risk_q = risk_q.filter(
            func.lower(EnvironmentalRiskZone.risk_type).like(f"%{request.hazard_type.strip().lower()}%")
        )
    zones = risk_q.all()
    high_zones = sum(1 for z in zones if (z.severity_level or "").lower() in ("high", "critical"))

    if high_zones > 0 or affected_households >= 50:
        risk_level = "high"
    elif affected_households > 0 or len(zones) > 0:
        risk_level = "medium"
    else:
        risk_level = "low"

    return {
        "ward": request.ward_no,
        "hazard_type": request.hazard_type or "all",
        "risk_level": risk_level,
        "affected_households": affected_households,
        "total_ward_households": total_households,
        "risk_zones_count": len(zones)
    }

def _parse_uuid_safe(val: str) -> Optional[uuid.UUID]:
    try:
        return uuid.UUID(str(val).strip())
    except (ValueError, TypeError, AttributeError):
        return None


@router.put("/facilities/{id}/location")
def update_facility_location(
    id: str,
    request: Coordinate,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
    _user=Depends(require_staff_access)
):
    import re
    if not (-90.0 <= float(request.lat) <= 90.0 and -180.0 <= float(request.lng) <= 180.0):
        raise HTTPException(status_code=400, detail="अमान्य अक्षांश/देशान्तर (Invalid GPS coordinates)")

    lat_val = round(float(request.lat), 6)
    lng_val = round(float(request.lng), 6)
    point_id = str(id or "").strip()
    if not point_id:
        raise HTTPException(status_code=400, detail="बिन्दुको ID आवश्यक छ।")

    def _finish(ftype: str, storage: str = "database") -> Dict[str, Any]:
        if storage == "database":
            _set_point_override(db, ctx, point_id, remove=True)
        db.commit()
        return {
            "message": "Location updated successfully",
            "id": point_id,
            "lat": lat_val,
            "lng": lng_val,
            "facility_type": ftype,
            "storage": storage,
        }

    # 1. Ward offices (w_1 .. w_33)
    ward_match = re.match(r"^w_(\d+)$", point_id)
    if ward_match:
        from models.ward import Ward
        w_no = int(ward_match.group(1))
        ward_row = ctx.filter_query(db.query(Ward), Ward).filter(Ward.ward_number == w_no).first()
        if ward_row:
            ward_row.center_lat = lat_val
            ward_row.center_lng = lng_val
            ward_row.updated_at = datetime.utcnow()
            db.add(ward_row)
            return _finish("ward_office")

    # 2. Sensors (sensor-<id/sensorId> or direct sensor id)
    if point_id.startswith("sensor-") or point_id.startswith("SNS"):
        from models.sensor import Sensor
        raw_sid = point_id[len("sensor-"):] if point_id.startswith("sensor-") else point_id
        sensor_row = (
            ctx.filter_query(db.query(Sensor), Sensor)
            .filter(or_(Sensor.id == raw_sid, Sensor.sensor_id == raw_sid))
            .first()
        )
        if sensor_row:
            sensor_row.latitude = lat_val
            sensor_row.longitude = lng_val
            sensor_row.updated_at = datetime.utcnow()
            db.add(sensor_row)
            return _finish("sensor")

    # 3. Direct String-PK domain models by prefix
    if point_id.startswith("dest-"):
        from models.tourism import Destination
        dest_row = ctx.filter_query(db.query(Destination), Destination).filter(Destination.id == point_id[5:]).first()
        if dest_row:
            dest_row.lat = lat_val
            dest_row.lng = lng_val
            db.add(dest_row)
            return _finish("viewpoint")

    if point_id.startswith("coop-"):
        from models.cooperative import Cooperative
        coop_row = ctx.filter_query(db.query(Cooperative), Cooperative).filter(Cooperative.id == point_id[5:]).first()
        if coop_row:
            coop_row.latitude = lat_val
            coop_row.longitude = lng_val
            db.add(coop_row)
            return _finish("cooperative")

    if point_id.startswith("prj-"):
        from models.project import Project
        prj_row = ctx.filter_query(db.query(Project), Project).filter(Project.id == point_id[4:]).first()
        if prj_row:
            prj_row.latitude = lat_val
            prj_row.longitude = lng_val
            db.add(prj_row)
            return _finish("project")

    if point_id.startswith("bps-"):
        from models.building_permit import BuildingPermit
        bps_row = ctx.filter_query(db.query(BuildingPermit), BuildingPermit).filter(BuildingPermit.id == point_id[4:]).first()
        if bps_row:
            bps_row.gps_lat = lat_val
            bps_row.gps_lon = lng_val
            db.add(bps_row)
            return _finish("building_permit")

    if point_id.startswith("nat-"):
        nat_row = ctx.filter_query(db.query(NaturalResourceMaster), NaturalResourceMaster).filter(NaturalResourceMaster.id == point_id[4:]).first()
        if nat_row:
            geom = nat_row.gis_geometry if isinstance(nat_row.gis_geometry, dict) else {}
            if not geom or geom.get("type") == "Point":
                nat_row.gis_geometry = {"type": "Point", "coordinates": [lng_val, lat_val]}
                db.add(nat_row)
                return _finish("natural_resource")

    # 4. Shelters (UUID PK with shelter- prefix)
    if point_id.startswith("shelter-"):
        from models.disaster import Shelter
        s_uuid = _parse_uuid_safe(point_id[8:])
        if s_uuid is not None:
            sh_row = ctx.filter_query(db.query(Shelter), Shelter).filter(Shelter.id == s_uuid).first()
            if sh_row:
                sh_row.lat = lat_val
                sh_row.lng = lng_val
                db.add(sh_row)
                return _finish("shelter")

    # 5. Complaints (by complaint_no or UUID)
    from models.complaint import Complaint
    comp_uuid = _parse_uuid_safe(point_id[4:] if point_id.startswith("CMP-") else point_id)
    comp_q = ctx.filter_query(db.query(Complaint), Complaint)
    comp_row = (
        comp_q.filter(or_(Complaint.complaint_no == point_id, Complaint.id == comp_uuid)).first()
        if comp_uuid is not None
        else comp_q.filter(Complaint.complaint_no == point_id).first()
    )
    if comp_row:
        comp_row.latitude = lat_val
        comp_row.longitude = lng_val
        db.add(comp_row)
        return _finish("complaint")

    # 6. HealthFacility (String PK)
    raw_health_id = point_id[7:] if point_id.startswith("health-") else point_id
    health = ctx.filter_query(
        db.query(HealthFacility).filter(HealthFacility.id.in_([point_id, raw_health_id]), HealthFacility.deleted_at.is_(None)),
        HealthFacility
    ).first()
    if health:
        health.latitude = lat_val
        health.longitude = lng_val
        health.updated_at = datetime.utcnow()
        db.add(health)
        return _finish("health_post")

    # 7. School & Infrastructure (UUID PK with optional school-/infra- prefix)
    raw_uuid_str = point_id
    for pref in ("school-", "infra-"):
        if raw_uuid_str.startswith(pref):
            raw_uuid_str = raw_uuid_str[len(pref):]
            break
    parsed_uuid = _parse_uuid_safe(raw_uuid_str)
    if parsed_uuid is not None:
        school = ctx.filter_query(
            db.query(School).filter(School.id == parsed_uuid, School.deleted_at.is_(None)),
            School
        ).first()
        if school:
            school.latitude = lat_val
            school.longitude = lng_val
            school.updated_at = datetime.utcnow()
            db.add(school)
            return _finish("school")

        infra = ctx.filter_query(
            db.query(Infrastructure).filter(Infrastructure.id == parsed_uuid, Infrastructure.deleted_at.is_(None)),
            Infrastructure
        ).first()
        if infra:
            infra.lat = lat_val
            infra.lng = lng_val
            infra.updated_at = datetime.utcnow()
            db.add(infra)
            return _finish("infrastructure")

    # 8. Universal tenant-scoped override fallback for hotels, agri, trail, waypoints, risk polygons, landmarks, etc.
    _set_point_override(db, ctx, point_id, lat=lat_val, lng=lng_val, remove=False)
    return _finish("custom_override", storage="override")


# ==========================================
# ENVIRONMENTAL RISKS (वातावरणीय तथा विपद् जोखिम)
# ==========================================

@router.get("/environmental-risks")
def get_environmental_risks(
    risk_type: Optional[str] = Query(None),
    severity_level: Optional[str] = Query(None),
    mitigation_status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db)
):
    query = ctx.filter_query(db.query(EnvironmentalRiskZone), EnvironmentalRiskZone)
    if risk_type and risk_type != 'all':
        query = query.filter(EnvironmentalRiskZone.risk_type == risk_type)
    if severity_level and severity_level != 'all':
        query = query.filter(EnvironmentalRiskZone.severity_level == severity_level)
    if mitigation_status and mitigation_status != 'all':
        query = query.filter(EnvironmentalRiskZone.mitigation_status == mitigation_status)
    if search and search.strip():
        term = f"%{search.strip().lower()}%"
        query = query.filter(
            or_(
                func.lower(EnvironmentalRiskZone.risk_type).like(term),
                func.lower(EnvironmentalRiskZone.severity_level).like(term),
                func.lower(EnvironmentalRiskZone.mitigation_status).like(term)
            )
        )
    records = query.order_by(EnvironmentalRiskZone.created_at.desc()).all()
    return [r.to_dict() for r in records]


@router.get("/environmental-risks/geojson")
def get_environmental_risks_geojson(
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db)
):
    records = ctx.filter_query(db.query(EnvironmentalRiskZone), EnvironmentalRiskZone).all()
    return {
        "type": "FeatureCollection",
        "features": [r.to_geojson_feature() for r in records]
    }


@router.get("/environmental-risks/stats")
def get_environmental_risks_stats(
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db)
):
    base_q = ctx.filter_query(db.query(EnvironmentalRiskZone), EnvironmentalRiskZone)
    total = base_q.count()
    high_extreme = base_q.filter(EnvironmentalRiskZone.severity_level.in_(['High', 'Extreme', 'उच्च', 'अति उच्च'])).count()
    mitigated = base_q.filter(EnvironmentalRiskZone.mitigation_status.in_(['Mitigated', 'निवारण गरिएको', 'Early Warning Installed'])).count()
    in_progress = base_q.filter(EnvironmentalRiskZone.mitigation_status.in_(['In Progress', 'कार्य प्रगतिमा', 'Monitoring'])).count()
    
    return {
        "totalRisks": total,
        "highOrExtreme": high_extreme,
        "mitigated": mitigated,
        "inProgress": in_progress,
    }


@router.get("/environmental-risks/{id}")
def get_environmental_risk(
    id: str,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db)
):
    record = ctx.filter_query(db.query(EnvironmentalRiskZone).filter(EnvironmentalRiskZone.id == id), EnvironmentalRiskZone).first()
    if not record:
        raise HTTPException(status_code=404, detail="Environmental risk record not found")
    return record.to_dict()


@router.post("/environmental-risks", dependencies=[Depends(require_staff_access)])
def create_environmental_risk(
    data: Dict[str, Any] = Body(...),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db)
):
    rec_id = data.get("id") or f"RISK-{uuid.uuid4().hex[:8].upper()}"
    new_rec = EnvironmentalRiskZone(
        id=rec_id,
        tenant_id=ctx.effective_tenant_id,
        risk_type=data.get("risk_type") or data.get("riskType") or "Landslide",
        severity_level=data.get("severity_level") or data.get("severityLevel") or "High",
        mitigation_status=data.get("mitigation_status") or data.get("mitigationStatus") or "Monitoring",
        gis_polygon=data.get("gis_polygon") or data.get("gisPolygon") or {"type": "Polygon", "coordinates": []}
    )
    db.add(new_rec)
    db.commit()
    db.refresh(new_rec)
    return new_rec.to_dict()


@router.put("/environmental-risks/{id}", dependencies=[Depends(require_staff_access)])
def update_environmental_risk(
    id: str,
    data: Dict[str, Any] = Body(...),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db)
):
    record = ctx.filter_query(db.query(EnvironmentalRiskZone).filter(EnvironmentalRiskZone.id == id), EnvironmentalRiskZone).first()
    if not record:
        raise HTTPException(status_code=404, detail="Environmental risk record not found")
    
    if "risk_type" in data or "riskType" in data:
        record.risk_type = data.get("risk_type") or data.get("riskType")
    if "severity_level" in data or "severityLevel" in data:
        record.severity_level = data.get("severity_level") or data.get("severityLevel")
    if "mitigation_status" in data or "mitigationStatus" in data:
        record.mitigation_status = data.get("mitigation_status") or data.get("mitigationStatus")
    if "gis_polygon" in data or "gisPolygon" in data:
        record.gis_polygon = data.get("gis_polygon") or data.get("gisPolygon")
    
    record.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(record)
    return record.to_dict()


@router.delete("/environmental-risks/{id}", dependencies=[Depends(require_staff_access)])
def delete_environmental_risk(
    id: str,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db)
):
    record = ctx.filter_query(db.query(EnvironmentalRiskZone).filter(EnvironmentalRiskZone.id == id), EnvironmentalRiskZone).first()
    if not record:
        raise HTTPException(status_code=404, detail="Environmental risk record not found")
    db.delete(record)
    db.commit()
    return {"success": True, "message": "Environmental risk deleted successfully"}


# ==========================================
# NATURAL RESOURCES (प्राकृतिक स्रोत तथा जलाधार)
# ==========================================

@router.get("/natural-resources")
def get_natural_resources(
    resource_type: Optional[str] = Query(None),
    ward_id: Optional[str] = Query(None),
    conservation_status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db)
):
    query = ctx.filter_query(db.query(NaturalResourceMaster), NaturalResourceMaster)
    if resource_type and resource_type != 'all':
        query = query.filter(NaturalResourceMaster.resource_type == resource_type)
    if ward_id and ward_id != 'all':
        query = query.filter(NaturalResourceMaster.ward_id == str(ward_id))
    if conservation_status and conservation_status != 'all':
        query = query.filter(NaturalResourceMaster.conservation_status == conservation_status)
    if search and search.strip():
        term = f"%{search.strip().lower()}%"
        query = query.filter(
            or_(
                func.lower(NaturalResourceMaster.name).like(term),
                func.lower(NaturalResourceMaster.resource_type).like(term),
                func.lower(NaturalResourceMaster.conservation_status).like(term)
            )
        )
    records = query.order_by(NaturalResourceMaster.created_at.desc()).all()
    return [r.to_dict() for r in records]


@router.get("/natural-resources/geojson")
def get_natural_resources_geojson(
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db)
):
    records = ctx.filter_query(db.query(NaturalResourceMaster), NaturalResourceMaster).all()
    return {
        "type": "FeatureCollection",
        "features": [r.to_geojson_feature() for r in records]
    }


@router.get("/natural-resources/stats")
def get_natural_resources_stats(
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db)
):
    base_q = ctx.filter_query(db.query(NaturalResourceMaster), NaturalResourceMaster)
    total = base_q.count()
    protected = base_q.filter(NaturalResourceMaster.conservation_status.in_(['Protected', 'संरक्षित', 'National Park Area'])).count()
    community_managed = base_q.filter(NaturalResourceMaster.conservation_status.in_(['Community Managed', 'सामुदायिक व्यवस्थापन'])).count()
    water_bodies = base_q.filter(NaturalResourceMaster.resource_type.in_(['River', 'River/Stream', 'Glacial Lake', 'Wetland', 'Spring', 'खोला/जलाधार', 'ताल/कुण्ड'])).count()
    
    return {
        "totalResources": total,
        "protected": protected,
        "communityManaged": community_managed,
        "waterBodies": water_bodies,
    }


@router.get("/natural-resources/{id}")
def get_natural_resource(
    id: str,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db)
):
    record = ctx.filter_query(db.query(NaturalResourceMaster).filter(NaturalResourceMaster.id == id), NaturalResourceMaster).first()
    if not record:
        raise HTTPException(status_code=404, detail="Natural resource record not found")
    return record.to_dict()


@router.post("/natural-resources", dependencies=[Depends(require_staff_access)])
def create_natural_resource(
    data: Dict[str, Any] = Body(...),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db)
):
    rec_id = data.get("id") or f"NAT-{uuid.uuid4().hex[:8].upper()}"
    new_rec = NaturalResourceMaster(
        id=rec_id,
        tenant_id=ctx.effective_tenant_id,
        resource_type=data.get("resource_type") or data.get("resourceType") or "Community Forest",
        name=data.get("name") or "नयाँ प्राकृतिक स्रोत",
        ward_id=str(data.get("ward_id") or data.get("wardId") or "1"),
        area_or_length=float(data.get("area_or_length") or data.get("areaOrLength") or 0.0),
        conservation_status=data.get("conservation_status") or data.get("conservationStatus") or "Community Managed",
        management_committee_id=data.get("management_committee_id") or data.get("managementCommitteeId"),
        gis_geometry=data.get("gis_geometry") or data.get("gisGeometry") or {"type": "Point", "coordinates": [85.7142, 28.0415]}
    )
    db.add(new_rec)
    db.commit()
    db.refresh(new_rec)
    return new_rec.to_dict()


@router.put("/natural-resources/{id}", dependencies=[Depends(require_staff_access)])
def update_natural_resource(
    id: str,
    data: Dict[str, Any] = Body(...),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db)
):
    record = ctx.filter_query(db.query(NaturalResourceMaster).filter(NaturalResourceMaster.id == id), NaturalResourceMaster).first()
    if not record:
        raise HTTPException(status_code=404, detail="Natural resource record not found")
    
    if "name" in data:
        record.name = data["name"]
    if "resource_type" in data or "resourceType" in data:
        record.resource_type = data.get("resource_type") or data.get("resourceType")
    if "ward_id" in data or "wardId" in data:
        record.ward_id = str(data.get("ward_id") or data.get("wardId"))
    if "area_or_length" in data or "areaOrLength" in data:
        record.area_or_length = float(data.get("area_or_length") or data.get("areaOrLength"))
    if "conservation_status" in data or "conservationStatus" in data:
        record.conservation_status = data.get("conservation_status") or data.get("conservationStatus")
    if "management_committee_id" in data or "managementCommitteeId" in data:
        record.management_committee_id = data.get("management_committee_id") or data.get("managementCommitteeId")
    if "gis_geometry" in data or "gisGeometry" in data:
        record.gis_geometry = data.get("gis_geometry") or data.get("gisGeometry")
    
    record.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(record)
    return record.to_dict()


@router.delete("/natural-resources/{id}", dependencies=[Depends(require_staff_access)])
def delete_natural_resource(
    id: str,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db)
):
    record = ctx.filter_query(db.query(NaturalResourceMaster).filter(NaturalResourceMaster.id == id), NaturalResourceMaster).first()
    if not record:
        raise HTTPException(status_code=404, detail="Natural resource record not found")
    db.delete(record)
    db.commit()
    return {"success": True, "message": "Natural resource deleted successfully"}
