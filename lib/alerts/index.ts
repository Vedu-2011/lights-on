// Headline priority, from strongest warning to advisory.
export const winterEvents = [
  "Blizzard Warning",
  "Ice Storm Warning",
  "Winter Storm Warning",
  "Lake Effect Snow Warning",
  "Extreme Cold Warning",
  "Wind Chill Warning",
  "Freeze Warning",
  "Winter Storm Watch",
  "Extreme Cold Watch",
  "Winter Weather Advisory",
  "Cold Weather Advisory",
  "Wind Chill Advisory",
] as const;

export type WinterEvent = (typeof winterEvents)[number];

export type CountyAlert = {
  fips: string;
  events: WinterEvent[];
  headline: WinterEvent;
  expires: string;
};

export type AlertsResponse = {
  asOf: string;
  source: "live" | "snapshot";
  counties: CountyAlert[];
};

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

export function parseNwsAlerts(payload: unknown, receivedAt = new Date()): AlertsResponse {
  const collection = object(payload);
  if (collection?.type !== "FeatureCollection" || !Array.isArray(collection.features)) {
    throw new Error("Invalid NWS alert collection");
  }
  const asOf = isoDate(collection.updated) ?? receivedAt.toISOString();
  const occurrences: AlertOccurrence[] = [];
  for (const entry of collection.features) {
    const properties = object(object(entry)?.properties);
    if (typeof properties?.event !== "string") throw new Error("Invalid NWS alert feature");
    const { event } = properties;
    if (!isWinterEvent(event)) continue;
    const expires = isoDate(properties.expires);
    const codes = object(properties.geocode)?.SAME;
    if (!expires || !Array.isArray(codes)) throw new Error("Invalid NWS winter alert");
    if (expires <= asOf || properties.messageType === "Cancel") continue;
    for (const code of codes) {
      const fips = sameToFips(code);
      if (fips) occurrences.push({ fips, event, expires });
    }
  }
  return { asOf, source: "live", counties: groupByCounty(occurrences) };
}

export async function fetchNwsAlerts(
  fetcher: typeof fetch = fetch,
  options: RequestInit = {},
): Promise<AlertsResponse> {
  const response = await fetcher("https://api.weather.gov/alerts/active", {
    ...options,
    signal: options.signal ?? AbortSignal.timeout(8_000),
    headers: {
      "User-Agent": "LightsOn (github.com/Vedu-2011/lights-on)",
      Accept: "application/geo+json",
    },
  });
  if (!response.ok) throw new Error(`NWS returned HTTP ${response.status}`);
  return parseNwsAlerts(await response.json());
}
