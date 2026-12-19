import { z } from "zod";
import { winterEvents } from "@/lib/schema";

/** Path ids. Checked before any file is read. */
export const FipsParam = z.string().regex(/^\d{5}$/, "A county id is 5 digits, like 53033.");
export const CcnParam = z
  .string()
  .transform((s) => s.toUpperCase())
  .pipe(z.string().regex(/^[0-9A-Z]{6}$/, "A home id (CMS CCN) is 6 letters or digits, like 505001."));
export const StormParam = z.string().regex(/^[a-z0-9-]{1,40}$/, "A storm id is lower-case letters, digits and dashes, like uri-2021.");

const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** Where every number came from and how fresh it is. In every response. */
export const DataDatesSchema = z.object({
  cms: z.object({ release: isoDay.nullable(), from: isoDay.nullable(), through: isoDay.nullable() }),
  alerts: z.object({
    source: z.enum(["live", "snapshot", "sample", "none", "storm"]),
    asOf: z.string().nullable(),
  }),
  sample: z.boolean(),
  /** NWS forecast-zone shapes used to place each home (lib/geo/home-zones.json). */
  zones: z.object({ source: z.string(), effective: isoDay }),
});
export type DataDates = z.infer<typeof DataDatesSchema>;

/** The two counts, always named in words so nobody mixes them up (planner decision 1). */
export const WordsSchema = z.object({ cited: z.string(), anyPowerHeat: z.string() });

export const AlertSchema = z.object({
  headline: z.enum(winterEvents),
  events: z.array(z.enum(winterEvents)),
  expires: z.string(),
});

const Links = z.object({ api: z.string(), page: z.string() });

/**
 * Inside the alert's real area, not just the same county. "yes" also covers whole-county alerts and homes we
 * can't place (insideBy says which). null = the county has no alert right now.
 */
export const InsideSchema = z.enum(["yes", "county-only"]);
export const InsideBySchema = z.enum(["alert-shape", "forecast-zone", "whole-county", "county-rule"]);

/** The same three counts, only for homes inside the alert's real area. */
const InsideCounts = z.object({
  homes: z.number().int(),
  cited: z.number().int(),
  anyPowerHeat: z.number().int(),
});

export const CountyRowSchema = z.object({
  fips: z.string(),
  county: z.string(),
  state: z.string(),
  stateName: z.string(),
  alert: AlertSchema,
  /** Strongest alert type on the county: warning > watch > advisory. */
  level: z.enum(["warning", "watch", "advisory"]),
  homes: z.number().int(),
  cited: z.number().int(),
  anyPowerHeat: z.number().int(),
  residents: z.number().int(),
  residentsReported: z.number().int(),
  inside: InsideCounts,
  countyOnly: z.number().int(),
  links: Links,
});

const LevelCounts = z.object({ counties: z.number().int(), homes: z.number().int(), cited: z.number().int(), inside: InsideCounts });

const Totals = z.object({
  counties: z.number().int(),
  homes: z.number().int(),
  cited: z.number().int(),
  anyPowerHeat: z.number().int(),
  inside: InsideCounts,
  countyOnly: z.number().int(),
  /**
   * The same counts split by each county's strongest alert type, so warnings are never mixed in silently. A county and
   * ALL its homes count under that one type: `inside` = homes inside any of the county's alert areas, so a home in a
   * warning county may itself sit under a weaker alert (the alert areas don't keep the type of each piece).
   */
  byLevel: z.object({ warning: LevelCounts, watch: LevelCounts, advisory: LevelCounts }),
});

export const TonightSchema = z.object({
  data: DataDatesSchema,
  words: WordsSchema,
  totals: Totals,
  counties: z.array(CountyRowSchema),
});

const Exposure = z.object({
  level: z.enum(["warning", "watch", "advisory"]),
  highestEvent: z.string(),
  warningHours: z.number(),
  alertHours: z.number(),
  firstAlert: z.string(),
  lastAlert: z.string(),
});

