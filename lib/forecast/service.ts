import { TtlCache } from "./cache";
import { fetchForecast, fetchPoint, toTonight, type Fetcher, type GridPoint } from "./nws";
import type { NwsForecast } from "./schema";
import type {
  CountyForecastResponse,
  HomeForecastResponse,
  Precision,
  Tonight,
} from "./schema";

const MINUTE = 60_000;
/** Forecasts change a few times a day; the job asks for 30 minutes per grid point. */
export const FORECAST_TTL_MS = 30 * MINUTE;
/** Which grid square a spot falls in basically never changes. */
const POINT_TTL_MS = 24 * 60 * MINUTE;
/** Most NWS /points calls one county page may make. */
export const MAX_AREAS_PER_COUNTY = 6;
const START_CELL_DEG = 0.1;
const CONCURRENCY = 3;

export interface HomeLocation {
  ccn: string;
  countyFips: string;
  latitude: number | null;
  longitude: number | null;
}

export interface ForecastDeps {
  fetcher?: Fetcher;
  now?: () => Date;
}

const pointCache = new TtlCache<GridPoint>(POINT_TTL_MS);
/** Raw NWS replies per grid; "tonight" is picked fresh on every read so an ended night is never shown. */
const forecastCache = new TtlCache<{ forecast: NwsForecast; hourly: NwsForecast | null }>(FORECAST_TTL_MS);

/** For tests. */
export function clearForecastCaches(): void {
  pointCache.clear();
  forecastCache.clear();
}

async function tonightForGrid(grid: GridPoint, fetcher: Fetcher, now: Date): Promise<Tonight> {
  const { forecast, hourly } = await forecastCache.get(grid.key, async () => {
    const [f, h] = await Promise.all([
      fetchForecast(grid.forecastUrl, fetcher),
      // Hourly only adds "coldest around 5 AM"; never fail the line because of it.
      fetchForecast(grid.hourlyUrl, fetcher).catch(() => null),
    ]);
    return { forecast: f, hourly: h };
  });
  return toTonight(grid, forecast, hourly, now);
}

async function tonightAt(lat: number, lon: number, fetcher: Fetcher, now: Date): Promise<Tonight> {
  const key = `${lat.toFixed(4)},${lon.toFixed(4)}`;
  const grid = await pointCache.get(key, () => fetchPoint(lat, lon, fetcher));
  return tonightForGrid(grid, fetcher, now);
}

const hasCoords = (h: HomeLocation): h is HomeLocation & { latitude: number; longitude: number } =>
  h.latitude !== null && h.longitude !== null && Number.isFinite(h.latitude) && Number.isFinite(h.longitude);

/** Middle of the county's homes that do have coordinates (stand-in for a county centroid). */
export function countyMiddle(homes: HomeLocation[]): { lat: number; lon: number } | null {
  const located = homes.filter(hasCoords);
  if (located.length === 0) return null;
  const lat = located.reduce((s, h) => s + h.latitude, 0) / located.length;
  const lon = located.reduce((s, h) => s + h.longitude, 0) / located.length;
  return { lat, lon };
}

export interface Area {
  lat: number;
  lon: number;
  homes: string[];
}

/**
 * Group homes into square cells (0.1° ≈ 11 km to start) and make the cells bigger until there are
 * at most `maxAreas`. Each cell asks NWS once, at the middle of its homes.
 */
export function planAreas(homes: HomeLocation[], maxAreas = MAX_AREAS_PER_COUNTY): Area[] {
  const middle = countyMiddle(homes);
  if (!middle) return [];
  const spots = homes.map((h) =>
    hasCoords(h) ? { ccn: h.ccn, lat: h.latitude, lon: h.longitude } : { ccn: h.ccn, ...middle },
  );

  for (let size = START_CELL_DEG; ; size *= 2) {
    const cells = new Map<string, typeof spots>();
    for (const s of spots) {
      const key = `${Math.floor(s.lat / size)}:${Math.floor(s.lon / size)}`;
      cells.set(key, [...(cells.get(key) ?? []), s]);
    }
    if (cells.size <= maxAreas || size > 10) {
      return [...cells.values()].map((group) => ({
        lat: group.reduce((t, s) => t + s.lat, 0) / group.length,
        lon: group.reduce((t, s) => t + s.lon, 0) / group.length,
        homes: group.map((s) => s.ccn),
      }));
    }
  }
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]);
    }
  });
  await Promise.all(workers);
  return results;
}

