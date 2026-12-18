import { z } from "zod";
import { ugcToFips } from "../geo/zones";
import type { PolygonCoords } from "../geo/point-in-polygon";

/**
 * Which part of a county is really under an alert.
 * - whole:    a county-coded alert (UGC "TXC201") or a county the alert lists with nothing finer → all of it.
 * - zones:    NWS public forecast zones (UGC "TXZ213") the alert names that touch this county.
 * - polygons: the alert's own drawn shape (GeoJSON), when NWS sends one. Used before zones.
 */
export type CountyArea = { whole: boolean; zones: string[]; polygons: PolygonCoords[] };
/** County FIPS → area. A county with no entry falls back to the plain county rule. */
export type AlertAreas = Record<string, CountyArea>;

const Position = z.tuple([z.number(), z.number()]).rest(z.number());
const Ring = z.array(Position).min(4);
const Polygon = z.array(Ring).min(1);

export const CountyAreaSchema = z.object({
  whole: z.boolean(),
  zones: z.array(z.string().regex(/^[A-Z]{2}Z\d{3}$/)),
  polygons: z.array(z.array(z.array(z.tuple([z.number(), z.number()])))),
});
export const AlertAreasSchema = z.record(z.string().regex(/^\d{5}$/), CountyAreaSchema);

/** GeoJSON Polygon / MultiPolygon → list of polygons (lon, lat only). Anything else → []. */
export function geometryPolygons(geometry: unknown): PolygonCoords[] {
  const g = geometry as { type?: unknown; coordinates?: unknown } | null;
  if (!g || typeof g !== "object") return [];
  const strip = (polygon: z.infer<typeof Polygon>): PolygonCoords =>
    polygon.map((ring) => ring.map(([lon, lat]) => [lon, lat] as [number, number]));
  if (g.type === "Polygon") {
    const parsed = Polygon.safeParse(g.coordinates);
    return parsed.success ? [strip(parsed.data)] : [];
  }
  if (g.type === "MultiPolygon") {
    const parsed = z.array(Polygon).safeParse(g.coordinates);
    return parsed.success ? parsed.data.map(strip) : [];
  }
  return [];
}

function slot(areas: AlertAreas, fips: string): CountyArea {
  return (areas[fips] ??= { whole: false, zones: [], polygons: [] });
}

/**
 * Add one alert to the running area map. `counties` = the counties the alert is filed under (lib/alerts alertCounties).
 * Mutates `areas` (a local accumulator owned by the parser).
 */
export function addAlertArea(areas: AlertAreas, counties: readonly string[], ugc: unknown, geometry: unknown): void {
  const polygons = geometryPolygons(geometry);
  if (polygons.length > 0) {
    for (const fips of counties) slot(areas, fips).polygons.push(...polygons);
    return;
  }
  const covered = new Set<string>();
  for (const code of Array.isArray(ugc) ? ugc : []) {
    if (typeof code !== "string") continue;
    const fipsList = ugcToFips(code).filter((fips) => counties.includes(fips));
    const isZone = code.charAt(2) === "Z";
    for (const fips of fipsList) {
      covered.add(fips);
      const area = slot(areas, fips);
      if (!isZone) area.whole = true;
      else if (!area.zones.includes(code)) area.zones.push(code);
    }
  }
  // A county the alert lists but no code narrows down: count all of it (same as before this change).
  for (const fips of counties) if (!covered.has(fips)) slot(areas, fips).whole = true;
}

/** Sorted copy, small and stable for JSON. Counties covered in full drop their zone and shape lists. */
export function tidyAreas(areas: AlertAreas): AlertAreas {
  return Object.fromEntries(
    Object.keys(areas)
      .sort()
      .map((fips) => {
        const a = areas[fips]!;
        return [fips, a.whole ? { whole: true, zones: [], polygons: [] } : { ...a, zones: [...a.zones].sort() }];
      }),
  );
}
