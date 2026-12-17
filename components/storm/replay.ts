import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { loadHomes } from "./data";

export const STORM_IDS = ["uri-2021", "elliott-2022"] as const;
export type StormId = (typeof STORM_IDS)[number];

const StormFileSchema = z.object({
  id: z.string(),
  title: z.string(),
  steps: z.array(
    z.object({
      asOf: z.string(),
      counties: z.array(z.object({ fips: z.string(), events: z.array(z.string()) })),
    }),
  ),
});

export type Frame = {
  asOf: string;
  counties: number;
  homes: number;
  citedHomes: number;
  /** Uri only: Texas counties under a Winter Storm Warning in this window. */
  texasWarnCounties: number;
  texasWarnHomes: number;
  texasWarnCited: number;
};

export type Replay = { id: StormId; title: string; frames: Frame[]; sample: boolean };

const TEXAS_PREFIX = "48";
const WARNING = "Winter Storm Warning";

export const isStormId = (id: string): id is StormId => (STORM_IDS as readonly string[]).includes(id);

export async function loadReplay(id: StormId): Promise<Replay | null> {
  let raw: string;
  try {
    raw = await readFile(path.join(/*turbopackIgnore: true*/ process.cwd(), "public-data", "storms", `${id}.json`), "utf8");
  } catch {
    return null;
  }
  const storm = StormFileSchema.parse(JSON.parse(raw));
  const { homes, sample } = await loadHomes();
  const perCounty = new Map<string, { homes: number; cited: number }>();
  for (const h of homes) {
    const c = perCounty.get(h.countyFips) ?? { homes: 0, cited: 0 };
    perCounty.set(h.countyFips, { homes: c.homes + 1, cited: c.cited + (h.citationCount > 0 ? 1 : 0) });
  }
  const frames = storm.steps.map((step): Frame => {
    let homeCount = 0, cited = 0, txCounties = 0, txHomes = 0, txCited = 0;
    for (const county of step.counties) {
      const c = perCounty.get(county.fips);
      homeCount += c?.homes ?? 0;
      cited += c?.cited ?? 0;
      if (county.fips.startsWith(TEXAS_PREFIX) && county.events.includes(WARNING)) {
        txCounties += 1;
        txHomes += c?.homes ?? 0;
        txCited += c?.cited ?? 0;
      }
    }
    return {
      asOf: step.asOf,
      counties: step.counties.length,
      homes: homeCount,
      citedHomes: cited,
      texasWarnCounties: txCounties,
      texasWarnHomes: txHomes,
      texasWarnCited: txCited,
    };
  });
  return { id, title: storm.title, frames, sample };
}
