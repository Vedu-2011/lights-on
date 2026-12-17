import type { CsvRow } from './csv';

export const ccnColumn = 'CMS Certification Number (CCN)';
const emergencyTags = new Set(['E0041', 'E0015']);
const powerTags = new Set([...emergencyTags, 'K0918', 'K0911', 'K0916']);
const heatText = /\b(?:heat(?:ing|ed|er|ers)?|temperatures?)\b/i;

export const citationColumns = [
  ccnColumn, 'Survey Date', 'Deficiency Prefix', 'Deficiency Tag Number', 'Deficiency Description',
  'Scope Severity Code', 'Deficiency Corrected', 'Correction Date', 'Inspection Cycle',
  'Standard Deficiency', 'Complaint Deficiency',
] as const;

export type Citation = {
  tag: string;
  date: string;
  description: string;
  scopeSeverity: string;
  corrected: boolean;
  correctionDate: string | null;
  correctionStatus: string;
  cycle: number;
  standard: boolean;
  complaint: boolean;
};
export type OrderGroup = 1 | 2 | 3 | 4 | 5;
export type CitationWindow = { from: string; through: string };

function isoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value);
}

export function citationWindow(release: string): CitationWindow {
  if (!isoDate(release)) throw new Error('Invalid release date');
  const earlierYear = String(Number(release.slice(0, 4)) - 3).padStart(4, '0');
  const anniversary = earlierYear + release.slice(4);
  return { from: isoDate(anniversary) ? anniversary : earlierYear + '-02-28', through: release };
}

export function isListedAsCorrected(status: string, date: string | null | undefined, release: string) {
  return status === 'Deficient, Provider has date of correction' && Boolean(date && date <= release);
}

export function citationFromRow(row: CsvRow, window: CitationWindow): Citation | null {
  const number = row['Deficiency Tag Number'].trim();
  const tag = row['Deficiency Prefix'].trim().toUpperCase() + number.padStart(4, '0');
  const description = row['Deficiency Description'].trim();
  if (!powerTags.has(tag) && !(tag === 'F0584' && heatText.test(description))) return null;

  const date = row['Survey Date'].trim();
  if (!isoDate(date)) throw new Error(`Invalid survey date for ${row[ccnColumn]} ${tag}`);
  if (date < window.from || date > window.through) return null;

  const correctionDate = row['Correction Date'].trim() || null;
  const correctionStatus = row['Deficiency Corrected'].trim();
  const scopeSeverity = row['Scope Severity Code'].trim().toUpperCase();
  const cycle = Number(row['Inspection Cycle']);
  const standard = row['Standard Deficiency'];
  const complaint = row['Complaint Deficiency'];
  if ((correctionDate && !isoDate(correctionDate)) || !/^[A-L]$/.test(scopeSeverity) ||
      !Number.isSafeInteger(cycle) || cycle < 1 || !/^[YN]$/.test(standard) || !/^[YN]$/.test(complaint)) {
    throw new Error(`Invalid citation fields for ${row[ccnColumn]} ${tag}`);
  }

  return {
    tag, date, description, scopeSeverity,
    corrected: isListedAsCorrected(correctionStatus, correctionDate, window.through), correctionDate, correctionStatus,
    cycle, standard: standard === 'Y', complaint: complaint === 'Y',
  };
}

export function orderGroup(citations: readonly (Pick<Citation, 'tag' | 'cycle' | 'scopeSeverity' | 'corrected'> & { correctionDate?: string | null })[]): OrderGroup | null {
  if (!citations.length) return null;
  const cyclesByTag = new Map<string, number>();
  let repeated = false;
  let severe = false;
  let emergency = false;

  for (const citation of citations) {
    if (emergencyTags.has(citation.tag)) {
      if (!citation.correctionDate) return 1;
      emergency ||= citation.corrected;
    }
    const firstCycle = cyclesByTag.get(citation.tag);
    if (firstCycle === undefined) cyclesByTag.set(citation.tag, citation.cycle);
    else if (firstCycle !== citation.cycle) repeated = true;

    if (/^[G-L]$/.test(citation.scopeSeverity)) severe = true;
  }

  if (repeated) return 2;
  if (severe) return 3;
  if (emergency) return 4;
  return 5;
}

export function compareHomes(
  left: { ccn: string; orderGroup: OrderGroup | null; residents: number | null },
  right: { ccn: string; orderGroup: OrderGroup | null; residents: number | null },
): number {
  return (left.orderGroup ?? 6) - (right.orderGroup ?? 6)
    || (right.residents ?? -1) - (left.residents ?? -1)
    || left.ccn.localeCompare(right.ccn);
}
