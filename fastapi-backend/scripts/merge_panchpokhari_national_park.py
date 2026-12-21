"""
Merge Panchpokhari Thangpal Rural Municipality's Langtang National Park polygon
(legacy ward_no=99, ~249.08 km2) into Ward No. 2 (Baruwa, ~91.10 km2) and
Ward No. 3 (Bhotang, ~157.98 km2) across:
  - fastapi-backend/data/boundaries/panchpokhari_wards.json (WGS84 GIS/2D/3D)
  - fastapi-backend/data/boundaries/panchpokhari_outer.json (WGS84 outer ring)
  - fastapi-backend/data/ward_boundaries_geojson.json (land classification wards)
"""
import copy
import json
from pathlib import Path
from typing import Any, Dict, Tuple

from shapely.affinity import translate
from shapely.geometry import LineString, MultiPolygon, Polygon, mapping, shape
from shapely.ops import split, unary_union

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
PW_PATH = DATA_DIR / "boundaries" / "panchpokhari_wards.json"
PO_PATH = DATA_DIR / "boundaries" / "panchpokhari_outer.json"
WB_PATH = DATA_DIR / "ward_boundaries_geojson.json"


def _clean_polygon(geom):
    g = geom.buffer(0)
    if g.geom_type == "MultiPolygon":
        kept = [p for p in g.geoms if p.area > 1e-6]
        if len(kept) == 1:
            return kept[0]
        if kept:
            return MultiPolygon(kept)
    return g


def _split_national_park(w99_geom) -> Tuple[Any, Any]:
    """Split Ward 99 along the Ward 2 / Ward 3 alpine divide (~91.1 km2 west, ~158.0 km2 east)."""
    # Start just south of the Ward 2 - Ward 3 - Ward 99 tri-junction (85.637604, 28.003502)
    # and follow the watershed divide north to the Himalayan ridge notch (~85.615, 28.143).
    dividing_line = LineString([
        (85.637604, 27.9950),
        (85.637604, 28.003502),
        (85.6226, 28.0197),
        (85.6181, 28.0397),
        (85.6238, 28.0597),
        (85.6146, 28.0817),
        (85.6226, 28.1047),
        (85.6156, 28.1277),
        (85.6150, 28.1427),
        (85.6150, 28.1700),
    ])

    pieces = list(split(w99_geom, dividing_line).geoms)
    left_big = [g for g in pieces if g.centroid.x < 85.620 and g.area > 1e-6]
    right_big = [g for g in pieces if g.centroid.x >= 85.620 and g.area > 1e-6]

    left_geom = _clean_polygon(unary_union(left_big))
    right_geom = _clean_polygon(unary_union(right_big))

    for g in pieces:
        if g.area <= 1e-6:
            if g.distance(left_geom) <= g.distance(right_geom):
                left_geom = _clean_polygon(unary_union([left_geom, g]))
            else:
                right_geom = _clean_polygon(unary_union([right_geom, g]))

    return left_geom, right_geom


