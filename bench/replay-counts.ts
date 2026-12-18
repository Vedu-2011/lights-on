// Counts for each saved storm replay: counties, homes inside (replay-map crosswalk), "cited" (E0041/E0015 only),
// and the broader "any power or heat citation". Run: npx vite-node --script bench/replay-counts.ts [storm id ...]
import { readFileSync } from "node:fs";
import { replayCounty } from "../lib/geo/replay-county";

type Home = { ccn: string; countyFips: string; latitude: number | null; longitude: number | null; tags: string[]; citationCount: number };
type Storm = { counties: { fips: string; events: string[] }[]; steps: { counties: unknown[] }[] };

const CITED = new Set(["E0041", "E0015"]);
const read = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8"));
const homes = read<Home[]>("public-data/homes.json");
const placed = homes.map((home) => replayCounty(home).fips ?? "");
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ["uri-2021", "elliott-2022", "jan-2024-cold"];

function tally(storm: Storm, keep: (fips: string, events: string[]) => boolean) {
  const footprint = new Set(storm.counties.filter(({ fips, events }) => keep(fips, events)).map(({ fips }) => fips));
  const inside = homes.filter((_, index) => footprint.has(placed[index]!));
  return {
    counties: footprint.size,
    homes: inside.length,
    cited: inside.filter((home) => home.tags.some((tag) => CITED.has(tag))).length,
    anyPowerHeat: inside.filter((home) => home.citationCount > 0).length,
  };
}

console.log(`homes in file: ${homes.length}, distinct CCNs: ${new Set(homes.map((home) => home.ccn)).size}`);
for (const id of ids) {
  const storm = read<Storm>(`public-data/storms/${id}.json`);
  const peak = Math.max(...storm.steps.map(({ counties }) => counties.length));
  const events: Record<string, number> = {};
  for (const county of storm.counties) for (const event of county.events) events[event] = (events[event] ?? 0) + 1;
  console.log(id, JSON.stringify({
    frames: storm.steps.length,
    peakCountiesInAFrame: peak,
    all: tally(storm, () => true),
    texasWarning: tally(storm, (fips, e) => fips.startsWith("48") && e.includes("Winter Storm Warning")),
    anyWarning: tally(storm, (_, e) => e.some((event) => event.endsWith("Warning"))),
    countiesByEvent: events,
  }));
}
