import { describe, expect, it } from 'vitest';
import { diffHeadlines, formatDiff, newerReason } from '../../pipeline/refresh';
import type { CatalogItem } from '../../pipeline/download';

const item = (overrides: Partial<CatalogItem> = {}): CatalogItem => ({
  kind: 'providers', id: 'aaaa-1111', url: 'https://data.cms.gov/a.csv', file: 'a.csv',
  release: '2026-12-02', modified: '2026-11-01', nextUpdateDate: '2027-01-27', ...overrides,
});
const committed = { release: '2026-12-02', files: [{ id: 'aaaa-1111', release: '2026-12-02', modified: '2026-11-01', url: 'https://data.cms.gov/a.csv' }] };

describe('newerReason', () => {
  it('says nothing when CMS lists what is already committed', () => {
    expect(newerReason([item()], committed)).toBeNull();
  });
  it('notices a later release, a later modified date and a new download address', () => {
    expect(newerReason([item({ release: '2027-01-27' })], committed)).toMatch(/later than/);
    expect(newerReason([item({ modified: '2026-11-15' })], committed)).toMatch(/modified/);
    expect(newerReason([item({ url: 'https://data.cms.gov/b.csv' })], committed)).toMatch(/new download address/);
    expect(newerReason([item({ id: 'bbbb-2222' })], committed)).toMatch(/is new/);
  });
  it('never treats an older catalog as newer', () => {
    expect(newerReason([item({ release: '2026-11-01', modified: '2026-12-31' })], committed)).toBeNull();
  });
});

describe('diffHeadlines', () => {
  const stats = (homes: number, headline: number, byState: Record<string, number>) => ({
    release: '2026-12-02', homes, citedForE0041OrE0015: headline,
    byState: Object.fromEntries(Object.entries(byState).map(([state, value]) => [state, { citedForE0041OrE0015: value }])),
  });
  it('lists changes, added and removed states and the biggest state swings', () => {
    const diff = diffHeadlines(
      stats(100, 10, { VA: 4, MD: 6 }), { ...stats(103, 14, { VA: 9, MD: 5, DE: 0 }), release: '2027-01-27' },
      { '1': 5 }, { '1': 8, none: 1 },
    );
    expect(diff.rows.find(row => row.label === 'Homes')).toEqual({ label: 'Homes', before: 100, after: 103 });
    expect(diff.rows.find(row => row.label === 'Priority group 1')).toEqual({ label: 'Priority group 1', before: 5, after: 8 });
    expect(diff.statesAdded).toEqual(['DE']);
    expect(diff.statesRemoved).toEqual([]);
    expect(diff.topStateChanges[0]).toEqual({ state: 'VA', was: 4, now: 9, change: 5 });
    const text = formatDiff(diff);
    expect(text).toContain('release 2026-12-02 -> 2027-01-27');
    expect(text).toContain('(+3)');
    expect(text).toContain('States added: DE');
  });
});
