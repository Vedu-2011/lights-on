import { geoAlbersUsa, geoPath } from "d3-geo";
import { feature, merge } from "topojson-client";
import type { Feature, Geometry } from "geojson";
import { isLampCited, loadHomes, place, STATES, topology } from "@/lib/data";

/** us-atlas "albers" files are already projected into a 975 × 610 box with this projection. */
const projection = geoAlbersUsa().scale(1300).translate([487.5, 305]);
const path = geoPath().digits(1);

type Box = [[number, number], [number, number]];

/** The us-atlas albers box: the lower 48 plus the Alaska and Hawaii insets. */
const US_BOX: Box = [[0, 0], [975, 610]];

const REGION: Record<string, "west" | "midwest" | "south" | "northeast"> = {};
for (const s of ["04", "06", "08", "16", "30", "32", "35", "41", "49", "53", "56"]) REGION[s] = "west";
for (const s of ["17", "18", "19", "20", "26", "27", "29", "31", "38", "39", "46", "55"]) REGION[s] = "midwest";
for (const s of ["01", "05", "10", "11", "12", "13", "21", "22", "24", "28", "37", "40", "45", "47", "48", "51", "54"]) REGION[s] = "south";
for (const s of ["09", "23", "25", "33", "34", "36", "42", "44", "50"]) REGION[s] = "northeast";
const REGION_NAME = { west: "Western states", midwest: "Midwest", south: "Southern states", northeast: "Northeast" } as const;

let countyIndex: Map<string, (typeof topology.objects.counties.geometries)[number]> | null = null;
function countyGeoms() {
  if (!countyIndex) {
    countyIndex = new Map(topology.objects.counties.geometries.map((g) => [String(g.id).padStart(5, "0"), g]));
  }
  return countyIndex;
}

let landPath: string | null = null;
function land(): string {
  if (landPath === null) landPath = path(feature(topology, topology.objects.nation) as unknown as Feature) ?? "";
  return landPath;
}

function mergedPath(fips: string[]): { d: string; bounds: Box | null } {
  const geoms = fips.map((f) => countyGeoms().get(f)).filter((g) => g !== undefined);
  if (geoms.length === 0) return { d: "", bounds: null };
  const shape = merge(topology, geoms as never);
  return { d: path(shape) ?? "", bounds: path.bounds(shape) as Box };
}

/** Pick what the default view shows: the region holding most lower-48 alert counties (if it holds 70%+). */
export function chooseFocus(alertFips: string[]): { focus: string[]; region: string; offMap: string[] } {
  const mapped = alertFips.filter((f) => countyGeoms().has(f) && REGION[f.slice(0, 2)]);
  const counts = new Map<string, number>();
  for (const f of mapped) counts.set(REGION[f.slice(0, 2)], (counts.get(REGION[f.slice(0, 2)]) ?? 0) + 1);
  const [top, n] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0] ?? [null, 0];
  const useRegion = top !== null && n >= 0.7 * mapped.length;
  const focus = useRegion ? mapped.filter((f) => REGION[f.slice(0, 2)] === top) : mapped;
  const inFocus = new Set(focus);
  return {
    focus,
    region: useRegion && top ? REGION_NAME[top as keyof typeof REGION_NAME] : "Lower 48 states",
    offMap: alertFips.filter((f) => !inFocus.has(f)),
  };
}

function pad(b: Box, frac: number, minSize: number): Box {
  let [[x0, y0], [x1, y1]] = b;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const w = Math.max(x1 - x0, minSize) * (1 + frac);
  const h = Math.max(y1 - y0, minSize) * (1 + frac);
  [x0, x1, y0, y1] = [cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2];
  return [[x0, y0], [x1, y1]];
}

/** Smallest map box, in atlas units, so a tiny county still gets some surroundings. */
const MIN_BOX = 40;

const viewBoxOf = ([[x0, y0], [x1, y1]]: Box) => `${x0.toFixed(1)} ${y0.toFixed(1)} ${(x1 - x0).toFixed(1)} ${(y1 - y0).toFixed(1)}`;

function dotPath(points: [number, number][]): string {
  return points.map(([x, y]) => `M${x.toFixed(1)} ${y.toFixed(1)}h0`).join("");
}

export type MapLabel = { x: number; y: number; text: string };
export type MapData = {
  viewBox: string;
  dot: number;
  land: string;
  alert: string;
  selected: string;
  dim: string;
  bright: string;
  lamp: string;
  labels: MapLabel[];
  counts: { dim: number; bright: number; lamp: number };
};

/**
 * Build the map for a set of alert counties.
 * focus = counties the view is cropped to; selected = one county drawn lighter; labelFips = counties to name.
 */
