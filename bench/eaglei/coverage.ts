// How much of each state's customer base EAGLE-I could see (coverage_history.csv from the same figshare deposit).
// Run: npx vite-node --script bench/eaglei/coverage.ts -- <coverage_history.csv>   → lib/data/outages/coverage.json
import { readFileSync, writeFileSync } from "node:fs";

export type Coverage = Record<string, { national: { minPct: number; maxPct: number; customers: number }; states: Record<string, { minPct: number; maxPct: number; customers: number }> }>;

/** "1/1/21" → "2021". Anything else is skipped, never guessed. */
export function yearOf(raw: string): string | null {
  const match = raw.trim().match(/^\d{1,2}\/\d{1,2}\/(\d{2})$/);
  return match ? `20${match[1]}` : null;
}

export function summarizeCoverage(csv: string, years: string[]): Coverage {
  const [header, ...lines] = csv.replace(/^\uFEFF/, "").trim().split(/\r?\n/);
  const names = header!.split(",");
  const col = (name: string) => names.indexOf(name);
  const need = ["year", "state", "total_customers", "min_covered", "max_covered"].map(col);
  if (need.some((i) => i < 0)) throw new Error(`coverage_history.csv header not recognised: ${header}`);
  const out: Coverage = {};
  for (const line of lines) {
    const cells = line.split(",");
    const year = yearOf(cells[col("year")] ?? "");
    const state = (cells[col("state")] ?? "").trim();
    const total = Number(cells[col("total_customers")]);
    const min = Number(cells[col("min_covered")]);
    const max = Number(cells[col("max_covered")]);
    if (!year || !years.includes(year) || !state || !(total > 0) || !Number.isFinite(min) || !Number.isFinite(max)) continue;
    const entry = (out[year] ??= { national: { minPct: 0, maxPct: 0, customers: 0 }, states: {} });
    entry.states[state] = { minPct: min / total, maxPct: max / total, customers: total };
    entry.national.customers += total;
    entry.national.minPct += min;
    entry.national.maxPct += max;
  }
  for (const entry of Object.values(out)) {
    entry.national.minPct /= entry.national.customers;
    entry.national.maxPct /= entry.national.customers;
  }
  return out;
}

if (process.argv[1]?.endsWith("bench/eaglei/coverage.ts")) {
  const file = process.argv.slice(2).filter((a) => a !== "--").pop();
  if (!file) throw new Error("Usage: coverage.ts <coverage_history.csv>");
  const result = summarizeCoverage(readFileSync(file, "utf8"), ["2021", "2022"]);
  writeFileSync("lib/data/outages/coverage.json", `${JSON.stringify({ source: "coverage_history.csv, doi 10.6084/m9.figshare.24237376 (Brelsford et al. 2024)", note: "Share of each state's customers (EIA-861) covered by EAGLE-I's utility feeds: the lowest and highest seen during that calendar year (the paper's wording for min_pct_covered and max_pct_covered).", ...result }, null, 1)}\n`);
  console.log(JSON.stringify(Object.fromEntries(Object.entries(result).map(([y, e]) => [y, e.national]))));
}
