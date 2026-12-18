import type { z } from "zod";
import {
  ANY_POWER_HEAT_WORDS,
  CITED_WORDS,
  anyPowerHeat,
  citationsFor,
  countySummary,
  dataSource,
  formatPhone,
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
import { MetaSchema, type Citation, type CountyAlert, type Home } from "@/lib/schema";
import { correctionLine } from "@/lib/ui/status";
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

type Alerts = Pick<LoadedAlerts, "source" | "asOf" | "counties">;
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
  return { cms, alerts: { source: alerts.source, asOf: alerts.asOf }, sample };
}

const alertOut = (a: CountyAlert) => ({ headline: a.headline, events: a.events, expires: a.expires });

const placeOut = (fips: string) => {
  const p = place(fips);
  return { fips, county: p.countyFull, state: p.stateCode, stateName: p.stateName };
};

function countyRow(c: CountySummary): z.input<typeof CountyRowSchema> {
  return {
    ...placeOut(c.fips),
    alert: alertOut(c.alert),
    homes: c.homes,
    cited: c.lampCited,
    anyPowerHeat: c.anyCited,
    residents: c.residents,
    residentsReported: c.residentsReported,
    links: { api: `/api/v1/county/${c.fips}`, page: `/county/${c.fips}` },
  };
}

function countyList(alerts: CountyAlert[]) {
  const { counties, totals } = joinAlerts(alerts);
  return {
    totals: { counties: totals.counties, homes: totals.homes, cited: totals.lampCited, anyPowerHeat: totals.anyCited },
    counties: counties.map(countyRow),
  };
}

/** GET /api/v1/tonight */
export function tonightBody(alerts: Alerts): z.input<typeof TonightSchema> {
  return { data: dataDates(alerts), words: WORDS, ...countyList(alerts.counties) };
}

/** GET /api/v1/storm/[id]: the same county list, for a saved past storm. */
export function stormBody(storm: StormFile): z.input<typeof StormBodySchema> {
  return {
    storm: { id: storm.id, title: storm.title },
    data: dataDates({ source: "storm", asOf: storm.asOf }),
    words: WORDS,
    ...countyList(storm.counties),
  };
}

/** Rank tier from lib/data/rank.ts (1–4); null = no power or heat citation. */
function priorityOf(home: Home, cites: Citation[]) {
  const r = rankHome(home, cites);
  return { group: r.tier === 5 ? null : r.tier, reason: r.reason, inHeadlineCount: r.inHeadline };
}

function homeRow(home: Home, rank: number, cites: Citation[]): z.input<typeof HomeRowSchema> {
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
    cited: isCited(home),
    anyPowerHeat: anyPowerHeat(home),
    priority: priorityOf(home, cites),
    tags: [...new Set(home.tags)].map((tag) => ({ tag, label: tagInfo(tag).label, cited: tagInfo(tag).cited })),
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
    },
    homes: s.homes.map((h, i) => homeRow(h, i + 1, citationsFor(h))),
  };
}

function citationRow(c: Citation): z.input<typeof CitationRowSchema> {
  const info = tagInfo(c.tag);
  return {
    tag: c.tag,
    label: info.label,
    cited: info.cited,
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
    complaint: c.complaint,
  };
}

/** GET /api/v1/home/[ccn] */
export function homeBody(home: Home, alerts: Alerts): z.input<typeof HomeBodySchema> {
  const cites = citationsFor(home);
  const row = HomeOutSchema.parse(homeRow(home, 0, cites));
  const alert = findAlert(alerts, home.countyFips);
  return {
    data: dataDates(alerts),
    words: WORDS,
    home: { ...row, county: placeOut(home.countyFips) },
    alert: alert ? alertOut(alert) : null,
    citations: cites.map(citationRow),
  };
}