export function buildMap(opts: {
  alertFips: string[];
  focus: string[];
  selected?: string;
  labelFips?: string[];
  padFrac?: number;
  /** Whole-US view: the full atlas box (Alaska and Hawaii insets too), and no gray dots for homes outside alerts. */
  wholeUs?: boolean;
}): MapData | null {
  const alertSet = new Set(opts.alertFips);
  let box: Box;
  if (opts.wholeUs) {
    box = US_BOX;
  } else {
    const focusShape = mergedPath(opts.focus);
    if (!focusShape.bounds) return null;
    box = pad(focusShape.bounds, opts.padFrac ?? 0.08, MIN_BOX);
  }
  const [[x0, y0], [x1, y1]] = box;
  const width = x1 - x0;
  const inBox = (x: number, y: number) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  const dim: [number, number][] = [];
  const bright: [number, number][] = [];
  const lamp: [number, number][] = [];
  for (const h of loadHomes()) {
    if (h.latitude === null || h.longitude === null) continue;
    const p = projection([h.longitude, h.latitude]);
    if (!p || !inBox(p[0], p[1])) continue;
    if (!alertSet.has(h.countyFips)) {
      if (!opts.wholeUs) dim.push(p);
    } else if (isLampCited(h)) lamp.push(p);
    else bright.push(p);
  }
  const labels: MapLabel[] = [];
  for (const f of opts.labelFips ?? []) {
    const g = countyGeoms().get(f);
    if (!g) continue;
    const [cx, cy] = path.centroid(feature(topology, g as never) as unknown as Feature<Geometry>);
    if (Number.isFinite(cx) && inBox(cx, cy)) labels.push({ x: cx, y: cy, text: place(f).county });
  }
  return {
    viewBox: viewBoxOf(box),
    dot: Math.max(width / (opts.wholeUs ? 420 : 260), 0.6),
    land: land(),
    alert: mergedPath(opts.alertFips).d,
    selected: opts.selected ? mergedPath([opts.selected]).d : "",
    dim: dotPath(dim),
    bright: dotPath(bright),
    lamp: dotPath(lamp),
    labels,
    counts: { dim: dim.length, bright: bright.length, lamp: lamp.length },
  };
}

/** True when the alert code has a shape on the map (Connecticut's planning regions and territories do not). */
export function hasShape(fips: string): boolean {
  return countyGeoms().has(fips);
}

/**
 * "7 Alaska counties, 2 in Michigan and 1 in Minnesota".
 * Connecticut planning regions are named, because the 2017 map has no shapes for them:
 * "the Capitol and Western Connecticut planning regions in Connecticut".
 */
export function describeOffMap(fips: string[]): string {
  const ct = fips.filter((f) => f.startsWith("09") && !hasShape(f));
  const byState = new Map<string, number>();
  for (const f of fips) {
    if (ct.includes(f)) continue;
    const name = STATES[f.slice(0, 2)]?.[1] ?? "other places";
    byState.set(name, (byState.get(name) ?? 0) + 1);
  }
  const parts = [...byState.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([s, n], i) => (i === 0 ? `${n} ${s} ${n === 1 ? "county" : "counties"}` : `${n} in ${s}`));
  if (ct.length) {
    const names = ct.map((f) => place(f).countyFull.replace(/ Planning Region$/, "")).sort();
    const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
    parts.push(`the ${list} planning ${names.length === 1 ? "region" : "regions"} in Connecticut`);
  }
  if (parts.length <= 1) return parts.join("");
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

/** The two home-page views, worked out the same way by the page (for its text) and by /map/... (for the picture). */
/** How many counties the home-page map names. */
export const HOME_MAP_LABELS = 5;

export function homeMaps(tonight: { counties: { fips: string; homes: number }[] }) {
  const alertFips = tonight.counties.map((c) => c.fips);
  const { focus, region, offMap } = chooseFocus(alertFips);
  const labelFips = tonight.counties.filter((c) => focus.includes(c.fips) && c.homes > 0).slice(0, HOME_MAP_LABELS).map((c) => c.fips);
  return {
    alertFips,
    focus,
    region,
    offMap,
    labelFips,
    regionMap: buildMap({ alertFips, focus, labelFips }),
    usMap: buildMap({ alertFips, focus: [], wholeUs: true }),
  };
}

/** Room around the county on its close-up map. */
const COUNTY_PAD = 1.5;

/** Close-up map around one county (county page). */
export function countyMap(alertFips: string[], fips: string): MapData | null {
  return buildMap({ alertFips, focus: [fips], selected: fips, labelFips: [fips], padFrac: COUNTY_PAD });
}

/**
 * The parts of that map that don't change with tonight's alerts: its box, and how many cited homes each county has inside it.
 * Adding up the alerted counties gives countyMap(...).counts.lamp, so the page can describe the map without loading alerts.
 */
export function countyMapFrame(fips: string): { viewBox: string; citedByCounty: Record<string, number> } | null {
  const { bounds } = mergedPath([fips]);
  if (!bounds) return null;
  const box = pad(bounds, COUNTY_PAD, MIN_BOX);
  const [[x0, y0], [x1, y1]] = box;
  const citedByCounty: Record<string, number> = {};
  for (const h of loadHomes()) {
    if (h.latitude === null || h.longitude === null || !isLampCited(h)) continue;
    const p = projection([h.longitude, h.latitude]);
    if (!p || p[0] < x0 || p[0] > x1 || p[1] < y0 || p[1] > y1) continue;
    citedByCounty[h.countyFips] = (citedByCounty[h.countyFips] ?? 0) + 1;
  }
  return { viewBox: viewBoxOf(box), citedByCounty };
}
