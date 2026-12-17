// Builds lib/geo/ct-old-counties.json and lib/geo/ct-region-counties.json.
// Usage: node lib/geo/build-crosswalk-assets.ts <ct_cou_to_cousub_crosswalk.txt> <public-data/counties-10m.json>
// Census file: https://www2.census.gov/geo/docs/reference/ct_change/ct_cou_to_cousub_crosswalk.txt
import { readFileSync, writeFileSync } from "node:fs";

const [censusFile, atlasFile] = process.argv.slice(2);
if (!censusFile || !atlasFile) throw new Error("Usage: node lib/geo/build-crosswalk-assets.ts <Census CT crosswalk> <counties-10m.json>");

// 1. Planning region -> old county, counted in towns (Census relationship file).
const regionTowns: Record<string, Record<string, number>> = {};
const lines = readFileSync(censusFile, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/);
// The header has quoted line breaks, so rows are the lines that start with the state code.
for (const line of lines.filter((l) => l.startsWith("09|"))) {
  const cells = line.split("|");
  const oldCounty = "09" + cells[1];
  const region = "09" + cells[3];
  const isRealTown = cells[5] !== "00000";
  if (!isRealTown) continue;
  regionTowns[region] ??= {};
  regionTowns[region][oldCounty] = (regionTowns[region][oldCounty] ?? 0) + 1;
}
if (Object.keys(regionTowns).length !== 9) throw new Error("Expected 9 planning regions");
writeFileSync("lib/geo/ct-region-counties.json", JSON.stringify(regionTowns, null, 1) + "\n");

// 2. Old Connecticut county outlines from US Atlas (decode TopoJSON arcs).
const topology = JSON.parse(readFileSync(atlasFile, "utf8"));
const { scale, translate } = topology.transform;
const arcs: [number, number][][] = topology.arcs.map((arc: [number, number][]) => {
  let x = 0, y = 0;
  return arc.map(([dx, dy]) => {
    x += dx; y += dy;
    return [Math.round((x * scale[0] + translate[0]) * 1e4) / 1e4, Math.round((y * scale[1] + translate[1]) * 1e4) / 1e4];
  });
});
function ring(indexes: number[]): [number, number][] {
  const points: [number, number][] = [];
  for (const index of indexes) {
    const arc = index >= 0 ? arcs[index]! : [...arcs[~index]!].reverse();
    points.push(...(points.length ? arc.slice(1) : arc));
  }
  return points;
}
const outlines: Record<string, [number, number][][][]> = {};
for (const geometry of topology.objects.counties.geometries) {
  if (!String(geometry.id).startsWith("09")) continue;
  const polygons = geometry.type === "Polygon" ? [geometry.arcs] : geometry.arcs;
  outlines[geometry.id] = polygons.map((rings: number[][]) => rings.map(ring));
}
if (Object.keys(outlines).length !== 8) throw new Error("Expected 8 old Connecticut counties in the atlas");
writeFileSync("lib/geo/ct-old-counties.json", JSON.stringify(outlines) + "\n");
console.log(`regions ${Object.keys(regionTowns).length}; old counties ${Object.keys(outlines).length}`);
console.log(JSON.stringify(regionTowns));
