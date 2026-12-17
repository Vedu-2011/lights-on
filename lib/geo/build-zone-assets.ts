// Builds lib/geo/zone-counties.json from the NWS public forecast zone / county correlation file.
// Usage: node lib/geo/build-zone-assets.ts <bpDDMMYY.dbx>
// Source: https://www.weather.gov/gis/ZoneCounty  (pipe delimited: STATE|ZONE|CWA|NAME|STATE_ZONE|COUNTY|FIPS|...)
import { readFileSync, writeFileSync } from "node:fs";

const [file] = process.argv.slice(2);
if (!file) throw new Error("Usage: node lib/geo/build-zone-assets.ts <NWS zone/county correlation .dbx>");

const states: Record<string, string> = {};
const zones: Record<string, string[]> = {};
for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
  const cells = line.split("|");
  const [state, zone, , , , , fips] = cells;
  if (!state || !zone || !fips || !/^[A-Z]{2}$/.test(state) || !/^\d{3}$/.test(zone) || !/^\d{5}$/.test(fips)) continue;
  states[state] ??= fips.slice(0, 2);
  const key = `${state}Z${zone}`;
  const counties = (zones[key] ??= []);
  if (!counties.includes(fips)) counties.push(fips);
}
const sorted = Object.fromEntries(Object.entries(zones).sort(([a], [b]) => a.localeCompare(b)));
if (Object.keys(sorted).length < 3_500) throw new Error("Zone file looks incomplete");
writeFileSync("lib/geo/zone-counties.json", JSON.stringify({ states, zones: sorted }) + "\n");
console.log(`${Object.keys(states).length} states; ${Object.keys(sorted).length} zones`);
