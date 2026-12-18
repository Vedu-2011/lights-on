import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { StatsFileSchema } from '../../pipeline/contracts';
import { MetaSchema } from '../../lib/schema/index';

const read = (file: string): unknown => JSON.parse(readFileSync(`public-data/${file}`, 'utf8'));

describe('stats.json and meta.json count names', () => {
  const stats = StatsFileSchema.parse(read('stats.json'));
  const meta = MetaSchema.parse(read('meta.json'));

  it('names the two counts so they cannot be mixed up', () => {
    expect(stats.homesAnyPowerHeatCitation).toBe(6919);
    expect(stats.citedHomesE0041E0015).toBe(1637);
    expect(meta.counts.homesAnyPowerHeatCitation).toBe(stats.homesAnyPowerHeatCitation);
    expect(meta.counts.citedHomesE0041E0015).toBe(stats.citedHomesE0041E0015);
  });

  it('has no field called citedHomes left, nationally or by state', () => {
    expect(stats).not.toHaveProperty('citedHomes');
    expect(meta.counts).not.toHaveProperty('citedHomes');
    for (const row of Object.values(stats.byState)) expect(row).not.toHaveProperty('citedHomes');
  });

  it('the state rows add up to the national counts', () => {
    const sum = (key: 'homesAnyPowerHeatCitation' | 'citedHomesE0041E0015') =>
      Object.values(stats.byState).reduce((total, row) => total + row[key], 0);
    expect(sum('homesAnyPowerHeatCitation')).toBe(stats.homesAnyPowerHeatCitation);
    expect(sum('citedHomesE0041E0015')).toBe(stats.citedHomesE0041E0015);
  });
});
