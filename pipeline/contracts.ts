import { z } from 'zod';
import { HomeSchema } from '../lib/schema/index';

export const HomesFileSchema = z.array(HomeSchema);
/** CCN -> the home's own public business phone from CMS Provider Info (10 digits). */
export const PhonesFileSchema = z.record(z.string().regex(/^[0-9A-Z]{6}$/), z.string().regex(/^[2-9]\d{9}$/));
export { CovariatesFileSchema } from './covariates';
const count = z.number().int().nonnegative();
const headlineCounts = z.strictObject({
  homes: count,
  /** Homes with at least one power or heat citation (any of the six tags). NOT the headline "cited" number. */
  homesAnyPowerHeatCitation: count,
  /** Homes cited for E0041 or E0015: the headline "cited" number. */
  citedHomesE0041E0015: count,
  citations: count,
  anyPowerOrHeatCitationHomes: count,
  citedForE0041: count,
  citedForE0015: count,
  citedForE0041OrE0015: count,
  noCorrectionDateHomes: count,
  noCorrectionDateCitations: count,
});

// The app contract currently covers homes, citations and metadata.
export const StatsFileSchema = headlineCounts.extend({
  release: z.iso.date(),
  byState: z.record(z.string().regex(/^[A-Z]{2}$/), headlineCounts),
});

export function assertDataFileSize(path: string, bytes: number) {
  const limit = path === 'homes.json' ? 4_000_000 : 5_000_000;
  if (bytes >= limit) throw new Error(`${path} reaches the ${limit}-byte file limit`);
}
