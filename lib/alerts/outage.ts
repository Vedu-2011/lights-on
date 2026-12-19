// EAGLE-I county outages laid over a saved storm (made by bench/eaglei/compute.ts into lib/data/outages/<storm>.json).
// Source: Brelsford et al. 2024, Scientific Data 11:271 (doi 10.1038/s41597-024-03095-5); files doi 10.6084/m9.figshare.24237376. CC BY 4.0.
import { z } from "zod";
import elliott from "@/lib/data/outages/elliott-2022.json";
import uri from "@/lib/data/outages/uri-2021.json";

export const BIG_OUTAGE_SHARE = 0.1;

export const OUTAGE_SOURCE = {
  paperDoi: "10.1038/s41597-024-03095-5",
  dataDoi: "10.6084/m9.figshare.24237376",
  paperUrl: "https://doi.org/10.1038/s41597-024-03095-5",
  dataUrl: "https://doi.org/10.6084/m9.figshare.24237376",
  name: "EAGLE-I (Oak Ridge National Laboratory for the US Department of Energy)",
} as const;

const OutageSchema = z.object({
  storm: z.string(),
  steps: z.array(z.string()),
  denominator: z.string(),
  rowsInWindow: z.number(),
  emptyCountRowsInWindow: z.number(),
  snapshotsInWindow: z.number(),
  timeZone: z.literal("UTC"),
  intervalCheck: z.object({ expectedSlots: z.number(), snapshotsFound: z.number(), offGrid: z.number(), emptySlots: z.number(), longestEmptyRunMinutes: z.number() }),
  /** One digit per replay step: 0 no data (no row listed) · 1 under 1% · 2 1% to under 10% · 3 10% to under 50% · 4 50% or more. */
  series: z.record(z.string(), z.string()),
  counties: z.array(
    z.object({
      fips: z.string(),
      peakCustomersOut: z.number(),
      customerHoursOut: z.number(),
      rowsListed: z.number(),
      rowsExpected: z.number(),
      peakShare: z.number().nullable(),
      hoursAtLeast10Pct: z.number().nullable(),
    }),
  ),
});
export type OutageData = z.infer<typeof OutageSchema>;
export type CountyOutage = OutageData["counties"][number];

const FILES: Record<string, unknown> = { "uri-2021": uri, "elliott-2022": elliott };
const parsed = new Map<string, OutageData | null>();

/** The EAGLE-I summary for a replay, or null when there is none (the January 2024 replay has no outage file yet). */
export function loadOutage(storm: string): OutageData | null {
  if (!parsed.has(storm)) {
    const raw = FILES[storm];
    const result = raw ? OutageSchema.safeParse(raw) : null;
    parsed.set(storm, result?.success ? result.data : null);
  }
  return parsed.get(storm) ?? null;
}

const rowsByFips = new WeakMap<OutageData, Map<string, CountyOutage>>();
export function outageFor(data: OutageData, fips: string): CountyOutage | null {
  let map = rowsByFips.get(data);
  if (!map) {
    map = new Map(data.counties.map((row) => [row.fips, row]));
    rowsByFips.set(data, map);
  }
  return map.get(fips) ?? null;
}

/**
 * Plain words for a county's peak share. EAGLE-I's customer total per county is modeled, so in some counties more
 * customers were listed out than the model says exist; that is shown as "over 100%" and never hidden.
 */
export function shareWords(share: number | null): string {
  if (share === null) return "no customer total to compare with";
  if (share > 1) return "over 100%";
  if (share < 0.01) return "under 1%";
  return `${Math.floor(share * 100)}%`;
}

export const isBigOutage = (row: CountyOutage | null) => row?.peakShare != null && row.peakShare >= BIG_OUTAGE_SHARE;
