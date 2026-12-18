/**
 * Flat (lon, lat) point-in-polygon. Rings use the even-odd rule, so holes work whether or not they
 * are wound the other way. Good enough for county- and zone-sized shapes; no map library needed.
 */
export type Position = [number, number];
export type Ring = Position[];
/** GeoJSON Polygon coordinates: outer ring, then holes. */
export type PolygonCoords = Ring[];

/** True when (lon, lat) is inside the ring (points exactly on an edge may go either way). */
export function inRing(lon: number, lat: number, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]!;
    const [xj, yj] = ring[j]!;
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Inside one polygon: inside the outer ring and not inside an odd number of holes (even-odd over every ring). */
export function inPolygon(lon: number, lat: number, polygon: PolygonCoords): boolean {
  let inside = false;
  for (const ring of polygon) if (inRing(lon, lat, ring)) inside = !inside;
  return inside;
}

export function inAnyPolygon(lon: number, lat: number, polygons: readonly PolygonCoords[]): boolean {
  return polygons.some((polygon) => inPolygon(lon, lat, polygon));
}
