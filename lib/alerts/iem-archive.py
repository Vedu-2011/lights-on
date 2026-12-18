"""Download IEM winter warning geometry and join its historical zones to counties.

Requires Python 3.10+, pyshp 3, and Shapely 2. Run from the repo root.
Usage: python lib/alerts/iem-archive.py INPUT_DIRECTORY COUNTY_TOPOJSON [STORM_ID ...]
With no storm ids it builds every storm below. Storm ids limit the run to those storms.
"""
from collections import Counter
from datetime import datetime, timezone
from functools import lru_cache
from io import BytesIO
import json
from pathlib import Path
import re
import sys
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from zipfile import ZipFile

import shapefile
from shapely import STRtree, make_valid, union_all
from shapely.geometry import shape

IEM = "https://mesonet.agron.iastate.edu/cgi-bin/request/gis/watchwarn.py"
STORMS = {
    "uri-2021": ("2021-02-06", "2021-02-21"),
    "elliott-2022": ("2022-12-14", "2022-12-27"),
    # Full month, like the other two archives, so alerts already in effect on Jan 12 are included.
    "jan-2024-cold": ("2024-01-01", "2024-02-01"),
}
VTEC_EVENTS = {
    "BZ.W": "Blizzard Warning",
    "IS.W": "Ice Storm Warning",
    "WS.W": "Winter Storm Warning",
    "LE.W": "Lake Effect Snow Warning",
    "EC.W": "Extreme Cold Warning",
    "WC.W": "Wind Chill Warning",
    "FZ.W": "Freeze Warning",
    "WS.A": "Winter Storm Watch",
    "EC.A": "Extreme Cold Watch",
    "WW.Y": "Winter Weather Advisory",
    "CW.Y": "Cold Weather Advisory",
    "WC.Y": "Wind Chill Advisory",
}


def download(start, end):
    params = {
        "accept": "shapefile",
        "sts": f"{start}T00:00Z",
        "ets": f"{end}T00:00Z",
        "limitps": 1,
        "phenomena": ",".join(code[:2] for code in VTEC_EVENTS),
        "significance": ",".join(code[-1] for code in VTEC_EVENTS),
    }
    request = Request(f"{IEM}?{urlencode(params)}", headers={
        "User-Agent": "LightsOn (github.com/Vedu-2011/lights-on)",
    })
    with urlopen(request, timeout=120) as response:
        return response.read()


def county_shapes(topology):
    # TopoJSON stores quantized, delta-encoded arcs. Reuse each decoded arc.
    scale_x, scale_y = topology["transform"]["scale"]
    shift_x, shift_y = topology["transform"]["translate"]

    @lru_cache(maxsize=None)
    def arc(index):
        if index < 0:
            return arc(~index)[::-1]
        x = y = 0
        result = []
        for dx, dy in topology["arcs"][index]:
            x += dx
            y += dy
            result.append((x * scale_x + shift_x, y * scale_y + shift_y))
        return result

    def polygon(rings):
        decoded = []
        for index, ring in enumerate(rings):
            points = [point for arc_index in ring for point in arc(arc_index)[:-1]]
            if len(set(points)) >= 3:
                decoded.append([*points, points[0]])
            elif index == 0:
                return []
        return decoded

    for entry in topology["objects"]["counties"]["geometries"]:
        parts = [entry["arcs"]] if entry["type"] == "Polygon" else entry["arcs"]
        coordinates = [rings for part in parts if (rings := polygon(part))]
        if coordinates:
            geometry = make_valid(shape({"type": "MultiPolygon", "coordinates": coordinates}))
            if geometry.area > 0:
                yield entry["id"], geometry


def stamp(value):
    return datetime.strptime(str(value), "%Y%m%d%H%M").replace(tzinfo=timezone.utc).isoformat(
        timespec="milliseconds"
    ).replace("+00:00", "Z")


