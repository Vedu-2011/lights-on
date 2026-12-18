import { loadAlerts } from "@/lib/data/cached";
import { countyLine, forecastForCounty, type ForecastDeps, type ForecastLine } from "@/lib/forecast";
import { loadHomeIndex } from "@/lib/forecast/homes";
import { alertWords, buildResponderList, isKnownCounty, type ResponderList, type ResponderRow } from "./responders";

/** Homes on the one-page brief (the full list stays on /for-responders and in the CSV). */
export const BRIEF_TOP = 10;
/** A slow NWS must never hold the printed page up. */
export const FORECAST_WAIT_MS = 6000;

export type BriefAlert = { words: string; ends: string };

export type Brief = {
  fips: string;
  list: ResponderList;
  top: ResponderRow[];
  /** This county's winter alert right now (null = none listed). */
  alert: BriefAlert | null;
  /** Tonight's low near this county's homes (null = NWS did not answer in time). */
  forecast: ForecastLine | null;
};

/** Resolves to the promise's value, or null when it fails or takes longer than `ms`. */
export function withTimeout<T>(work: Promise<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), ms);
  });
  return Promise.race([work.catch(() => null), late]).finally(() => clearTimeout(timer));
}

/** Tonight's NWS low for the homes in one county, as the county page words it. Never throws. */
export async function tonightFor(fips: string, deps: ForecastDeps = {}, waitMs = FORECAST_WAIT_MS): Promise<ForecastLine | null> {
  const homes = loadHomeIndex().byCounty.get(fips);
  if (!homes?.length) return null;
  // Stop the NWS requests themselves at the cap too, so a hung NWS never keeps the server busy.
  const base = deps.fetcher ?? fetch;
  const fetcher: typeof fetch = (input, init) => base(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(waitMs) });
  const res = await withTimeout(forecastForCounty(fips, homes, { ...deps, fetcher }), waitMs);
  return res ? countyLine(res) : null;
}

/** A county code the brief can be built for (5 digits and a county I know). */
export function briefCounty(raw: string | string[] | undefined): string | null {
  const code = Array.isArray(raw) ? raw[0] : raw;
  return code && isKnownCounty(code) ? code : null;
}

export async function buildBrief(fips: string): Promise<Brief> {
  const [list, alerts, forecast] = await Promise.all([buildResponderList(fips), loadAlerts(), tonightFor(fips)]);
  const countyAlert = alerts.counties.find((c) => c.fips === fips);
  return {
    fips,
    list,
    top: list.rows.slice(0, BRIEF_TOP),
    alert: countyAlert ? alertWords(countyAlert) : null,
    forecast,
  };
}
