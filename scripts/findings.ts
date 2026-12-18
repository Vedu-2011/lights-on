import { readFileSync, readdirSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CitationsFileSchema, MetaSchema } from '../lib/schema/index';
import { replayCounty } from '../lib/geo/replay-county';
import { HomesFileSchema } from '../pipeline/contracts';
import { computeFindings, type FindingHome } from '../pipeline/findings';
import { buildFindingsFile, renderFindingsMarkdown } from '../pipeline/findings-text';

const output = 'public-data';
const read = (path: string): unknown => JSON.parse(readFileSync(join(output, path), 'utf8'));

export function loadInput() {
  const meta = MetaSchema.parse(read('meta.json'));
  const homes: FindingHome[] = HomesFileSchema.parse(read('homes.json')).map((home) => ({
    ccn: home.ccn,
    state: home.state,
    countyFips: home.countyFips,
    latitude: home.latitude,
    longitude: home.longitude,
  }));
  const citations = Object.assign(
    {},
    ...readdirSync(join(output, 'citations')).map((file) => CitationsFileSchema.parse(read(join('citations', file)))),
  );
  const replay = read('storms/elliott-2022.json') as { id: string; title: string; counties: { fips: string; events: string[] }[] };
  const replayCountyOf = (home: FindingHome) =>
    home.countyFips === null ? null : replayCounty({ countyFips: home.countyFips, latitude: home.latitude, longitude: home.longitude }).fips;
  return { release: meta.release, window: meta.window, homes, citations, replay, replayCountyOf };
}

async function main() {
  const data = computeFindings(loadInput());
  const file = buildFindingsFile(data);
  await writeFile(join(output, 'findings.json'), JSON.stringify(file, null, 2) + '\n');
  await writeFile('docs/FINDINGS.md', renderFindingsMarkdown(file));
  process.stdout.write(`Wrote public-data/findings.json and docs/FINDINGS.md (${file.findings.length} findings)\n`);
}

if (process.argv[1]?.endsWith('findings.ts')) await main();
