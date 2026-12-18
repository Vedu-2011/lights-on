import { resolve as resolvePath, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFile, writeFile } from 'node:fs/promises';
import type { Topology } from 'topojson-specification';
import { HomesFileSchema } from '../pipeline/contracts';
import { readCsv } from '../pipeline/csv';
import type { CsvRow } from '../pipeline/csv';
import { rawRoot } from '../pipeline/download';
import type { download } from '../pipeline/download';
import { providerChecks, auditCitationRow, auditCoordinates, auditProviders, loadStateShapes, newCollector, nearEdgeKm } from '../pipeline/audit';
import type { AuditReport } from '../pipeline/audit';
import { ccnColumn, citationColumns, citationFromRow, citationWindow } from '../pipeline/tags';

type Manifest = Awaited<ReturnType<typeof download>>;

async function collect(path: string, required: readonly string[], expected: { sha256: string; rows: number }) {
  const rows: CsvRow[] = [];
  for await (const row of readCsv(path, required, expected)) rows.push(row);
  return rows;
}

/** Audit one raw CMS release plus the homes published from it. Read-only. */
const publishedPrefix = 'published-';
const providerCheckIds = new Set<string>(Object.values(providerChecks).map(([id]) => id));

export async function audit(release: string, homesDir: string, countiesFile = 'public-data/counties-10m.json'): Promise<AuditReport> {
  const releaseDir = join(rawRoot, release);
  const manifest = JSON.parse(await readFile(join(releaseDir, 'meta.json'), 'utf8')) as Manifest;
  const source = (kind: string) => {
    const files = manifest.files.filter(file => file.kind === kind && file.release === release);
    if (files.length !== 1) throw new Error(`Expected one ${kind} file for ${release}`);
    return files[0];
  };
  const collector = newCollector();
  const providerFile = source('providers');
  const providerRows = await collect(
    join(releaseDir, providerFile.file), [ccnColumn, 'State', 'Latitude', 'Longitude', 'Average Number of Residents per Day', 'Number of Certified Beds', 'Geocoding Footnote'], providerFile,
  );
  const providerStates = auditProviders(providerRows, collector);

  // Second pass over the same rows, counting only the ones the site actually publishes (power or heat, last 3 years).
  const published = newCollector();
  const window = citationWindow(release);
  const missingCcns = new Set<string>();
  let citationRows = 0;
  let publishedRows = 0;
  for (const kind of ['fire', 'health']) {
    const file = source(kind);
    for await (const row of readCsv(join(releaseDir, file.file), [...citationColumns, 'State'], file)) {
      citationRows++;
      auditCitationRow(row, providerStates, release, collector, missingCcns);
      let keep = false;
      try { keep = citationFromRow(row, window) !== null; } catch { keep = true; }
      if (keep) {
        publishedRows++;
        auditCitationRow(row, providerStates, release, published, new Set());
      }
    }
  }

  const homes = HomesFileSchema.parse(JSON.parse(await readFile(join(homesDir, 'homes.json'), 'utf8')));
  const topology = JSON.parse(await readFile(countiesFile, 'utf8')) as Topology;
  const coordinates = auditCoordinates(homes, loadStateShapes(topology));
  const examples = (ccns: string[]) => [...ccns].sort().slice(0, 200);
  const checks = [
    ...collector.toChecks(),
    ...published.toChecks().filter(check => !providerCheckIds.has(check.id)).map(check => ({ ...check, id: publishedPrefix + check.id, title: `Published rows only: ${check.title}` })),
  ];
  checks.push(
    { id: 'county-state-mismatch', title: 'County code belongs to a different state than the home', count: coordinates.countyStateMismatch.length, examples: examples(coordinates.countyStateMismatch) },
    { id: 'no-state-outline', title: 'Home in a state with no outline on the county map, so its pin could not be checked', count: coordinates.skippedNoShape.length, examples: examples(coordinates.skippedNoShape) },
    { id: 'outside-state', title: `Coordinates fall outside the home's state, more than ${nearEdgeKm} km from its edge`, count: coordinates.farOutside.length, examples: examples(coordinates.farOutside) },
    { id: 'near-state-edge', title: `Coordinates just outside the drawn state edge (within ${nearEdgeKm} km; coarse map)`, count: coordinates.nearEdge.length, examples: examples(coordinates.nearEdge) },
  );
  const inProviderInfo = new Set(providerStates.keys());
  return {
    release,
    checks,
    facts: {
      providerRows: providerRows.length,
      uniqueProviderCcns: inProviderInfo.size,
      citationRows,
      publishedCitationRows: publishedRows,
      citationCcnsNotInProviderInfo: missingCcns.size,
      publishedHomes: homes.length,
      homesWithCoordinatesChecked: coordinates.checked,
      farthestNearEdgeKm: Math.round(coordinates.farthestNearEdgeKm * 10) / 10,
      homesSkippedNoStateShape: coordinates.skippedNoShape.length,
    },
  };
}

export function printReport(report: AuditReport) {
  console.log(`Audit of CMS release ${report.release}`);
  for (const [name, value] of Object.entries(report.facts)) console.log(`  ${name}: ${value}`);
  for (const check of report.checks) {
    const sample = check.count ? `  e.g. ${check.examples.slice(0, 8).join(' ')}` : '';
    console.log(`  [${check.count ? check.count : 'ok'}] ${check.id}: ${check.title}${sample}`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolvePath(process.argv[1])) {
  const [release, homesDir = 'public-data'] = process.argv.slice(2).filter(arg => !arg.startsWith('--') && arg !== process.argv[process.argv.indexOf('--json') + 1]);
  if (!release) throw new Error('Usage: vite-node --script scripts/audit.ts <release> [dir with homes.json] [--json out.json]');
  const report = await audit(release, homesDir);
  printReport(report);
  const jsonAt = process.argv.indexOf('--json');
  if (jsonAt > 0) await writeFile(process.argv[jsonAt + 1], JSON.stringify(report, null, 2) + '\n');
}
