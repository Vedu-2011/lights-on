import { cacheLife } from "next/cache";
import coverage from "@/lib/data/outages/coverage.json";
import { loadOutage } from "@/lib/alerts/outage";
import { bigOutageFinding, type BigOutageFinding } from "@/lib/alerts/outage-finding";
import { countHomesByReplayCounty as citedPerCounty } from "@/lib/alerts/storm-numbers";
import { loadHomes } from "./data";
import { buildReplayMap, type ReplayMapData } from "./map";
import { peakIndex } from "./peak";
import type { MapCell, PlayerFrame } from "./ReplayPlayer";
import { STORM_VIEW, buildReplay, countHomesByReplayCounty, loadStormFile, type Replay, type StormFile, type StormId } from "./replay";

/** Everything a storm page shows, worked out once. */
export type StormView = {
  frames: PlayerFrame[];
  cells: MapCell[];
  map: ReplayMapData;
  start: number;
  total: Replay["total"];
  texasTotal: Replay["texasTotal"];
  boundaryNote: string | null;
  sample: boolean;
  /** Counties in the focus state with a Winter Storm Warning at some point (0 when there is no focus state). */
  stormWarningCounties: number;
  /** EAGLE-I power outages laid over the same snapshots; null when this storm has no outage file. */
  outage: OutageView | null;
};

export type OutageView = {
  /** Per map county, one digit per snapshot: 0 no row listed, 1 under 1%, 2 1–10%, 3 10–50%, 4 50% or more of customers out. */
  cells: MapCell[];
  /** Homes cited for emergency power or supplies per map county (for the "cited homes in a hard-hit county" line). */
  citedByFips: Record<string, number>;
  /** The one outage number (see lib/alerts/outage-finding.ts and docs/FINDINGS.md). */
  finding: BigOutageFinding;
  coverageWords: string;
};

const pct = (n: number) => `${Math.round(n * 100)}%`;

/** Plain words on how much of the state's (and the country's) customers EAGLE-I could see that year. */
export function coverageWords(year: "2021" | "2022", stateCode: string | null): string {
  const entry = coverage[year];
  const national = `${pct(entry.national.minPct)} to ${pct(entry.national.maxPct)} of customers nationwide`;
  const state = stateCode ? (entry.states as Record<string, { minPct: number; maxPct: number }>)[stateCode] : null;
  return state
    ? `In ${year} EAGLE-I's utility feeds covered ${pct(state.minPct)} to ${pct(state.maxPct)} of ${stateCode === "TX" ? "Texas" : stateCode} customers (${national}). Customers it could not see are not counted. Those percents are the lowest and highest seen over the whole year, not just during the storm.`
    : `In ${year} EAGLE-I's utility feeds covered ${national}; coverage differs by state. Customers it could not see are not counted. Those percents are the lowest and highest seen over the whole year, not just during the storm.`;
}

function outageView(storm: StormFile, id: StormId, mapFips: string[], homes: Parameters<typeof citedPerCounty>[0], state: string | null): OutageView | null {
  const outage = loadOutage(id);
  if (!outage) return null;
  const cited = citedPerCounty(homes);
  const cells = mapFips.flatMap((fips) => (outage.series[fips] ? [{ fips, s: outage.series[fips]! }] : []));
  const citedByFips = Object.fromEntries(mapFips.flatMap((fips) => ((cited.get(fips)?.cited ?? 0) > 0 ? [[fips, cited.get(fips)!.cited] as const] : [])));
  return {
    cells,
    citedByFips,
    finding: bigOutageFinding(storm, outage, cited, state),
    coverageWords: coverageWords(id === "uri-2021" ? "2021" : "2022", state === "48" ? "TX" : null),
  };
}

/** Per map county, one character per snapshot: 0 none, 1 alert, 2 warning. */
export function mapCells(replay: Replay, mapFips: string[]): MapCell[] {
  const alert = replay.frames.map((f) => new Set(f.alertFips));
  const warn = replay.frames.map((f) => new Set(f.warnFips));
  return mapFips.map((fips) => ({
    fips,
    s: replay.frames.map((_, i) => (warn[i]!.has(fips) ? "2" : alert[i]!.has(fips) ? "1" : "0")).join(""),
  }));
}

/** Counties in the focus state with a Winter Storm Warning at some point in the storm. */
export function stormWarningCounties(storm: StormFile, state: string | null): number {
  if (!state) return 0;
  return storm.counties.filter((c) => c.fips.startsWith(state) && c.events.includes("Winter Storm Warning")).length;
}

/**
 * The storm files and the CMS file only change with a new deploy, so the whole replay is cached for good
 * (built at build time for both storms). Before this, every visit re-read 8 MB of JSON and redrew the map: 5–9 s.
 */
export async function loadStormView(id: StormId): Promise<StormView | null> {
  "use cache";
  cacheLife("max");
  const storm = await loadStormFile(id);
  if (!storm) return null;
  const { homes, sample } = await loadHomes();
  const replay = buildReplay(id, storm, countHomesByReplayCounty(homes), sample);
  const view = STORM_VIEW[id];
  const map = buildReplayMap({ state: view.state, stormFips: storm.counties.map((c) => c.fips), homes });
  const frames: PlayerFrame[] = replay.frames.map(({ alertFips: _a, warnFips: _w, ...f }) => f);
  return {
    frames,
    cells: mapCells(replay, map.counties.map((c) => c.fips)),
    map,
    start: peakIndex(frames, view.state === "48"),
    total: replay.total,
    texasTotal: replay.texasTotal,
    boundaryNote: replay.boundaryNote,
    sample: replay.sample,
    stormWarningCounties: stormWarningCounties(storm, view.state),
    outage: outageView(storm, id, map.counties.map((c) => c.fips), homes, view.state),
  };
}

/** The Uri outage finding and its coverage words, for /research (same cached view the storm page uses). */
export async function uriOutage(): Promise<OutageView | null> {
  const view = await loadStormView("uri-2021");
  return view?.outage ?? null;
}
