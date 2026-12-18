import type { CatalogItem } from './download';

type CommittedFile = { id: string; release: string; modified: string; url: string };
export type CommittedMeta = { release: string; files: readonly CommittedFile[] };

/** Why the CMS catalog counts as newer than what is committed, or null when it does not. */
export function newerReason(catalog: readonly CatalogItem[], committed: CommittedMeta): string | null {
  const release = catalog[0]?.release;
  if (!release) throw new Error('CMS catalog is empty');
  if (release > committed.release) return `CMS release ${release} is later than ${committed.release}`;
  if (release < committed.release) return null;
  for (const item of catalog) {
    const known = committed.files.find(file => file.id === item.id);
    if (!known) return `dataset ${item.id} is new`;
    if (item.modified > known.modified) return `dataset ${item.id} was modified ${item.modified}, after ${known.modified}`;
    if (item.url !== known.url) return `dataset ${item.id} has a new download address`;
  }
  return null;
}

export const headlineFields = [
  ['homes', 'Homes'],
  ['homesAnyPowerHeatCitation', 'Homes with any power or heat citation'],
  ['citations', 'Power or heat citation rows'],
  ['citedForE0041', 'Homes cited for E0041'],
  ['citedForE0015', 'Homes cited for E0015'],
  ['citedForE0041OrE0015', 'Homes cited for E0041 or E0015 (the headline)'],
  ['noCorrectionDateHomes', 'Homes with a citation and no correction date listed'],
  ['noCorrectionDateCitations', 'Citation rows with no correction date listed'],
] as const;

export type HeadlineStats = { release: string; byState: Record<string, unknown> } & Record<string, unknown>;
export type DiffRow = { label: string; before: number; after: number };

function num(value: unknown): number {
  return typeof value === 'number' ? value : 0;
}

export function diffHeadlines(
  before: HeadlineStats,
  after: HeadlineStats,
  beforeGroups: Record<string, number>,
  afterGroups: Record<string, number>,
) {
  const rows: DiffRow[] = headlineFields.map(([key, label]) => ({ label, before: num(before[key]), after: num(after[key]) }));
  for (const group of ['1', '2', '3', '4', '5', 'none']) {
    rows.push({ label: `Priority group ${group}`, before: beforeGroups[group] ?? 0, after: afterGroups[group] ?? 0 });
  }
  const oldStates = new Set(Object.keys(before.byState));
  const newStates = new Set(Object.keys(after.byState));
  return {
    rows,
    statesAdded: [...newStates].filter(state => !oldStates.has(state)).sort(),
    statesRemoved: [...oldStates].filter(state => !newStates.has(state)).sort(),
    // Largest swings in the headline count by state, so a surprise shows up before promoting.
    topStateChanges: [...new Set([...oldStates, ...newStates])]
      .map(state => {
        const was = num((before.byState[state] as Record<string, unknown> | undefined)?.citedForE0041OrE0015);
        const now = num((after.byState[state] as Record<string, unknown> | undefined)?.citedForE0041OrE0015);
        return { state, was, now, change: now - was };
      })
      .filter(entry => entry.change !== 0)
      .sort((a, b) => Math.abs(b.change) - Math.abs(a.change) || a.state.localeCompare(b.state))
      .slice(0, 5),
    releaseBefore: before.release,
    releaseAfter: after.release,
  };
}

export function formatDiff(diff: ReturnType<typeof diffHeadlines>): string {
  const width = Math.max(...diff.rows.map(row => row.label.length));
  const lines = [`Headline numbers: release ${diff.releaseBefore} -> ${diff.releaseAfter}`];
  for (const row of diff.rows) {
    const change = row.after - row.before;
    const sign = change > 0 ? '+' : '';
    lines.push(`  ${row.label.padEnd(width)}  ${String(row.before).padStart(8)} -> ${String(row.after).padStart(8)}  (${sign}${change})`);
  }
  if (diff.statesAdded.length) lines.push(`  States added: ${diff.statesAdded.join(', ')}`);
  if (diff.statesRemoved.length) lines.push(`  States removed: ${diff.statesRemoved.join(', ')}`);
  if (diff.topStateChanges.length) {
    lines.push('  Biggest state changes in the headline count:');
    for (const { state, was, now, change } of diff.topStateChanges) {
      lines.push(`    ${state}: ${was} -> ${now} (${change > 0 ? '+' : ''}${change})`);
    }
  }
  return lines.join('\n');
}