def attach_counties(archive_path, state_codes, counties, tree):
    fields = {"nws_ugc", "gtype", "phenom", "sig", "issued", "expired"}
    records = []
    zones = {}
    with ZipFile(archive_path) as archive:
        shp_name = next(name for name in archive.namelist() if name.endswith(".shp"))
        dbf_name = shp_name[:-4] + ".dbf"
        with shapefile.Reader(shp=BytesIO(archive.read(shp_name)), dbf=BytesIO(archive.read(dbf_name))) as reader:
            for feature in reader.iterShapeRecords():
                row = {key.lower(): value for key, value in feature.record.as_dict().items()}
                if not fields <= row.keys():
                    raise ValueError(f"Missing IEM fields: {fields - row.keys()}")
                event = VTEC_EVENTS.get(f"{row['phenom']}.{row['sig']}")
                ugc = row["nws_ugc"]
                if not event or row["gtype"] != "C" or not re.fullmatch(r"[A-Z]{2}[CZ]\d{3}", ugc):
                    continue
                if not row["issued"] or not row["expired"]:
                    continue
                starts, expires = stamp(row["issued"]), stamp(row["expired"])
                if starts >= expires:
                    continue
                records.append((ugc, event, starts, expires))
                if ugc[2] == "Z" and feature.shape.shapeType != shapefile.NULL:
                    zones.setdefault(ugc, []).append(make_valid(shape(feature.shape.__geo_interface__)))

    # A small overlap threshold removes slivers caused by different boundary simplifications.
    # County-coded rows already identify the county and need no spatial join.
    zone_counties = {}
    for ugc, geometries in zones.items():
        state_fips = state_codes.get(ugc[:2])
        if state_fips is None:
            continue
        zone = union_all(geometries)
        matches = []
        for index in tree.query(zone, predicate="intersects"):
            fips, county = counties[index]
            if fips.startswith(state_fips) and county.area > 0 and zone.intersection(county).area >= 0.01 * county.area:
                matches.append(fips)
        zone_counties[ugc] = matches

    known_counties = {fips for fips, _ in counties}
    occurrences = set()
    misses = Counter()
    for ugc, event, starts, expires in records:
        state_fips = state_codes.get(ugc[:2])
        if ugc[2] == "C" and state_fips:
            key = state_fips + ugc[3:]
            matches = [key] if key in known_counties else []
        else:
            matches = zone_counties.get(ugc, [])
        if not matches:
            misses[ugc] += 1
        for fips in matches:
            occurrences.add((fips, event, starts, expires))
    return occurrences, misses


def main():
    inputs, county_topology = map(Path, sys.argv[1:3])
    wanted = sys.argv[3:] or list(STORMS)
    unknown = [storm for storm in wanted if storm not in STORMS]
    if unknown:
        raise SystemExit(f"Unknown storm ids: {', '.join(unknown)}")
    counties = list(county_shapes(json.loads(county_topology.read_text())))
    tree = STRtree([geometry for _, geometry in counties])
    fips_lookup = json.loads(Path("lib/geo/counties.json").read_text())
    state_codes = {fips[:2]: county["state"] for fips, county in fips_lookup.items()}
    state_codes = {state: fips for fips, state in state_codes.items()}
    inputs.mkdir(parents=True, exist_ok=True)
    for storm in wanted:
        start, end = STORMS[storm]
        archive = inputs / f"{storm}.zip"
        if not archive.exists():
            result = download(start, end)
            with ZipFile(BytesIO(result)) as zipped:
                if not any(name.endswith(".shp") for name in zipped.namelist()):
                    raise ValueError(f"IEM response for {storm} has no shapefile")
            archive.write_bytes(result)
        occurrences, misses = attach_counties(archive, state_codes, counties, tree)
        payload = [
            {"fips": fips, "event": event, "starts": starts, "expires": expires}
            for fips, event, starts, expires in sorted(occurrences)
        ]
        if not payload:
            raise ValueError(f"No county warnings for {storm}")
        (inputs / f"{storm}.json").write_text(json.dumps(payload, separators=(",", ":")) + "\n")
        print(f"{storm}: {len(payload)} county/event intervals; unmatched UGC rows: {sum(misses.values())}")
        if misses:
            print("Unmatched UGCs:", ", ".join(sorted(misses)))


if __name__ == "__main__":
    main()
