import { execFile } from 'node:child_process';
import { copyFile, cp, mkdir, readFile, rename, stat } from 'node:fs/promises';
import { dirname, join, resolve as resolvePath } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { blockingFindings } from '../pipeline/audit';
import { download, fetchCatalog, rawRoot } from '../pipeline/download';
import { diffHeadlines, formatDiff, newerReason } from '../pipeline/refresh';
import type { CommittedMeta, HeadlineStats } from '../pipeline/refresh';
import { MetaSchema } from '../lib/schema/index';
import { StatsFileSchema } from '../pipeline/contracts';
import { audit, printReport } from './audit';
import { publish } from './publish';

const run = promisify(execFile);
const viteNode = './node_modules/.bin/vite-node';
const publicData = 'public-data';
/** Files and folders this command owns. Everything else in public-data (findings, proof, storms, map) is left alone. */
const publishedFiles = ['homes.json', 'meta.json', 'stats.json', 'phones.json', 'covariates.json'] as const;
const derivedFiles = ['public-data/findings.json', 'docs/FINDINGS.md'] as const;
const flags = new Set(process.argv.slice(2));

function log(message: string) {
  console.log(message);
}

async function tool(command: string, args: string[], label: string) {
  try {
    const { stdout } = await run(command, args, { env: process.env, maxBuffer: 64 * 1024 * 1024 });
    log(`  ok: ${label}`);
    return stdout;
  } catch (error) {
    const detail = error as { stdout?: string; stderr?: string };
    throw new Error(`${label} failed:\n${(detail.stderr || detail.stdout || String(error)).split('\n').slice(-15).join('\n')}`);
  }
}

async function readJson(path: string): Promise<unknown> {
  return JSON.parse(await readFile(path, 'utf8'));
}

async function exists(path: string) {
  return stat(path).then(() => true, () => false);
}

async function copyInto(sourceDir: string, targetDir: string, names: readonly string[]) {
  await mkdir(targetDir, { recursive: true });
  for (const name of names) {
    await mkdir(dirname(join(targetDir, name)), { recursive: true });
    await copyFile(join(sourceDir, name), join(targetDir, name));
  }
}

const isOlder = (listed: string, committedRelease: string) => listed < committedRelease;

async function main() {
  const dryRun = flags.has('--dry-run');
  const force = flags.has('--force');
  const acceptAudit = flags.has('--accept-audit');
  const committed = MetaSchema.parse(await readJson(join(publicData, 'meta.json')));
  const committedMeta: CommittedMeta = { release: committed.release, files: committed.files };

  log(`Checking the CMS metastore (committed release: ${committed.release})`);
  const catalog = await fetchCatalog();
  const reason = newerReason(catalog, committedMeta);
  if (!reason && !force) {
    log(`Up to date: CMS still lists release ${catalog[0].release}, modified ${catalog[0].modified}. Nothing downloaded. Use --force to rebuild anyway.`);
    return;
  }
  if (isOlder(catalog[0].release, committed.release)) {
    throw new Error(`CMS lists release ${catalog[0].release}, older than the committed ${committed.release}. Refusing to go backwards, even with --force.`);
  }
  log(reason ? `Newer data: ${reason}` : 'Rebuilding because of --force');

  const reference = join(rawRoot, '..', 'reference');
  const census = join(reference, 'national_county2020.txt');
  const nber = join(reference, 'ssa_fips_state_county_2026.csv');
  for (const file of [census, nber]) {
    if (!(await exists(file))) throw new Error(`Missing reference file ${file}. See docs/DATA-NOTES.md, "Rebuild and verify".`);
  }

  log('Downloading (CSV files are checksummed and row-counted into a manifest)');
  const manifest = await download(catalog);
  const release = manifest.release;

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const work = join(rawRoot, '..', 'work', `refresh-${stamp}`);
  const staged = join(work, 'release');
  await mkdir(work, { recursive: true });
  log(`Publishing to ${staged}`);
  await publish(join(rawRoot, release), census, nber, staged);
  await tool(viteNode, ['--script', 'scripts/verify-snapshot.ts', staged], 'verify staged files (schemas, sizes, counts agree across all files)');

  log('Auditing the raw CMS data and the staged homes');
  const report = await audit(release, staged);
  printReport(report);
  const blockers = blockingFindings(report);

  const stagedStats = StatsFileSchema.parse(await readJson(join(staged, 'stats.json'))) as unknown as HeadlineStats;
  const stagedMeta = MetaSchema.parse(await readJson(join(staged, 'meta.json')));
  const currentStats = StatsFileSchema.parse(await readJson(join(publicData, 'stats.json'))) as unknown as HeadlineStats;
  const diff = diffHeadlines(
    currentStats, stagedStats,
    committed.counts.byGroup as Record<string, number>, stagedMeta.counts.byGroup as Record<string, number>,
  );
  log('\n' + formatDiff(diff) + '\n');

  if (blockers.length && !acceptAudit) {
    log(`STOPPED before promoting: the audit found ${blockers.map(check => `${check.id} (${check.count})`).join(', ')}.`);
    log(`Staged files are in ${staged}. Read them, then re-run with --accept-audit if the data is fine to publish.`);
    process.exitCode = 1;
    return;
  }
  if (dryRun) {
    log(`Dry run: ${publicData} not changed. Staged files are in ${staged}.`);
    return;
  }

  // Back up what we are about to replace; nothing is deleted. The live citations folder stays in place
  // (we copy it) until the two quick renames that swap it.
  const previous = join(work, 'previous');
  await copyInto(publicData, previous, [...publishedFiles]);
  await copyInto('.', previous, [...derivedFiles]);
  await cp(join(publicData, 'citations'), join(previous, 'citations'), { recursive: true, errorOnExist: true });
  const restore = async () => {
    await copyInto(previous, publicData, [...publishedFiles]);
    await copyInto(previous, '.', [...derivedFiles]);
    if (await exists(join(publicData, 'citations'))) await rename(join(publicData, 'citations'), join(work, 'citations-failed'));
    await cp(join(previous, 'citations'), join(publicData, 'citations'), { recursive: true });
  };

  try {
    await copyInto(staged, publicData, [...publishedFiles]);
    await rename(join(publicData, 'citations'), join(work, 'citations-replaced'));
    await rename(join(staged, 'citations'), join(publicData, 'citations'));
    log('Promoted homes, meta, stats, phones, covariates and citations into public-data. Rebuilding findings.');
    await tool(viteNode, ['--script', 'scripts/findings.ts'], 'rebuild public-data/findings.json and docs/FINDINGS.md');
    await tool(viteNode, ['--script', 'scripts/verify-snapshot.ts'], 'verify committed public-data');
    const seed = release.replace(/-/g, '');
    await tool('python3', ['-I', 'scripts/verify-raw.py', seed], 'independent raw-CSV spot check');
    await tool('python3', ['-I', 'scripts/verify-findings.py'], 'independent raw-CSV findings check');
  } catch (error) {
    await restore();
    log(`Rolled back public-data to the previous files (backup kept in ${previous}).`);
    throw error;
  }

  log(`Done. Review with: git diff --stat. Backup of the old files (a copy; the old citations folder is also in ${work}/citations-replaced): ${previous}`);
  log('Next: re-read any page or doc that quotes a number (docs/DEVPOST.md, docs/PROOF.md, README); the pages read the JSON, text docs do not.');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolvePath(process.argv[1])) {
  await main();
}
