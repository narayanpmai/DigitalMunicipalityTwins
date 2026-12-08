import json
import os
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from core.database import get_db
from core.tenant import TenantContext, get_tenant_context, resolve_tenant_record
from models.land_classification import CadastreParcel, LandClassification, WardBoundary
from models.ward import Ward

router = APIRouter(
    prefix="/api/v1/gis/land-classification",
    tags=["Land Classification"],
)

DATA_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "data")
SUMMARY_CACHE_PATH = os.path.join(DATA_DIR, "land_classification_summary.json")
WARD_GEOJSON_CACHE_PATH = os.path.join(DATA_DIR, "ward_boundaries_geojson.json")
LAND_GEOJSON_CACHE_PATH = os.path.join(DATA_DIR, "land_classification_geojson.json")
CADASTRE_SUMMARY_CACHE_PATH = os.path.join(DATA_DIR, "cadastre_summary.json")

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


def get_cadastre_summary_data():
    global _cached_cadastre_summary
    if _cached_cadastre_summary is None and os.path.exists(CADASTRE_SUMMARY_CACHE_PATH):
        try:
            with open(CADASTRE_SUMMARY_CACHE_PATH, "r", encoding="utf-8") as f:
                _cached_cadastre_summary = json.load(f)
        except Exception:
            _cached_cadastre_summary = None
    return _cached_cadastre_summary


def _tenant_display_name(db: Session, ctx: TenantContext) -> str:
    t = resolve_tenant_record(db, ctx.tenant_subdomain)
    if t and t.name_np:
        return f"{t.name_np} ({t.name_en})" if t.name_en else t.name_np
    return ctx.tenant_subdomain or "स्थानीय तह"


def _aggregate_db_zones(db: Session, ctx: TenantContext) -> List[Dict[str, Any]]:
    rows = ctx.filter_query(db.query(LandClassification), LandClassification).all()
    if not rows:
        return []
    grouped: Dict[str, Dict[str, Any]] = {}
    for r in rows:
        code = r.zone_code
        poly_cnt = 1
        if r.remarks and str(r.remarks).startswith("polygon_count:"):
            try:
                poly_cnt = int(str(r.remarks).split(":", 1)[1])
            except Exception:
                poly_cnt = 1
        if code not in grouped:
            grouped[code] = {
                "zone_code": code,
                "zone_name_np": r.zone_name_np,
                "zone_name_en": r.zone_name_en,
                "color": r.color or "#16a34a",
                "polygon_count": 0,
                "total_area_sqm": 0.0,
                "total_area_ha": 0.0,
                "rules_np": r.rules_np or "",
            }
        grouped[code]["polygon_count"] += poly_cnt
        grouped[code]["total_area_sqm"] += float(r.area_sqm or 0.0)
        grouped[code]["total_area_ha"] += float(r.area_hectare or 0.0)

    total_sqm = sum(z["total_area_sqm"] for z in grouped.values()) or 1.0
    zones_list = []
    for z in grouped.values():
        z["total_area_ha"] = round(z["total_area_ha"], 2)
        z["percentage"] = round(z["total_area_sqm"] / total_sqm * 100.0, 2)
        zones_list.append(z)
    zones_list.sort(key=lambda x: x["total_area_sqm"], reverse=True)
    return zones_list


