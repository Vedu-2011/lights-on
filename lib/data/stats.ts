import { z } from "zod";
import { dataSource, readJson } from "./files";
import { isLampCited, loadHomes } from "./homes";

export const StatsSchema = z
  .object({
    release: z.string(),
    homes: z.number().int(),
    homesAnyPowerHeatCitation: z.number().int(),
    citedHomesE0041E0015: z.number().int(),
    citations: z.number().int(),
    citedForE0041OrE0015: z.number().int(),
    noCorrectionDateHomes: z.number().int().optional(),
  })
  .passthrough();
export type Stats = z.infer<typeof StatsSchema>;

/** National counts: public-data/stats.json from the pipeline, or counted from the homes file. */
export function loadStats(): Stats {
  if (dataSource() === "real") {
    const parsed = StatsSchema.safeParse(readJson("stats.json"));
    if (parsed.success) return parsed.data;
  }
  const homes = loadHomes();
  return {
    release: "",
    homes: homes.length,
    homesAnyPowerHeatCitation: homes.filter((h) => h.citationCount > 0).length,
    citedHomesE0041E0015: homes.filter(isLampCited).length,
    citations: homes.reduce((s, h) => s + h.citationCount, 0),
    citedForE0041OrE0015: homes.filter(isLampCited).length,
  };
}
