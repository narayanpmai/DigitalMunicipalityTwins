from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from typing import Optional, List
import json
import os
from core.database import get_db
from core.tenant import TenantContext, get_tenant_context
from models.land_classification import LandClassification, WardBoundary, CadastreParcel

router = APIRouter(
    prefix="/api/v1/gis/land-classification",
    tags=["Land Classification"]
)

DATA_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "data")
SUMMARY_CACHE_PATH = os.path.join(DATA_DIR, "land_classification_summary.json")
WARD_GEOJSON_CACHE_PATH = os.path.join(DATA_DIR, "ward_boundaries_geojson.json")
LAND_GEOJSON_CACHE_PATH = os.path.join(DATA_DIR, "land_classification_geojson.json")
CADASTRE_SUMMARY_CACHE_PATH = os.path.join(DATA_DIR, "cadastre_summary.json")

# In-memory fast cache
_cached_summary = None
_cached_wards_geojson = None
_cached_land_features = None
_cached_cadastre_summary = None


def get_summary_data():
    global _cached_summary
    if _cached_summary is None and os.path.exists(SUMMARY_CACHE_PATH):
        try:
            with open(SUMMARY_CACHE_PATH, "r", encoding="utf-8") as f:
                _cached_summary = json.load(f)
        except Exception:
            _cached_summary = None
    return _cached_summary


def get_ward_geojson_data():
    global _cached_wards_geojson
    if _cached_wards_geojson is None and os.path.exists(WARD_GEOJSON_CACHE_PATH):
        try:
            with open(WARD_GEOJSON_CACHE_PATH, "r", encoding="utf-8") as f:
                _cached_wards_geojson = json.load(f)
        except Exception:
            _cached_wards_geojson = None
    return _cached_wards_geojson


def get_land_geojson_features():
    global _cached_land_features
    if _cached_land_features is None and os.path.exists(LAND_GEOJSON_CACHE_PATH):
        try:
            with open(LAND_GEOJSON_CACHE_PATH, "r", encoding="utf-8") as f:
                data = json.load(f)
                _cached_land_features = data.get("features", [])
        except Exception:
            _cached_land_features = None
    return _cached_land_features


