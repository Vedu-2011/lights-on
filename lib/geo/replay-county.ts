import oldConnecticutCounties from "./ct-old-counties.json";
import planningRegionCounties from "./ct-region-counties.json";

/**
 * Storm replay maps use county shapes from before two Census changes. CMS lists homes with current codes.
 * - Connecticut: 8 counties until 2022; CMS now uses 9 planning regions (09110–09190).
 * - Alaska: Valdez-Cordova (02261) was split in 2019 into Chugach (02063) and Copper River (02066).
 * Every other county code is the same in both. Sources: Census CT county → planning region file
 * (www2.census.gov/geo/docs/reference/ct_change/) and Census county changes since 2010.
 */

export type ReplayCountyHome = { countyFips: string; latitude?: number | null; longitude?: number | null };
export type ReplayCountyMatch = {
  fips: string | null;
  method: "same" | "alaska-split" | "point" | "nearest" | "region" | "unassigned";
};

type Point = [number, number];
type Outlines = Record<string, Point[][][]>;

const outlines = oldConnecticutCounties as unknown as Outlines;
const regions = planningRegionCounties as Record<string, Record<string, number>>;
const ALASKA_FORMER_BOROUGH = "02261";
/** 0.05 degrees: about 5.5 km north-south and 4 km east-west in Connecticut. Beyond this a bad coordinate is more likely than a coastline outline error. */
const NEAREST_LIMIT_DEGREES = 0.05;
const ALASKA_REPLACEMENTS = new Set(["02063", "02066"]);

function insideRing(point: Point, ring: Point[]): boolean {
  const [x, y] = point;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]!;
    const [xj, yj] = ring[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function insideCounty(point: Point, polygons: Point[][][]): boolean {
  return polygons.some(([outer, ...holes]) => outer !== undefined && insideRing(point, outer) && !holes.some((hole) => insideRing(point, hole)));
}

function distanceToSegment([px, py]: Point, [ax, ay]: Point, [bx, by]: Point): number {
  const lengthSquared = (bx - ax) ** 2 + (by - ay) ** 2;
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / lengthSquared));
  return Math.hypot(px - (ax + t * (bx - ax)), py - (ay + t * (by - ay)));
}

function distanceToCounty(point: Point, polygons: Point[][][]): number {
  let best = Infinity;
  for (const rings of polygons) {
    for (const ring of rings) {
      for (let i = 1; i < ring.length; i++) best = Math.min(best, distanceToSegment(point, ring[i - 1]!, ring[i]!));
    }
  }
  return best;
}

function hasPoint(home: ReplayCountyHome): home is ReplayCountyHome & { latitude: number; longitude: number } {
  return Number.isFinite(home.latitude) && Number.isFinite(home.longitude);
}

/** The county code a home had on the replay map. Returns fips null (method "unassigned") when it cannot be placed honestly. */
export function replayCounty(home: ReplayCountyHome): ReplayCountyMatch {
  const { countyFips } = home;
  if (ALASKA_REPLACEMENTS.has(countyFips)) return { fips: ALASKA_FORMER_BOROUGH, method: "alaska-split" };
  const allowed = regions[countyFips];
  if (!allowed) return { fips: countyFips, method: "same" };

  // CMS's planning-region code for a home does not always agree with the Census town table, so the home's own
  // coordinates decide the old county. The Census table is the fallback when the coordinates are missing or off.
  const counties = Object.keys(outlines);
  if (hasPoint(home)) {
    const point: Point = [home.longitude, home.latitude];
    const hit = counties.find((fips) => insideCounty(point, outlines[fips]!));
    if (hit) return { fips: hit, method: "point" };
    // The 1:10m outline can miss a coastal or border point; take the nearest county if it is close.
    const nearest = counties
      .map((fips) => ({ fips, distance: distanceToCounty(point, outlines[fips]!) }))
      .sort((a, b) => a.distance - b.distance)[0];
    if (nearest && nearest.distance < NEAREST_LIMIT_DEGREES) return { fips: nearest.fips, method: "nearest" };
  }
  const fromRegion = Object.keys(allowed);
  if (fromRegion.length === 1) return { fips: fromRegion[0]!, method: "region" };
  return { fips: null, method: "unassigned" };
}

/** Old counties the Census town table says a CMS planning-region code overlaps. */
export function censusOldCounties(regionFips: string): string[] {
  return Object.keys(regions[regionFips] ?? {});
}
