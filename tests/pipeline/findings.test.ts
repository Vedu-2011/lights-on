import { describe, expect, it } from 'vitest';
import { computeFindings, percent, type FindingsInput } from '../../pipeline/findings';
import { buildFindingsFile, renderFindingsMarkdown } from '../../pipeline/findings-text';

type Row = FindingsInput['citations'][string][number];
const row = (tag: string, date: string, cycle: number, correctionDate: string | null = '2025-01-01'): Row => ({ tag, date, cycle, correctionDate });
const home = (ccn: string, state: string, countyFips: string) => ({ ccn, state, countyFips, latitude: null, longitude: null });

// Made-up homes only.
const input: FindingsInput = {
  release: '2026-12-02',
  window: { from: '2023-12-02', through: '2026-12-02' },
  homes: [
    home('000001', 'AA', '99001'), // repeat: two different days
    home('000002', 'AA', '99001'), // one day, both E tags: counts once, not repeat
    home('000003', 'AA', '99002'), // generator tag only: not "cited", but counts as any power or heat
    home('000004', 'BB', '99002'), // cited, no correction date
    home('000005', 'BB', '99003'), // nothing
    home('000006', 'BB', '99003'), // nothing
  ],
  citations: {
    '000001': [row('E0041', '2024-03-01', 2), row('E0015', '2026-05-01', 1)],
    '000002': [row('E0041', '2025-03-01', 1), row('E0015', '2025-03-01', 1)],
    '000003': [row('K0918', '2025-03-01', 1, null)],
    '000004': [row('E0015', '2025-03-01', 1, null)],
  },
  replay: {
    id: 'test-storm',
    title: 'Test storm',
    counties: [
      { fips: '99001', events: ['A', 'B', 'C'] },
      { fips: '99002', events: ['A', 'A', 'B'] }, // only 2 different kinds
      { fips: '99003', events: ['A'] },
    ],
  },
  replayCountyOf: (h) => h.countyFips,
};

describe('computeFindings', () => {
  const data = computeFindings(input);

  it('counts cited homes only for E0041 or E0015', () => {
    expect(data.homes).toBe(6);
    expect(data.citedHomes).toBe(3);
  });

  it('counts a repeat only when the survey dates differ', () => {
    expect(data.repeat.homes).toBe(1);
    expect(data.repeat.byState).toEqual({ AA: 1 });
    expect(data.repeat.twoOrMoreCycles).toBe(1);
    expect(data.repeat.threeOrMoreDays).toBe(0);
  });

  it('ranks states by the share of cited homes and gives ties the same rank', () => {
    expect(data.states.map((s) => [s.state, s.cited, s.homes, s.rank])).toEqual([
      ['AA', 2, 3, 1],
      ['BB', 1, 3, 2],
    ]);
    expect(data.states[0]?.sharePercent).toBe(66.7);
    expect(computeFindings({ ...input, citations: {} }).states.map((s) => s.rank)).toEqual([1, 1]);
  });

  it('separates E0041/E0015 from any power or heat citation when a correction date is missing', () => {
    expect(data.noCorrectionDate.citedHomes).toBe(1);
    expect(data.noCorrectionDate.anyPowerOrHeatHomes).toBe(2);
    expect(data.noCorrectionDate.anyPowerOrHeatByState).toEqual({ AA: 1, BB: 1 });
  });

  it('puts homes in winter counties only when 3 different alert names are listed', () => {
    expect(data.winter.winterCounties).toBe(1);
    expect(data.winter.winterHomes).toBe(2);
    expect(data.winter.winterCited).toBe(2);
    expect(data.winter.otherHomes).toBe(4);
    expect(data.winter.otherCited).toBe(1);
  });

  it('puts a home with no replay county on the "other" side', () => {
    const lost = computeFindings({ ...input, replayCountyOf: () => null });
    expect(lost.winter.winterHomes).toBe(0);
    expect(lost.winter.otherHomes).toBe(6);
  });
});

describe('percent', () => {
  it('rounds to one decimal and survives an empty group', () => {
    expect(percent(1, 3)).toBe(33.3);
    expect(percent(0, 0)).toBe(0);
  });
});

describe('findings text', () => {
  const file = buildFindingsFile(computeFindings(input));
  const text = renderFindingsMarkdown(file);

  it('marks exactly two findings as the strongest', () => {
    expect(file.findings.filter((f) => f.strongest)).toHaveLength(2);
  });

  it('gives every finding a sentence and an exact query', () => {
    for (const finding of file.findings) {
      expect(finding.sentence.length).toBeGreaterThan(20);
      expect(finding.query).toMatch(/^SELECT/);
    }
  });

  it('never uses the banned words', () => {
    expect(text).not.toMatch(/\b(unsafe|dangerous|still open)\b/i);
  });
});
