// Builds lib/geo/home-zones.json: which NWS public forecast zone each nursing home's point sits in.
// Usage: npx vite-node --script lib/geo/build-home-zones.ts <z_DDmmYY.shp> <effective YYYY-MM-DD>
// Source: NWS Public Forecast Zones shapefile, https://www.weather.gov/gis/PublicZones (z_16ap26.zip, effective 2026-04-16).
// The .dbf must sit next to the .shp. Reads public-data/homes.json and public-data/sample/homes.json (lat/lon from CMS).
import { readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { inPolygon, type PolygonCoords, type Ring } from "./point-in-polygon";
import zoneData from "./zone-counties.json";

type Zone = { code: string; box: [number, number, number, number]; polygon: PolygonCoords };
type HomePoint = { ccn: string; countyFips: string; latitude: number | null; longitude: number | null };

const [shpPath, effective] = process.argv.slice(2);
if (!shpPath || !effective || !/^\d{4}-\d\d-\d\d$/.test(effective)) {
  throw new Error("Usage: npx vite-node --script lib/geo/build-home-zones.ts <z_DDmmYY.shp> <effective YYYY-MM-DD>");
}

/** dBASE III table → one string record per row (trimmed). */
function readDbf(path: string): Record<string, string>[] {
  const buf = readFileSync(path);
  const count = buf.readUInt32LE(4);
  const headerLen = buf.readUInt16LE(8);
  const recordLen = buf.readUInt16LE(10);
  const fields: { name: string; offset: number; length: number }[] = [];
  let offset = 1;
  for (let at = 32; buf[at] !== 0x0d; at += 32) {
    const name = buf.toString("latin1", at, at + 11).replace(/\0.*$/, "");
    const length = buf[at + 16]!;
    fields.push({ name, offset, length });
    offset += length;
  }
  const rows: Record<string, string>[] = [];
  for (let i = 0; i < count; i++) {
    const start = headerLen + i * recordLen;
    // Deleted rows would shift every code onto the wrong shape; refuse instead of guessing.
    if (buf[start] === 0x2a) throw new Error(`dbf row ${i} is marked deleted; rebuild the shapefile first`);
    rows.push(
      Object.fromEntries(fields.map((f) => [f.name, buf.toString("latin1", start + f.offset, start + f.offset + f.length).trim()])),
    );
  }
  return rows;
}

/** ESRI shapefile polygons (type 5), one entry per record; null shapes come back as []. */
function readShp(path: string): Ring[][] {
  const buf = readFileSync(path);
  const shapes: Ring[][] = [];
  let at = 100;
  while (at < buf.length) {
    const contentBytes = buf.readInt32BE(at + 4) * 2;
    const content = at + 8;
    const type = buf.readInt32LE(content);
    if (type === 5) {
      const numParts = buf.readInt32LE(content + 36);
      const numPoints = buf.readInt32LE(content + 40);
      const parts = Array.from({ length: numParts }, (_, p) => buf.readInt32LE(content + 44 + p * 4));
      const pointsAt = content + 44 + numParts * 4;
      const rings: Ring[] = parts.map((first, p) => {
        const last = p + 1 < numParts ? parts[p + 1]! : numPoints;
        return Array.from({ length: last - first }, (_, k) => {
          const o = pointsAt + (first + k) * 16;
          return [buf.readDoubleLE(o), buf.readDoubleLE(o + 8)] as [number, number];
        });
      });
      shapes.push(rings);
    } else if (type === 0) {
      shapes.push([]);
    } else {
      throw new Error(`Shape type ${type} at byte ${at}: only 2D polygons (type 5) are supported`);
    }
    at = content + contentBytes;
  }
  return shapes;
}

function box(rings: Ring[]): Zone["box"] {
  let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const ring of rings)
    for (const [x, y] of ring) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  return [minX, minY, maxX, maxY];
}

const rows = readDbf(shpPath.replace(/\.shp$/i, ".dbf"));
const shapes = readShp(shpPath);
if (rows.length !== shapes.length) throw new Error(`dbf has ${rows.length} rows but shp has ${shapes.length} shapes`);
const zones: Zone[] = [];
rows.forEach((row, i) => {
  const rings = shapes[i]!;
  if (!row.STATE || !/^\d{3}$/.test(row.ZONE ?? "") || rings.length === 0) return;
  zones.push({ code: `${row.STATE}Z${row.ZONE}`, box: box(rings), polygon: rings });
});
if (zones.length < 3_500) throw new Error(`Zone shapefile looks incomplete (${zones.length} zones)`);

const zoneCounties = zoneData.zones as Record<string, string[]>;
const homes = [
  ...(JSON.parse(readFileSync("public-data/homes.json", "utf8")) as HomePoint[]),
  ...(JSON.parse(readFileSync("public-data/sample/homes.json", "utf8")) as HomePoint[]),
];

const out: Record<string, string> = {};
let noPoint = 0;
let noZone = 0;
let otherCounty = 0;
for (const home of homes) {
  const { latitude: lat, longitude: lon } = home;
  if (lat === null || lon === null) {
    noPoint += 1;
    continue;
  }
  const hits = zones.filter(
    (z) => lon >= z.box[0] && lon <= z.box[2] && lat >= z.box[1] && lat <= z.box[3] && inPolygon(lon, lat, z.polygon),
  );
  // Prefer a zone NWS ties to the home's own county (zones never overlap, but edges and bad points happen).
  const hit = hits.find((z) => zoneCounties[z.code]?.includes(home.countyFips)) ?? hits[0];
  if (!hit) {
    noZone += 1;
    continue;
  }
  // CMS point and CMS county disagree: don't guess, the home keeps the plain county rule.
  if (!zoneCounties[hit.code]?.includes(home.countyFips)) {
    otherCounty += 1;
    continue;
  }
  out[home.ccn] = hit.code;
}

const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(
  "lib/geo/home-zones.json",
  JSON.stringify({
    source: `NWS Public Forecast Zones ${basename(shpPath)} (https://www.weather.gov/gis/PublicZones)`,
    effective,
    // Homes left out keep the county rule: no CMS lat/lon, outside every zone, or the point's zone belongs to another county.
    leftOut: { noPoint, noZone, otherCounty },
    homes: sorted,
  }) + "\n",
);
console.log(
  `${zones.length} zones; ${homes.length} homes; ${Object.keys(sorted).length} placed; ` +
    `${noPoint} without lat/lon; ${noZone} outside every zone; ${otherCounty} in a zone NWS ties to another county`,
);
