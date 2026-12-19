import type { z } from "zod";
import {
  ANY_POWER_HEAT_WORDS,
  CITED_WORDS,
  anyPowerHeat,
  citationsFor,
  countySummary,
  dataSource,
  formatPhone,
  homesInCounty,
  loadHomes,
  rankHome,
  homeName,
  isCited,
  joinAlerts,
  loadMeta,
  phoneFor,
  readJson,
  place,
  severityWords,
  tagInfo,
  titleCase,
  wholeResidents,
  type CountySummary,
  type LoadedAlerts,
} from "@/lib/data";
import { buildExposure, type AlertLevel, type CountyExposure, type StormSteps } from "@/lib/alerts/exposure";
import { OUTAGE_SOURCE, loadOutage, outageFor, type CountyOutage } from "@/lib/alerts/outage";
import { countHomesByReplayCounty, groupByReplayCounty, stormNumbers } from "@/lib/alerts/storm-numbers";
import { MetaSchema, type Citation, type CountyAlert, type Home } from "@/lib/schema";
import { correctionLine } from "@/lib/ui/status";
import type { AlertAreas } from "@/lib/alerts/areas";
import { HOME_ZONES, insideFor, type InsideResult } from "@/lib/geo/inside";
import { HomeOutSchema } from "./schemas";
import type {
  CitationRowSchema,
  CountyBodySchema,
  CountyRowSchema,
  DataDates,
  HomeBodySchema,
  HomeRowSchema,
  StormBodySchema,
  TonightSchema,
} from "./schemas";

/** `areas` = which part of each county is really under an alert (missing → the plain county rule). */
type Alerts = Pick<LoadedAlerts, "source" | "asOf" | "counties"> & { areas?: AlertAreas };
type StormFile = { id: string; title: string; asOf: string; counties: CountyAlert[] };

export const WORDS = { cited: CITED_WORDS, anyPowerHeat: ANY_POWER_HEAT_WORDS } as const;

/**
 * CMS release + alert time. Meta trouble never breaks a response; the dates just come back null.
 * With real homes loaded, only the real meta.json counts (never the sample's made-up dates).
 */
export function dataDates(alerts: { source: DataDates["alerts"]["source"]; asOf: string | null }): DataDates {
  let cms: DataDates["cms"] = { release: null, from: null, through: null };
  const sample = dataSource() !== "real";
  try {
    const meta = sample ? loadMeta() : MetaSchema.parse(readJson("meta.json"));
    cms = { release: meta.release, from: meta.window.from, through: meta.window.through };
  } catch {
    // keep nulls
  }
  return { cms, alerts: { source: alerts.source, asOf: alerts.asOf }, sample, zones: HOME_ZONES };
}

type InsideCounts = { homes: number; cited: number; anyPowerHeat: number };

/** Home counts inside the alert's real area, and how many are only in the same county. */
function insideCounts(homes: Home[], areas: AlertAreas | undefined, fips: string) {
  const inside = homes.filter((h) => insideFor(h, areas?.[fips]).inside === "yes");
  const counts: InsideCounts = {
    homes: inside.length,
    cited: inside.filter(isCited).length,
    anyPowerHeat: inside.filter(anyPowerHeat).length,
  };
  return { inside: counts, countyOnly: homes.length - inside.length };
}

const alertOut = (a: CountyAlert) => ({ headline: a.headline, events: a.events, expires: a.expires });

const placeOut = (fips: string) => {
  const p = place(fips);
  return { fips, county: p.countyFull, state: p.stateCode, stateName: p.stateName };
};

function countyRow(c: CountySummary, areas: AlertAreas | undefined, homesFor: (fips: string) => Home[] = homesInCounty): z.input<typeof CountyRowSchema> {
  return {
    ...insideCounts(homesFor(c.fips), areas, c.fips),
    ...placeOut(c.fips),
    alert: alertOut(c.alert),
    level: c.level,
    homes: c.homes,
    cited: c.lampCited,
    anyPowerHeat: c.anyCited,
    residents: c.residents,
    residentsReported: c.residentsReported,
    links: { api: `/api/v1/county/${c.fips}`, page: `/county/${c.fips}` },
  };
}