def main() -> None:
    pw_data = json.loads(PW_PATH.read_text(encoding="utf-8"))
    po_data = json.loads(PO_PATH.read_text(encoding="utf-8"))
    wb_data = json.loads(WB_PATH.read_text(encoding="utf-8"))

    wb_by_no: Dict[int, Dict[str, Any]] = {
        int(f["properties"]["ward_no"]): f for f in wb_data.get("features", [])
    }
    pw_by_no: Dict[int, Dict[str, Any]] = {
        int(f["properties"]["ward_no"]): f for f in pw_data.get("features", [])
    }

    if 99 not in wb_by_no:
        raise RuntimeError("ward_no=99 not found in ward_boundaries_geojson.json (already merged?)")

    wb2_geom = shape(wb_by_no[2]["geometry"])
    wb3_geom = shape(wb_by_no[3]["geometry"])
    wb99_geom = shape(wb_by_no[99]["geometry"])

    pw2_geom = shape(pw_by_no[2]["geometry"])
    pw3_geom = shape(pw_by_no[3]["geometry"])

    # Exact degree^2 -> m^2 conversion factor calibrated from existing ward metadata
    deg2_to_sqm = float(wb_by_no[2]["properties"]["area_sqm"]) / wb2_geom.area

    # Exact WGS84 datum shift from wb -> pw
    dx = pw2_geom.centroid.x - wb2_geom.centroid.x
    dy = pw2_geom.centroid.y - wb2_geom.centroid.y

    left_lnp_wb, right_lnp_wb = _split_national_park(wb99_geom)
    left_lnp_pw = translate(left_lnp_wb, xoff=dx, yoff=dy)
    right_lnp_pw = translate(right_lnp_wb, xoff=dx, yoff=dy)

    lnp_2_sqm = left_lnp_wb.area * deg2_to_sqm
    lnp_3_sqm = right_lnp_wb.area * deg2_to_sqm

    # 1. Update ward_boundaries_geojson.json (keep 8 wards only, merge 99 -> 2 & 3)
    wb_out_features = []
    for w_no in sorted(k for k in wb_by_no if k != 99):
        feat = copy.deepcopy(wb_by_no[w_no])
        props = feat["properties"]
        if w_no == 2:
            settled_sqm = float(props["area_sqm"])
            merged = _clean_polygon(unary_union([wb2_geom, left_lnp_wb]))
            total_sqm = settled_sqm + lnp_2_sqm
            c = merged.centroid
            feat["geometry"] = mapping(merged)
            props["area_sqm"] = round(total_sqm, 2)
            props["area_hectare"] = round(total_sqm / 10000.0, 2)
            props["area_sqkm"] = round(total_sqm / 1e6, 2)
            props["settled_area_sqkm"] = round(settled_sqm / 1e6, 2)
            props["national_park_area_sqkm"] = round(lnp_2_sqm / 1e6, 2)
            props["includes_national_park"] = True
            props["center"] = [c.y, c.x]
        elif w_no == 3:
            settled_sqm = float(props["area_sqm"])
            merged = _clean_polygon(unary_union([wb3_geom, right_lnp_wb]))
            total_sqm = settled_sqm + lnp_3_sqm
            c = merged.centroid
            feat["geometry"] = mapping(merged)
            props["area_sqm"] = round(total_sqm, 2)
            props["area_hectare"] = round(total_sqm / 10000.0, 2)
            props["area_sqkm"] = round(total_sqm / 1e6, 2)
            props["settled_area_sqkm"] = round(settled_sqm / 1e6, 2)
            props["national_park_area_sqkm"] = round(lnp_3_sqm / 1e6, 2)
            props["includes_national_park"] = True
            props["center"] = [c.y, c.x]
        else:
            props["area_sqkm"] = round(float(props["area_sqm"]) / 1e6, 2)
        wb_out_features.append(feat)

    wb_data["features"] = wb_out_features
    WB_PATH.write_text(json.dumps(wb_data, ensure_ascii=False, indent=2), encoding="utf-8")

    # 2. Update panchpokhari_wards.json (WGS84, Wards 1-8 with LNP merged into Ward 2 & Ward 3)
    pw_out_features = []
    pw_geoms_all = []
    for w_no in sorted(pw_by_no):
        feat = copy.deepcopy(pw_by_no[w_no])
        props = feat["properties"]
        g = shape(feat["geometry"])
        if w_no == 2:
            settled_sqm = float(props["area_sqm"])
            g = _clean_polygon(unary_union([pw2_geom, left_lnp_pw]))
            total_sqm = settled_sqm + lnp_2_sqm
            c = g.centroid
            feat["geometry"] = mapping(g)
            props["area_sqm"] = round(total_sqm, 2)
            props["area_hectare"] = round(total_sqm / 10000.0, 2)
            props["area_sqkm"] = round(total_sqm / 1e6, 2)
            props["settled_area_sqkm"] = round(settled_sqm / 1e6, 2)
            props["national_park_area_sqkm"] = round(lnp_2_sqm / 1e6, 2)
            props["includes_national_park"] = True
            props["center"] = [c.y, c.x]
        elif w_no == 3:
            settled_sqm = float(props["area_sqm"])
            g = _clean_polygon(unary_union([pw3_geom, right_lnp_pw]))
            total_sqm = settled_sqm + lnp_3_sqm
            c = g.centroid
            feat["geometry"] = mapping(g)
            props["area_sqm"] = round(total_sqm, 2)
            props["area_hectare"] = round(total_sqm / 10000.0, 2)
            props["area_sqkm"] = round(total_sqm / 1e6, 2)
            props["settled_area_sqkm"] = round(settled_sqm / 1e6, 2)
            props["national_park_area_sqkm"] = round(lnp_3_sqm / 1e6, 2)
            props["includes_national_park"] = True
            props["center"] = [c.y, c.x]
        else:
            props["area_sqkm"] = round(float(props["area_sqm"]) / 1e6, 2)
        pw_geoms_all.append(g)
        pw_out_features.append(feat)

    pw_data["features"] = pw_out_features
    PW_PATH.write_text(json.dumps(pw_data, ensure_ascii=False, indent=2), encoding="utf-8")

    # 3. Rebuild panchpokhari_outer.json from union of all 8 merged wards
    outer_geom = _clean_polygon(unary_union(pw_geoms_all))
    total_palika_sqkm = round(sum(float(f["properties"]["area_sqkm"]) for f in pw_out_features), 2)
    po_data["properties"]["area_sqkm"] = total_palika_sqkm
    po_data["properties"]["includes_national_park"] = True
    po_data["geometry"] = mapping(outer_geom)
    PO_PATH.write_text(json.dumps(po_data, ensure_ascii=False), encoding="utf-8")

    print(
        f"Merged LNP into Ward 2 (settled {round(float(wb_by_no[2]['properties']['area_sqm'])/1e6,2)} + LNP {round(lnp_2_sqm/1e6,2)} = {pw_out_features[1]['properties']['area_sqkm']} km2) "
        f"& Ward 3 (settled {round(float(wb_by_no[3]['properties']['area_sqm'])/1e6,2)} + LNP {round(lnp_3_sqm/1e6,2)} = {pw_out_features[2]['properties']['area_sqkm']} km2)"
    )
    print(f"Outer Palika valid={outer_geom.is_valid}, type={outer_geom.geom_type}, total_area_sqkm={total_palika_sqkm}, bounds={outer_geom.bounds}")


if __name__ == "__main__":
    main()
