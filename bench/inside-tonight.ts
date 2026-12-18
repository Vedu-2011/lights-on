// How many homes move from "inside" (county rule) to "county only" (forecast zone / alert shape) for tonight's alerts.
// Usage: npx vite-node --script bench/inside-tonight.ts [saved NWS /alerts/active JSON]   (no file → live NWS fetch, $0)
import { readFileSync } from "node:fs";
import { fetchNwsAlerts, parseNwsAlerts } from "../lib/alerts";
import { insideFor, type InsideBy } from "../lib/geo/inside";

type Home = { ccn: string; countyFips: string; latitude: number | null; longitude: number | null; tags: string[]; citationCount: number };
const CITED = new Set(["E0041", "E0015"]);

async function main() {
  const [file] = process.argv.slice(2);
  const alerts = file ? parseNwsAlerts(JSON.parse(readFileSync(file, "utf8"))) : await fetchNwsAlerts();
  const homes = JSON.parse(readFileSync("public-data/homes.json", "utf8")) as Home[];
  const byCounty = new Map<string, Home[]>();
  for (const h of homes) byCounty.set(h.countyFips, [...(byCounty.get(h.countyFips) ?? []), h]);

  const total = { homes: 0, cited: 0, any: 0 };
  const moved = { homes: 0, cited: 0, any: 0 };
  const by: Record<InsideBy, number> = { "alert-shape": 0, "forecast-zone": 0, "whole-county": 0, "county-rule": 0 };
  const partial: string[] = [];
  for (const { fips } of alerts.counties) {
    const area = alerts.areas?.[fips];
    let out = 0;
    for (const h of byCounty.get(fips) ?? []) {
      const r = insideFor(h, area);
      const cited = h.tags.some((t) => CITED.has(t));
      total.homes += 1;
      total.cited += cited ? 1 : 0;
      total.any += h.citationCount > 0 ? 1 : 0;
      by[r.by] += 1;
      if (r.inside === "county-only") {
        out += 1;
        moved.homes += 1;
        moved.cited += cited ? 1 : 0;
        moved.any += h.citationCount > 0 ? 1 : 0;
      }
    }
    if (out > 0) partial.push(`${fips}: ${out} of ${(byCounty.get(fips) ?? []).length} county-only (zones ${area?.zones.join(" ")})`);
  }
  const wholeCounties = alerts.counties.filter((c) => alerts.areas?.[c.fips]?.whole).length;
  console.log(JSON.stringify({ asOf: alerts.asOf, counties: alerts.counties.length, wholeCounties, total, moved, by }, null, 2));
  console.log(`Counties with county-only homes: ${partial.length}`);
  for (const line of partial) console.log("  " + line);
}

main().catch((e: unknown) => {
  console.error(e);
  process.exitCode = 1;
});