function countyList(alerts: CountyAlert[], areas?: AlertAreas, homesFor?: (fips: string) => Home[]) {
  const { counties, totals, byLevel } = joinAlerts(alerts, homesFor, areas);
  const rows = counties.map((c) => countyRow(c, areas, homesFor));
  const sum = (pick: (r: (typeof rows)[number]) => number) => rows.reduce((n, r) => n + pick(r), 0);
  const levelOut = (l: AlertLevel) => {
    const b = byLevel[l];
    return { counties: b.counties, homes: b.homes, cited: b.lampCited, inside: { homes: b.inside.homes, cited: b.inside.lampCited, anyPowerHeat: b.inside.anyCited } };
  };
  return {
    totals: {
      counties: totals.counties,
      homes: totals.homes,
      cited: totals.lampCited,
      anyPowerHeat: totals.anyCited,
      inside: { homes: sum((r) => r.inside.homes), cited: sum((r) => r.inside.cited), anyPowerHeat: sum((r) => r.inside.anyPowerHeat) },
      countyOnly: sum((r) => r.countyOnly),
      byLevel: { warning: levelOut("warning"), watch: levelOut("watch"), advisory: levelOut("advisory") },
    },
    counties: rows,
  };
}

/** GET /api/v1/tonight */
export function tonightBody(alerts: Alerts): z.input<typeof TonightSchema> {
  return { data: dataDates(alerts), words: WORDS, ...countyList(alerts.counties, alerts.areas) };
}

type StormWithSteps = StormFile & { steps?: StormSteps["steps"] };

const exposureOut = (e: CountyExposure) => ({
  level: e.level,
  highestEvent: e.highestEvent,
  warningHours: e.warningHours,
  alertHours: e.alertHours,
  firstAlert: e.firstAlert,
  lastAlert: e.lastAlert,
});

const outageOut = (row: CountyOutage | null) =>
  row
    ? {
        peakCustomersOut: row.peakCustomersOut,
        customerHoursOut: row.customerHoursOut,
        rowsListed: row.rowsListed,
        rowsExpected: row.rowsExpected,
        peakShare: row.peakShare,
        hoursAtLeast10Pct: row.hoursAtLeast10Pct,
        peakOverModeledTotal: row.peakShare !== null && row.peakShare > 1,
      }
    : null;

/**
 * GET /api/v1/storm/[id]: the same county list, for a saved past storm. Homes are placed with the same replay-county
 * crosswalk as the /storm page and the totals come from stormNumbers(), the one function both use (docs/EXPOSURE.md).
 */
export function stormBody(storm: StormWithSteps): z.input<typeof StormBodySchema> {
  const groups = groupByReplayCounty(loadHomes());
  const homesFor = (fips: string) => groups.get(fips) ?? [];
  const base = countyList(storm.counties, undefined, homesFor);
  const numbers = stormNumbers(storm, countHomesByReplayCounty(loadHomes()));
  const exposure = storm.steps?.length ? buildExposure({ steps: storm.steps }) : null;
  const outage = loadOutage(storm.id);
  return {
    storm: { id: storm.id, title: storm.title },
    data: dataDates({ source: "storm", asOf: storm.asOf }),
    words: WORDS,
    totals: {
      ...base.totals,
      counties: numbers.total.counties,
      homes: numbers.total.homes,
      cited: numbers.total.citedHomes,
      anyPowerHeat: numbers.total.anyHomes,
    },
    texasWarning: storm.id.startsWith("uri") ? { counties: numbers.texasWarning.counties, homes: numbers.texasWarning.homes, cited: numbers.texasWarning.citedHomes, anyPowerHeat: numbers.texasWarning.anyHomes } : null,
    counties: base.counties.map((row) => {
      const found = exposure?.get(row.fips);
      return { ...row, exposure: found ? exposureOut(found) : null, outage: outage ? outageOut(outageFor(outage, row.fips)) : null };
    }),
    notes: {
      exposure: EXPOSURE_NOTE,
      outage: outage ? OUTAGE_NOTE : null,
      source: outage ? { paper: OUTAGE_SOURCE.paperUrl, data: OUTAGE_SOURCE.dataUrl, name: OUTAGE_SOURCE.name } : null,
    },
  };
}

export const EXPOSURE_NOTE =
  "Exposure comes from 6-hour snapshots of the alerts, so hours are counts of snapshots x 6 and can be off by up to 6 hours. Citations are today's (CMS, Dec 2026) laid over a past storm, not what inspectors knew then. Rules: docs/EXPOSURE.md.";