@router.get("/summary")
def get_classification_summary(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Returns tenant-scoped land classification statistics strictly from Postgres (with Panchpokhari spatial JSON if applicable)."""
    zones_list = _aggregate_db_zones(db, ctx)
    if zones_list:
        total_sqm = sum(z["total_area_sqm"] for z in zones_list)
        wards = ctx.filter_query(db.query(Ward), Ward).order_by(Ward.ward_number).all()
        ward_rows = [
            {
                "ward_no": w.ward_number,
                "ward_name": w.name,
                "total_area_ha": round(float(w.area_sq_km or 0.0) * 100.0, 2),
                "total_area_sqm": round(float(w.area_sq_km or 0.0) * 1_000_000.0, 1),
                "polygon_count": len(zones_list),
            }
            for w in wards
        ]
        t_rec = resolve_tenant_record(db, ctx.tenant_subdomain)
        return {
            "palika_name": t_rec.name_np if t_rec else (ctx.tenant_subdomain or "स्थानीय तह"),
            "total_polygons": sum(z["polygon_count"] for z in zones_list),
            "total_area_sqm": total_sqm,
            "total_area_ha": round(total_sqm / 10000.0, 2),
            "zones": zones_list,
            "wards": ward_rows,
        }

    if ctx.is_panchpokhari:
        summary = get_summary_data()
        if summary:
            return summary

    t_rec = resolve_tenant_record(db, ctx.tenant_subdomain)
    return {
        "palika_name": t_rec.name_np if t_rec else (ctx.tenant_subdomain or "स्थानीय तह"),
        "total_polygons": 0,
        "total_area_sqm": 0.0,
        "total_area_ha": 0.0,
        "zones": [],
        "wards": [],
    }


@router.get("/wards-geojson")
def get_ward_boundaries_geojson(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Returns GeoJSON FeatureCollection of all Ward Boundaries for the current tenant."""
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
                        "center": [w.center_lat, w.center_lng],
                    },
                    "geometry": w.geojson_geometry,
                }
                for w in wards
            ],
        }

    if not ctx.is_panchpokhari:
        from api.routers.demographics import _load_tenant_ward_geojson

        t_geo = _load_tenant_ward_geojson(db, ctx)
        if t_geo.get("features"):
            return t_geo
        return {"type": "FeatureCollection", "features": []}

    cached = get_ward_geojson_data()
    if cached:
        return cached
    return {"type": "FeatureCollection", "features": []}


