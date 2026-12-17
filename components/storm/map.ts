import { geoAlbersUsa, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { Feature } from "geojson";
import { topology } from "@/lib/data/places";
import { isCited } from "@/lib/data/cited";
import { replayCounty } from "@/lib/geo/replay-county";
import type { Home } from "@/lib/schema";

/** us-atlas "albers" shapes are already projected into a 975 × 610 box with this projection (same as lib/ui/map.ts). */
const projection = geoAlbersUsa().scale(1300).translate([487.5, 305]);
/** Whole pixels are enough at 975 wide and keep the page small (~370 KB of paths for every US county). */
const path = geoPath().digits(0);
const PAD = 0.04;

export type ReplayMapData = {
  viewBox: string;
  dot: number;
  land: string;
  /** One shape per county that is under an alert at some point; index = position in this list. */
  counties: { fips: string; d: string }[];
  /** Homes cited for E0041/E0015 grouped by replay county; same fips list as `counties` where possible. */
  dots: { fips: string; d: string }[];
};

type Geom = (typeof topology.objects.counties.geometries)[number];
let byFips: Map<string, Geom> | null = null;
const geoms = () =>
  (byFips ??= new Map(topology.objects.counties.geometries.map((g) => [String(g.id).padStart(5, "0"), g])));

/** Shorter path text: drop repeated points (common after rounding to whole pixels) and write relative moves. */
export function compactPath(d: string): string {
  let out = "";
  for (const ring of d.split("M").filter(Boolean)) {
    const closed = ring.endsWith("Z");
    const pts = ring.replace(/Z$/, "").split("L").map((p) => p.split(",").map(Number) as [number, number]);
    let [px, py] = pts[0]!;
    let part = `M${px},${py}`;
    let n = 1;
    for (const [x, y] of pts.slice(1)) {
      if (x === px && y === py) continue;
      part += `l${x - px},${y - py}`;
      [px, py] = [x, y];
      n += 1;
    }
    if (n >= 3) out += part + (closed ? "z" : "");
  }
  return out;
}

function boundsOf(f: Feature): [[number, number], [number, number]] {
  return path.bounds(f) as [[number, number], [number, number]];
}

/**
 * Server-side map for a storm replay. `state` = two-digit state code to zoom on (Texas for Uri), or null for the whole US.
 * Only counties that are under an alert at some point get their own shape; the rest is plain land.
 */
export function buildReplayMap(opts: {
  state: string | null;
  stormFips: string[];
  homes: Pick<Home, "countyFips" | "latitude" | "longitude" | "citationCount" | "tags">[];
}): ReplayMapData {
  const stateGeom = opts.state
    ? topology.objects.states.geometries.find((g) => String(g.id).padStart(2, "0") === opts.state)
    : undefined;
  const area = stateGeom
    ? (feature(topology, stateGeom as never) as unknown as Feature)
    : (feature(topology, topology.objects.nation) as unknown as Feature);
  const [[bx0, by0], [bx1, by1]] = boundsOf(area);
  const padX = (bx1 - bx0) * PAD;
  const padY = (by1 - by0) * PAD;
  const [x0, y0, x1, y1] = [bx0 - padX, by0 - padY, bx1 + padX, by1 + padY];
  const inView = (x: number, y: number) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  const width = x1 - x0;

  const counties: ReplayMapData["counties"] = [];
  for (const fips of new Set(opts.stormFips)) {
    if (opts.state && !fips.startsWith(opts.state)) continue;
    const g = geoms().get(fips);
    if (!g) continue;

    const raw = path(feature(topology, g as never) as unknown as Feature) ?? "";
    const d = compactPath(raw) || raw;
    if (d) counties.push({ fips, d });
  }

  const dotsByCounty = new Map<string, string[]>();
  for (const h of opts.homes) {
    if (!isCited(h) || h.latitude == null || h.longitude == null) continue;
    const fips = replayCounty(h).fips;
    if (!fips || (opts.state && !fips.startsWith(opts.state))) continue;
    const p = projection([h.longitude, h.latitude]);
    if (!p || !inView(p[0], p[1])) continue;
    const list = dotsByCounty.get(fips) ?? [];
    list.push(`M${p[0].toFixed(1)} ${p[1].toFixed(1)}h0`);
    dotsByCounty.set(fips, list);
  }

  const land = stateGeom ? path(area) ?? "" : path(feature(topology, topology.objects.nation) as unknown as Feature) ?? "";
  return {
    viewBox: `${x0.toFixed(1)} ${y0.toFixed(1)} ${width.toFixed(1)} ${(y1 - y0).toFixed(1)}`,
    dot: Math.max(width / (opts.state ? 240 : 420), 0.9),
    land,
    counties,
    dots: [...dotsByCounty].map(([fips, list]) => ({ fips, d: list.join("") })),
  };
}
