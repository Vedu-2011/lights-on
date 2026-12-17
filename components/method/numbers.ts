import { STATES, isLampCited, loadHomes, loadStateCitations } from "@/lib/data";

/** States with fewer homes than this are left out of the state spread (a few homes swing the percent too much). */
export const MIN_STATE_HOMES = 50;

export type StateShare = { code: string; name: string; homes: number; cited: number; pct: number };

export type MethodNumbers = {
  homes: number;
  /** E0041 or E0015: the amber "cited" number. */
  lampCited: number;
  /** Any power or heat citation, including generator tests. */
  anyCited: number;
  groups: Record<1 | 2 | 3 | 4 | 5, number>;
  ungrouped: number;
  tags: Record<string, { citations: number; homes: number }>;
  /** States with MIN_STATE_HOMES+ homes, lowest share of E0041/E0015-cited homes first. */
  states: StateShare[];
};

const NAME_BY_CODE = new Map(Object.values(STATES).map(([code, name]) => [code, name]));

function tagCounts(states: string[]): MethodNumbers["tags"] {
  const out: MethodNumbers["tags"] = {};
  for (const state of states) {
    for (const list of Object.values(loadStateCitations(state))) {
      const seen = new Set<string>();
      for (const c of list) {
        const row = out[c.tag] ?? { citations: 0, homes: 0 };
        out[c.tag] = { citations: row.citations + 1, homes: row.homes + (seen.has(c.tag) ? 0 : 1) };
        seen.add(c.tag);
      }
    }
  }
  return out;
}

/** Every number /method shows, counted from the same files the pages read (never typed in by hand). */
export function methodNumbers(): MethodNumbers {
  const homes = loadHomes();
  const groups: MethodNumbers["groups"] = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const byState = new Map<string, { homes: number; cited: number }>();
  let ungrouped = 0;
  for (const h of homes) {
    if (h.orderGroup === null) ungrouped += 1;
    else groups[h.orderGroup as 1 | 2 | 3 | 4 | 5] += 1;
    const s = byState.get(h.state) ?? { homes: 0, cited: 0 };
    byState.set(h.state, { homes: s.homes + 1, cited: s.cited + (isLampCited(h) ? 1 : 0) });
  }
  const states = [...byState.entries()]
    .filter(([, s]) => s.homes >= MIN_STATE_HOMES)
    .map(([code, s]) => ({ code, name: NAME_BY_CODE.get(code) ?? code, ...s, pct: (100 * s.cited) / s.homes }))
    .sort((a, b) => a.pct - b.pct || a.name.localeCompare(b.name));
  return {
    homes: homes.length,
    lampCited: homes.filter(isLampCited).length,
    anyCited: homes.filter((h) => h.citationCount > 0).length,
    groups,
    ungrouped,
    tags: tagCounts([...byState.keys()]),
    states,
  };
}
