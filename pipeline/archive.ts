import { z } from "zod";
import { alertCounties, isWinterEvent, parseNwsAlerts } from "../lib/alerts/index";
import { addAlertArea, tidyAreas, type AlertAreas } from "../lib/alerts/areas";
import { homeZone, insideFor } from "../lib/geo/inside";
import { isCited } from "../lib/data/cited";
import type { Home } from "../lib/schema/index";

/** Bump when a field is renamed or removed. Adding a field keeps the same number. */
export const ARCHIVE_SCHEMA = "lights-on-archive/1";

const MAX_PLAIN_BYTES = 1_000_000;

export type ArchiveAlert = {
  id: string;
  event: string;
  messageType: string | null;
  sent: string | null;
  effective: string | null;
  expires: string;
  ends: string | null;
  /** County FIPS codes the alert is filed under. */
  counties: string[];
  /** Forecast zones the alert names (empty for county-coded alerts). */
  zones: string[];
};

export type ArchiveHome = {
  ccn: string;
  state: string;
  countyFips: string;
  /** NWS forecast zone the home sits in (null = could not be placed). */
  zone: string | null;
  /** How "inside" was decided: alert-shape, forecast-zone, whole-county or county-rule. */
  by: string;
  /** Alerts whose own area contains the home. Never empty for a listed home unless only the county rule applied. */
  alertIds: string[];
  /** Cited for E0041 or E0015 (the site's "cited" rule). */
  cited: boolean;
  tags: string[];
  citationCount: number;
};

export type ArchiveMeta = {
  release: string;
  files: { id: string; sha256: string }[];
};

export type ArchiveSnapshot = {
  schema: typeof ARCHIVE_SCHEMA;
  capturedAt: string;
  nws: { updated: string; winterAlertsKept: number; skipped: number };
  cms: ArchiveMeta;
  code: { commit: string; dirty: boolean };
  counts: { counties: number; homesInAlertedCounties: number; homesInside: number; citedInside: number; anyCitationInside: number };
  alerts: ArchiveAlert[];
  homes: ArchiveHome[];
};

type Obj = Record<string, unknown>;

function obj(value: unknown): Obj | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Obj) : undefined;
}

function isoOrNull(value: unknown): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d\d-\d\dT/.test(value)) return null; // same test as lib/alerts parseNwsAlerts
  const time = Date.parse(value);
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
}

/** Winter alerts that are still active, one per NWS alert id, using the same filters as lib/alerts parseNwsAlerts. */
function activeAlerts(payload: unknown, asOf: string): { alert: ArchiveAlert; ugc: unknown; geometry: unknown }[] {
  const features = obj(payload)?.features;
  const seen = new Set<string>();
  const found: { alert: ArchiveAlert; ugc: unknown; geometry: unknown }[] = [];
  for (const entry of Array.isArray(features) ? features : []) {
    const props = obj(obj(entry)?.properties);
    const event = props?.event;
    if (typeof event !== "string" || !isWinterEvent(event) || props?.messageType === "Cancel") continue;
    const expires = isoOrNull(props?.expires);
    const counties = alertCounties(props?.geocode);
    if (!expires || counties.length === 0 || expires <= asOf) continue;
    const id = typeof props?.id === "string" ? props.id : typeof obj(entry)?.id === "string" ? String(obj(entry)?.id) : "";
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const ugc = obj(props?.geocode)?.UGC;
    const zones = (Array.isArray(ugc) ? ugc : []).filter((c): c is string => typeof c === "string" && c.charAt(2) === "Z").sort();
    const alert: ArchiveAlert = {
      id,
      event,
      messageType: typeof props?.messageType === "string" ? props.messageType : null,
      sent: isoOrNull(props?.sent),
      effective: isoOrNull(props?.effective),
      expires,
      ends: isoOrNull(props?.ends),
      counties: [...new Set(counties)].sort(),
      zones,
    };
    found.push({ alert, ugc, geometry: obj(entry)?.geometry });
  }
  return found;
}

export type BuildInput = {
  /** The raw api.weather.gov /alerts/active GeoJSON. */
  payload: unknown;
  homes: Home[];
  meta: ArchiveMeta;
  code: { commit: string; dirty: boolean };
  capturedAt: Date;
};

/**
 * One dated record: the winter alerts NWS lists right now, and every home the site would call "inside"
 * (lib/geo/inside.ts on the merged county areas, exactly like the site), with which alerts cover it.
 */
