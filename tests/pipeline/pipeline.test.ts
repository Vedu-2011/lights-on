import { describe, expect, it } from 'vitest';
import { countyMatcher } from '../../pipeline/county';
import { citationFromRow, citationWindow, compareHomes, orderGroup } from '../../pipeline/tags';
import type { Citation } from '../../pipeline/tags';
import { assertDataFileSize, StatsFileSchema } from '../../pipeline/contracts';
import { buildStats, normalizePhone } from '../../scripts/publish';

const window = citationWindow('2026-12-02');
const row = {
  'CMS Certification Number (CCN)': '999001',
  'Survey Date': '2025-10-01',
  'Deficiency Prefix': 'E',
  'Deficiency Tag Number': '41',
  'Deficiency Description': 'Made-up test citation',
  'Scope Severity Code': 'D',
  'Deficiency Corrected': 'Deficient, Provider has date of correction',
  'Correction Date': '2025-10-04',
  'Inspection Cycle': '1',
  'Standard Deficiency': 'Y',
  'Complaint Deficiency': 'Y',
};
const emergency = citationFromRow(row, window)!;
const generator: Citation = { ...emergency, tag: 'K0918' };

describe('normalizePhone', () => {
  it('keeps ten digits and drops anything else', () => {
    expect(normalizePhone('(555) 234-5678')).toBe('5552345678');
    expect(normalizePhone('1-555-234-5678')).toBeNull();
    expect(normalizePhone('555-234-5678 x12')).toBeNull();
    expect(normalizePhone('')).toBeNull();
    expect(normalizePhone('12345')).toBeNull();
    expect(normalizePhone('0000000000')).toBeNull();
  });
});

describe('headline stats', () => {
  it('counts distinct homes, citation rows and states without citations', () => {
    const subsistence: Citation = { ...emergency, tag: 'E0015', correctionDate: null, corrected: false };
    const undatedPower: Citation = { ...emergency, correctionDate: null, corrected: false };
    const stats = buildStats('2026-12-02', [
      { ccn: '999001', state: 'VA', tags: ['E0041', 'E0015'] },
      { ccn: '999002', state: 'VA', tags: ['E0041'] },
      { ccn: '999003', state: 'AK', tags: [] },
    ], {
      VA: { '999001': [undatedPower, subsistence], '999002': [emergency] },
    });
    const citedCounts = {
      homes: 2, homesAnyPowerHeatCitation: 2, citedHomesE0041E0015: 2, citations: 3, anyPowerOrHeatCitationHomes: 2, citedForE0041: 2, citedForE0015: 1,
      citedForE0041OrE0015: 2, noCorrectionDateHomes: 1, noCorrectionDateCitations: 2,
    };
    expect(StatsFileSchema.parse(stats)).toEqual({
      ...citedCounts,
      release: '2026-12-02',
      homes: 3,
      byState: {
        AK: {
          homes: 1, homesAnyPowerHeatCitation: 0, citedHomesE0041E0015: 0, citations: 0, anyPowerOrHeatCitationHomes: 0, citedForE0041: 0, citedForE0015: 0,
          citedForE0041OrE0015: 0, noCorrectionDateHomes: 0, noCorrectionDateCitations: 0,
        },
        VA: citedCounts,
      },
    });
    expect(StatsFileSchema.safeParse({ ...stats, homesAnyPowerHeatCitation: -1 }).success).toBe(false);
  });

  it('enforces the lower cap for the national home index', () => {
    expect(() => assertDataFileSize('homes.json', 3_999_999)).not.toThrow();
    expect(() => assertDataFileSize('homes.json', 4_000_000)).toThrow(/4000000-byte/);
    expect(() => assertDataFileSize('citations/VA.json', 4_000_000)).not.toThrow();
  });
});

