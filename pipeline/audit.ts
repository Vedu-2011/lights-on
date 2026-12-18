import { geoContains } from 'd3-geo';
import { feature, merge } from 'topojson-client';
import type { Feature, Geometry, MultiPolygon, Polygon } from 'geojson';
import type { GeometryCollection, Topology } from 'topojson-specification';
import { ccnColumn } from './tags';
import type { CsvRow } from './csv';

/** A check that found nothing still shows up in the report, so a quiet audit is visible. */
export type AuditCheck = {
  id: string;
  title: string;
  count: number;
  /** Up to `maxExamples` CCNs (public CMS ids, never names). */
  examples: string[];
};

export type AuditReport = {
  release: string;
  checks: AuditCheck[];
  /** Extra plain facts that are not problems, for example how many citation rows were read. */
  facts: Record<string, number>;
};

/** Kept long so the JSON report can list every CCN in the small checks; the console prints the first few. */
const maxExamples = 200;
const earthKm = 6371;
/** A point this close to its state's drawn edge is "near the border or coast"; the 10 m map is coarse. */
export const nearEdgeKm = 25;

class Collector {
  private readonly items = new Map<string, { title: string; ids: Set<string>; count: number }>();
  add(id: string, title: string, ccn: string) {
    const entry = this.items.get(id) ?? { title, ids: new Set<string>(), count: 0 };
    entry.count++;
    if (entry.ids.size < maxExamples) entry.ids.add(ccn);
    this.items.set(id, entry);
  }
  /** Make sure a check with zero hits still appears. */
  declare(id: string, title: string) {
    if (!this.items.has(id)) this.items.set(id, { title, ids: new Set(), count: 0 });
  }
  toChecks(): AuditCheck[] {
    return [...this.items].map(([id, { title, ids, count }]) => ({ id, title, count, examples: [...ids].sort() }));
  }
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

export const providerChecks = {
  duplicateCcn: ['duplicate-ccn', 'Provider Info lists the same CCN more than once'],
  noCoordinates: ['no-coordinates', 'Provider Info has no latitude and longitude'],
  badCoordinates: ['bad-coordinates', 'Latitude or longitude is zero or outside the valid range'],
  badCcn: ['bad-ccn', 'CCN is not six letters or digits'],
  noResidentCount: ['no-resident-count', 'Provider Info has no average resident count (CMS footnote; new, reopened or unreported)'],
  noBeds: ['no-certified-beds', 'Provider Info lists zero or no certified beds'],
  approximateLocation: ['geocoding-footnote', 'Provider Info carries CMS geocoding footnote 22 (meaning not documented in the file; likely a less exact location)'],
} as const;

export const citationChecks = {
  notInProviderInfo: ['not-in-provider-info', 'Citation rows whose CCN is not in Provider Info (home no longer listed)'],
  stateMismatch: ['state-mismatch', 'Citation rows whose state differs from the home\'s state in Provider Info'],
  futureSurvey: ['future-survey-date', 'Survey date after the release date'],
  badSurveyDate: ['bad-survey-date', 'Survey date is blank or not a real date'],
  badSeverity: ['bad-severity-code', 'Scope severity code is not A to L'],
  futureCorrection: ['future-correction-date', 'Correction date after the release date'],
  badCorrectionDate: ['bad-correction-date', 'Correction date is not a real date'],
  correctionBeforeSurvey: ['correction-before-survey', 'Marked "date of correction" but the date is before the survey date'],
  statusWithoutDate: ['corrected-status-without-date', 'CMS marks it as corrected but lists no correction date'],
} as const;

type CheckKey = readonly [string, string];

export function newCollector() {
  const collector = new Collector();
  for (const [id, title] of [...Object.values(providerChecks), ...Object.values(citationChecks)] as CheckKey[]) {
    collector.declare(id, title);
  }
  return collector;
}
export type { Collector };

const correctedStatus = 'Deficient, Provider has date of correction';

/** Provider Info rows. Returns the CCN -> state map the citation check needs. */
export function auditProviders(rows: Iterable<CsvRow>, collector: Collector) {
  const states = new Map<string, string>();
  for (const row of rows) {
    const ccn = row[ccnColumn].trim();
    if (!/^[0-9A-Z]{6}$/.test(ccn)) collector.add(...providerChecks.badCcn, ccn);
    if (states.has(ccn)) collector.add(...providerChecks.duplicateCcn, ccn);
    states.set(ccn, row.State);
    if (!row['Average Number of Residents per Day'].trim()) collector.add(...providerChecks.noResidentCount, ccn);
    if (['', '0'].includes(row['Number of Certified Beds'].trim())) collector.add(...providerChecks.noBeds, ccn);
    if (row['Geocoding Footnote'].trim() === '22') collector.add(...providerChecks.approximateLocation, ccn);
    const lat = row.Latitude.trim();
    const lon = row.Longitude.trim();
    if (!lat || !lon) {
      collector.add(...providerChecks.noCoordinates, ccn);
      continue;
    }
    const latitude = Number(lat);
    const longitude = Number(lon);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || (latitude === 0 && longitude === 0) ||
        Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
      collector.add(...providerChecks.badCoordinates, ccn);
    }
  }
  return states;
}

