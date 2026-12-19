import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolve as resolvePath } from 'node:path';
import { CovariatesFileSchema, assertDataFileSize } from '../pipeline/contracts';
import { covariateColumns, covariatesFromRow, type Covariates } from '../pipeline/covariates';
import { readCsv } from '../pipeline/csv';
import { rawRoot } from '../pipeline/download';

const ccnColumn = 'CMS Certification Number (CCN)';

/** Builds public-data/covariates.json from the saved CMS Provider Info file of the release in public-data/meta.json. */
export async function buildCovariatesFile(publicData = 'public-data', raw = rawRoot) {
  const meta = JSON.parse(readFileSync(join(publicData, 'meta.json'), 'utf8')) as { release: string; window: { from: string; through: string } };
  const manifest = JSON.parse(readFileSync(join(raw, meta.release, 'meta.json'), 'utf8')) as {
    files: { kind: string; release: string; file: string; sha256: string; rows: number }[];
  };
  const matches = manifest.files.filter((file) => file.kind === 'providers' && file.release === meta.release);
  if (matches.length !== 1) throw new Error(`Expected one providers file for ${meta.release}`);
  const covariates: Record<string, Covariates> = {};
  for await (const row of readCsv(join(raw, meta.release, matches[0].file), [ccnColumn, ...covariateColumns], matches[0])) {
    const ccn = row[ccnColumn].trim();
    if (covariates[ccn]) throw new Error(`Duplicate CCN ${ccn}`);
    covariates[ccn] = covariatesFromRow(row, meta.window);
  }
  CovariatesFileSchema.parse(covariates);
  return covariates;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolvePath(process.argv[1])) {
  const covariates = await buildCovariatesFile();
  const content = JSON.stringify(covariates);
  assertDataFileSize('covariates.json', Buffer.byteLength(content) + 1);
  await mkdir(dirname('public-data/covariates.json'), { recursive: true });
  await writeFile('public-data/covariates.json', content + '\n');
  console.log(`Wrote public-data/covariates.json (${Object.keys(covariates).length} homes, ${content.length} bytes)`);
}