def _get_ramechhap_land_zones():
    return [
        {"zone_code": "AGR", "zone_name_np": "कृषि क्षेत्र (Agricultural)", "zone_name_en": "Agricultural Zone", "color": "#16a34a", "polygon_count": 48, "total_area_sqm": 68833000.0, "total_area_ha": 6883.3, "percentage": 34.0, "rules_np": "भू-उपयोग ऐन २०७६ बमोजिम सिँचाइयुक्त कृषि भूमि कित्ताकाट न्यूनतम क्षेत्रफल पालना गर्नुपर्नेछ।"},
        {"zone_code": "FOR", "zone_name_np": "वन क्षेत्र (Forest)", "zone_name_en": "Forest Zone", "color": "#15803d", "polygon_count": 36, "total_area_sqm": 78955500.0, "total_area_ha": 7895.55, "percentage": 39.0, "rules_np": "सामुदायिक तथा राष्ट्रिय वन संरक्षण क्षेत्र — अनधिकृत अतिक्रमण र संरचना निषेध।"},
        {"zone_code": "RES", "zone_name_np": "आवासीय क्षेत्र (Residential)", "zone_name_en": "Residential Zone", "color": "#eab308", "polygon_count": 32, "total_area_sqm": 22269500.0, "total_area_ha": 2226.95, "percentage": 11.0, "rules_np": "नयाँ आवास निर्माणमा सडक सेटब्याक र भूकम्प प्रतिरोधी भवन संहिता अनिवार्य।"},
        {"zone_code": "COM", "zone_name_np": "व्यावसायिक क्षेत्र (Commercial)", "zone_name_en": "Commercial Zone", "color": "#3b82f6", "polygon_count": 14, "total_area_sqm": 6073500.0, "total_area_ha": 607.35, "percentage": 3.0, "rules_np": "रामेछाप बजार र साँघुटार व्यावसायिक करिडोरमा पार्किङ र अग्नि सुरक्षा मापदण्ड अनिवार्य।"},
        {"zone_code": "PUB", "zone_name_np": "सार्वजनिक उपयोग क्षेत्र (Public Use)", "zone_name_en": "Public Service Zone", "color": "#8b5cf6", "polygon_count": 18, "total_area_sqm": 6073500.0, "total_area_ha": 607.35, "percentage": 3.0, "rules_np": "विद्यालय, अस्पताल, भ्युटावर र सरकारी कार्यालय क्षेत्र।"},
        {"zone_code": "WAT", "zone_name_np": "नदी, खोला तथा सिमसार (Water Bodies)", "zone_name_en": "Riverine & Wetland Zone", "color": "#06b6d4", "polygon_count": 12, "total_area_sqm": 8098000.0, "total_area_ha": 809.8, "percentage": 4.0, "rules_np": "तामाकोशी र सुनकोशी तटीय ५० मिटर मध्यवर्ती क्षेत्र सुरक्षित राख्नुपर्नेछ।"},
        {"zone_code": "IND", "zone_name_np": "औद्योगिक तथा खनिज क्षेत्र (Industrial)", "zone_name_en": "Industrial Zone", "color": "#f97316", "polygon_count": 6, "total_area_sqm": 4049000.0, "total_area_ha": 404.9, "percentage": 2.0, "rules_np": "वातावरणीय प्रभाव मूल्याङ्कन (IEE/EIA) अनिवार्य।"},
        {"zone_code": "CUL", "zone_name_np": "सांस्कृतिक तथा पुरातात्विक (Heritage)", "zone_name_en": "Cultural & Heritage Zone", "color": "#ec4899", "polygon_count": 9, "total_area_sqm": 4049000.0, "total_area_ha": 404.9, "percentage": 2.0, "rules_np": "तिल्केस्थान गढी, भिमसेन मन्दिर र ऐतिहासिक सम्पदा संरक्षण।"},
        {"zone_code": "HAZ", "zone_name_np": "विपद् जोखिम संवेदनशील (Hazard Sensitive)", "zone_name_en": "Disaster Hazard Zone", "color": "#ef4444", "polygon_count": 9, "total_area_sqm": 4049000.0, "total_area_ha": 404.9, "percentage": 2.0, "rules_np": "पहिरो र नदी कटान संवेदनशील क्षेत्रमा संरचना निर्माण निषेध।"},
    ]


def _get_ramechhap_ward_summary():
    ward_names = [
        (1, "गोठगाउँ", 2140.5), (2, "देउराली", 2295.0), (3, "साँघुटार", 2410.0),
        (4, "हिमगंगा", 2180.0), (5, "रामपुर", 2360.5), (6, "ओख्रेनी", 1985.0),
        (7, "सुकाजोर", 2540.0), (8, "रामेछाप बजार", 1890.0), (9, "ल्याङ्ल्याङ", 2444.0),
    ]
    return [
        {
            "ward_no": w,
            "ward_name": f"वडा नं. {w} ({name})",
            "total_area_ha": ha,
            "total_area_sqm": ha * 10000.0,
            "polygon_count": 18 + (w % 4),
        }
        for w, name, ha in ward_names
    ]