export type CitationTotals = { rows: number; rowsInProviderInfo: number; ccnsNotInProviderInfo: number };

/** Every row of the fire-safety and health citation files, not only the power and heat ones. */
export function auditCitationRow(
  row: CsvRow,
  providerStates: ReadonlyMap<string, string>,
  release: string,
  collector: Collector,
  missingCcns: Set<string>,
) {
  const ccn = row[ccnColumn].trim();
  const homeState = providerStates.get(ccn);
  if (homeState === undefined) {
    missingCcns.add(ccn);
    collector.add(...citationChecks.notInProviderInfo, ccn);
  } else if (homeState !== row.State) {
    collector.add(...citationChecks.stateMismatch, ccn);
  }

  const survey = row['Survey Date'].trim();
  if (!validDate(survey)) collector.add(...citationChecks.badSurveyDate, ccn);
  else if (survey > release) collector.add(...citationChecks.futureSurvey, ccn);

  if (!/^[A-L]$/.test(row['Scope Severity Code'].trim().toUpperCase())) collector.add(...citationChecks.badSeverity, ccn);

  const correction = row['Correction Date'].trim();
  const status = row['Deficiency Corrected'].trim();
  if (correction) {
    if (!validDate(correction)) collector.add(...citationChecks.badCorrectionDate, ccn);
    else {
      if (correction > release) collector.add(...citationChecks.futureCorrection, ccn);
      // "Past Non-Compliance" rows are fixed before the survey by definition, so only the plain status counts here.
      if (status === correctedStatus && validDate(survey) && correction < survey) {
        collector.add(...citationChecks.correctionBeforeSurvey, ccn);
      }
    }
  } else if (status === correctedStatus) {
    collector.add(...citationChecks.statusWithoutDate, ccn);
  }
}

// ---------- coordinates vs the drawn state edge ----------

export type StateShape = Feature<Polygon | MultiPolygon>;

/** One merged outline per state FIPS prefix, built from the county map the site already ships. */
export function stateShapes(topology: Topology): Map<string, StateShape> {
  const counties = topology.objects.counties as GeometryCollection;
  const prefixes = new Set(counties.geometries.map(geometry => String(geometry.id).slice(0, 2)));
  const shapes = new Map<string, StateShape>();
  for (const prefix of prefixes) {
    const members = counties.geometries.filter(geometry => String(geometry.id).startsWith(prefix));
    const merged = merge(topology, members as Parameters<typeof merge>[1]);
    shapes.set(prefix, { type: 'Feature', properties: {}, geometry: merged });
  }
  return shapes;
}

type Position = [number, number];

const kmPerDegree = (Math.PI / 180) * earthKm;

function ringsOf(geometry: Geometry): Position[][] {
  if (geometry.type === 'Polygon') return geometry.coordinates as Position[][];
  if (geometry.type === 'MultiPolygon') return geometry.coordinates.flat() as Position[][];
  return [];
}