@router.get("/geojson")
def get_land_classification_geojson(
    ward: Optional[int] = Query(None, description="Filter by Ward Number"),
    zone: Optional[str] = Query(None, description="Filter by Zone Code (e.g. AGR, RES, FOR)"),
    limit: Optional[int] = Query(5000, description="Max features to return"),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Returns GeoJSON FeatureCollection of Land Classification polygons filtered by tenant, ward, and zone."""
    query = ctx.filter_query(db.query(LandClassification), LandClassification)
    if ward is not None and ward > 0:
        query = query.filter(LandClassification.ward_no == ward)
    if zone and zone.strip() and zone.upper() != "ALL":
        query = query.filter(LandClassification.zone_code == zone.strip().upper())

    results = query.limit(limit).all()
    if results:
        db_features = [
            {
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
                    "rules": r.rules_np,
                },
                "geometry": r.geojson_geometry,
            }
            for r in results
        ]
        return {"type": "FeatureCollection", "features": db_features}

    if ctx.is_panchpokhari:
        features = get_land_geojson_features()
        if features is not None:
            filtered = features
            if ward is not None and ward > 0:
                filtered = [f for f in filtered if f["properties"].get("ward_no") == ward]
            if zone and zone.strip() and zone.upper() != "ALL":
                zone_upper = zone.strip().upper()
                filtered = [f for f in filtered if f["properties"].get("zone_code") == zone_upper]
            return {"type": "FeatureCollection", "features": filtered[:limit]}

    return {"type": "FeatureCollection", "features": []}


@router.get("/zones")
def get_zone_catalog(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Returns the Land Use Zones catalog with metadata, color coding, and Land Use Act rules."""
    db_zones = _aggregate_db_zones(db, ctx)
    if db_zones:
        return db_zones
    if ctx.is_panchpokhari:
        summary = get_summary_data()
        if summary and "zones" in summary:
            return summary["zones"]
    return []


@router.get("/gdb-info")
def get_gdb_info(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Returns Geodatabase/GIS inventory details for the active tenant from DB counts."""
    db_zones = _aggregate_db_zones(db, ctx)
    parcel_count = ctx.filter_query(db.query(CadastreParcel), CadastreParcel).count()
    ward_count = ctx.filter_query(db.query(Ward), Ward).count()
    palika_label = _tenant_display_name(db, ctx)

    if ctx.is_panchpokhari and not db_zones:
        cadastre_sum = get_cadastre_summary_data() or {}
        land_sum = get_summary_data() or {}
        total_parcels = parcel_count or cadastre_sum.get("total_parcels", 0)
        total_zones = land_sum.get("total_polygons", 0)
        total_ha = land_sum.get("total_area_ha", 0.0)
    else:
        total_parcels = parcel_count
        total_zones = sum(z["polygon_count"] for z in db_zones)
        total_ha = round(sum(z["total_area_ha"] for z in db_zones), 2)

    return {
        "status": "loaded_in_database",
        "projection": "Nepal Nagarkot TM 87 (MUTM 87)",
        "central_meridian": 87,
        "datum": "Nepal 1981 / Everest 1830 (1937 Adjustment)",
        "unit": "Meter",
        "palika": palika_label,
        "layers": [
            {
                "id": "cadastre",
                "name": "Cadastre (नापी कित्ता नक्सा)",
                "type": "MultiPolygon",
                "count": total_parcels,
                "status": "Active & Searchable" if total_parcels > 0 else "Pending Import",
            },
            {
                "id": "landuse_87",
                "name": "Land Use 87 (भू-उपयोग वर्गीकरण नक्सा)",
                "type": "MultiPolygon",
                "count": total_zones,
                "zones_count": len(db_zones) if db_zones else (9 if ctx.is_panchpokhari else 0),
                "status": "Active & Visualized" if total_zones > 0 else "Pending Import",
            },
            {
                "id": "wards",
                "name": "Ward Boundaries (वडा सिमाना)",
                "type": "MultiPolygon",
                "count": ward_count,
                "status": "Active",
            },
        ],
        "summary": {
            "total_parcels": total_parcels,
            "total_land_zones": total_zones,
            "total_area_ha": total_ha,
        },
    }


@router.get("/cadastre/summary")
def get_cadastre_summary(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Returns high-level statistics for cadastral parcels."""
    parcel_count = ctx.filter_query(db.query(CadastreParcel), CadastreParcel).count()
    if parcel_count > 0:
        wards = ctx.filter_query(db.query(Ward), Ward).order_by(Ward.ward_number).all()
        dist = []
        for w in wards:
            cnt = (
                ctx.filter_query(db.query(CadastreParcel), CadastreParcel)
                .filter(CadastreParcel.ward_no == w.ward_number)
                .count()
            )
            dist.append({"ward_no": w.ward_number, "ward_name": w.name, "parcels_count": cnt})
        return {"total_parcels": parcel_count, "ward_distribution": dist}

    if ctx.is_panchpokhari:
        summary = get_cadastre_summary_data()
        if summary:
            return summary
    return {"total_parcels": 0, "ward_distribution": []}


@router.get("/cadastre/search")
def search_cadastre_parcels(
    parcel_no: str = Query(..., description="Parcel number (e.g. '698', '1054')"),
    ward_no: Optional[int] = Query(None, description="Optional ward number filter"),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Fast search for cadastral parcels by parcel number and optional ward number."""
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

    zones_list = _aggregate_db_zones(db, ctx)
    if not zones_list and ctx.is_panchpokhari:
        zones_list = (get_summary_data() or {}).get("zones", [])
    zone_lookup = {z["zone_code"]: z for z in zones_list}

    features = []
    for p in parcels:
        zone_code = p.zoning or p.landuse or "AGR"
        zone_meta = zone_lookup.get(zone_code, {})
        features.append(
            {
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
                    "rules_np": zone_meta.get(
                        "rules_np",
                        "भू-उपयोग ऐन, २०७६ अनुसार निर्धारित मापदण्ड पालना गर्नुपर्नेछ।",
                    ),
                    "center": [p.center_lat, p.center_lng],
                    "bounds": [[p.min_lat, p.min_lng], [p.max_lat, p.max_lng]],
                },
                "geometry": p.geojson_geometry,
            }
        )

    return {"type": "FeatureCollection", "features": features, "count": len(features)}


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
    """Returns cadastre parcels within visible map viewport."""
    parcels = (
        ctx.filter_query(db.query(CadastreParcel), CadastreParcel)
        .filter(
            CadastreParcel.max_lat >= min_lat,
            CadastreParcel.min_lat <= max_lat,
            CadastreParcel.max_lng >= min_lng,
            CadastreParcel.min_lng <= max_lng,
        )
        .limit(limit)
        .all()
    )

    features = [
        {
            "type": "Feature",
            "id": p.id,
            "properties": {
                "id": p.id,
                "parcel_no": p.parcel_no,
                "ward_no": p.ward_no,
                "grid_sheet": p.grid_sheet,
                "area_sqm": p.area_sqm,
                "area_ropani": p.area_ropani_str,
                "zoning": p.zoning or "AGR",
            },
            "geometry": p.geojson_geometry,
        }
        for p in parcels
    ]

    return {"type": "FeatureCollection", "features": features}
