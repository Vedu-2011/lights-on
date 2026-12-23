/**
 * Small readers for the two live answers the browser asks for after a page loads: /api/alerts and /api/v1/county/<fips>.
 * Plain checks instead of zod, because the header strip puts this file in every page's JavaScript.
 */
export type LiveSource = "live" | "snapshot" | "sample" | "none";
export type AlertWords = { headline: string; events: string[]; expires: string };
export type TonightAlerts = { source: LiveSource; asOf: string | null; counties: (AlertWords & { fips: string })[] };
export type CountyLive = {
  source: LiveSource;
  asOf: string | null;
  alert: AlertWords | null;
  /** Homes in the county, homes inside the alert's own area, and cited homes inside it. */
  homes: number;
  inside: number;
  insideCited: number;
  /** The alert covers the whole county (not just some zones or a drawn shape). */
  whole: boolean;
  /** CMS numbers of homes in this county but outside the alert's area. Empty when there is no alert. */
  outside: string[];
};

const SOURCES: readonly string[] = ["live", "snapshot", "sample", "none"];
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const isTime = (v: unknown): v is string => typeof v === "string" && !Number.isNaN(Date.parse(v));
const isCount = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function readAlert(v: unknown): AlertWords | null {
  if (!isObject(v) || typeof v.headline !== "string" || !isTime(v.expires) || !Array.isArray(v.events)) return null;
  return { headline: v.headline, expires: v.expires, events: v.events.filter((e): e is string => typeof e === "string") };
}

function readStamp(v: Record<string, unknown>): { source: LiveSource; asOf: string | null } | null {
  if (typeof v.source !== "string" || !SOURCES.includes(v.source)) return null;
  return { source: v.source as LiveSource, asOf: isTime(v.asOf) ? v.asOf : null };
}

/** /api/alerts. Alerts whose end time has passed are dropped, the same rule the server uses (lib/data/alerts dropExpired). */
export function readTonight(body: unknown, now: number = Date.now()): TonightAlerts | null {
  if (!isObject(body) || !Array.isArray(body.counties)) return null;
  const stamp = readStamp(body);
  if (!stamp) return null;
  const counties = body.counties.flatMap((c: unknown) => {
    const alert = readAlert(c);
    if (!alert || !isObject(c) || typeof c.fips !== "string") return [];
    return stamp.source === "sample" || Date.parse(alert.expires) > now ? [{ ...alert, fips: c.fips }] : [];
  });
  return { ...stamp, counties };
}

/** When the alerts were checked, for the header strip and the footer. `counties` = how many are listed. */
export type AlertStamp = { source: LiveSource; asOf: string | null; counties: number };

/** /api/v1/county/<fips>, only the parts that change with tonight's alerts. An alert that has ended counts as none, as in readTonight. */
export function readCounty(body: unknown, now: number = Date.now()): CountyLive | null {
  if (!isObject(body) || !isObject(body.data) || !isObject(body.data.alerts) || !isObject(body.totals) || !Array.isArray(body.homes)) return null;
  const stamp = readStamp(body.data.alerts);
  const { inside, homes } = body.totals;
  if (!stamp || !isCount(homes) || !isObject(inside) || !isCount(inside.homes) || !isCount(inside.cited)) return null;
  const listed = readAlert(body.alert);
  if (body.alert !== null && !listed) return null;
  const alert = listed && (stamp.source === "sample" || Date.parse(listed.expires) > now) ? listed : null;
  const rows = body.homes.filter(isObject);
  return {
    ...stamp,
    alert,
    homes,
    inside: inside.homes,
    insideCited: inside.cited,
    whole: rows.some((h) => h.insideBy === "whole-county"),
    outside: alert ? rows.flatMap((h) => (h.inside === "county-only" && typeof h.ccn === "string" ? [h.ccn] : [])) : [],
  };
}
