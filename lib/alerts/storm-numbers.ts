// The ONE place that turns a saved storm + the CMS homes into counts. The /storm page, /api/v1/storm/* and the
// numbers quoted in docs/FACTS.md all call this, so they cannot disagree (tests/api/storm-numbers.test.ts checks it).
import { anyPowerHeat, isCited } from "@/lib/data/cited";
import { replayCounty } from "@/lib/geo/replay-county";
import type { Home } from "@/lib/schema";

/** citedHomes = E0041/E0015 (the amber "cited" meaning); anyHomes = any power or heat citation (including generator tests). */
export type Tally = { counties: number; homes: number; citedHomes: number; anyHomes: number };
export type PerCounty = Map<string, { homes: number; cited: number; any: number }>;
export type StormCounties = { counties: { fips: string; events: string[] }[] };

export const TEXAS_PREFIX = "48";
export const isWarningEvent = (event: string) => event.endsWith("Warning");

type ReplayHome = Pick<Home, "countyFips" | "latitude" | "longitude">;

/** Homes grouped by the county code the replay map uses (Connecticut old counties, Alaska 02261; see lib/geo/replay-county.ts). */
export function groupByReplayCounty<T extends ReplayHome>(homes: T[]): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const home of homes) {
    const fips = replayCounty(home).fips;
    if (!fips) continue;
    groups.set(fips, [...(groups.get(fips) ?? []), home]);
  }
  return groups;
}

/** Homes per replay-map county. */
export function countHomesByReplayCounty(homes: (ReplayHome & Pick<Home, "citationCount" | "tags">)[]): PerCounty {
  const perCounty: PerCounty = new Map();
  for (const h of homes) {
    const fips = replayCounty(h).fips;
    if (!fips) continue;
    const c = perCounty.get(fips) ?? { homes: 0, cited: 0, any: 0 };
    perCounty.set(fips, { homes: c.homes + 1, cited: c.cited + (isCited(h) ? 1 : 0), any: c.any + (anyPowerHeat(h) ? 1 : 0) });
  }
  return perCounty;
}

export function tally(fipsList: string[], perCounty: PerCounty): Tally {
  let homes = 0;
  let cited = 0;
  let any = 0;
  for (const f of fipsList) {
    homes += perCounty.get(f)?.homes ?? 0;
    cited += perCounty.get(f)?.cited ?? 0;
    any += perCounty.get(f)?.any ?? 0;
  }
  return { counties: fipsList.length, homes, citedHomes: cited, anyHomes: any };
}

export const texasWarned = (counties: StormCounties["counties"]) =>
  counties.filter((c) => c.fips.startsWith(TEXAS_PREFIX) && c.events.some(isWarningEvent));

/** Whole-storm numbers: every county under any alert at some snapshot, and the Texas counties that had a warning. */
export function stormNumbers(storm: StormCounties, perCounty: PerCounty): { total: Tally; texasWarning: Tally } {
  return {
    total: tally([...new Set(storm.counties.map((c) => c.fips))], perCounty),
    texasWarning: tally(texasWarned(storm.counties).map((c) => c.fips), perCounty),
  };
}