/** Distance from the point to the nearest drawn edge, measured to the line between vertices (flat map around the point; fine for tens of km). */
export function kmToEdge(shape: StateShape, point: Position): number {
  const scale = Math.cos((point[1] * Math.PI) / 180);
  const toKm = (vertex: Position): Position => [(vertex[0] - point[0]) * scale * kmPerDegree, (vertex[1] - point[1]) * kmPerDegree];
  let best = Infinity;
  for (const ring of ringsOf(shape.geometry)) {
    for (let index = 1; index < ring.length; index++) {
      const [ax, ay] = toKm(ring[index - 1]);
      const [bx, by] = toKm(ring[index]);
      const dx = bx - ax;
      const dy = by - ay;
      const length = dx * dx + dy * dy;
      const along = length === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / length));
      best = Math.min(best, Math.hypot(ax + along * dx, ay + along * dy));
    }
  }
  return best;
}

type CoordinateHome = { ccn: string; state: string; countyFips: string | null; latitude: number | null; longitude: number | null };

export type CoordinateAudit = {
  /** Home's county FIPS starts with a different state code than the other homes in its state. */
  countyStateMismatch: string[];
  /** Outside its state's drawn edge by more than nearEdgeKm. */
  farOutside: string[];
  /** Outside the drawn edge but within nearEdgeKm (the map is coarse; usually a shoreline or border). */
  nearEdge: string[];
  /** Largest distance among the near-edge homes. */
  farthestNearEdgeKm: number;
  checked: number;
  skippedNoShape: string[];
};

export function auditCoordinates(homes: readonly CoordinateHome[], shapes: ReadonlyMap<string, StateShape>): CoordinateAudit {
  // The state abbreviation -> FIPS prefix is whatever most of that state's homes use.
  const votes = new Map<string, Map<string, number>>();
  for (const home of homes) {
    if (!home.countyFips) continue;
    const byPrefix = votes.get(home.state) ?? new Map<string, number>();
    const prefix = home.countyFips.slice(0, 2);
    byPrefix.set(prefix, (byPrefix.get(prefix) ?? 0) + 1);
    votes.set(home.state, byPrefix);
  }
  const prefixOf = new Map([...votes].map(([state, byPrefix]) => [state, [...byPrefix].sort((a, b) => b[1] - a[1])[0][0]]));

  const result: CoordinateAudit = { countyStateMismatch: [], farOutside: [], nearEdge: [], farthestNearEdgeKm: 0, checked: 0, skippedNoShape: [] };
  for (const home of homes) {
    const expected = prefixOf.get(home.state);
    if (home.countyFips && home.countyFips.slice(0, 2) !== expected) result.countyStateMismatch.push(home.ccn);
    if (home.latitude === null || home.longitude === null) continue;
    const shape = expected ? shapes.get(expected) : undefined;
    if (!shape) {
      result.skippedNoShape.push(home.ccn);
      continue;
    }
    result.checked++;
    const point: Position = [home.longitude, home.latitude];
    if (geoContains(shape, point)) continue;
    const km = kmToEdge(shape, point);
    if (km > nearEdgeKm) result.farOutside.push(home.ccn);
    else {
      result.nearEdge.push(home.ccn);
      result.farthestNearEdgeKm = Math.max(result.farthestNearEdgeKm, km);
    }
  }
  return result;
}

export function loadStateShapes(topology: Topology) {
  // Touch `feature` so a bad topology fails here, with a clear error, not in the middle of the audit.
  feature(topology, topology.objects.counties as GeometryCollection);
  return stateShapes(topology);
}

/**
 * Findings that mean the staged data should not be promoted automatically. Everything else
 * (future planned correction dates, dates before the survey, near-edge pins) is a CMS quirk we
 * keep, label and list in DATA-NOTES.md.
 */
export const blockingCheckIds = new Set([
  'duplicate-ccn', 'bad-ccn', 'bad-coordinates', 'bad-survey-date', 'future-survey-date', 'bad-severity-code',
  'bad-correction-date', 'state-mismatch', 'county-state-mismatch', 'outside-state', 'no-state-outline',
]);

/** More than this share of homes with no coordinates is treated as a broken file, not a few unlocated homes. */
export const maxMissingCoordinateShare = 0.01;

export function blockingFindings(report: AuditReport): AuditCheck[] {
  const homes = report.facts.publishedHomes ?? 0;
  return report.checks.filter(check => {
    if (check.count === 0) return false;
    if (check.id === 'no-coordinates') return check.count > homes * maxMissingCoordinateShare;
    return blockingCheckIds.has(check.id.replace(/^published-/, ''));
  });
}