export const OUTAGE_NOTE =
  "Power outages are EAGLE-I county counts (Brelsford et al. 2024) divided by that dataset's modeled customers per county. A missing 15-minute row means zero out OR a gap in collection, so outage is null (no data) for a county with no row, and customerHoursOut sums only the rows listed (rowsListed of rowsExpected). Times are UTC. In some counties the model total is smaller than the number listed out (peakOverModeledTotal).";

/** Rank tier from lib/data/rank.ts (1–4); null = no power or heat citation. */
function priorityOf(home: Home, cites: Citation[]) {
  const r = rankHome(home, cites);
  return { group: r.tier === 5 ? null : r.tier, reason: r.reason, inHeadlineCount: r.inHeadline };
}

/** null = the home's county has no alert right now. */
function insideOut(home: Home, alerts: Alerts, alert: CountyAlert | null) {
  const r: InsideResult | null = alert ? insideFor(home, alerts.areas?.[alert.fips]) : null;
  return { inside: r?.inside ?? null, insideBy: r?.by ?? null };
}

function homeRow(home: Home, rank: number, cites: Citation[], inside: ReturnType<typeof insideOut>): z.input<typeof HomeRowSchema> {
  const digits = phoneFor(home);
  const display = formatPhone(digits);
  return {
    rank,
    ccn: home.ccn,
    name: homeName(home.name),
    address: titleCase(home.address),
    city: titleCase(home.city),
    state: home.state,
    zip: home.zip,
    residents: wholeResidents(home.residents),
    beds: home.beds,
    phone: digits && display ? { digits, display } : null,
    countsInHeadline: isCited(home),
    anyPowerHeat: anyPowerHeat(home),
    priority: priorityOf(home, cites),
    tags: [...new Set(home.tags)].map((tag) => ({ tag, label: tagInfo(tag).label, countsInHeadline: tagInfo(tag).countsInHeadline })),
    ...inside,
    links: { api: `/api/v1/home/${home.ccn}`, page: `/home/${home.ccn}` },
  };
}

const findAlert = (alerts: Alerts, fips: string) => alerts.counties.find((a) => a.fips === fips) ?? null;

/** GET /api/v1/county/[fips]: homes in call order (priority group 1 first). */
export function countyBody(fips: string, alerts: Alerts): z.input<typeof CountyBodySchema> {
  const alert = findAlert(alerts, fips);
  const s = countySummary(fips, alert);
  return {
    data: dataDates(alerts),
    words: WORDS,
    county: placeOut(fips),
    alert: alert ? alertOut(alert) : null,
    totals: {
      homes: s.homes.length,
      cited: s.lampCited,
      anyPowerHeat: s.anyCited,
      residents: s.residents,
      residentsReported: s.residentsReported,
      // No alert on this county: nothing is inside an alert area.
      ...(alert ? insideCounts(s.homes, alerts.areas, fips) : { inside: { homes: 0, cited: 0, anyPowerHeat: 0 }, countyOnly: 0 }),
    },
    homes: s.homes.map((h, i) => homeRow(h, i + 1, citationsFor(h), insideOut(h, alerts, alert))),
  };
}

function citationRow(c: Citation): z.input<typeof CitationRowSchema> {
  const info = tagInfo(c.tag);
  return {
    tag: c.tag,
    label: info.label,
    countsInHeadline: info.countsInHeadline,
    inspected: c.date,
    severity: c.scopeSeverity,
    severityWords: severityWords(c.scopeSeverity),
    description: c.description,
    correction: {
      corrected: c.corrected,
      date: c.correctionDate ?? null,
      cmsStatus: c.correctionStatus,
      words: correctionLine(c).text,
    },
    standard: c.standard,
    complaint: c.complaint,
  };
}

/** GET /api/v1/home/[ccn] */
export function homeBody(home: Home, alerts: Alerts): z.input<typeof HomeBodySchema> {
  const cites = citationsFor(home);
  const alert = findAlert(alerts, home.countyFips);
  const row = HomeOutSchema.parse(homeRow(home, 0, cites, insideOut(home, alerts, alert)));
  return {
    data: dataDates(alerts),
    words: WORDS,
    home: { ...row, county: placeOut(home.countyFips) },
    alert: alert ? alertOut(alert) : null,
    citations: cites.map(citationRow),
  };
}
