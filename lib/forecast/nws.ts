import { NwsForecastSchema, NwsPointSchema, type NwsForecast, type NwsPeriod, type Tonight } from "./schema";

export const NWS_BASE = "https://api.weather.gov";
const USER_AGENT = "LightsOn (github.com/Vedu-2011/lights-on)";
const TIMEOUT_MS = 8_000;

export type Fetcher = typeof fetch;

export interface GridPoint {
  /** "MPX/108,72" */
  key: string;
  forecastUrl: string;
  hourlyUrl: string;
  timeZone: string;
}

/** NWS only takes up to 4 decimals in /points. */
export function pointPath(lat: number, lon: number): string {
  const round = (n: number) => Number(n.toFixed(4));
  return `/points/${round(lat)},${round(lon)}`;
}

async function getJson(url: string, fetcher: Fetcher): Promise<unknown> {
  const response = await fetcher(url, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    // Never follow a redirect off api.weather.gov.
    redirect: "error",
    headers: { "User-Agent": USER_AGENT, Accept: "application/geo+json" },
  });
  if (!response.ok) throw new Error(`NWS returned HTTP ${response.status} for ${url}`);
  return response.json();
}

/** Only ever call our own NWS host, whatever a points reply says. */
function assertNwsUrl(url: string): string {
  if (!url.startsWith(`${NWS_BASE}/`)) throw new Error(`Unexpected forecast URL: ${url}`);
  return url;
}

const GRID_KEY = /^[A-Z]{3}\/\d+,\d+$/;

export function parsePoint(payload: unknown): GridPoint {
  const { properties: p } = NwsPointSchema.parse(payload);
  const key = `${p.gridId}/${p.gridX},${p.gridY}`;
  if (!GRID_KEY.test(key)) throw new Error(`Unexpected grid id: ${key}`);
  return {
    key,
    forecastUrl: assertNwsUrl(p.forecast),
    hourlyUrl: assertNwsUrl(p.forecastHourly),
    timeZone: p.timeZone,
  };
}

export async function fetchPoint(lat: number, lon: number, fetcher: Fetcher = fetch): Promise<GridPoint> {
  return parsePoint(await getJson(`${NWS_BASE}${pointPath(lat, lon)}`, fetcher));
}

export async function fetchForecast(url: string, fetcher: Fetcher = fetch): Promise<NwsForecast> {
  return NwsForecastSchema.parse(await getJson(assertNwsUrl(url), fetcher));
}

const toF = (temp: number, unit: string) => (unit.toUpperCase() === "C" ? Math.round((temp * 9) / 5 + 32) : temp);

/** First night period that has not ended yet = tonight (or "Overnight" if it's already late). */
export function pickTonight(periods: NwsPeriod[], now: Date): NwsPeriod | undefined {
  return periods.find((p) => !p.isDaytime && Date.parse(p.endTime) > now.getTime());
}

/** "Wind chill values as low as -4." / "...between -10 and -20." → the coldest number NWS names. */
export function windChillFromText(text: string): number | null {
  const m = /wind chill values?\s+(?:as low as|between|of|around)\s+(-?\d+)(?:\s+(?:and|to)\s+(-?\d+))?/i.exec(text);
  if (!m) return null;
  const nums = [m[1], m[2]].filter((v): v is string => v !== undefined).map(Number);
  return Math.min(...nums);
}

/** Coldest hourly temperature that starts inside tonight's window. */
export function coldestHourIn(hourly: NwsForecast, start: string, end: string): Tonight["coldestHour"] {
  const from = Date.parse(start);
  const to = Date.parse(end);
  let best: Tonight["coldestHour"] = null;
  for (const h of hourly.properties.periods) {
    const t = Date.parse(h.startTime);
    if (!(t >= from && t < to)) continue;
    const temp = toF(h.temperature, h.temperatureUnit);
    if (best === null || temp < best.temp) best = { temp, time: h.startTime };
  }
  return best;
}

/** Turn a forecast (+ optional hourly) into tonight's line. Throws if there is no night period. */
export function toTonight(grid: GridPoint, forecast: NwsForecast, hourly: NwsForecast | null, now: Date): Tonight {
  const night = pickTonight(forecast.properties.periods, now);
  if (!night) throw new Error("NWS forecast has no night period that is still ahead");
  return {
    grid: grid.key,
    periodName: night.name,
    startTime: night.startTime,
    endTime: night.endTime,
    low: toF(night.temperature, night.temperatureUnit),
    windChill: windChillFromText(night.detailedForecast),
    shortForecast: night.shortForecast,
    detailedForecast: night.detailedForecast,
    coldestHour: hourly ? coldestHourIn(hourly, night.startTime, night.endTime) : null,
    issued: forecast.properties.updateTime,
    timeZone: grid.timeZone,
  };
}
