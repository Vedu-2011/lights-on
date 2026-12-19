import { resolve as resolvePath } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CitationsFileSchema, MetaSchema } from '../lib/schema/index';
import { covariateColumns, covariatesFromRow, type Covariates } from '../pipeline/covariates';
import { CovariatesFileSchema, HomesFileSchema, PhonesFileSchema, StatsFileSchema, assertDataFileSize } from '../pipeline/contracts';
import { loadCountyMatcher } from '../pipeline/county';
import { readCsv } from '../pipeline/csv';
import type { CsvRow } from '../pipeline/csv';
import { rawRoot } from '../pipeline/download';
import type { download } from '../pipeline/download';
import { ccnColumn, citationColumns, citationFromRow, citationWindow, compareHomes, orderGroup } from '../pipeline/tags';
import type { Citation } from '../pipeline/tags';

const providerColumns = [
  ccnColumn, 'Provider Name', 'Provider Address', 'City/Town', 'State', 'ZIP Code', 'County/Parish',
  'Provider SSA County Code', 'Number of Certified Beds', 'Average Number of Residents per Day', 'Latitude', 'Longitude', 'Telephone Number',
  ...covariateColumns,
] as const;

function optionalNumber(row: CsvRow, column: string, min: number, max = Infinity) {
  const raw = row[column].trim();
  if (!raw) return null;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < min || value > max) throw new Error(`Invalid ${column} for ${row[ccnColumn]}`);
  return value;
}

/** CMS lists 10 digits. Keep digits only; anything else is left out rather than guessed. */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  return /^[2-9]\d{9}$/.test(digits) ? digits : null;
}

function emptyHeadlineCounts() {
  return {
    homes: 0,
    homesAnyPowerHeatCitation: 0,
    citedHomesE0041E0015: 0,
    citations: 0,
    anyPowerOrHeatCitationHomes: 0,
    citedForE0041: 0,
    citedForE0015: 0,
    citedForE0041OrE0015: 0,
    noCorrectionDateHomes: 0,
    noCorrectionDateCitations: 0,
  };
}

export function buildStats(
  release: string,
  homes: readonly { ccn: string; state: string; tags: readonly string[] }[],
  citationsByState: Record<string, Record<string, readonly { correctionDate?: string | null }[]>>,
) {
  const national = emptyHeadlineCounts();
  const states: Record<string, ReturnType<typeof emptyHeadlineCounts>> = {};
  for (const home of homes) {
    const state = states[home.state] ??= emptyHeadlineCounts();
    const citations = citationsByState[home.state]?.[home.ccn] ?? [];
    const noDate = citations.filter(citation => citation.correctionDate === null).length;
    const e0041 = home.tags.includes('E0041');
    const e0015 = home.tags.includes('E0015');
    for (const counts of [national, state]) {
      counts.homes++;
      counts.homesAnyPowerHeatCitation += Number(citations.length > 0);
      counts.citedHomesE0041E0015 += Number(e0041 || e0015);
      counts.citations += citations.length;
      // Every kept citation is a power or heat one, so this is the broader count the pages name in words.
      counts.anyPowerOrHeatCitationHomes += Number(citations.length > 0);
      counts.citedForE0041 += Number(e0041);
      counts.citedForE0015 += Number(e0015);
      counts.citedForE0041OrE0015 += Number(e0041 || e0015);
      counts.noCorrectionDateHomes += Number(noDate > 0);
      counts.noCorrectionDateCitations += noDate;
    }
  }
  const byState = Object.fromEntries(Object.keys(states).sort().map(state => [state, states[state]]));
  return { release, ...national, byState };
}

