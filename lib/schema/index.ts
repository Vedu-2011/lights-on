import { z } from "zod";

/** Winter alert types the site watches (same list as lib/alerts in the alerts lane). */
export const winterEvents = [
  "Blizzard Warning",
  "Ice Storm Warning",
  "Winter Storm Warning",
  "Lake Effect Snow Warning",
  "Extreme Cold Warning",
  "Wind Chill Warning",
  "Freeze Warning",
  "Winter Storm Watch",
  "Extreme Cold Watch",
  "Winter Weather Advisory",
  "Cold Weather Advisory",
  "Wind Chill Advisory",
] as const;

const CCN_PATTERN = /^[0-9A-Z]{6}$/;
const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** One nursing home. Matches public-data/homes.json from the pipeline lane. */
export const HomeSchema = z.object({
  ccn: z.string().regex(CCN_PATTERN),
  state: z.string().length(2),
  name: z.string().min(1),
  address: z.string(),
  city: z.string(),
  zip: z.string(),
  countyFips: z.string().regex(/^\d{5}$/),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  beds: z.number().nullable(),
  residents: z.number().nullable(),
  tags: z.array(z.string()),
  citationCount: z.number().int().nonnegative(),
  orderGroup: z.number().int().min(1).max(5).nullable(),
  /** The home's own public business phone from CMS Provider Info (planner decision 2). Optional until hs3 publishes it. */
  // A bad or odd phone becomes null instead of failing the whole file.
  phone: z.preprocess((v) => {
    if (v == null) return v;
    const d = String(v).replace(/\.0+$/, "").replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
    return d.length === 10 ? d : null;
  }, z.string().regex(/^\d{10}$/).nullable().optional()),
});
export type Home = z.infer<typeof HomeSchema>;

/** One citation. Matches public-data/citations/<STATE>.json values. */
export const CitationSchema = z.object({
  tag: z.string(),
  date: isoDay,
  description: z.string(),
  scopeSeverity: z.string(),
  corrected: z.boolean(),
  correctionDate: isoDay.nullable().optional(),
  correctionStatus: z.string(),
  cycle: z.number().int(),
  standard: z.boolean(),
  complaint: z.boolean(),
});
export type Citation = z.infer<typeof CitationSchema>;

/** citations/<STATE>.json: CCN -> list of citations. */
export const CitationsFileSchema = z.record(z.string().regex(CCN_PATTERN), z.array(CitationSchema));

/** One county under a winter alert. Matches /api/alerts. */
export const CountyAlertSchema = z.object({
  fips: z.string().regex(/^\d{5}$/),
  events: z.array(z.enum(winterEvents)).min(1),
  headline: z.enum(winterEvents),
  expires: z.string(),
});
export type CountyAlert = z.infer<typeof CountyAlertSchema>;

export const AlertsResponseSchema = z.object({
  asOf: z.string(),
  source: z.enum(["live", "snapshot"]),
  counties: z.array(CountyAlertSchema),
});
export type AlertsResponse = z.infer<typeof AlertsResponseSchema>;

/** public-data/meta.json: which CMS release the numbers come from. */
export const MetaSchema = z.object({
  release: isoDay,
  window: z.object({ from: isoDay, through: isoDay }),
  files: z.array(
    z.object({
      id: z.string(),
      release: isoDay,
      modified: isoDay,
      nextUpdateDate: isoDay.optional(),
      url: z.string().url(),
      sha256: z.string(),
      rows: z.number().int(),
    }),
  ),
  counts: z.object({
    homes: z.number().int(),
    /** Homes with any power or heat citation (6 tags). The headline "cited" number is citedHomesE0041E0015. */
    homesAnyPowerHeatCitation: z.number().int(),
    citedHomesE0041E0015: z.number().int(),
    citations: z.number().int(),
    missingCounty: z.number().int(),
    byGroup: z.record(z.string(), z.number().int()),
  }),
  countyMatches: z.record(z.string(), z.number().int()).optional(),
  excluded: z.record(z.string(), z.number().int()).optional(),
});
export type Meta = z.infer<typeof MetaSchema>;
