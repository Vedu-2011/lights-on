import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { CitationsFileSchema, MetaSchema, type Citation } from '../lib/schema/index';
import { CovariatesFileSchema, HomesFileSchema, PhonesFileSchema, StatsFileSchema, assertDataFileSize } from '../pipeline/contracts';
import { isListedAsCorrected, orderGroup } from '../pipeline/tags';
import { buildStats } from './publish';

const output = process.argv[2] ?? 'public-data';
const paths = readdirSync(join(output, 'citations')).map(file => join('citations', file));
const read = (path: string): unknown => JSON.parse(readFileSync(join(output, path), 'utf8'));
const homes = HomesFileSchema.parse(read('homes.json'));
const meta = MetaSchema.parse(read('meta.json'));
const stats = StatsFileSchema.parse(read('stats.json'));
const phones = PhonesFileSchema.parse(read('phones.json'));
const covariates = CovariatesFileSchema.parse(read('covariates.json'));
const homeById = new Map(homes.map(home => [home.ccn, home]));
const states = new Set(homes.map(home => home.state));
const byState: Record<string, Record<string, Citation[]>> = {};
const visited = new Set<string>();
const byGroup = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, none: 0 };
let total = 0;

for (const path of paths) {
  const match = /\/([A-Z]{2})\.json$/.exec(path);
  assert(match && states.has(match[1]), `Unexpected state shard: ${path}`);
  const state = match[1];
  const shard = CitationsFileSchema.parse(read(path));
  byState[state] = shard;
  for (const [id, citations] of Object.entries(shard)) {
    const home = homeById.get(id);
    assert(home, `Citation shard contains an unknown CCN: ${id}`);
    assert.equal(home.state, state);
    assert(citations.length > 0);
    assert.equal(home.citationCount, citations.length);
    assert(!visited.has(id));
    visited.add(id);
    assert.deepEqual(home.tags, [...new Set(citations.map(citation => citation.tag))].sort());
    for (const citation of citations) {
      assert.notEqual(citation.correctionDate, undefined);
      assert.equal(
        citation.corrected,
        isListedAsCorrected(citation.correctionStatus, citation.correctionDate, meta.release),
      );
      assert(citation.date >= meta.window.from && citation.date <= meta.window.through);
    }
    total += citations.length;
  }
}
for (const home of homes) {
  assert.equal(home.citationCount > 0, visited.has(home.ccn));
  const citations = byState[home.state]?.[home.ccn] ?? [];
  assert.equal(home.orderGroup, orderGroup(citations));
  if (!citations.length) assert.equal(home.tags.length, 0);
  const group = home.orderGroup ?? 'none';
  assert(group === 'none' || group === 1 || group === 2 || group === 3 || group === 4 || group === 5);
  byGroup[group]++;
}
assert.equal(Object.keys(byState).length, states.size);
assert.equal(homeById.size, homes.length);
assert.equal(meta.counts.homes, homes.length);
assert.equal(meta.counts.homesAnyPowerHeatCitation, visited.size);
assert.equal(meta.counts.citedHomesE0041E0015, stats.citedHomesE0041E0015);
assert.equal(meta.counts.citations, total);
assert.equal(meta.counts.missingCounty, 0);
assert.deepEqual(meta.counts.byGroup, byGroup);
for (const ccn of Object.keys(phones)) assert(homeById.has(ccn), `Phone for unknown CCN: ${ccn}`);
assert.equal(Object.keys(covariates).length, homes.length, 'covariates.json must have one entry per home');
for (const ccn of Object.keys(covariates)) assert(homeById.has(ccn), `Covariates for unknown CCN: ${ccn}`);
assert.deepEqual(stats, buildStats(meta.release, homes, byState));
const files = ['homes.json', 'meta.json', 'stats.json', 'phones.json', 'covariates.json', ...paths];
let totalBytes = 0;
for (const path of files) {
  const { size } = statSync(join(output, path));
  assertDataFileSize(path, size);
  totalBytes += size;
}
console.log(`${files.length} files passed schema and size checks (${totalBytes} total bytes)`);
console.log(`${homes.length} homes and ${total} citations reconciled`);
