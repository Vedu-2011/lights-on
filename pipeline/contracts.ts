import { z } from 'zod';
import { HomeSchema } from '../lib/schema/index.ts';

export const HomesFileSchema = z.array(HomeSchema);
const count = z.number().int().nonnegative();
const headlineCounts = z.strictObject({
  homes: count,
  citedHomes: count,
  citations: count,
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
