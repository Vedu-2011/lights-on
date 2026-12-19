// The exposure file: one row per home per saved storm (Uri, Elliott). Built from the same pieces the pages and the API use:
// buildExposure (alerts), replayCounty (which county a home is in), the EAGLE-I summary (outages). Rules: docs/EXPOSURE.md.
import { buildExposure, levelOf, type AlertLevel, type CountyExposure, type StormSteps } from "@/lib/alerts/exposure";
import { loadOutage, outageFor, type OutageData } from "@/lib/alerts/outage";
import { loadHomes } from "@/lib/data/homes";
import { loadStorm } from "@/lib/data/storms";
import { loadMeta } from "@/lib/data/meta";
import { homeZone } from "@/lib/geo/inside";
import { replayCounty } from "@/lib/geo/replay-county";
import type { Home } from "@/lib/schema";
import { EXPOSURE_STORMS, OUTAGE_STATUS, type ExposureRow } from "./columns";

const byText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** Percent of customers out, cut (not rounded) to one decimal so 9.96% never shows as 10.0%. Can be above 100. */
export const outagePct = (share: number): number => Math.floor(share * 1000) / 10;

const LEVEL_RANK: Record<AlertLevel, number> = { warning: 3, watch: 2, advisory: 1 };

/** `betweenSnapshots`: counties the storm file lists as under an alert at some time but that no 6-hour snapshot caught (27 in Uri): their alert names. */
type StormInput = { id: string; exposure: Map<string, CountyExposure>; outage: OutageData | null; betweenSnapshots?: Map<string, string[]> };

/** Highest alert among event names (warning > watch > advisory; same name ties go alphabetical), or null if none is one of the three levels. */
function topEvent(events: readonly string[]): { level: AlertLevel; event: string } | null {
  const found = events.flatMap((event) => { const level = levelOf(event); return level ? [{ level, event }] : []; });
  return found.sort((a, b) => LEVEL_RANK[b.level] - LEVEL_RANK[a.level] || (a.event < b.event ? -1 : 1))[0] ?? null;
}

/** Everything one storm adds to a home's row. Unknown numbers are null (empty cell), never 0. */
export function exposureRow(home: Home, storm: StormInput, release: string): ExposureRow {
  const fips = replayCounty(home).fips;
  const tags = new Set(home.tags);
  const base = {
    storm: storm.id,
    ccn: home.ccn,
    state: home.state,
    county_fips: home.countyFips,
    replay_county_fips: fips ?? "",
    nws_zone: homeZone(home.ccn) ?? "",
    cited: tags.has("E0041") || tags.has("E0015"),
    cited_e0041: tags.has("E0041"),
    cited_e0015: tags.has("E0015"),
    any_power_heat_citation: home.citationCount > 0,
    cms_release: release,
  };
  const noOutage = { county_peak_outage_pct: null, county_peak_customers_out: null, county_customer_hours_out: null, outage_rows_listed: null, outage_rows_expected: null };
  if (!fips) {
    return { ...base, alert_level: "", highest_alert: "", hours_under_warning: null, hours_under_any_alert: null, first_alert_utc: null, last_alert_utc: null, outage_status: OUTAGE_STATUS.unplaced, ...noOutage };
  }
  const alert = storm.exposure.get(fips);
  const between = alert ? null : topEvent(storm.betweenSnapshots?.get(fips) ?? []);
  const alertCells = alert
    ? { alert_level: alert.level, highest_alert: alert.highestEvent, hours_under_warning: alert.warningHours, hours_under_any_alert: alert.alertHours, first_alert_utc: alert.firstAlert, last_alert_utc: alert.lastAlert }
    : between
      ? { alert_level: between.level, highest_alert: between.event, hours_under_warning: null, hours_under_any_alert: null, first_alert_utc: null, last_alert_utc: null }
      : { alert_level: "none", highest_alert: "", hours_under_warning: 0, hours_under_any_alert: 0, first_alert_utc: null, last_alert_utc: null };
  if (!storm.outage) return { ...base, ...alertCells, outage_status: OUTAGE_STATUS.noFile, ...noOutage };
  const out = outageFor(storm.outage, fips);
  if (!out) return { ...base, ...alertCells, outage_status: OUTAGE_STATUS.noRow, ...noOutage };
  return {
    ...base,
    ...alertCells,
    outage_status: OUTAGE_STATUS.listed,
    county_peak_outage_pct: out.peakShare === null ? null : outagePct(out.peakShare),
    county_peak_customers_out: out.peakCustomersOut,
    county_customer_hours_out: out.customerHoursOut,
    outage_rows_listed: out.rowsListed,
    outage_rows_expected: out.rowsExpected,
  };
}

export function buildExposureRows(homes: readonly Home[], storms: readonly StormInput[], release: string): ExposureRow[] {
  const sorted = [...homes].sort((a, b) => byText(a.ccn, b.ccn));
  return storms.flatMap((storm) => sorted.map((home) => exposureRow(home, storm, release)));
}

let built: { homes: readonly Home[]; rows: ExposureRow[] } | null = null;

/** Rows for the real file: every home x every saved storm that has snapshots. Kept until the homes file changes. */
export function loadExposureRows(): ExposureRow[] {
  const homes = loadHomes();
  if (built?.homes === homes) return built.rows;
  const storms: StormInput[] = [];
  for (const id of EXPOSURE_STORMS) {
    const saved = loadStorm(id) as (ReturnType<typeof loadStorm> & Partial<StormSteps>) | null;
    if (saved?.steps?.length) {
      const exposure = buildExposure({ steps: saved.steps });
      const betweenSnapshots = new Map(saved.counties.filter((c) => !exposure.has(c.fips)).map((c) => [c.fips, c.events]));
      storms.push({ id, exposure, outage: loadOutage(id), betweenSnapshots });
    } else {
      console.warn(`exposure file: storm "${id}" has no saved snapshots, so it is left out of the file`);
    }
  }
  built = { homes, rows: buildExposureRows(homes, storms, loadMeta().release) };
  return built.rows;
}