const Outage = z.object({
  peakCustomersOut: z.number().int(),
  /** Sums only the 15-minute rows EAGLE-I lists, so it is a floor: a missing row is not counted as zero. */
  customerHoursOut: z.number().int(),
  /** 15-minute rows this county has in the storm window, out of rowsExpected. Fewer = some rows missing (zero out OR a gap). */
  rowsListed: z.number().int(),
  rowsExpected: z.number().int(),
  /** Fraction of the county's modeled customers (0.12 = 12%); null when the model has no total. Can be above 1. */
  peakShare: z.number().nullable(),
  hoursAtLeast10Pct: z.number().nullable(),
  peakOverModeledTotal: z.boolean(),
});

export const StormBodySchema = TonightSchema.extend({
  storm: z.object({ id: z.string(), title: z.string() }),
  /** Uri only: the Texas counties that had any warning at some snapshot (same counts as the /storm page). */
  texasWarning: z.object({ counties: z.number().int(), homes: z.number().int(), cited: z.number().int(), anyPowerHeat: z.number().int() }).nullable(),
  counties: z.array(CountyRowSchema.extend({ exposure: Exposure.nullable(), outage: Outage.nullable() })),
  notes: z.object({
    exposure: z.string(),
    outage: z.string().nullable(),
    source: z.object({ paper: z.string(), data: z.string(), name: z.string() }).nullable(),
  }),
});

export const TagSchema = z.object({ tag: z.string(), label: z.string(), countsInHeadline: z.boolean() });

const Phone = z.object({ digits: z.string().regex(/^\d{10}$/), display: z.string() }).nullable();

export const HomeRowSchema = z.object({
  rank: z.number().int(),
  ccn: z.string(),
  name: z.string(),
  address: z.string(),
  city: z.string(),
  state: z.string(),
  zip: z.string(),
  residents: z.number().int().nullable(),
  beds: z.number().nullable(),
  phone: Phone,
  countsInHeadline: z.boolean(),
  anyPowerHeat: z.boolean(),
  priority: z.object({ group: z.number().int().min(1).max(4).nullable(), reason: z.string(), inHeadlineCount: z.boolean() }),
  tags: z.array(TagSchema),
  inside: InsideSchema.nullable(),
  insideBy: InsideBySchema.nullable(),
  links: Links,
});

export const CountyBodySchema = z.object({
  data: DataDatesSchema,
  words: WordsSchema,
  county: z.object({ fips: z.string(), county: z.string(), state: z.string(), stateName: z.string() }),
  alert: AlertSchema.nullable(),
  totals: z.object({
    homes: z.number().int(),
    cited: z.number().int(),
    anyPowerHeat: z.number().int(),
    residents: z.number().int(),
    residentsReported: z.number().int(),
    inside: InsideCounts,
    countyOnly: z.number().int(),
  }),
  homes: z.array(HomeRowSchema),
});

/** A home on its own (no call-list rank). Zod drops unknown keys, so parsing a row strips `rank`. */
export const HomeOutSchema = HomeRowSchema.omit({ rank: true });

export const CitationRowSchema = z.object({
  tag: z.string(),
  label: z.string(),
  countsInHeadline: z.boolean(),
  inspected: isoDay,
  severity: z.string(),
  severityWords: z.string(),
  description: z.string(),
  correction: z.object({
    corrected: z.boolean(),
    date: isoDay.nullable(),
    cmsStatus: z.string(),
    words: z.string(),
  }),
  /** CMS marks the citation as written on a standard inspection. */
  standard: z.boolean(),
  /** CMS marks the citation as written on a complaint investigation. Both can be true. */
  complaint: z.boolean(),
});

export const HomeBodySchema = z.object({
  data: DataDatesSchema,
  words: WordsSchema,
  home: HomeOutSchema.extend({
    county: z.object({ fips: z.string(), county: z.string(), state: z.string(), stateName: z.string() }),
  }),
  alert: AlertSchema.nullable(),
  citations: z.array(CitationRowSchema),
});
