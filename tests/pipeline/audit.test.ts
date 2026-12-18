import { describe, expect, it } from 'vitest';
import {
  auditCitationRow, auditCoordinates, auditProviders, blockingFindings, newCollector, nearEdgeKm,
} from '../../pipeline/audit';
import type { StateShape } from '../../pipeline/audit';
import type { CsvRow } from '../../pipeline/csv';

const ccn = 'CMS Certification Number (CCN)';
const provider = (id: string, extra: Partial<CsvRow> = {}): CsvRow => ({
  [ccn]: id, State: 'VA', Latitude: '37.5', Longitude: '-77.4',
  'Average Number of Residents per Day': '50', 'Number of Certified Beds': '60', 'Geocoding Footnote': '', ...extra,
});
const citation = (id: string, extra: Partial<CsvRow> = {}): CsvRow => ({
  [ccn]: id, State: 'VA', 'Survey Date': '2025-10-01', 'Scope Severity Code': 'D',
  'Deficiency Corrected': 'Deficient, Provider has date of correction', 'Correction Date': '2025-10-20', ...extra,
});
const count = (collector: ReturnType<typeof newCollector>, id: string) => collector.toChecks().find(check => check.id === id)!.count;

describe('auditProviders', () => {
  it('flags a repeated CCN, bad CCNs, missing and zero coordinates and missing counts', () => {
    const collector = newCollector();
    const states = auditProviders([
      provider('999001'),
      provider('999001'),
      provider('99X'),
      provider('999002', { Latitude: '', Longitude: '' }),
      provider('999003', { Latitude: '0', Longitude: '0' }),
      provider('999004', { Latitude: '95', Longitude: '10' }),
      provider('999005', { 'Average Number of Residents per Day': '', 'Number of Certified Beds': '0', 'Geocoding Footnote': '22' }),
    ], collector);
    expect(count(collector, 'duplicate-ccn')).toBe(1);
    expect(count(collector, 'bad-ccn')).toBe(1);
    expect(count(collector, 'no-coordinates')).toBe(1);
    expect(count(collector, 'bad-coordinates')).toBe(2);
    expect(count(collector, 'no-resident-count')).toBe(1);
    expect(count(collector, 'no-certified-beds')).toBe(1);
    expect(count(collector, 'geocoding-footnote')).toBe(1);
    expect(states.get('999001')).toBe('VA');
  });

  it('reports every check, with a zero, when the data is clean', () => {
    const collector = newCollector();
    auditProviders([provider('999001')], collector);
    const checks = collector.toChecks();
    expect(checks.length).toBeGreaterThan(10);
    expect(checks.every(check => check.count === 0)).toBe(true);
  });
});

describe('auditCitationRow', () => {
  const states = new Map([['999001', 'VA']]);
  const check = (row: CsvRow) => {
    const collector = newCollector();
    const missing = new Set<string>();
    auditCitationRow(row, states, '2026-12-02', collector, missing);
    return { collector, missing };
  };

  it('accepts a clean row', () => {
    const { collector, missing } = check(citation('999001'));
    expect(collector.toChecks().every(entry => entry.count === 0)).toBe(true);
    expect(missing.size).toBe(0);
  });

  it('flags a CCN that is not in Provider Info and a state that differs', () => {
    const orphan = check(citation('999777'));
    expect(count(orphan.collector, 'not-in-provider-info')).toBe(1);
    expect([...orphan.missing]).toEqual(['999777']);
    expect(count(check(citation('999001', { State: 'MD' })).collector, 'state-mismatch')).toBe(1);
  });

  it('flags survey dates that are in the future or not real dates', () => {
    expect(count(check(citation('999001', { 'Survey Date': '2026-12-03' })).collector, 'future-survey-date')).toBe(1);
    expect(count(check(citation('999001', { 'Survey Date': '2026-02-30' })).collector, 'bad-survey-date')).toBe(1);
    expect(count(check(citation('999001', { 'Survey Date': '' })).collector, 'bad-survey-date')).toBe(1);
  });

  it('flags severity codes outside A to L', () => {
    expect(count(check(citation('999001', { 'Scope Severity Code': 'M' })).collector, 'bad-severity-code')).toBe(1);
    expect(count(check(citation('999001', { 'Scope Severity Code': '' })).collector, 'bad-severity-code')).toBe(1);
    expect(count(check(citation('999001', { 'Scope Severity Code': 'l' })).collector, 'bad-severity-code')).toBe(0);
  });

  it('flags correction dates in the future or before the survey', () => {
    expect(count(check(citation('999001', { 'Correction Date': '2027-01-09' })).collector, 'future-correction-date')).toBe(1);
    expect(count(check(citation('999001', { 'Correction Date': '2025-09-01' })).collector, 'correction-before-survey')).toBe(1);
  });

  it('does not flag Past Non-Compliance rows that were fixed before the survey', () => {
    const row = citation('999001', { 'Deficiency Corrected': 'Past Non-Compliance', 'Correction Date': '2025-09-01' });
    expect(count(check(row).collector, 'correction-before-survey')).toBe(0);
  });

  it('flags a corrected status that has no date', () => {
    expect(count(check(citation('999001', { 'Correction Date': '' })).collector, 'corrected-status-without-date')).toBe(1);
    const planOnly = citation('999001', { 'Correction Date': '', 'Deficiency Corrected': 'Deficient, Provider has plan of correction' });
    expect(count(check(planOnly).collector, 'corrected-status-without-date')).toBe(0);
  });
});