export function buildArchiveSnapshot({ payload, homes, meta, code, capturedAt }: BuildInput): ArchiveSnapshot {
  const live = parseNwsAlerts(payload, capturedAt);
  const found = activeAlerts(payload, live.asOf);

  const ownAreas = new Map<string, AlertAreas>();
  for (const { alert, ugc, geometry } of found) {
    const areas: AlertAreas = {};
    addAlertArea(areas, alert.counties, ugc, geometry);
    ownAreas.set(alert.id, tidyAreas(areas));
  }

  const alertedCounties = new Set(found.flatMap(({ alert }) => alert.counties));
  const siteCounties = new Set(live.counties.map((c) => c.fips));
  if (alertedCounties.size !== siteCounties.size || [...alertedCounties].some((f) => !siteCounties.has(f))) {
    throw new Error("Archive county list does not match the site's alert parser; refusing to write a wrong record.");
  }

  const merged = live.areas ?? {};
  const inCounty = homes.filter((h) => alertedCounties.has(h.countyFips));
  const inside: ArchiveHome[] = [];
  for (const home of inCounty) {
    const hit = insideFor(home, merged[home.countyFips]);
    if (hit.inside !== "yes") continue;
    const alertIds = found
      .filter(({ alert }) => alert.counties.includes(home.countyFips))
      .filter(({ alert }) => insideFor(home, ownAreas.get(alert.id)?.[home.countyFips]).inside === "yes")
      .map(({ alert }) => alert.id)
      .sort();
    inside.push({
      ccn: home.ccn,
      state: home.state,
      countyFips: home.countyFips,
      zone: homeZone(home.ccn) ?? null,
      by: hit.by,
      alertIds,
      cited: isCited(home),
      tags: [...home.tags].sort(),
      citationCount: home.citationCount,
    });
  }
  inside.sort((a, b) => a.ccn.localeCompare(b.ccn));

  return {
    schema: ARCHIVE_SCHEMA,
    capturedAt: capturedAt.toISOString(),
    nws: { updated: live.asOf, winterAlertsKept: found.length, skipped: live.skipped ?? 0 },
    cms: meta,
    code,
    counts: {
      counties: alertedCounties.size,
      homesInAlertedCounties: inCounty.length,
      homesInside: inside.length,
      citedInside: inside.filter((h) => h.cited).length,
      anyCitationInside: inside.filter((h) => h.citationCount > 0).length,
    },
    alerts: found.map(({ alert }) => alert).sort((a, b) => a.id.localeCompare(b.id)),
    homes: inside,
  };
}

const IsoDay = z.string().regex(/^\d{4}-\d\d-\d\d$/);
export const ArchiveSnapshotSchema = z.object({
  schema: z.literal(ARCHIVE_SCHEMA),
  capturedAt: z.string(),
  nws: z.object({ updated: z.string(), winterAlertsKept: z.number(), skipped: z.number() }),
  cms: z.object({ release: IsoDay, files: z.array(z.object({ id: z.string(), sha256: z.string() })) }),
  code: z.object({ commit: z.string(), dirty: z.boolean() }),
  counts: z.object({
    counties: z.number(),
    homesInAlertedCounties: z.number(),
    homesInside: z.number(),
    citedInside: z.number(),
    anyCitationInside: z.number(),
  }),
  alerts: z.array(z.object({ id: z.string(), event: z.string(), expires: z.string(), counties: z.array(z.string()) }).passthrough()),
  homes: z.array(z.object({ ccn: z.string(), alertIds: z.array(z.string()), cited: z.boolean() }).passthrough()),
});

/** Where the record goes: archive/YYYY-MM-DD/HHMM-tonight.json (UTC), or .json.gz when it would pass ~1 MB. */
export function archivePath(capturedAt: Date, gzip: boolean): { dir: string; file: string } {
  const iso = capturedAt.toISOString();
  return { dir: iso.slice(0, 10), file: `${iso.slice(11, 13)}${iso.slice(14, 16)}-tonight.json${gzip ? ".gz" : ""}` };
}

export function serializeSnapshot(snapshot: ArchiveSnapshot): { text: string; gzip: boolean } {
  const text = JSON.stringify(snapshot) + "\n";
  return { text, gzip: Buffer.byteLength(text) > MAX_PLAIN_BYTES };
}
