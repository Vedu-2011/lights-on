import { z } from 'zod';
import { oldCountyFips } from './connecticut';

/** The two standard-survey dates CMS Provider Info lists for each home (it never lists a third). */
export const standardSurveyDateColumns = ['Rating Cycle 1 Standard Survey Health Date', 'Rating Cycle 2 Standard Health Survey Date'] as const;

/** CMS Provider Info columns the covariates file reads. */
export const covariateColumns = [
  'Ownership Type', 'Urban', 'Chain ID', 'Number of Facilities in Chain',
  'State', 'Provider SSA County Code', ...standardSurveyDateColumns,
] as const;

export type SurveyWindow = { from: string; through: string };

/** One home's CMS Provider Info facts that a researcher would adjust for. CMS text is kept as CMS writes it. */
export const CovariatesSchema = z.strictObject({
  /** CMS `Ownership Type`, e.g. "For profit - Corporation". */
  ownership: z.string().min(1),
  /** CMS `Urban` flag: Y = true, N = false. */
  urban: z.boolean(),
  /** CMS `Chain ID`, or null when CMS lists the home as not part of a chain. */
  chainId: z.string().regex(/^\d{1,6}$/).nullable(),
  /** CMS `Number of Facilities in Chain`, or null when not in a chain. */
  chainFacilities: z.number().int().positive().nullable(),
  /** Old Connecticut county FIPS (09001 to 09015) from CMS's SSA county code. Null for every other state. */
  oldCountyFips: z.string().regex(/^09(00[13579]|01[135])$/).nullable(),
  /** How many of the home's two listed standard-survey dates fall in the window: 0, 1 or 2 (2 means "2 or more", since CMS lists only two). */
  standardSurveysInWindow: z.number().int().min(0).max(2),
});
export type Covariates = z.infer<typeof CovariatesSchema>;

/** CCN -> covariates. Its own file so homes.json stays under its size cap (same reason as phones.json). */
export const CovariatesFileSchema = z.record(z.string().regex(/^[0-9A-Z]{6}$/), CovariatesSchema);

/** Counts the home's listed standard-survey dates that fall inside the window (both end days count). Throws on a date that is not YYYY-MM-DD. */
export function standardSurveysInWindow(row: Readonly<Record<string, string>>, window: SurveyWindow): number {
  const dates = new Set<string>();
  for (const column of standardSurveyDateColumns) {
    const date = row[column].trim();
    if (date === '') continue;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`${column} must be YYYY-MM-DD, got "${date}"`);
    dates.add(date);
  }
  return [...dates].filter((date) => date >= window.from && date <= window.through).length;
}

/** Reads the CMS columns. Throws on a value it does not know, so a changed CMS file cannot slip through as a guess. */
export function covariatesFromRow(row: Readonly<Record<string, string>>, window: SurveyWindow): Covariates {
  const ownership = row['Ownership Type'].trim();
  const urban = row.Urban.trim();
  const chainId = row['Chain ID'].trim();
  const facilities = row['Number of Facilities in Chain'].trim();
  if (urban !== 'Y' && urban !== 'N') throw new Error(`Urban must be Y or N, got "${urban}"`);
  if ((chainId === '') !== (facilities === '')) throw new Error(`Chain ID "${chainId}" and chain size "${facilities}" must both be set or both empty`);
  return CovariatesSchema.parse({
    ownership,
    urban: urban === 'Y',
    chainId: chainId === '' ? null : chainId,
    chainFacilities: facilities === '' ? null : Number(facilities),
    oldCountyFips: oldCountyFips(row.State, row['Provider SSA County Code']),
    standardSurveysInWindow: standardSurveysInWindow(row, window),
  });
}