describe('auditCoordinates', () => {
  // A 2 x 2 degree made-up square state with FIPS prefix "99". d3 wants clockwise outer rings, like the real us-atlas map.
  const square: StateShape = {
    type: 'Feature', properties: {},
    geometry: { type: 'Polygon', coordinates: [[[0, 0], [0, 2], [2, 2], [2, 0], [0, 0]]] },
  };
  const shapes = new Map([['99', square]]);
  const home = (id: string, latitude: number | null, longitude: number | null, countyFips: string | null = '99001') =>
    ({ ccn: id, state: 'ZZ', countyFips, latitude, longitude });

  it('passes pins inside the state and skips homes with no coordinates', () => {
    const result = auditCoordinates([home('A00001', 1, 1), home('A00002', null, null)], shapes);
    expect(result.checked).toBe(1);
    expect(result.farOutside).toEqual([]);
    expect(result.nearEdge).toEqual([]);
  });

  it('separates a pin just past the edge from one far away', () => {
    const justOutside = 2 + (nearEdgeKm / 2) / 111;
    const result = auditCoordinates([
      home('A00001', 1, 1), home('A00002', 1, justOutside), home('A00003', 1, 10),
    ], shapes);
    expect(result.nearEdge).toEqual(['A00002']);
    expect(result.farOutside).toEqual(['A00003']);
  });

  it('flags a county code from another state', () => {
    const result = auditCoordinates([home('A00001', 1, 1), home('A00002', 1, 1), home('A00003', 1, 1, '88001')], shapes);
    expect(result.countyStateMismatch).toEqual(['A00003']);
  });
});

describe('blockingFindings', () => {
  it('blocks on hard data errors but not on CMS planned dates', () => {
    const quirks = { release: 'r', facts: {}, checks: [
      { id: 'published-future-correction-date', title: 't', count: 16, examples: [] },
      { id: 'near-state-edge', title: 't', count: 26, examples: [] },
    ] };
    expect(blockingFindings(quirks)).toEqual([]);
    const bad = { release: 'r', facts: {}, checks: [{ id: 'published-bad-severity-code', title: 't', count: 1, examples: ['A00001'] }] };
    expect(blockingFindings(bad)).toHaveLength(1);
  });

  it('blocks when many homes have no coordinates or a state has no map outline, but not for a few', () => {
    const few = { release: 'r', facts: { publishedHomes: 1000 }, checks: [{ id: 'no-coordinates', title: 't', count: 10, examples: [] }] };
    expect(blockingFindings(few)).toEqual([]);
    const many = { release: 'r', facts: { publishedHomes: 1000 }, checks: [{ id: 'no-coordinates', title: 't', count: 11, examples: [] }] };
    expect(blockingFindings(many)).toHaveLength(1);
    const noOutline = { release: 'r', facts: {}, checks: [{ id: 'no-state-outline', title: 't', count: 1, examples: ['A00001'] }] };
    expect(blockingFindings(noOutline)).toHaveLength(1);
  });
});
