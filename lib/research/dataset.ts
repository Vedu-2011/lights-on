import type { Citation, Home } from "@/lib/schema";
import { loadMeta } from "@/lib/data/meta";
import { loadHomes } from "@/lib/data/homes";
import { citationsFor } from "@/lib/data/citations";
import { isCitedTag, isCited } from "@/lib/data/cited";
import { rankHome } from "@/lib/data/rank";
import { tagLabel } from "@/lib/data/tags";
import {
  CITATION_COLUMNS,
  DATASET_SCHEMA_VERSION,
  HOME_COLUMNS,
  NONE_LISTED,
  type CitationRow,
  type Column,
  type HomeRow,
} from "./columns";

const emptyToNull = (v: number | null | undefined): number | null => (v === undefined ? null : v);

/** Newest survey date first; on a tie E0041/E0015 first, then tag order. */
function newestFirst(a: Citation, b: Citation): number {
  return b.date.localeCompare(a.date) || Number(isCitedTag(b.tag)) - Number(isCitedTag(a.tag)) || a.tag.localeCompare(b.tag);
}

export function homeRow(home: Home, cites: readonly Citation[], release: string): HomeRow {
  const latest = [...cites].sort(newestFirst)[0];
  return {
    ccn: home.ccn,
    state: home.state,
    county_fips: home.countyFips,
    name: home.name,
    city: home.city,
    zip: home.zip,
    latitude: emptyToNull(home.latitude),
    longitude: emptyToNull(home.longitude),
    certified_beds: emptyToNull(home.beds),
    avg_residents_per_day: emptyToNull(home.residents),
    tags: [...home.tags].sort().join("|"),
    cited: isCited(home),
    rank_tier: rankHome(home, cites).tier,
    power_heat_citation_count: home.citationCount,
    inspection_days_with_citation: new Set(cites.map((c) => c.date)).size,
    latest_citation_date: latest?.date ?? null,
    latest_citation_tag: latest?.tag ?? null,
    latest_citation_correction_date: latest ? (latest.correctionDate ?? NONE_LISTED) : null,
    cms_release: release,
  };
}

export function citationRow(home: Home, c: Citation, release: string): CitationRow {
  return {
    ccn: home.ccn,
    state: home.state,
    county_fips: home.countyFips,
    tag: c.tag,
    tag_label: tagLabel(c.tag),
    cited_tag: isCitedTag(c.tag),
    survey_date: c.date,
    inspection_cycle: c.cycle,
    scope_severity: c.scopeSeverity,
    correction_date: c.correctionDate ?? NONE_LISTED,
    cms_correction_status: c.correctionStatus,
    listed_as_corrected: c.corrected,
    standard_survey: c.standard,
    complaint_survey: c.complaint,
    description: c.description,
    cms_release: release,
  };
}

/** One row per home, in CMS-number order so the file is the same every time. */
export function buildHomeRows(homes: readonly Home[], citesOf: (h: Home) => readonly Citation[], release: string): HomeRow[] {
  return [...homes].sort((a, b) => a.ccn.localeCompare(b.ccn)).map((h) => homeRow(h, citesOf(h), release));
}

/** One row per citation: by CMS number, then newest first. */
export function buildCitationRows(homes: readonly Home[], citesOf: (h: Home) => readonly Citation[], release: string): CitationRow[] {
  return [...homes]
    .sort((a, b) => a.ccn.localeCompare(b.ccn))
    .flatMap((h) => [...citesOf(h)].sort(newestFirst).map((c) => citationRow(h, c, release)));
}

export type DatasetMeta = {
  name: string;
  datasetVersion: string;
  schemaVersion: number;
  cmsRelease: string;
  window: { from: string; through: string };
  generatedAt: string;
  rows: number;
  columns: Column[];
  sources: { id: string; release: string; url: string; sha256: string; rows: number }[];
  definitions: { cited: string; anyPowerHeat: string; noCorrectionDate: string };
  dictionary: string;
  citeAs: string;
};

const DICTIONARY_URL = "https://github.com/Vedu-2011/lights-on/blob/main/docs/DATA-DICTIONARY.md";

export const CITE_AS =
  "Mellamputi, V. (2026). Lights On dataset: nursing-home emergency power and heat citations, CMS release 2026-12-02 [Data set]. https://lights-on-theta.vercel.app/research/dataset";

/** "2026-12-02.1" = CMS release date + column-layout version. */
export function datasetVersion(release: string): string {
  return `${release}.${DATASET_SCHEMA_VERSION}`;
}

export function buildMeta(file: "homes" | "citations", rows: number, now: Date = new Date()): DatasetMeta {
  const meta = loadMeta();
  return {
    name: file === "homes" ? "Lights On: one row per nursing home" : "Lights On: one row per power or heat citation",
    datasetVersion: datasetVersion(meta.release),
    schemaVersion: DATASET_SCHEMA_VERSION,
    cmsRelease: meta.release,
    window: meta.window,
    generatedAt: now.toISOString(),
    rows,
    columns: [...(file === "homes" ? HOME_COLUMNS : CITATION_COLUMNS)],
    sources: meta.files.map((f) => ({ id: f.id, release: f.release, url: f.url, sha256: f.sha256, rows: f.rows })),
    definitions: {
      cited: "Cited for E0041 (emergency power) or E0015 (heat and power plan) in the window.",
      anyPowerHeat: "Any power or heat citation, including generator tests (E0041, E0015, K0918, K0911, K0916, and F0584 when its text is about heat).",
      noCorrectionDate: "CMS lists no correction date. This does not mean the problem is still there.",
    },
    dictionary: DICTIONARY_URL,
    citeAs: CITE_AS,
  };
}

/** Built rows are kept per homes-file version: the data only changes with a new publish, and building takes seconds. */
const built = new WeakMap<readonly Home[], { homes?: HomeRow[]; citations?: CitationRow[] }>();

function slot(homes: readonly Home[]) {
  const hit = built.get(homes) ?? {};
  built.set(homes, hit);
  return hit;
}

/** Rows for the two real files, read from public-data/ (or the made-up samples when it is missing). */
export function loadHomeRows(): HomeRow[] {
  const homes = loadHomes();
  const s = slot(homes);
  return (s.homes ??= buildHomeRows(homes, citationsFor, loadMeta().release));
}

export function loadCitationRows(): CitationRow[] {
  const homes = loadHomes();
  const s = slot(homes);
  return (s.citations ??= buildCitationRows(homes, citationsFor, loadMeta().release));
}
