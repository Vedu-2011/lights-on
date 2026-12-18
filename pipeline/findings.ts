import type { Citation } from './tags';

/** The two tags that mean "cited" everywhere on the site (planner decision 1, Dec 17, 2026). */
export const CITED_TAGS = ['E0041', 'E0015'] as const;
/** A county counts as a "winter county" when the storm replay lists this many different alert types for it. */
export const WINTER_ALERT_TYPES = 3;
/** States with fewer homes than this are listed but never named in a headline sentence. */
export const MIN_HOMES_FOR_HEADLINE = 50;
/** Two shares within this many percentage points are called "about the same". */
export const SAME_SHARE_POINTS = 1;
/** A gap bigger than this many percentage points is no longer described as "a bit" higher or lower. */
export const BIG_GAP_POINTS = 5;

export type FindingHome = { ccn: string; state: string; countyFips: string | null; latitude: number | null; longitude: number | null };
export type ReplayCounty = { fips: string; events: string[] };
export type FindingsInput = {
  release: string;
  window: { from: string; through: string };
  homes: FindingHome[];
  citations: Record<string, Pick<Citation, 'tag' | 'date' | 'cycle' | 'correctionDate'>[]>;
  replay: { id: string; title: string; counties: ReplayCounty[] };
  /** Maps a home to the county code the replay map uses for it (handles Connecticut and Alaska). */
  replayCountyOf: (home: FindingHome) => string | null;
};

export type StateShare = { state: string; homes: number; cited: number; sharePercent: number; rank: number };
export type FindingsData = {
  release: string;
  window: { from: string; through: string };
  homes: number;
  citedHomes: number;
  citedSharePercent: number;
  repeat: { homes: number; threeOrMoreDays: number; twoOrMoreCycles: number; repeatAndTwoCycles: number; byState: Record<string, number> };
  states: StateShare[];
  statesWithNoCitedHomes: string[];
  noCorrectionDate: {
    citedHomes: number;
    citedByState: Record<string, number>;
    anyPowerOrHeatHomes: number;
    anyPowerOrHeatByState: Record<string, number>;
  };
  winter: {
    replayId: string;
    alertTypesNeeded: number;
    winterCounties: number;
    winterHomes: number;
    winterCited: number;
    winterSharePercent: number;
    otherHomes: number;
    otherCited: number;
    otherSharePercent: number;
    winterAnyPowerOrHeat: number;
    otherAnyPowerOrHeat: number;
    winterAnyPowerOrHeatSharePercent: number;
    otherAnyPowerOrHeatSharePercent: number;
  };
};

const isCitedTag = (tag: string) => (CITED_TAGS as readonly string[]).includes(tag);

/** Percent with one decimal, computed from integers so two scripts cannot drift. */
export function percent(part: number, whole: number) {
  return whole === 0 ? 0 : Math.round((part / whole) * 1000) / 10;
}

function sortedCounts(counts: Map<string, number>) {
  return Object.fromEntries([...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])));
}

function bump(counts: Map<string, number>, key: string) {
  counts.set(key, (counts.get(key) ?? 0) + 1);
}

export function computeFindings(input: FindingsInput): FindingsData {
  const { homes, citations } = input;
  const homeCount = new Map<string, number>();
  const citedCount = new Map<string, number>();
  const repeatByState = new Map<string, number>();
  const undatedCitedByState = new Map<string, number>();
  const undatedAnyByState = new Map<string, number>();
  let citedHomes = 0;
  let repeatHomes = 0;
  let threeOrMoreDays = 0;
  let twoOrMoreCycles = 0;
  let repeatAndTwoCycles = 0;

  const winterCounties = new Set(
    input.replay.counties.filter((county) => new Set(county.events).size >= WINTER_ALERT_TYPES).map((county) => county.fips),
  );
  const winter = { homes: 0, cited: 0, any: 0 };
  const other = { homes: 0, cited: 0, any: 0 };
  let undatedCited = 0;
  let undatedAny = 0;

  for (const home of homes) {
    bump(homeCount, home.state);
    const list = citations[home.ccn] ?? [];
    const cited = list.filter((citation) => isCitedTag(citation.tag));
    const isCited = cited.length > 0;
    const hasAny = list.length > 0;

    if (isCited) {
      citedHomes += 1;
      bump(citedCount, home.state);
      const days = new Set(cited.map((citation) => citation.date)).size;
      const cycles = new Set(cited.map((citation) => citation.cycle)).size;
      if (days >= 2) {
        repeatHomes += 1;
        bump(repeatByState, home.state);
      }
      if (days >= 3) threeOrMoreDays += 1;
      if (cycles >= 2) twoOrMoreCycles += 1;
      if (days >= 2 && cycles >= 2) repeatAndTwoCycles += 1;
    }
    if (cited.some((citation) => citation.correctionDate === null)) {
      undatedCited += 1;
      bump(undatedCitedByState, home.state);
    }
    if (list.some((citation) => citation.correctionDate === null)) {
      undatedAny += 1;
      bump(undatedAnyByState, home.state);
    }

    const county = input.replayCountyOf(home);
    const bucket = county !== null && winterCounties.has(county) ? winter : other;
    bucket.homes += 1;
    if (isCited) bucket.cited += 1;
    if (hasAny) bucket.any += 1;
  }

  const unranked = [...homeCount].map(([state, total]) => {
    const cited = citedCount.get(state) ?? 0;
    return { state, homes: total, cited, sharePercent: percent(cited, total) };
  });
  // Competition ranking on the exact fraction: equal shares share a rank.
  const sorted = unranked.sort((a, b) => b.cited * a.homes - a.cited * b.homes || b.cited - a.cited || a.state.localeCompare(b.state));
  const states: StateShare[] = sorted.map((row) => ({
    ...row,
    rank: sorted.findIndex((other) => other.cited * row.homes === row.cited * other.homes) + 1,
  }));

  return {
    release: input.release,
    window: input.window,
    homes: homes.length,
    citedHomes,
    citedSharePercent: percent(citedHomes, homes.length),
    repeat: { homes: repeatHomes, threeOrMoreDays, twoOrMoreCycles, repeatAndTwoCycles, byState: sortedCounts(repeatByState) },
    states,
    statesWithNoCitedHomes: states.filter((row) => row.cited === 0).map((row) => row.state).sort(),
    noCorrectionDate: {
      citedHomes: undatedCited,
      citedByState: sortedCounts(undatedCitedByState),
      anyPowerOrHeatHomes: undatedAny,
      anyPowerOrHeatByState: sortedCounts(undatedAnyByState),
    },
    winter: {
      replayId: input.replay.id,
      alertTypesNeeded: WINTER_ALERT_TYPES,
      winterCounties: winterCounties.size,
      winterHomes: winter.homes,
      winterCited: winter.cited,
      winterSharePercent: percent(winter.cited, winter.homes),
      otherHomes: other.homes,
      otherCited: other.cited,
      otherSharePercent: percent(other.cited, other.homes),
      winterAnyPowerOrHeat: winter.any,
      otherAnyPowerOrHeat: other.any,
      winterAnyPowerOrHeatSharePercent: percent(winter.any, winter.homes),
      otherAnyPowerOrHeatSharePercent: percent(other.any, other.homes),
    },
  };
}
