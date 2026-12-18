import { describe, expect, it } from 'vitest';
import { computeFindings, percent, type FindingsInput } from '../../pipeline/findings';
import { buildFindingsFile, renderFindingsMarkdown } from '../../pipeline/findings-text';

type Row = FindingsInput['citations'][string][number];
const row = (
  tag: string, date: string, cycle: number, correctionDate: string | null = '2025-01-01',
  scopeSeverity = 'F', standard = true, complaint = false,
): Row => ({ tag, date, cycle, correctionDate, scopeSeverity, standard, complaint });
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
    '000004': [row('E0015', '2025-03-01', 1, null, 'G', false, true)],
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

  it('splits citation rows by CMS letter and by standard vs complaint', () => {
    expect(data.severity.cited).toEqual({
      citations: 5, byLetter: { F: 4, G: 1 }, gOrHigher: 1, standardOnly: 4, complaintOnly: 1, both: 0, neither: 0,
    });
    expect(data.severity.any).toMatchObject({ citations: 6, byLetter: { F: 5, G: 1 }, gOrHigher: 1 });
  });

  it('writes the severity section with the F and G meaning and the query', () => {
    const text = renderFindingsMarkdown(buildFindingsFile(data));
    expect(text).toContain('## How serious the citations were, and how they were found');
    expect(text).toContain('F means widespread, no actual harm');
    expect(text).toContain('G means one place, and actual harm happened');
    expect(text).toContain("WHERE c.tag IN ('E0041', 'E0015')");
    expect(text).toContain('Of 5 E0041/E0015 citations, 4 are letter F and 1 are G or higher.');
  });

  it('counts a repeat only when the survey dates differ', () => {
    expect(data.repeat.homes).toBe(1);
    expect(data.repeat.byState).toEqual({ AA: 1 });
    expect(data.repeat.twoOrMoreCycles).toBe(1);
    expect(data.repeat.repeatAndTwoCycles).toBe(1);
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

describe('repeat counts that differ by definition', () => {
  it('keeps a one-day, two-round home out of the repeat group but in the rounds count', () => {
    const data = computeFindings({
      ...input,
      citations: { ...input.citations, '000002': [row('E0041', '2025-03-01', 1), row('E0015', '2025-03-01', 2)] },
    });
    expect(data.repeat.homes).toBe(1);
    expect(data.repeat.twoOrMoreCycles).toBe(2);
    expect(data.repeat.repeatAndTwoCycles).toBe(1);
  });

  it('gives a mixed tie the same rank (1 of 3 and 2 of 6)', () => {
    const six = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => home(`1${id}`, 'CC', '99003'));
    const more = computeFindings({
      ...input,
      homes: [...input.homes, ...six],
      citations: { ...input.citations, '1a': [row('E0041', '2025-03-01', 1)], '1b': [row('E0041', '2025-04-01', 1)] },
    });
    const bb = more.states.find((s) => s.state === 'BB');
    const cc = more.states.find((s) => s.state === 'CC');
    expect(bb?.rank).toBe(cc?.rank);
  });
});

describe('percent', () => {
  it('rounds to one decimal and survives an empty group', () => {
    expect(percent(1, 3)).toBe(33.3);
    expect(percent(0, 0)).toBe(0);
  });
});

describe('headline sentences', () => {
  const big = (state: string, count: number, citedCount: number, prefix: string, county = '99003') =>
    Array.from({ length: count }, (_, i) => ({ home: home(`${prefix}${i}`, state, county), cited: i < citedCount }));
  const rows = [...big('XX', 60, 30, 'x'), ...big('YY', 60, 0, 'y')];
  const bigInput: FindingsInput = {
    ...input,
    homes: rows.map((r) => r.home),
    citations: Object.fromEntries(rows.filter((r) => r.cited).map((r) => [r.home.ccn, [row('E0041', '2025-03-01', 1)]])),
  };

  it('names the highest state and the states with no cited homes once they have 50+ homes', () => {
    const sentence = buildFindingsFile(computeFindings(bigInput)).findings.find((f) => f.id === 'state-gap')?.sentence ?? '';
    expect(sentence).toContain('30 of 60');
    expect(sentence).toContain('YY');
  });

  it('says "about the same" when the two shares are within a point', () => {
    const same = [...big('XX', 60, 30, 'x', '99001'), ...big('YY', 60, 30, 'y', '99002')];
    const sameInput: FindingsInput = {
      ...input,
      homes: same.map((r) => r.home),
      citations: Object.fromEntries(same.filter((r) => r.cited).map((r) => [r.home.ccn, [row('E0041', '2025-03-01', 1)]])),
    };
    const sentence = buildFindingsFile(computeFindings(sameInput)).findings.find((f) => f.id === 'winter-counties')?.sentence ?? '';
    expect(sentence).toMatch(/about the same as the 50%/);
  });

  it('drops "a bit" when the gap is large', () => {
    const sentence = buildFindingsFile(computeFindings(input)).findings.find((f) => f.id === 'winter-counties')?.sentence ?? '';
    expect(sentence).not.toMatch(/a bit/);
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
    expect(text).not.toMatch(/\d{3}[-. ]\d{3}[-. ]\d{4}|@/);
  });
});
