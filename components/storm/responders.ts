import { loadAlerts } from "@/lib/data/cached";
import {
  anyPowerHeat,
  citationsFor,
  collapseSpaces,
  dataSource,
  formatDay,
  formatPhone,
  formatStamp,
  groupReason,
  homeName,
  isCited,
  isCitedTag,
  loadHomes,
  place,
  readJson,
  sortByPriority,
  tagLabel,
  telHref,
  titleCase,
  wholeResidents,
  type LoadedAlerts,
} from "@/lib/data";
import type { Citation, CountyAlert, Home } from "@/lib/schema";
import { correctionLine } from "@/lib/ui/status";

/** Facility phone from hs3's public-data/phones.json (CMS Provider Info, nursing homes only), if the home has none. */
function phoneFor(home: Pick<Home, "ccn" | "phone">): string | null {
  if (home.phone) return home.phone;
  if (dataSource() !== "real") return null;
  const map = readJson("phones.json");
  if (!map || typeof map !== "object") return null;
  const v = (map as Record<string, unknown>)[home.ccn];
  return typeof v === "string" ? v : null;
}

const CARE_COMPARE = "https://www.medicare.gov/care-compare";

/** Care Compare's fire safety + emergency preparedness page for one home (same link the home page uses). */
export function careCompareUrl(home: Pick<Home, "ccn" | "state">): string {
  return `${CARE_COMPARE}/inspections/nursing-home/${encodeURIComponent(home.ccn)}/fire?state=${home.state}`;
}

const countyLabel = (fips: string) => {
  const p = place(fips);
  return `${p.countyFull}, ${p.stateCode}`;
};

/** Title case turns "35TH" into "35Th"; put ordinals back to "35th". (Shared titleCase is lead-owned; noted for hs1.) */
export const fixOrdinals = (s: string): string => s.replace(/\b(\d+)(St|Nd|Rd|Th)\b/g, (_m, n: string, suf: string) => n + suf.toLowerCase());

/** One tag on one home: its plain label, newest citation date and what CMS lists about fixing that one. */
export type TagLine = { tag: string; label: string; cited: boolean; date: string; fix: string };

export type ResponderRow = {
  ccn: string;
  name: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  county: string;
  phone: string | null;
  tel: string | null;
  beds: number | null;
  residents: number | null;
  group: number | null;
  /** E0041 or E0015: the amber "cited" meaning used on every page. */
  cited: boolean;
  reason: string;
  tags: TagLine[];
  alert: { words: string; ends: string } | null;
  careCompare: string;
};

export type ResponderList = {
  rows: ResponderRow[];
  scope: string;
  asOf: string | null;
  /** Same alert source as the header strip: live, snapshot (saved copy), sample or none. */
  source: LoadedAlerts["source"];
  sample: boolean;
  /** Rows cited for E0041/E0015 (amber) vs any power or heat citation (every row). */
  counts: { cited: number; any: number };
  alertedCounties: { fips: string; label: string; cited: number; any: number }[];
  unknownCounty: boolean;
};

/** Newest citation per tag, cited tags (E0041, E0015) first. */
export function tagLines(cites: readonly Citation[]): TagLine[] {
  const newest = new Map<string, Citation>();
  for (const c of cites) {
    const seen = newest.get(c.tag);
    if (!seen || c.date > seen.date) newest.set(c.tag, c);
  }
  return [...newest.values()]
    .map((c) => ({ tag: c.tag, label: tagLabel(c.tag), cited: isCitedTag(c.tag), date: formatDay(c.date), fix: correctionLine(c).text }))
    .sort((a, b) => Number(b.cited) - Number(a.cited) || a.tag.localeCompare(b.tag));
}

/** "Winter Storm Warning until Thu Dec 17, 9:00 PM PT" (or "…; the last one ends …" with several alerts). */
export function alertWords(alert: CountyAlert): { words: string; ends: string } {
  const others = alert.events.filter((e) => e !== alert.headline);
  const ends = formatStamp(alert.expires);
  const words = others.length ? `${alert.headline}, also ${others.join(", ")}` : alert.headline;
  return { words, ends };
}

