import { resolve as resolvePath } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { downloadFile, rawRoot } from './download';
import { readCsv } from './csv';

export const countySources = {
  nber: 'https://data.nber.org/ssa-fips-state-county-crosswalk/2026/ssa_fips_state_county_2026.csv',
  census: 'https://www2.census.gov/geo/docs/reference/codes2020/national_county2020.txt',
};

type County = { state: string; fips: string; name: string };
type Crosswalk = County & { ssa: string };
type Match = { fips: string; method: 'ssa' | 'name' | 'planningRegion' };

function key(state: string, value: string) {
  return `${state.trim().toUpperCase()}:${value}`;
}

function normalize(name: string) {
  return name.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')
    .replace(/\bsaint\b/g, 'st').replace(/\bsainte\b/g, 'ste')
    .replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

function baseName(name: string) {
  return normalize(name)
    .replace(/^city (?:and borough )?of /, '')
    .replace(/ (?:city and borough|county and city|city and county|census area|municipality|municipio|county|parish|borough|city)$/, '');
}

function add(index: Map<string, Set<string>>, label: string, fips: string) {
  const matches = index.get(label) ?? new Set<string>();
  matches.add(fips);
  index.set(label, matches);
}

function single(matches: Set<string> | undefined) {
  return matches?.size === 1 ? [...matches][0] : undefined;
}

export function countyMatcher(counties: County[], crosswalk: Crosswalk[]) {
  const bySsa = new Map<string, Set<string>>();
  const byName = new Map<string, Set<string>>();
  const planningRegions = new Map<string, Set<string>>();
  const byFullName = new Map<string, Set<string>>();

  for (const { state, ssa, fips, name } of crosswalk) {
    // NBER lists modern Connecticut planning regions separately from legacy county SSA codes.
    if (state === 'CT' && !ssa && /^091[1-9]0$/.test(fips) && name) {
      add(planningRegions, normalize(name), fips);
    }
    if (state && /^\d{5}$/.test(ssa) && /^\d{5}$/.test(fips)) {
      // The provider file holds the county component only. The state supplies its namespace.
      add(bySsa, key(state, ssa.slice(2)), fips);
    }
  }
  for (const { state, fips, name } of counties) {
    add(byFullName, key(state, normalize(name)), fips);
    add(byName, key(state, baseName(name)), fips);
  }

  return (state: string, ssa: string, name: string): Match | null => {
    const code = ssa.trim();
    const county = normalize(name);
    const crosswalkMatch = /^\d{1,3}$/.test(code) ? single(bySsa.get(key(state, code.padStart(3, '0')))) : undefined;
    if (crosswalkMatch) return { fips: crosswalkMatch, method: 'ssa' };
    if (!county) return null;

    if (state.trim().toUpperCase() === 'CT') {
      const region = county.replace(/\bct\b/g, 'connecticut').replace(/\bvly\b/g, 'valley')
        .replace(/\bnw\b/g, 'northwest').replace(/ planning region$/, '');
      const fips = single(planningRegions.get(region));
      if (fips) return { fips, method: 'planningRegion' };
    }
    const nameMatch = single(byFullName.get(key(state, county))) ?? single(byName.get(key(state, baseName(name))));
    return nameMatch ? { fips: nameMatch, method: 'name' } : null;
  };
}

export async function loadCountyMatcher(censusPath: string, nberPath: string) {
  const [header, ...lines] = (await readFile(censusPath, 'utf8')).trimEnd().split(/\r?\n/);
  if (!header.startsWith('STATE|STATEFP|COUNTYFP|COUNTYNS|COUNTYNAME|')) throw new Error('Unexpected Census county header');
  const counties = lines.map(line => {
    const [state, stateCode, code, , name] = line.split('|');
    const fips = stateCode + code;
    if (!state || !/^\d{5}$/.test(fips) || !name) throw new Error('Malformed Census county row');
    return { state, fips, name };
  });
  if (!counties.length) throw new Error('Empty Census county file');

  const crosswalk: Crosswalk[] = [];
  for await (const row of readCsv(nberPath, ['state', 'fipscounty', 'ssa_code', 'countyname_fips'])) {
    crosswalk.push({ state: row.state, fips: row.fipscounty, ssa: row.ssa_code, name: row.countyname_fips });
  }
  if (!crosswalk.length) throw new Error('Empty SSA crosswalk');
  return countyMatcher(counties, crosswalk);
}

export async function downloadCountyReferences(root: string) {
  const reference = join(root, `county-reference-${randomUUID()}`);
  await mkdir(root, { recursive: true });
  await mkdir(reference);
  const censusPath = join(reference, 'national_county2020.txt');
  const nberPath = join(reference, 'ssa_fips_state_county_2026.csv');
  await downloadFile(countySources.census, censusPath);
  await downloadFile(countySources.nber, nberPath);
  return { censusPath, nberPath };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolvePath(process.argv[1])) {
  const [providerPath, censusPath, nberPath] = process.argv.slice(2);
  if (!providerPath || Boolean(censusPath) !== Boolean(nberPath)) {
    throw new Error('Usage: vite-node --script pipeline/county.ts <provider CSV> [<Census county file> <NBER CSV>]');
  }
  const references = censusPath && nberPath ? { censusPath, nberPath } : await downloadCountyReferences(rawRoot);
  const match = await loadCountyMatcher(references.censusPath, references.nberPath);
  const ccnColumn = 'CMS Certification Number (CCN)';
  const counts = { ssa: 0, name: 0, planningRegion: 0, missing: 0, nameDisagreements: 0 };
  const unmatched: string[] = [];
  for await (const row of readCsv(providerPath, [ccnColumn, 'State', 'Provider SSA County Code', 'County/Parish'])) {
    const resolved = match(row.State, row['Provider SSA County Code'], row['County/Parish']);
    const fallback = match(row.State, '', row['County/Parish']);
    if (resolved) {
      counts[resolved.method]++;
      if (fallback && fallback.fips !== resolved.fips) counts.nameDisagreements++;
    } else {
      unmatched.push(row[ccnColumn]);
      counts.missing++;
    }
  }
  console.log(JSON.stringify({ ...counts, unmatched: unmatched.sort() }, null, 2));
}