export async function forecastForHome(
  home: HomeLocation,
  countyHomes: HomeLocation[],
  deps: ForecastDeps = {},
): Promise<HomeForecastResponse> {
  const fetcher = deps.fetcher ?? fetch;
  const now = deps.now?.() ?? new Date();
  const fetchedAt = now.toISOString();
  const base = { kind: "home" as const, ccn: home.ccn, fetchedAt };

  // One forecast source: ask NWS at the same spot the county page uses for this home's area,
  // so /home and /county always show the same number (judges round 2).
  const area = planAreas(countyHomes).find((a) => a.homes.includes(home.ccn)) ?? null;
  let spot: { lat: number; lon: number } | null = null;
  let precision: Precision | null = null;
  if (!hasCoords(home)) {
    spot = area ?? countyMiddle(countyHomes);
    precision = spot ? "county" : null;
  } else if (area && area.homes.length > 1) {
    spot = area;
    precision = "area";
  } else {
    spot = { lat: home.latitude, lon: home.longitude };
    precision = "home";
  }
  if (!spot) return { ...base, status: "unavailable", precision: null, forecast: null };

  try {
    const forecast = await tonightAt(spot.lat, spot.lon, fetcher, now);
    return { ...base, status: "ok", precision, forecast };
  } catch {
    return { ...base, status: "unavailable", precision: null, forecast: null };
  }
}

export async function forecastForCounty(
  fips: string,
  homes: HomeLocation[],
  deps: ForecastDeps = {},
): Promise<CountyForecastResponse> {
  const fetcher = deps.fetcher ?? fetch;
  const now = deps.now?.() ?? new Date();
  const fetchedAt = now.toISOString();
  const areas = planAreas(homes);

  const settled = await mapLimit(areas, CONCURRENCY, async (area) => {
    try {
      return { area, forecast: await tonightAt(area.lat, area.lon, fetcher, now) };
    } catch {
      return { area, forecast: null };
    }
  });

  // Two cells can land on the same 2.5 km grid square: merge them.
  const byGrid = new Map<string, { forecast: Tonight; homes: string[] }>();
  for (const { area, forecast } of settled) {
    if (!forecast) continue;
    const prev = byGrid.get(forecast.grid);
    byGrid.set(forecast.grid, { forecast, homes: [...(prev?.homes ?? []), ...area.homes] });
  }
  const merged = [...byGrid.values()].sort((a, b) => a.forecast.low - b.forecast.low);
  const homesCovered = merged.reduce((n, a) => n + a.homes.length, 0);

  const failed = settled.some((s) => s.forecast === null);
  const status = merged.length === 0 ? "unavailable" : failed ? "partial" : "ok";
  const chills = merged.map((a) => a.forecast.windChill).filter((c): c is number => c !== null);
  const newest = merged.reduce<Tonight | null>(
    (best, a) => (best === null || Date.parse(a.forecast.issued) > Date.parse(best.issued) ? a.forecast : best),
    null,
  );

  return {
    kind: "county",
    fips,
    status,
    areas: merged,
    summary: newest
      ? {
          lowMin: merged[0].forecast.low,
          lowMax: merged[merged.length - 1].forecast.low,
          windChillMin: chills.length ? Math.min(...chills) : null,
          issued: newest.issued,
          timeZone: newest.timeZone,
        }
      : null,
    homesTotal: homes.length,
    homesCovered,
    fetchedAt,
  };
}