describe('citations', () => {
  it('joins the tag columns and keeps independent survey flags and dates', () => {
    expect(emergency).toMatchObject({
      tag: 'E0041', date: '2025-10-01', corrected: true, correctionDate: '2025-10-04',
      standard: true, complaint: true, cycle: 1, scopeSeverity: 'D',
    });
  });

  it('preserves a planned or future correction date without claiming completed work', () => {
    const plan = citationFromRow({
      ...row, 'Deficiency Corrected': 'Deficient, Provider has plan of correction',
    }, window)!;
    const future = citationFromRow({ ...row, 'Correction Date': '2027-01-01' }, window)!;
    expect(plan).toMatchObject({ correctionDate: '2025-10-04', corrected: false });
    expect(future).toMatchObject({ correctionDate: '2027-01-01', corrected: false });
    expect(orderGroup([plan])).toBe(5);
    expect(orderGroup([future])).toBe(5);
  });

  it('accepts F0584 only with explicit heat or temperature wording', () => {
    const broad = { ...row, 'Deficiency Prefix': 'F', 'Deficiency Tag Number': '0584' };
    expect(citationFromRow(broad, window)).toBeNull();
    expect(citationFromRow({ ...broad, 'Deficiency Description': 'Air temperatures were too low.' }, window)?.tag).toBe('F0584');
    expect(citationFromRow({ ...broad, 'Deficiency Description': 'Heating system.' }, window)?.tag).toBe('F0584');
  });

  it('uses an inclusive three-year interval and rejects malformed dates', () => {
    expect(citationFromRow({ ...row, 'Survey Date': '2023-12-02' }, window)).not.toBeNull();
    expect(citationFromRow({ ...row, 'Survey Date': '2023-12-01' }, window)).toBeNull();
    expect(citationFromRow({ ...row, 'Survey Date': '2026-12-03' }, window)).toBeNull();
    expect(citationWindow('2024-02-29').from).toBe('2021-02-28');
    expect(() => citationFromRow({ ...row, 'Survey Date': '2025-02-30' }, window)).toThrow();
  });

  it('puts undated E0041 or E0015 in group 1, even with repeats and high severity', () => {
    const missing = citationFromRow({
      ...row, 'Deficiency Tag Number': '0015', 'Correction Date': ' ', 'Scope Severity Code': 'G',
    }, window)!;
    expect(missing).toMatchObject({ corrected: false, correctionDate: null });
    expect(orderGroup([generator, { ...generator, cycle: 2 }, missing])).toBe(1);
  });

  it('puts repeat tags across cycles in group 2 before severity', () => {
    expect(orderGroup([generator, { ...generator, cycle: 2, scopeSeverity: 'G' }])).toBe(2);
    expect(orderGroup([generator, { ...generator, date: '2025-01-01' }])).toBe(5);
    expect(orderGroup([generator, { ...generator, cycle: 2, tag: 'K0916' }])).toBe(5);
  });

  it('orders G–L, dated emergency power, and other cited homes in groups 3–5', () => {
    expect(orderGroup([emergency, { ...generator, scopeSeverity: 'G' }])).toBe(3);
    expect(orderGroup([generator, { ...generator, scopeSeverity: 'L' }])).toBe(3);
    expect(orderGroup([emergency, generator])).toBe(4);
    expect(orderGroup([generator])).toBe(5);
    expect(orderGroup([{ ...generator, tag: 'F0584' }])).toBe(5);
    expect(orderGroup([])).toBeNull();
  });

  it('breaks group ties by resident count, then CCN', () => {
    const a = { ccn: '999001', orderGroup: 1 as const, residents: 20 };
    const b = { ...a, ccn: '999002', residents: 40 };
    expect(compareHomes(a, b)).toBeGreaterThan(0);
    expect(compareHomes(a, { ...b, orderGroup: 2 })).toBeLessThan(0);
    expect(compareHomes(a, { ...b, residents: 20 })).toBeLessThan(0);
    expect(compareHomes(a, { ...b, residents: null })).toBeLessThan(0);
  });
});

describe('county matching', () => {
  const match = countyMatcher([
    { state: 'VA', fips: '51059', name: 'Fairfax County' },
    { state: 'VA', fips: '51600', name: 'Fairfax city' },
    { state: 'LA', fips: '22091', name: 'St. Helena Parish' },
    { state: 'AK', fips: '02110', name: 'Juneau City and Borough' },
  ], [
    { state: 'VA', fips: '51600', name: 'Fairfax City', ssa: '49702' },
    { state: 'CT', fips: '09130', name: 'Lower Connecticut River Valley', ssa: '' },
  ]);

  it('prefers state-scoped SSA and normalizes county-equivalent names', () => {
    expect(match('VA', '702', 'Fairfax')).toEqual({ fips: '51600', method: 'ssa' });
    expect(match('LA', '702', 'Saint Helena')).toEqual({ fips: '22091', method: 'name' });
    expect(match('AK', '', 'Juneau')).toEqual({ fips: '02110', method: 'name' });
  });

  it('preserves independent cities and refuses ambiguous or missing counties', () => {
    expect(match('VA', '', 'Fairfax city')?.fips).toBe('51600');
    expect(match('VA', '', 'Fairfax County')?.fips).toBe('51059');
    expect(match('VA', '', 'Fairfax')).toBeNull();
    expect(match('VA', '', '')).toBeNull();
  });

  it('uses Connecticut planning-region names with the older SSA codes', () => {
    expect(match('CT', '040', 'Lower Ct River Vly')).toEqual({ fips: '09130', method: 'planningRegion' });
  });
});
