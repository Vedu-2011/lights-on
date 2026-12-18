import { cacheLife } from "next/cache";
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
};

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
  };
}
