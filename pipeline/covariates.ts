import { z } from 'zod';

/** CMS Provider Info columns the covariates file reads. */
export const covariateColumns = ['Ownership Type', 'Urban', 'Chain ID', 'Number of Facilities in Chain'] as const;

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
});
export type Covariates = z.infer<typeof CovariatesSchema>;

/** CCN -> covariates. Its own file so homes.json stays under its size cap (same reason as phones.json). */
export const CovariatesFileSchema = z.record(z.string().regex(/^[0-9A-Z]{6}$/), CovariatesSchema);

/** Reads the four CMS columns. Throws on a value it does not know, so a changed CMS file cannot slip through as a guess. */
export function covariatesFromRow(row: Readonly<Record<string, string>>): Covariates {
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
  });
}
