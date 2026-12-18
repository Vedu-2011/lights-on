import { z } from "zod";
import { ugcToFips } from "../geo/zones";
import { addAlertArea, AlertAreasSchema, tidyAreas, type AlertAreas } from "./areas";
import { AlertsResponseSchema, winterEvents, type AlertsResponse, type CountyAlert } from "../schema";

export { winterEvents };
export type { AlertsResponse, CountyAlert };

/**
 * The live response also says how many winter alerts were dropped because they were malformed (`skipped`).
 * `areas` (optional, county FIPS → zones / shapes) says which part of each county is really under an alert;
 * lib/geo/inside.ts turns it into inside: "yes" | "county-only" per home. Old clients can ignore it.
 */
export const LiveAlertsResponseSchema = AlertsResponseSchema.extend({
  skipped: z.number().int().nonnegative().optional(),
  areas: AlertAreasSchema.optional(),
});
export type LiveAlertsResponse = z.infer<typeof LiveAlertsResponseSchema>;

export type WinterEvent = (typeof winterEvents)[number];

export type AlertOccurrence = { fips: string; event: WinterEvent; expires: string };

const eventPriority = new Map<string, number>(winterEvents.map((event, index) => [event, index]));
const countyPattern = /^(?!00)\d{2}(?!000)\d{3}$/;

export function isWinterEvent(value: unknown): value is WinterEvent {
  return typeof value === "string" && eventPriority.has(value);
}

export function sameToFips(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length !== 6 || !value.startsWith("0")) return;
  const fips = value.slice(1);
  return countyPattern.test(fips) ? fips : undefined;
}

function object(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function isoDate(value: unknown): string | undefined {
  if (typeof value !== "string" || !/^\d{4}-\d\d-\d\dT/.test(value)) return;
  const time = Date.parse(value);
  return Number.isFinite(time) ? new Date(time).toISOString() : undefined;
}

export function groupByCounty(alerts: Iterable<AlertOccurrence>): CountyAlert[] {
  const byCounty = new Map<string, { events: Set<WinterEvent>; expires: string }>();
  for (const { fips, event, expires } of alerts) {
    const county = byCounty.get(fips);
    if (county) {
      county.events.add(event);
      if (expires > county.expires) county.expires = expires;
    } else {
      byCounty.set(fips, { events: new Set([event]), expires });
    }
  }
  return [...byCounty.keys()].sort().map((fips) => {
    const county = byCounty.get(fips)!;
    const events = winterEvents.filter((event) => county.events.has(event));
    return { fips, events, headline: events[0]!, expires: county.expires };
  });
}

/** Counties for one alert: whole-county SAME codes first; when it has none, its UGC county and zone codes. */
export function alertCounties(geocode: unknown): string[] {
  const codes = object(geocode);
  const same = Array.isArray(codes?.SAME) ? codes.SAME.map(sameToFips).filter((fips): fips is string => fips !== undefined) : [];
  if (same.length > 0) return same;
  return Array.isArray(codes?.UGC) ? codes.UGC.flatMap(ugcToFips) : [];
}

export function parseNwsAlerts(payload: unknown, receivedAt = new Date()): LiveAlertsResponse {
  const collection = object(payload);
  if (collection?.type !== "FeatureCollection" || !Array.isArray(collection.features)) {
    throw new Error("Invalid NWS alert collection");
  }
  const asOf = isoDate(collection.updated) ?? receivedAt.toISOString();
  const occurrences: AlertOccurrence[] = [];
  const areas: AlertAreas = {};
  let skipped = 0;
  for (const entry of collection.features) {
    const properties = object(object(entry)?.properties);
    const event = properties?.event;
    if (typeof event !== "string") {
      skipped += 1;
      continue;
    }
    if (!isWinterEvent(event) || properties?.messageType === "Cancel") continue;
    const expires = isoDate(properties?.expires);
    const fipsCodes = alertCounties(properties?.geocode);
    if (!expires || fipsCodes.length === 0) {
      skipped += 1;
      continue;
    }
    if (expires <= asOf) continue;
    for (const fips of fipsCodes) occurrences.push({ fips, event, expires });
    addAlertArea(areas, fipsCodes, object(properties?.geocode)?.UGC, object(entry)?.geometry);
  }
  return { asOf, source: "live", counties: groupByCounty(occurrences), skipped, areas: tidyAreas(areas) };
}

export async function fetchNwsAlerts(
  fetcher: typeof fetch = fetch,
  options: RequestInit = {},
): Promise<LiveAlertsResponse> {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/geo+json");
  headers.set("User-Agent", "LightsOn (github.com/Vedu-2011/lights-on)");
  const response = await fetcher("https://api.weather.gov/alerts/active", {
    ...options,
    signal: options.signal ?? AbortSignal.timeout(8_000),
    headers,
  });
  if (!response.ok) throw new Error(`NWS returned HTTP ${response.status}`);
  return parseNwsAlerts(await response.json());
}
