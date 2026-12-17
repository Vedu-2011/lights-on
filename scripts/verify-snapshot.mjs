import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { z } from 'zod';
const date = z.iso.date();
const ccn = z.string().regex(/^[A-Z0-9]{6}$/);
const tags = z.enum(['E0041','E0015','K0918','K0911','K0916','F0584']);
const numeric = z.number().nonnegative().nullable();
const stateCode = z.string().regex(/^[A-Z]{2}$/);
const homeSchema = z.strictObject({
  ccn, state: stateCode, name: z.string().min(1), address: z.string().min(1), city: z.string().min(1),
  zip: z.string().regex(/^\d{5}(?:-\d{4})?$/), countyFips: z.string().regex(/^\d{5}$/).nullable(),
  latitude: z.number().min(-90).max(90).nullable(), longitude: z.number().min(-180).max(180).nullable(),
  beds: numeric, residents: numeric, tags: z.array(tags), citationCount: z.number().int().nonnegative(),
  orderGroup: z.number().int().min(1).max(5).nullable(),
});
const citationSchema = z.strictObject({
  tag: tags, date, description: z.string().min(1), scopeSeverity: z.string().regex(/^[A-L]$/),
  corrected: z.boolean(), correctionDate: date.nullable(), correctionStatus: z.string().min(1),
  cycle: z.number().int().positive(), standard: z.boolean(), complaint: z.boolean(),
});
const count = z.number().int().nonnegative();
const metaSchema = z.strictObject({
  release: date, window: z.strictObject({from: date, through: date}), files: z.array(z.strictObject({
    id: z.string(), release: date, modified: date, nextUpdateDate: date, url: z.url(),
    sha256: z.string().regex(/^[a-f0-9]{64}$/), rows: count,
  })).length(3),
  counts: z.strictObject({ homes: count, citedHomes: count, citations: count, missingCounty: count,
    byGroup: z.strictObject({ 1: count, 2: count, 3: count, 4: count, 5: count, none: count }) }),
  countyMatches: z.strictObject({ ssa: count, name: count, planningRegion: count }),
  excluded: z.strictObject({ noActiveProvider: count, stateMismatch: count }),
});
const paths = readdirSync('public-data/citations').map(path => 'public-data/citations/' + path);
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const homes = z.array(homeSchema).parse(read('public-data/homes.json'));
const meta = metaSchema.parse(read('public-data/meta.json'));
const homeById = new Map(homes.map(home => [home.ccn, home]));
const visited = new Set();
let total = 0;
for (const path of paths) {
  const state = path.split('/').at(-1).slice(0, -5);
  const shard = z.record(ccn, z.array(citationSchema).min(1)).parse(read(path));
  for (const [id, citations] of Object.entries(shard)) {
    const home = homeById.get(id);
    assert.equal(home.state, state);
    assert.equal(home.citationCount, citations.length);
    assert(!visited.has(id));
    visited.add(id);
    assert.deepEqual(home.tags, [...new Set(citations.map(citation => citation.tag))].sort());
    for (const citation of citations) {
      assert.equal(citation.corrected, citation.correctionDate !== null);
      assert(citation.date >= meta.window.from && citation.date <= meta.window.through);
    }
    total += citations.length;
  }
}
assert.equal(homeById.size, homes.length);
assert.equal(homes.length, meta.counts.homes);
assert.equal(visited.size, meta.counts.citedHomes);
assert.equal(total, meta.counts.citations);
assert.equal(homes.filter(home => home.citationCount > 0).length, visited.size);
assert.equal(homes.filter(home => home.countyFips === null).length, meta.counts.missingCounty);
const dataFiles = ['public-data/homes.json', 'public-data/meta.json', 'public-data/stats.json', ...paths];
const files = dataFiles.map(path => [path, statSync(path).size]);
for (const [, size] of files) assert(size < 5_000_000);
console.log(files.sort((a, b) => b[1] - a[1]).slice(0, 3));
console.log(`${files.length} files passed the size check, including ${files.length - 1} parsed with standalone Zod`);
console.log(`${homes.length} homes and ${total} citations reconciled`);
