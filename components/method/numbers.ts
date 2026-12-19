import { STATES, citationsFor, isCitedTag, isLampCited, loadHomes, loadStateCitations, place, rankHome, type Tier } from "@/lib/data";

/** States with fewer homes than this are left out of the state spread (a few homes swing the percent too much). */
export const MIN_STATE_HOMES = 50;

export type StateShare = { code: string; name: string; homes: number; cited: number; pct: number };

/** Counties used on /method to show that a county's share mostly follows its state (King, WA and Alameda, CA). */
export const EXAMPLE_COUNTIES = ["53033", "06001"] as const;

export type CountyShare = { fips: string; label: string; homes: number; cited: number; state: StateShare | undefined };

/** Citations whose CMS Correction Date column is blank. */
export type NoDate = { citations: number; homes: number; citedHomes: number };

export type MethodNumbers = {
  homes: number;
  /** E0041 or E0015: the amber "cited" number. */
  lampCited: number;
  /** Any power or heat citation, including generator tests. */
  anyCited: number;
  /** Homes in each rank step of lib/data/rank.ts (5 = no power or emergency-supply citation). */
  tiers: Record<Tier, number>;
  tags: Record<string, { citations: number; homes: number }>;
  /** States with MIN_STATE_HOMES+ homes, lowest share of E0041/E0015-cited homes first. */
  states: StateShare[];
  /** Every state and territory, A to Z by name (for the full table). */
  allStates: StateShare[];
  counties: CountyShare[];
  noDate: NoDate;
};

const NAME_BY_CODE = new Map(Object.values(STATES).map(([code, name]) => [code, name]));

function tagCounts(states: string[]): { tags: MethodNumbers["tags"]; noDate: NoDate } {
  const out: MethodNumbers["tags"] = {};
  const noDate: NoDate = { citations: 0, homes: 0, citedHomes: 0 };
  for (const state of states) {
    for (const list of Object.values(loadStateCitations(state))) {
      const seen = new Set<string>();
      const blank = list.filter((c) => !c.correctionDate);
      noDate.citations += blank.length;
      noDate.homes += blank.length ? 1 : 0;
      noDate.citedHomes += blank.some((c) => isCitedTag(c.tag)) ? 1 : 0;
      for (const c of list) {
        const row = out[c.tag] ?? { citations: 0, homes: 0 };
        out[c.tag] = { citations: row.citations + 1, homes: row.homes + (seen.has(c.tag) ? 0 : 1) };
        seen.add(c.tag);
      }
    }
  }
  return { tags: out, noDate };
}

/** Every number /method shows, counted from the same files the pages read (never typed in by hand). */
export function methodNumbers(): MethodNumbers {
  const homes = loadHomes();
  const tiers: MethodNumbers["tiers"] = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const byState = new Map<string, { homes: number; cited: number }>();
  for (const h of homes) {
    tiers[rankHome(h, citationsFor(h)).tier] += 1;
    const s = byState.get(h.state) ?? { homes: 0, cited: 0 };
    byState.set(h.state, { homes: s.homes + 1, cited: s.cited + (isLampCited(h) ? 1 : 0) });
  }
  const allStates = [...byState.entries()]
    .map(([code, s]) => ({ code, name: NAME_BY_CODE.get(code) ?? code, ...s, pct: (100 * s.cited) / s.homes }))
    .sort((a, b) => a.name.localeCompare(b.name));
  // A to Z for the table (JUDGES-PROF fix #9: no state comes first because of its number). The spread still needs share order.
  const byShare = [...allStates].sort((a, b) => b.pct - a.pct || a.name.localeCompare(b.name));
  const states = byShare.filter((s) => s.homes >= MIN_STATE_HOMES).reverse();
  const counties = EXAMPLE_COUNTIES.map((fips) => {
    const inCounty = homes.filter((h) => h.countyFips === fips);
    const p = place(fips);
    return {
      fips,
      label: `${p.countyFull}, ${p.stateCode}`,
      homes: inCounty.length,
      cited: inCounty.filter(isLampCited).length,
      state: allStates.find((s) => s.code === (inCounty[0]?.state ?? p.stateCode)),
    };
  }).filter((c) => c.homes > 0);
  const counted = tagCounts([...byState.keys()]);
  return {
    homes: homes.length,
    lampCited: homes.filter(isLampCited).length,
    anyCited: homes.filter((h) => h.citationCount > 0).length,
    tiers,
    tags: counted.tags,
    states,
    allStates,
    counties,
    noDate: counted.noDate,
  };
}
