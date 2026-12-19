import type { Citation, Home } from "@/lib/schema";
import { loadMeta } from "@/lib/data/meta";
import { loadHomes } from "@/lib/data/homes";
import { loadStateCitations } from "@/lib/data/citations";
import { isCitedTag, isCited } from "@/lib/data/cited";
import type { Tier } from "@/lib/data/rank";
import { tagLabel } from "@/lib/data/tags";
import { loadCovariates, ownershipGroup } from "./covariates";
import type { Covariates } from "../../pipeline/covariates";
import {
  CITATION_COLUMNS,
  DATASET_SCHEMA_VERSION,
  EXPOSURE_COLUMNS,
  HOME_COLUMNS,
  NONE_LISTED,
  type CitationRow,
  type Column,
  type HomeRow,
} from "./columns";

const emptyToNull = (v: number | null | undefined): number | null => (v === undefined ? null : v);

/** Plain code-point order (dates are ISO, tags and CCNs are plain ASCII), so the file is the same on every machine and fast to build. */
const byText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** Newest survey date first; on a tie E0041/E0015 first, then tag order. */
function newestFirst(a: Citation, b: Citation): number {
  return byText(b.date, a.date) || Number(isCitedTag(b.tag)) - Number(isCitedTag(a.tag)) || byText(a.tag, b.tag);
}

/**
 * The call-list tier from lib/data/rank.ts, without picking the "one citation that set the rank" (that costs seconds on 14,681 homes
 * and the file does not need it). tests/research/dataset.test.ts checks this against rankHome for every home.
 */
export function tierOf(home: Pick<Home, "tags" | "citationCount" | "orderGroup">, cites: readonly Citation[]): Tier {
  const cited = isCited(home);
  if (cites.some((c) => !c.correctionDate)) return cited ? 1 : 2;
  if (cites.length === 0 && home.citationCount > 0 && cited && home.orderGroup === 1) return 1;
  if (cited) return 3;
  return cites.length > 0 || home.citationCount > 0 ? 4 : 5;
}

export function homeRow(home: Home, cites: readonly Citation[], release: string, covariates?: Covariates): HomeRow {
  const latest = [...cites].sort(newestFirst)[0];
  return {
    ccn: home.ccn,
    state: home.state,
    county_fips: home.countyFips,
    old_county_fips: covariates?.oldCountyFips ?? "",
    name: home.name,
    city: home.city,
    zip: home.zip,
    latitude: emptyToNull(home.latitude),
    longitude: emptyToNull(home.longitude),
    certified_beds: emptyToNull(home.beds),
    avg_residents_per_day: emptyToNull(home.residents),
    ownership_type: covariates?.ownership ?? "",
    ownership_group: covariates ? ownershipGroup(covariates.ownership) : "",
    in_chain: covariates ? covariates.chainId !== null : null,
    chain_id: covariates?.chainId ?? "",
    chain_facilities: covariates?.chainFacilities ?? null,
    urban: covariates ? covariates.urban : null,
    standard_surveys_in_window: covariates ? covariates.standardSurveysInWindow : null,
    tags: [...home.tags].sort().join("|"),
    cited: isCited(home),
    rank_tier: tierOf(home, cites),
    power_heat_citation_count: home.citationCount,
    inspection_days_with_citation: new Set(cites.map((c) => c.date)).size,
    latest_citation_date: latest?.date ?? null,
    latest_citation_tag: latest?.tag ?? null,
    latest_citation_correction_date: latest ? (latest.correctionDate ?? NONE_LISTED) : null,
    cms_release: release,
  };
}

/** ISO dates compare as text. A "none listed" date is neither before nor after anything. */
export function correctionFlags(surveyDate: string, correctionDate: string | null, release: string): { before: boolean; future: boolean } {
  if (!correctionDate) return { before: false, future: false };
  return { before: correctionDate < surveyDate, future: correctionDate > release };
}

export function citationRow(home: Home, c: Citation, release: string): CitationRow {
  const flags = correctionFlags(c.date, c.correctionDate ?? null, release);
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
    correction_before_survey: flags.before,
    correction_in_future: flags.future,
    cms_correction_status: c.correctionStatus,
    listed_as_corrected: c.corrected,
    standard_survey: c.standard,
    complaint_survey: c.complaint,
    description: c.description,
    cms_release: release,
  };
}

/** One row per home, in CMS-number order so the file is the same every time. */
export function buildHomeRows(
  homes: readonly Home[],
  citesOf: (h: Home) => readonly Citation[],
  release: string,
  covariatesOf: (ccn: string) => Covariates | undefined = () => undefined,
): HomeRow[] {
  return [...homes].sort((a, b) => byText(a.ccn, b.ccn)).map((h) => homeRow(h, citesOf(h), release, covariatesOf(h.ccn)));
}

/** One row per citation: by CMS number, then newest first. */
export function buildCitationRows(homes: readonly Home[], citesOf: (h: Home) => readonly Citation[], release: string): CitationRow[] {
  return [...homes]
    .sort((a, b) => byText(a.ccn, b.ccn))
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

export function citeAs(release: string): string {
  return `Mellamputi, V. (2026). Lights On dataset: nursing-home emergency power and supply citations, CMS release ${release} (version ${datasetVersion(release)}) [Data set]. https://lights-on-theta.vercel.app/research/dataset`;
}

/** "2026-12-02.2" = CMS release date + column-layout version. */
export function datasetVersion(release: string): string {
  return `${release}.${DATASET_SCHEMA_VERSION}`;
}

const FILE_NAMES = {
  homes: "Lights On: one row per nursing home",
  citations: "Lights On: one row per power or emergency-supply citation",
  exposure: "Lights On: one row per nursing home per past storm (Uri 2021, Elliott 2022): alert exposure, county power outages, citation flags",
} as const;
const COLUMNS = { homes: HOME_COLUMNS, citations: CITATION_COLUMNS, exposure: EXPOSURE_COLUMNS } as const;

export function buildMeta(file: "homes" | "citations" | "exposure", rows: number, now: Date = new Date()): DatasetMeta {
  const meta = loadMeta();
  return {
    name: FILE_NAMES[file],
    datasetVersion: datasetVersion(meta.release),
    schemaVersion: DATASET_SCHEMA_VERSION,
    cmsRelease: meta.release,
    window: meta.window,
    generatedAt: now.toISOString(),
    rows,
    columns: [...COLUMNS[file]],
    sources: meta.files.map((f) => ({ id: f.id, release: f.release, url: f.url, sha256: f.sha256, rows: f.rows })),
    definitions: {
      cited: "Cited for E0041 (emergency power) or E0015 (emergency supplies plan) in the window.",
      anyPowerHeat: "Any power or emergency-supply citation, including generator tests (E0041, E0015, K0918, K0911, K0916, and F0584 when its text is about heat).",
      noCorrectionDate: "CMS lists no correction date. This does not mean the problem is still there.",
    },
    dictionary: DICTIONARY_URL,
    citeAs: citeAs(meta.release),
  };
}

/** One home's citations straight from the state file (unsorted; the builders sort). */
const citesOfHome = (h: Home): readonly Citation[] => loadStateCitations(h.state)[h.ccn] ?? [];

/** Built rows are kept per homes-file version: the data only changes with a new publish. */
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
  return (s.homes ??= buildHomeRows(homes, citesOfHome, loadMeta().release, (ccn) => loadCovariates()[ccn]));
}

export function loadCitationRows(): CitationRow[] {
  const homes = loadHomes();
  const s = slot(homes);
  return (s.citations ??= buildCitationRows(homes, citesOfHome, loadMeta().release));
}
