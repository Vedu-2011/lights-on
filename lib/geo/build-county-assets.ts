import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import type { CountyInfo } from "./index";

const [fipsFile, atlasFile] = process.argv.slice(2);
if (!fipsFile || !atlasFile) {
  throw new Error("Usage: node lib/geo/build-county-assets.ts <Census county text> <us-atlas counties-10m.json>");
}
const counties: Record<string, CountyInfo> = {};
for (const row of readFileSync(fipsFile, "utf8").trim().split(/\r?\n/).slice(1)) {
  const [state, stateCode, countyCode, , name] = row.split("|");
  if (state && stateCode && countyCode && name) counties[stateCode + countyCode] = { name, state };
}
if (Object.keys(counties).length < 3_000) throw new Error("Census county input is incomplete");
writeFileSync("lib/geo/counties.json", JSON.stringify(counties) + "\n");

const atlas = JSON.parse(readFileSync(atlasFile, "utf8"));
const topology = {
  type: atlas.type,
  bbox: atlas.bbox,
  transform: atlas.transform,
  objects: { counties: atlas.objects.counties },
  arcs: atlas.arcs,
};
const json = JSON.stringify(topology);
const compressedSize = gzipSync(json).length;
if (compressedSize >= 1_000_000) throw new Error("County topology exceeds the compressed size limit");
writeFileSync("public-data/counties-10m.json", json + "\n");
console.log(`${Object.keys(counties).length} Census county records; ${topology.objects.counties.geometries.length} shapes; ${compressedSize} bytes gzip`);
