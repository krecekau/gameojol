#!/usr/bin/env python3
"""
osm_to_roads.py — Konversi data jalan asli OpenStreetMap (GeoJSON dari Overpass Turbo)
menjadi array ROAD_PATHS siap tempel ke src/core/config.js.

Cara pakai:
1. Buka https://overpass-turbo.eu/
2. Jalankan query ini di area Jakarta/Bekasi pilihanmu:
   [out:json][timeout:25];
   way["highway"~"primary|secondary|tertiary|residential|service"]({{bbox}});
   out geom;
3. Klik Export -> GeoJSON -> simpan sebagai jakarta.geojson
4. Jalankan:
   python3 scripts/osm_to_roads.py jakarta.geojson > roads_out.js
"""

import json
import math
import sys

HIGHWAY_MAP = {
    "primary": (16, 3.0, "main"),
    "secondary": (14, 2.6, "main"),
    "tertiary": (12, 2.2, "ring"),
    "residential": (8.0, 1.5, "alley"),
    "service": (6.5, 1.2, "alley"),
}

def latlon_to_meters(lat, lon, c_lat, c_lon):
    x = (lon - c_lon) * 111320.0 * math.cos(math.radians(c_lat))
    z = -(lat - c_lat) * 110540.0
    return round(x, 1), round(z, 1)

def main():
    if len(sys.argv) < 2:
        print("Usage: python3 scripts/osm_to_roads.py <file.geojson> [max_radius_m=720]", file=sys.stderr)
        sys.exit(1)

    path = sys.argv[1]
    max_r = float(sys.argv[2]) if len(sys.argv) > 2 else 720.0

    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)

    features = [ft for ft in data.get("features", []) if ft.get("geometry", {}).get("type") == "LineString"]
    if not features:
        print("// Tidak ada LineString jalan di file GeoJSON.", file=sys.stderr)
        sys.exit(1)

    # Center coordinates
    all_lons, all_lats = [], []
    for ft in features:
        for lon, lat in ft["geometry"]["coordinates"]:
            all_lons.append(lon)
            all_lats.append(lat)
    c_lon = sum(all_lons) / len(all_lons)
    c_lat = sum(all_lats) / len(all_lats)

    roads = []
    for idx, ft in enumerate(features):
        props = ft.get("properties", {})
        hw = props.get("highway", "residential")
        width, sidewalk, kind = HIGHWAY_MAP.get(hw, (8.0, 1.5, "alley"))
        coords = ft["geometry"]["coordinates"]
        pts = []
        for lon, lat in coords:
            x, z = latlon_to_meters(lat, lon, c_lat, c_lon)
            if abs(x) <= max_r and abs(z) <= max_r:
                if not pts or math.hypot(x - pts[-1][0], z - pts[-1][1]) >= 12.0:
                    pts.append([x, z])
        if len(pts) >= 2:
            rid = props.get("name", f"osm_{idx}").lower().replace(" ", "_")[:24]
            roads.append({"id": rid, "width": width, "sidewalk": sidewalk, "kind": kind, "pts": pts})

    print("// Copy-paste ke ROAD_PATHS di src/core/config.js")
    print("export const ROAD_PATHS = [")
    for r in roads[:80]:
        pts_str = ", ".join(f"[{p[0]}, {p[1]}]" for p in r["pts"])
        print(f"  {{ id: '{r['id']}', width: {r['width']}, sidewalk: {r['sidewalk']}, kind: '{r['kind']}', pts: [{pts_str}] }},")
    print("];")

if __name__ == "__main__":
    main()