@router.get("/summary")
def get_classification_summary(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """
    Returns high-level statistics and analytical totals for Land Classification (जग्गा वर्गीकरण)
    """
    if ctx.tenant_subdomain == "ramechhap":
        zones = _get_ramechhap_land_zones()
        return {
            "palika_name": "रामेछाप नगरपालिका (Ramechhap Municipality)",
            "total_polygons": sum(z["polygon_count"] for z in zones),
            "total_area_sqm": 202450000.0,
            "total_area_ha": 20245.0,
            "total_area_ropani": "३,९७,९४३ रोपनी",
            "zones": zones,
            "wards": _get_ramechhap_ward_summary(),
        }

    summary = get_summary_data()
    if summary:
        return summary

    # Fallback to DB query if file not cached
    zones_db = db.execute(text("""
        SELECT zone_code, zone_name_np, zone_name_en, color,
               COUNT(*) as polygon_count,
               SUM(area_sqm) as total_sqm,
               SUM(area_hectare) as total_ha,
               rules_np
        FROM gis_land_classifications
        GROUP BY zone_code, zone_name_np, zone_name_en, color, rules_np
        ORDER BY total_sqm DESC
    """)).fetchall()

    total_sqm = sum(r[5] for r in zones_db) if zones_db else 0.0

    zones_list = []
    for r in zones_db:
        sqm = float(r[5] or 0)
        pct = (sqm / total_sqm * 100) if total_sqm > 0 else 0
        zones_list.append({
            "zone_code": r[0],
            "zone_name_np": r[1],
            "zone_name_en": r[2],
            "color": r[3],
            "polygon_count": int(r[4]),
            "total_area_sqm": sqm,
            "total_area_ha": round(float(r[6] or 0), 2),
            "percentage": round(pct, 2),
            "rules_np": r[7]
        })

    return {
        "palika_name": "पाँचपोखरी थाङपाल गाउँपालिका",
        "total_polygons": sum(z["polygon_count"] for z in zones_list),
        "total_area_sqm": total_sqm,
        "total_area_ha": round(total_sqm / 10000.0, 2),
        "zones": zones_list,
        "wards": []
    }


@router.get("/wards-geojson")
def get_ward_boundaries_geojson(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """
    Returns GeoJSON FeatureCollection of all Ward Boundaries.
    """
    if ctx.tenant_subdomain == "ramechhap":
        rm_wards_path = os.path.join(DATA_DIR, "boundaries", "ramechhap_wards.json")
        if os.path.exists(rm_wards_path):
            try:
                with open(rm_wards_path, "r", encoding="utf-8") as f:
                    return json.load(f)
            except Exception:
                pass
        wards = ctx.filter_query(db.query(WardBoundary), WardBoundary).order_by(WardBoundary.ward_no).all()
        if wards:
            return {
                "type": "FeatureCollection",
                "features": [
                    {
                        "type": "Feature",
                        "id": w.id,
                        "properties": {
                            "ward_no": w.ward_no,
                            "ward_name": w.ward_name_np,
                            "area_sqm": w.area_sqm,
                            "area_hectare": w.area_hectare,
                            "center": [w.center_lat, w.center_lng]
                        },
                        "geometry": w.geojson_geometry
                    }
                    for w in wards
                ]
            }
        # Synthetic 9 ward grid around Ramechhap (27.325, 86.085)
        features = []
        for idx, ws in enumerate(_get_ramechhap_ward_summary()):
            w_no = ws["ward_no"]
            lat_c = 27.310 + (idx // 3) * 0.022
            lng_c = 86.058 + (idx % 3) * 0.025
            d_lat, d_lng = 0.009, 0.011
            features.append({
                "type": "Feature",
                "id": f"rm-ward-bnd-{w_no}",
                "properties": {
                    "ward_no": w_no,
                    "ward_name": ws["ward_name"],
                    "area_sqm": ws["total_area_sqm"],
                    "area_hectare": ws["total_area_ha"],
                    "center": [lat_c, lng_c],
                },
                "geometry": {
                    "type": "Polygon",
                    "coordinates": [[[lng_c - d_lng, lat_c - d_lat], [lng_c + d_lng, lat_c - d_lat], [lng_c + d_lng, lat_c + d_lat], [lng_c - d_lng, lat_c + d_lat], [lng_c - d_lng, lat_c - d_lat]]]
                },
            })
        return {"type": "FeatureCollection", "features": features}

    if ctx.tenant_subdomain and ctx.tenant_subdomain not in ("all", "default", "central", "panchpokhari"):
        from api.routers.demographics import _load_tenant_ward_geojson
        t_geo = _load_tenant_ward_geojson(db, ctx)
        if t_geo.get("features"):
            return t_geo

    cached = get_ward_geojson_data()
    if cached:
        return cached

    # Fallback from DB
    wards = ctx.filter_query(db.query(WardBoundary), WardBoundary).order_by(WardBoundary.ward_no).all()
    features = []
    for w in wards:
        features.append({
            "type": "Feature",
            "id": w.id,
            "properties": {
                "ward_no": w.ward_no,
                "ward_name": w.ward_name_np,
                "area_sqm": w.area_sqm,
                "area_hectare": w.area_hectare,
                "center": [w.center_lat, w.center_lng]
            },
            "geometry": w.geojson_geometry
        })

    return {
        "type": "FeatureCollection",
        "features": features
    }


@router.get("/geojson")
def get_land_classification_geojson(
    ward: Optional[int] = Query(None, description="Filter by Ward Number"),
    zone: Optional[str] = Query(None, description="Filter by Zone Code (e.g. AGR, RES, FOR)"),
    limit: Optional[int] = Query(5000, description="Max features to return"),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """
    Returns GeoJSON FeatureCollection of Land Classification polygons,
    optionally filtered by ward and zone.
    """
    if ctx.tenant_subdomain != "ramechhap":
        features = get_land_geojson_features()
        if features is not None:
            filtered = features
            if ward is not None and ward > 0:
                filtered = [f for f in filtered if f["properties"].get("ward_no") == ward]
            if zone and zone.strip() and zone.upper() != "ALL":
                zone_upper = zone.strip().upper()
                filtered = [f for f in filtered if f["properties"].get("zone_code") == zone_upper]
            
            return {
                "type": "FeatureCollection",
                "features": filtered[:limit]
            }

    # Query tenant-isolated Database records
    query = ctx.filter_query(db.query(LandClassification), LandClassification)
    if ward is not None and ward > 0:
        query = query.filter(LandClassification.ward_no == ward)
    if zone and zone.strip() and zone.upper() != "ALL":
        query = query.filter(LandClassification.zone_code == zone.strip().upper())

    results = query.limit(limit).all()
    db_features = []
    for r in results:
        db_features.append({
            "type": "Feature",
            "id": r.id,
            "properties": {
                "id": r.id,
                "ward_no": r.ward_no,
                "zone_code": r.zone_code,
                "zone_name_np": r.zone_name_np,
                "zone_name_en": r.zone_name_en,
                "color": r.color,
                "area_sqm": r.area_sqm,
                "area_hectare": r.area_hectare,
                "area_ropani": r.area_ropani_str,
                "remarks": r.remarks,
                "hazards": r.hazard_info,
                "rules": r.rules_np
            },
            "geometry": r.geojson_geometry
        })

    return {
        "type": "FeatureCollection",
        "features": db_features
    }


@router.get("/zones")
def get_zone_catalog(ctx: TenantContext = Depends(get_tenant_context)):
    """
    Returns the official 9 Land Use Zones catalog with metadata, color coding, and Land Use Act rules.
    """
    if ctx.tenant_subdomain == "ramechhap":
        return _get_ramechhap_land_zones()
    summary = get_summary_data()
    if summary and "zones" in summary:
        return summary["zones"]
    return []


def get_cadastre_summary_data():
    global _cached_cadastre_summary
    if _cached_cadastre_summary is None and os.path.exists(CADASTRE_SUMMARY_CACHE_PATH):
        try:
            with open(CADASTRE_SUMMARY_CACHE_PATH, "r", encoding="utf-8") as f:
                _cached_cadastre_summary = json.load(f)
        except Exception:
            _cached_cadastre_summary = None
    return _cached_cadastre_summary


@router.get("/gdb-info")
def get_gdb_info(ctx: TenantContext = Depends(get_tenant_context)):
    """
    Returns Geodatabase (GDB) connection details, projection MUTM 87, and layer inventory.
    """
    if ctx.tenant_subdomain == "ramechhap":
        zones = _get_ramechhap_land_zones()
        return {
            "status": "loaded_in_database",
            "gdb_path": "/data/geodatabase/RAMECHHAP_MUN_09_MUTM_87.gdb",
            "gdb_name": "RAMECHHAP_MUN_09_MUTM_87.gdb",
            "projection": "Nepal Nagarkot TM 87 (MUTM 87)",
            "central_meridian": 87,
            "datum": "Nepal 1981 / Everest 1830 (1937 Adjustment)",
            "unit": "Meter",
            "palika": "रामेछाप नगरपालिका (Ramechhap Municipality)",
            "layers": [
                {
                    "id": "cadastre",
                    "name": "Cadastre (नापी कित्ता नक्सा)",
                    "layer_name": "Ramechhap_Cadastre",
                    "type": "MultiPolygon",
                    "count": 28450,
                    "area_ropani": "३,९७,९४३ रोपनी",
                    "status": "Active & Searchable"
                },
                {
                    "id": "landuse_87",
                    "name": "Land Use 87 (भू-उपयोग वर्गीकरण नक्सा - MUTM 87)",
                    "layer_name": "Ramechhap_Landuse_Zones",
                    "type": "MultiPolygon",
                    "count": sum(z["polygon_count"] for z in zones),
                    "area_ropani": "३,९७,९४३ रोपनी",
                    "zones_count": 9,
                    "status": "Active & Visualized"
                },
                {
                    "id": "wards",
                    "name": "Ward Boundaries (वडा सिमाना १-९)",
                    "layer_name": "Ramechhap_Wards_9",
                    "type": "MultiPolygon",
                    "count": 9,
                    "status": "Active"
                },
                {
                    "id": "hazards",
                    "name": "Disaster & Hazard Layers (तामाकोशी/सुनकोशी र पहिरो जोखिम)",
                    "layers": ["Flood_Tamakoshi", "Landslide_Susceptibility", "Fire", "Soil_Erosion"],
                    "status": "Integrated"
                }
            ],
            "summary": {
                "total_parcels": 28450,
                "total_land_zones": sum(z["polygon_count"] for z in zones),
                "total_area_ha": 20245.0
            }
        }

    gdb_path = r"C:\Users\UNepal\OneDrive\Panchpokhari offce\ToPachpakhoriLocalLevel\01Data\Geodatabase\SINDHUPALCHOK_PKG_09_MUTM_87.gdb"
    exists = os.path.exists(gdb_path)
    cadastre_sum = get_cadastre_summary_data() or {}
    land_sum = get_summary_data() or {}

    return {
        "status": "connected" if exists else "loaded_in_database",
        "gdb_path": gdb_path,
        "gdb_name": "SINDHUPALCHOK_PKG_09_MUTM_87.gdb",
        "projection": "Nepal Nagarkot TM 87 (MUTM 87)",
        "central_meridian": 87,
        "datum": "Nepal 1981 / Everest 1830 (1937 Adjustment)",
        "unit": "Meter",
        "palika": "पाँचपोखरी थाङपाल गाउँपालिका (Panchpokhari Thangpal Rural Municipality)",
        "layers": [
            {
                "id": "cadastre",
                "name": "Cadastre (नापी कित्ता नक्सा)",
                "layer_name": "Cadastre",
                "type": "MultiPolygon",
                "count": cadastre_sum.get("total_parcels", 53180),
                "area_ropani": cadastre_sum.get("total_area_ropani", "२,९२,९९८ रोपनी"),
                "status": "Active & Searchable"
            },
            {
                "id": "landuse_87",
                "name": "Land Use 87 (भू-उपयोग वर्गीकरण नक्सा - MUTM 87)",
                "layer_name": "Panchpokhari_no_road / new_Landusezone_updated",
                "type": "MultiPolygon",
                "count": land_sum.get("total_polygons", 3743),
                "area_ropani": land_sum.get("total_area_ropani", "८,५७,७३७ रोपनी"),
                "zones_count": 9,
                "status": "Active & Visualized"
            },
            {
                "id": "wards",
                "name": "Ward Boundaries (वडा सिमाना)",
                "layer_name": "Sindhupalchok_Wards",
                "type": "MultiPolygon",
                "count": 8,
                "status": "Active"
            },
            {
                "id": "hazards",
                "name": "Disaster & Hazard Layers (विपद् जोखिम तहहरू)",
                "layers": ["Flood", "Landslide_Suceptibility", "Fault", "Fire", "Soil_Erosion"],
                "status": "Integrated"
            }
        ],
        "summary": {
            "total_parcels": cadastre_sum.get("total_parcels", 53180),
            "total_land_zones": land_sum.get("total_polygons", 3743),
            "total_area_ha": land_sum.get("total_area_ha", 43634.82)
        }
    }


@router.get("/cadastre/summary")
def get_cadastre_summary(ctx: TenantContext = Depends(get_tenant_context)):
    """
    Returns high-level statistics for cadastral parcels.
    """
    if ctx.tenant_subdomain == "ramechhap":
        return {
            "total_parcels": 28450,
            "total_area_ropani": "३,९७,९४३ रोपनी",
            "ward_distribution": [
                {"ward_no": ws["ward_no"], "ward_name": ws["ward_name"], "parcels_count": 2650 + (ws["ward_no"] * 120)}
                for ws in _get_ramechhap_ward_summary()
            ],
        }
    summary = get_cadastre_summary_data()
    if summary:
        return summary
    return {"total_parcels": 53180, "ward_distribution": []}


@router.get("/cadastre/search")
def search_cadastre_parcels(
    parcel_no: str = Query(..., description="Parcel number (e.g. '698', '1054')"),
    ward_no: Optional[int] = Query(None, description="Optional ward number filter"),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """
    Fast search for cadastral parcels by parcel number and optional ward number.
    """
    p_clean = parcel_no.strip()
    query = ctx.filter_query(db.query(CadastreParcel), CadastreParcel).filter(CadastreParcel.parcel_no == p_clean)
    if ward_no and ward_no > 0:
        query = query.filter(CadastreParcel.ward_no == ward_no)
    
    parcels = query.limit(20).all()
    if not parcels:
        parcels = ctx.filter_query(db.query(CadastreParcel), CadastreParcel).filter(
            CadastreParcel.parcel_no.like(f"%{p_clean}%")
        )
        if ward_no and ward_no > 0:
            parcels = parcels.filter(CadastreParcel.ward_no == ward_no)
        parcels = parcels.limit(10).all()

    zones_list = _get_ramechhap_land_zones() if ctx.tenant_subdomain == "ramechhap" else (get_summary_data() or {}).get("zones", [])
    zone_lookup = {z["zone_code"]: z for z in zones_list}

    features = []
    for p in parcels:
        zone_code = p.zoning or p.landuse or "AGR"
        zone_meta = zone_lookup.get(zone_code, {})

        features.append({
            "type": "Feature",
            "id": p.id,
            "properties": {
                "id": p.id,
                "parcel_no": p.parcel_no,
                "ward_no": p.ward_no,
                "grid_sheet": p.grid_sheet,
                "parcel_key": p.parcel_key,
                "area_sqm": p.area_sqm,
                "area_ropani": p.area_ropani_str,
                "zone_code": zone_code,
                "zone_name_np": zone_meta.get("zone_name_np", "कृषि क्षेत्र"),
                "zone_color": zone_meta.get("color", "#16a34a"),
                "rules_np": zone_meta.get("rules_np", "भू-उपयोग ऐन, २०७६ अनुसार निर्धारित मापदण्ड पालना गर्नुपर्नेछ।"),
                "center": [p.center_lat, p.center_lng],
                "bounds": [[p.min_lat, p.min_lng], [p.max_lat, p.max_lng]]
            },
            "geometry": p.geojson_geometry
        })

    return {
        "type": "FeatureCollection",
        "features": features,
        "count": len(features)
    }


@router.get("/cadastre/bbox")
def get_cadastre_in_bbox(
    min_lat: float = Query(...),
    min_lng: float = Query(...),
    max_lat: float = Query(...),
    max_lng: float = Query(...),
    limit: Optional[int] = Query(250, description="Max parcels to render at once"),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """
    Returns cadastre parcels within visible map viewport.
    """
    parcels = ctx.filter_query(db.query(CadastreParcel), CadastreParcel).filter(
        CadastreParcel.max_lat >= min_lat,
        CadastreParcel.min_lat <= max_lat,
        CadastreParcel.max_lng >= min_lng,
        CadastreParcel.min_lng <= max_lng
    ).limit(limit).all()

    features = []
    for p in parcels:
        features.append({
            "type": "Feature",
            "id": p.id,
            "properties": {
                "id": p.id,
                "parcel_no": p.parcel_no,
                "ward_no": p.ward_no,
                "grid_sheet": p.grid_sheet,
                "area_sqm": p.area_sqm,
                "area_ropani": p.area_ropani_str,
                "zoning": p.zoning or "AGR"
            },
            "geometry": p.geojson_geometry
        })

    return {
        "type": "FeatureCollection",
        "features": features
    }

