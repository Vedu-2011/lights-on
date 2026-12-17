import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { replayCounty } from "@/lib/geo/replay-county";
import { anyPowerHeat, isCited } from "@/lib/data/cited";
import type { Home } from "@/lib/schema";
import { loadHomes } from "./data";

export const STORM_IDS = ["uri-2021", "elliott-2022"] as const;
export type StormId = (typeof STORM_IDS)[number];

const CountySchema = z.object({ fips: z.string(), events: z.array(z.string()) });
const StormFileSchema = z.object({
  id: z.string(),
  title: z.string(),
  counties: z.array(CountySchema),
  meta: z.object({ boundaryNote: z.string() }).optional(),
  steps: z.array(z.object({ asOf: z.string(), counties: z.array(CountySchema) })),
});
export type StormFile = z.infer<typeof StormFileSchema>;

/** Where each storm is shown and which clock its times use. */
export const STORM_VIEW: Record<StormId, { timeZone: string; zoneName: string; state: string | null }> = {
  "uri-2021": { timeZone: "America/Chicago", zoneName: "Central Time", state: "48" },
  "elliott-2022": { timeZone: "America/New_York", zoneName: "Eastern Time", state: null },
};

/** citedHomes = E0041/E0015 (the amber "cited" meaning); anyHomes = any power or heat citation (including generator tests). */
export type Tally = { counties: number; homes: number; citedHomes: number; anyHomes: number };
export type WarningCount = { event: string; counties: number };

export type Frame = Tally & {
  asOf: string;
  /** Local clock time with its zone, e.g. "Mon, Feb 15, 6:00 PM CST". */
  label: string;
  /** Uri only: Texas counties under any NWS warning (storm, wind chill, ice, freeze …) in this snapshot. */
  texasWarn: Tally;
  /** Uri only: how many Texas counties each warning type covered, biggest first. */
  texasWarnTypes: WarningCount[];
  /** County codes under any alert / any warning in this snapshot (for the map). */
  alertFips: string[];
  warnFips: string[];
};

export type Replay = {
  id: StormId;
  title: string;
  frames: Frame[];
  /** Whole storm: every county under an alert at some point. */
  total: Tally;
  /** Uri only: Texas counties under a warning at some point. */
  texasTotal: Tally | null;
  boundaryNote: string | null;
  sample: boolean;
};

const TEXAS_PREFIX = "48";
const isWarning = (event: string) => event.endsWith("Warning");

export const isStormId = (id: string): id is StormId => (STORM_IDS as readonly string[]).includes(id);

export function formatLocal(iso: string, timeZone: string): string {
  return new Date(iso).toLocaleString("en-US", {
    timeZone,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
}

type PerCounty = Map<string, { homes: number; cited: number; any: number }>;

/** Homes per replay-map county. Connecticut and Alaska homes use hs4's crosswalk to the older county shapes. */
export function countHomesByReplayCounty(homes: Pick<Home, "countyFips" | "latitude" | "longitude" | "citationCount" | "tags">[]): PerCounty {
  const perCounty: PerCounty = new Map();
  for (const h of homes) {
    const fips = replayCounty(h).fips;
    if (!fips) continue;
    const c = perCounty.get(fips) ?? { homes: 0, cited: 0, any: 0 };
    perCounty.set(fips, { homes: c.homes + 1, cited: c.cited + (isCited(h) ? 1 : 0), any: c.any + (anyPowerHeat(h) ? 1 : 0) });
  }
  return perCounty;
}

function tally(fipsList: string[], perCounty: PerCounty): Tally {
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

const texasWarned = (counties: StormFile["counties"]) =>
  counties.filter((c) => c.fips.startsWith(TEXAS_PREFIX) && c.events.some(isWarning));

/** Pure: storm file + homes per county → frames and totals. */
export function buildReplay(id: StormId, storm: StormFile, perCounty: PerCounty, sample: boolean): Replay {
  const texasFocus = STORM_VIEW[id].state === TEXAS_PREFIX;
  const { timeZone } = STORM_VIEW[id];
  const frames = storm.steps.map((step): Frame => {
    const tx = texasWarned(step.counties);
    const types = new Map<string, number>();
    for (const c of tx) for (const e of new Set(c.events.filter(isWarning))) types.set(e, (types.get(e) ?? 0) + 1);
    return {
      asOf: step.asOf,
      label: formatLocal(step.asOf, timeZone),
      ...tally(step.counties.map((c) => c.fips), perCounty),
      texasWarn: tally(tx.map((c) => c.fips), perCounty),
      texasWarnTypes: [...types].map(([event, counties]) => ({ event, counties })).sort((a, b) => b.counties - a.counties),
      alertFips: step.counties.map((c) => c.fips),
      warnFips: step.counties.filter((c) => c.events.some(isWarning)).map((c) => c.fips),
    };
  });
  return {
    id,
    title: storm.title,
    frames,
    total: tally(storm.counties.map((c) => c.fips), perCounty),
    texasTotal: texasFocus ? tally(texasWarned(storm.counties).map((c) => c.fips), perCounty) : null,
    boundaryNote: storm.meta?.boundaryNote ?? null,
    sample,
  };
}

export async function loadStormFile(id: StormId): Promise<StormFile | null> {
  try {
    const raw = await readFile(path.join(process.cwd(), "public-data", "storms", `${id}.json`), "utf8");
    return StormFileSchema.parse(JSON.parse(raw));
  } catch {
    return null;
  }
}

export async function loadReplay(id: StormId): Promise<Replay | null> {
  const storm = await loadStormFile(id);
  if (!storm) return null;
  const { homes, sample } = await loadHomes();
  return buildReplay(id, storm, countHomesByReplayCounty(homes), sample);
}
