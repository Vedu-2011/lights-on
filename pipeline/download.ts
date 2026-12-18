import { resolve as resolvePath } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash, randomUUID } from 'node:crypto';
import { execFile } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';
import { promisify } from 'node:util';
import { readCsv } from './csv';

export const datasets = {
  providers: '4pq5-n9py',
  fire: 'ifjz-ge4w',
  health: 'r5ix-sfxw',
} as const;

export const rawRoot = process.env.DATA_DIR ?? join(homedir(), 'Hackathons/_data/lightson/raw');

type CatalogEntry = {
  released?: string;
  modified?: string;
  nextUpdateDate?: string;
  distribution?: { downloadURL?: string }[];
};

const runCurl = promisify(execFile);

export async function downloadFile(url: string, destination: string) {
  await runCurl('curl', ['--fail', '--silent', '--show-error', '--location', '--max-time', '180', '--output', destination, url]);
}

function date(value: string | undefined): string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Missing CMS catalog date');
  return value;
}

export type CatalogItem = { kind: string; id: string; url: string; file: string; release: string; modified: string; nextUpdateDate: string };

/** Ask the CMS metastore (a few KB, no CSV download) what is currently published. */
export async function fetchCatalog(): Promise<CatalogItem[]> {
  const catalog = await Promise.all(Object.entries(datasets).map(async ([kind, id]) => {
    const { stdout } = await runCurl('curl', [
      '--fail', '--silent', '--show-error', '--location', '--max-time', '30',
      `https://data.cms.gov/provider-data/api/1/metastore/schemas/dataset/items/${id}`,
    ]);
    const entry = JSON.parse(stdout) as CatalogEntry;
    const url = new URL(entry.distribution?.[0]?.downloadURL ?? '');
    if (url.origin !== 'https://data.cms.gov' || !url.pathname.endsWith('.csv')) {
      throw new Error(`Unexpected CMS download URL: ${id}`);
    }
    return {
      kind, id, url: url.href, file: basename(url.pathname),
      release: date(entry.released), modified: date(entry.modified), nextUpdateDate: date(entry.nextUpdateDate),
    };
  }));

  if (catalog.some(entry => entry.release !== catalog[0].release)) throw new Error('CMS datasets have mixed releases');
  return catalog;
}

export async function download(catalog?: CatalogItem[]) {
  const items = catalog ?? await fetchCatalog();
  const release = items[0].release;
  const output = join(rawRoot, release);
  await mkdir(output, { recursive: true });
  const staging = join(output, `download-${randomUUID()}`);
  await mkdir(staging);
  const files = [];
  // Keep separate immutable batches so a retry cannot replace files cited by the previous manifest.
  for (const entry of items) {
    const staged = join(staging, entry.file);
    await downloadFile(entry.url, staged);
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(staged)) hash.update(chunk);
    let rows = 0;
    for await (const row of readCsv(staged, ['CMS Certification Number (CCN)'])) {
      if (!row['CMS Certification Number (CCN)']) throw new Error(`Blank CCN in ${entry.id}`);
      rows++;
    }
    if (!rows) throw new Error(`Empty dataset: ${entry.id}`);
    files.push({ ...entry, file: join(basename(staging), entry.file), sha256: hash.digest('hex'), rows });
    console.log(`${entry.kind}: ${rows} rows`);
  }
  const metadata = { release, files };
  const manifest = join(staging, 'meta.json');
  await writeFile(manifest, JSON.stringify(metadata, null, 2) + '\n', { flag: 'wx' });
  await rename(manifest, join(output, 'meta.json'));
  return metadata;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolvePath(process.argv[1])) {
  await download();
}
