import homeZones from "./home-zones.json";
import { inAnyPolygon } from "./point-in-polygon";
import type { CountyArea } from "../alerts/areas";

/**
 * "yes"         = the home's point is inside the alert's own shape, inside a forecast zone the alert names,
 *                 or the alert covers the whole county (or we can't tell, so the county rule stands).
 * "county-only" = same county as the alert, but the home's point is outside every zone/shape the alert names.
 */
export type Inside = "yes" | "county-only";
/** How "inside" was decided, so nobody mistakes the county rule for a point test. */
export type InsideBy = "alert-shape" | "forecast-zone" | "whole-county" | "county-rule";
export type InsideResult = { inside: Inside; by: InsideBy };

type HomePoint = { ccn: string; latitude: number | null; longitude: number | null };

const zonesByHome = homeZones.homes as Record<string, string>;

/** Zone file facts for data dates and docs. */
export const HOME_ZONES = { source: homeZones.source, effective: homeZones.effective } as const;

/** The NWS public forecast zone a home sits in (from its CMS lat/lon), if it could be placed. */
export function homeZone(ccn: string): string | undefined {
  return zonesByHome[ccn];
}

export function insideFor(home: HomePoint, area: CountyArea | undefined, zoneOf = homeZone): InsideResult {
  if (!area) return { inside: "yes", by: "county-rule" };
  if (area.whole) return { inside: "yes", by: "whole-county" };
  const { latitude: lat, longitude: lon } = home;
  const hasPoint = lat !== null && lon !== null;
  if (hasPoint && area.polygons.length > 0 && inAnyPolygon(lon, lat, area.polygons)) return { inside: "yes", by: "alert-shape" };
  if (area.zones.length > 0) {
    const zone = zoneOf(home.ccn);
    if (zone === undefined) return { inside: "yes", by: "county-rule" };
    if (area.zones.includes(zone)) return { inside: "yes", by: "forecast-zone" };
  }
  if (!hasPoint) return { inside: "yes", by: "county-rule" };
  // Zones were the finer test whenever the alert named any; otherwise it was the alert's own shape.
  return { inside: "county-only", by: area.zones.length > 0 ? "forecast-zone" : "alert-shape" };
}