export function toRow(home: Home, cites: readonly Citation[], alert: CountyAlert | null): ResponderRow {
  const rawPhone = phoneFor(home);
  return {
    ccn: home.ccn,
    name: fixOrdinals(homeName(home.name)),
    address: fixOrdinals(titleCase(collapseSpaces(home.address))).replace(/\b(Ne|Nw|Se|Sw)\b/g, (d) => d.toUpperCase()),
    city: titleCase(collapseSpaces(home.city)),
    state: home.state,
    zip: home.zip,
    county: countyLabel(home.countyFips),
    phone: formatPhone(rawPhone),
    tel: telHref(rawPhone),
    beds: home.beds,
    residents: wholeResidents(home.residents),
    group: home.orderGroup,
    cited: isCited(home),
    reason: groupReason(home, cites),
    tags: tagLines(cites),
    alert: alert ? alertWords(alert) : null,
    careCompare: careCompareUrl(home),
  };
}

export async function buildResponderList(countyParam: string | undefined): Promise<ResponderList> {
  const alertData = await loadAlerts();
  const homes = loadHomes();
  const alertBy = new Map(alertData.counties.map((c) => [c.fips, c]));
  const flagged = homes.filter(anyPowerHeat);

  const perCounty = new Map<string, { cited: number; any: number }>();
  for (const h of flagged) {
    if (!alertBy.has(h.countyFips)) continue;
    const c = perCounty.get(h.countyFips) ?? { cited: 0, any: 0 };
    perCounty.set(h.countyFips, { cited: c.cited + (isCited(h) ? 1 : 0), any: c.any + 1 });
  }
  const alertedCounties = [...alertBy.keys()]
    .map((fips) => ({ fips, label: countyLabel(fips), cited: 0, any: 0, ...perCounty.get(fips) }))
    .sort((a, b) => b.cited - a.cited || b.any - a.any || a.label.localeCompare(b.label));

  const fips = countyParam && /^\d{5}$/.test(countyParam) ? countyParam : null;
  const picked = fips ? flagged.filter((h) => h.countyFips === fips) : flagged.filter((h) => alertBy.has(h.countyFips));
  const rows = sortByPriority(picked).map((h) => toRow(h, citationsFor(h), alertBy.get(h.countyFips) ?? null));
  return {
    rows,
    scope: fips ? countyLabel(fips) : "All counties under a winter alert",
    asOf: alertData.asOf,
    source: alertData.source,
    sample: dataSource() !== "real",
    counts: { cited: rows.filter((r) => r.cited).length, any: rows.length },
    alertedCounties,
    unknownCounty: Boolean(countyParam) && fips === null,
  };
}

/** Stop spreadsheets from running text that starts with = + - or @ as a formula. */
function csvCell(value: string | number | null): string {
  const text = value === null ? "" : String(value);
  const safe = /^\s*[=+\-@]/.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export const CSV_HEAD = [
  "Order",
  "Why this order",
  "Home",
  "Phone",
  "Address",
  "City",
  "State",
  "ZIP",
  "County",
  "Beds",
  "Residents per day",
  "Cited for emergency power or heat (E0041/E0015)",
  "Citations (newest per rule)",
  "Alert",
  "Alert ends",
  "CMS number",
  "Medicare Care Compare",
  "Called",
  "Notes",
];

export function toCsv(list: ResponderList): string {
  const lines = list.rows.map((r, i) =>
    [
      i + 1,
      r.reason,
      r.name,
      r.phone,
      r.address,
      r.city,
      r.state,
      r.zip,
      r.county,
      r.beds,
      r.residents,
      r.cited ? "Yes" : "No",
      r.tags.map((t) => `${t.label} (${t.date}): ${t.fix}`).join(" | "),
      r.alert?.words ?? "",
      r.alert?.ends ?? "",
      r.ccn,
      r.careCompare,
      "",
      "",
    ]
      .map(csvCell)
      .join(","),
  );
  return [CSV_HEAD.map(csvCell).join(","), ...lines].join("\r\n") + "\r\n";
}