export async function buildSnapshot(releaseDir: string, censusPath: string, nberPath: string) {
  const manifest = JSON.parse(await readFile(join(releaseDir, 'meta.json'), 'utf8')) as Awaited<ReturnType<typeof download>>;
  const window = citationWindow(manifest.release);
  const matchCounty = await loadCountyMatcher(censusPath, nberPath);
  function source(kind: string) {
    const files = manifest.files.filter(file => file.kind === kind && file.release === manifest.release);
    if (files.length !== 1) throw new Error(`Expected one ${kind} file for ${manifest.release}`);
    return files[0];
  }

  const providers = new Map<string, CsvRow>();
  const providerFile = source('providers');
  for await (const row of readCsv(join(releaseDir, providerFile.file), providerColumns, providerFile)) {
    const ccn = row[ccnColumn].trim();
    if (!/^[0-9A-Z]{6}$/.test(ccn) || providers.has(ccn) || !/^[A-Z]{2}$/.test(row.State)) {
      throw new Error(`Invalid or duplicate provider CCN/state: ${ccn}`);
    }
    providers.set(ccn, row);
  }

  const byProvider = new Map<string, Citation[]>();
  const excluded = { noActiveProvider: 0, stateMismatch: 0 };
  for (const kind of ['fire', 'health']) {
    const file = source(kind);
    for await (const row of readCsv(join(releaseDir, file.file), [...citationColumns, 'State'], file)) {
      const citation = citationFromRow(row, window);
      if (!citation) continue;
      const ccn = row[ccnColumn].trim();
      const provider = providers.get(ccn);
      if (!provider) {
        excluded.noActiveProvider++;
        continue;
      }
      if (provider.State !== row.State) {
        excluded.stateMismatch++;
        continue;
      }
      const citations = byProvider.get(ccn) ?? [];
      citations.push(citation);
      byProvider.set(ccn, citations);
    }
  }

  const citationsByState: Record<string, Record<string, Citation[]>> = {};
  const countyMatches = { ssa: 0, name: 0, planningRegion: 0 };
  const unmatched: string[] = [];
  const homes = Array.from(providers, ([ccn, row]) => {
    const state = row.State;
    const county = matchCounty(state, row['Provider SSA County Code'], row['County/Parish']);
    if (county) countyMatches[county.method]++;
    else unmatched.push(ccn);

    const citations = byProvider.get(ccn) ?? [];
    const stateCitations = citationsByState[state] ??= {};
    if (citations.length) {
      citations.sort((a, b) => b.date.localeCompare(a.date) || a.tag.localeCompare(b.tag) || a.cycle - b.cycle);
      stateCitations[ccn] = citations;
    }

    return {
      ccn, state, name: row['Provider Name'], address: row['Provider Address'], city: row['City/Town'],
      zip: row['ZIP Code'], countyFips: county?.fips ?? null,
      latitude: optionalNumber(row, 'Latitude', -90, 90), longitude: optionalNumber(row, 'Longitude', -180, 180),
      beds: optionalNumber(row, 'Number of Certified Beds', 0),
      residents: optionalNumber(row, 'Average Number of Residents per Day', 0),
      tags: [...new Set(citations.map(citation => citation.tag))].sort(),
      citationCount: citations.length, orderGroup: orderGroup(citations),
    };
  }).sort(compareHomes);

  // Covariates (ownership, chain, urban) also live in their own file, for the same reason.
  const covariates: Record<string, Covariates> = {};
  for (const [ccn, row] of providers) covariates[ccn] = covariatesFromRow(row, window);

  // Phones live in their own file so homes.json stays under its size cap.
  const phones: Record<string, string> = {};
  for (const [ccn, row] of providers) {
    const phone = normalizePhone(row['Telephone Number']);
    if (phone) phones[ccn] = phone;
  }

  const counts = {
    homes: homes.length, homesAnyPowerHeatCitation: byProvider.size,
    citedHomesE0041E0015: homes.filter(home => home.tags.includes('E0041') || home.tags.includes('E0015')).length,
    citations: homes.reduce((total, home) => total + home.citationCount, 0),
    missingCounty: unmatched.length,
    byGroup: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, none: 0 },
  };
  for (const home of homes) counts.byGroup[home.orderGroup ?? 'none']++;
  const meta = {
    release: manifest.release,
    window,
    files: manifest.files.map(({ id, release, modified, nextUpdateDate, url, sha256, rows }) => ({
      id, release, modified, nextUpdateDate, url, sha256, rows,
    })),
    counts,
    countyMatches,
    excluded,
  };

  return { homes, phones, covariates, citationsByState, meta, unmatched: unmatched.sort() };
}

export async function publish(releaseDir: string, censusPath: string, nberPath: string, output: string) {
  const { homes, phones, covariates, citationsByState, meta, unmatched } = await buildSnapshot(releaseDir, censusPath, nberPath);
  if (unmatched.length) {
    throw new Error(`Cannot publish ${unmatched.length} homes without county FIPS. CCNs: ${unmatched.join(', ')}`);
  }
  HomesFileSchema.parse(homes);
  MetaSchema.parse(meta);
  const stats = buildStats(meta.release, homes, citationsByState);
  StatsFileSchema.parse(stats);
  PhonesFileSchema.parse(phones);
  CovariatesFileSchema.parse(covariates);
  for (const citations of Object.values(citationsByState)) CitationsFileSchema.parse(citations);

  const paths = [
    ['homes.json', JSON.stringify(homes)],
    ['meta.json', JSON.stringify(meta, null, 2)],
    ['stats.json', JSON.stringify(stats)],
    ['phones.json', JSON.stringify(phones)],
    ['covariates.json', JSON.stringify(covariates)],
    ...Object.entries(citationsByState).map(([state, citations]) => [`citations/${state}.json`, JSON.stringify(citations)]),
  ];

  for (const [path, content] of paths) {
    assertDataFileSize(path, Buffer.byteLength(content) + 1);
  }
  // Require a fresh directory so stale state shards cannot survive a rebuild.
  await mkdir(output);
  await mkdir(join(output, 'citations'));
  for (const [path, content] of paths) {
    await writeFile(join(output, path), content + '\n', { flag: 'wx' });
  }
  return meta;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolvePath(process.argv[1])) {
  const [release, censusPath, nberPath, output] = process.argv.slice(2);
  if (!release || !censusPath || !nberPath || !output) {
    throw new Error('Usage: vite-node --script scripts/publish.ts <release> <Census county file> <NBER CSV> <fresh output directory>');
  }
  citationWindow(release);
  const meta = await publish(join(rawRoot, release), censusPath, nberPath, output);
  console.log(JSON.stringify(meta.counts, null, 2));
}
