// EAGLE-I county outage summary for one replay window. Pure functions + a streaming CSV reader (the yearly files are big).
// Run: npx vite-node --script bench/eaglei/compute.ts -- --storm uri-2021 --files ~/Hackathons/_data/lightson/eaglei/<file>.csv [--customers <file>.csv]
// Output: lib/data/outages/<storm>.json (small, safe to commit). Raw EAGLE-I files are never committed.
import { createReadStream, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";

export const INTERVAL_HOURS = 0.25; // EAGLE-I rows are 15-minute snapshots (assumed, not yet checked on the real files; a county with nobody out is assumed to have no row).
export const BIG_OUTAGE_SHARE = 0.1;

export type OutageRow = { fips: string; customersOut: number; time: string };
export type Window = { startIso: string; endIso: string };
export type CountyOutage = {
  fips: string;
  peakCustomersOut: number;
  customerHoursOut: number;
  /** null when no customer count for the county was supplied. */
  peakShare: number | null;
  hoursAtLeast10Pct: number | null;
};
type Acc = { peak: number; customerHours: number; bigSlots: Set<string> };

const norm = (text: string) => text.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_");

/** Split one CSV line (handles "quoted, commas"). */
export function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cell = "";
  let quoted = false;
  for (const ch of line) {
    if (ch === '"') quoted = !quoted;
    else if (ch === "," && !quoted) { out.push(cell); cell = ""; }
    else cell += ch;
  }
  out.push(cell);
  return out;
}

export function padFips(raw: string): string {
  const digits = raw.trim().replace(/\.0+$/, "");
  return /^\d{1,5}$/.test(digits) ? digits.padStart(5, "0") : "";
}

/** Find the columns we need by name. Throws a plain message when one is missing, never guesses. */
export function findColumns(header: string[], wanted: Record<string, string[]>): Record<string, number> {
  const names = header.map(norm);
  const found: Record<string, number> = {};
  for (const [key, options] of Object.entries(wanted)) {
    const index = names.findIndex((name) => options.includes(name));
    if (index < 0) throw new Error(`Column for "${key}" not found. Header was: ${header.join(", ")}`);
    found[key] = index;
  }
  return found;
}

/** "YYYY-MM-DD HH:MM[:SS]" or ISO with Z, read as UTC. Anything else (offsets, date-only) returns null so it is counted, not guessed. */
export function parseTime(raw: string): string | null {
  const match = raw.trim().match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})(:\d{2})?(?:\.\d+)?Z?$/);
  if (!match) return null;
  const iso = `${match[1]}T${match[2]}${match[3] ?? ":00"}Z`;
  return Number.isNaN(Date.parse(iso)) ? null : iso;
}

export function parseOutageRow(cells: string[], cols: Record<string, number>): OutageRow | null {
  const fips = padFips(cells[cols.fips] ?? "");
  const rawOut = (cells[cols.out] ?? "").trim();
  const out = rawOut === "" ? NaN : Number(rawOut);
  const time = parseTime(cells[cols.time] ?? "");
  if (!fips || !Number.isFinite(out) || out < 0 || !time) return null;
  return { fips, customersOut: out, time };
}

export function summarize(rows: Iterable<OutageRow>, win: Window, customers: ReadonlyMap<string, number> | null): CountyOutage[] {
  const start = Date.parse(win.startIso);
  const end = Date.parse(win.endIso);
  const byCounty = new Map<string, Acc>();
  // Overlapping files can repeat a snapshot: keep one value per county and time (the larger).
  const unique = new Map<string, OutageRow>();
  for (const row of rows) {
    const at = Date.parse(row.time);
    if (!(at >= start && at <= end)) continue;
    const key = `${row.fips}|${row.time}`;
    const seen = unique.get(key);
    if (!seen || row.customersOut > seen.customersOut) unique.set(key, row);
  }
  for (const row of unique.values()) {
    const acc = byCounty.get(row.fips) ?? { peak: 0, customerHours: 0, bigSlots: new Set<string>() };
    acc.peak = Math.max(acc.peak, row.customersOut);
    acc.customerHours += row.customersOut * INTERVAL_HOURS;
    const total = customers?.get(row.fips);
    if (total && row.customersOut / total >= BIG_OUTAGE_SHARE) acc.bigSlots.add(row.time);
    byCounty.set(row.fips, acc);
  }
  return [...byCounty.entries()]
    .map(([fips, acc]) => {
      const total = customers?.get(fips);
      return {
        fips,
        peakCustomersOut: acc.peak,
        customerHoursOut: Math.round(acc.customerHours),
        peakShare: total ? acc.peak / total : null, // not rounded: counts compare it to 10% exactly; round only for display
        hoursAtLeast10Pct: total ? acc.bigSlots.size * INTERVAL_HOURS : null,
      };
    })
    .sort((a, b) => a.fips.localeCompare(b.fips));
}

/** Plain-words count: counties (from `fipsOfInterest`) whose peak share reached `share`. Needs a customer count for every county it counts. */
export function countOverShare(rows: CountyOutage[], fipsOfInterest: Iterable<string>, share: number) {
  const byFips = new Map(rows.map((row) => [row.fips, row]));
  let over = 0;
  let withData = 0;
  let total = 0;
  for (const fips of new Set(fipsOfInterest)) {
    total += 1;
    const row = byFips.get(fips);
    if (!row || row.peakShare === null) continue;
    withData += 1;
    if (row.peakShare >= share) over += 1;
  }
  return { over, withData, total };
}

async function* lines(path: string) {
  for await (const line of createInterface({ input: createReadStream(path), crlfDelay: Infinity })) yield line;
}

export const MAX_BAD_ROW_SHARE = 0.001;

export async function readOutageFile(path: string, win: Window): Promise<OutageRow[]> {
  const rows: OutageRow[] = [];
  let dataLines = 0;
  let bad = 0;
  let cols: Record<string, number> | null = null;
  const start = Date.parse(win.startIso);
  const end = Date.parse(win.endIso);
  for await (const line of lines(path)) {
    if (!line) continue;
    const cells = splitCsvLine(line.replace(/^\uFEFF/, ""));
    if (!cols) {
      cols = findColumns(cells, { fips: ["fips_code", "fips", "county_fips"], out: ["customers_out", "customerout", "customer_out"], time: ["run_start_time", "timestamp", "time", "datetime"] });
      continue;
    }
    dataLines += 1;
    const row = parseOutageRow(cells, cols);
    if (!row) { bad += 1; continue; }
    const at = Date.parse(row.time);
    if (at >= start && at <= end) rows.push(row); // keep only the replay window in memory
  }
  if (dataLines && bad / dataLines > MAX_BAD_ROW_SHARE) throw new Error(`${path}: ${bad} of ${dataLines} rows could not be read (bad county code, empty count or unknown time format). Check the file format.`);
  if (bad) console.warn(`${path}: skipped ${bad} unreadable rows of ${dataLines}`);
  return rows;
}

/** Customer counts per county. Only used when the file clearly names a county code and a customer count. */
export async function readCustomerFile(path: string): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  let cols: Record<string, number> | null = null;
  for await (const line of lines(path)) {
    if (!line) continue;
    const cells = splitCsvLine(line.replace(/^\uFEFF/, ""));
    if (!cols) { cols = findColumns(cells, { fips: ["county_fips", "fips_code", "fips"], customers: ["customers", "total_customers", "customer_count", "max_customer_count", "max_customers"] }); continue; }
    const fips = padFips(cells[cols.fips] ?? "");
    const count = Number(cells[cols.customers]);
    if (fips && Number.isFinite(count) && count > 0) map.set(fips, count);
  }
  return map;
}

/** Replay window = first to last snapshot of the saved storm file. */
export function stormWindow(storm: { steps: { asOf: string }[] }): Window {
  return { startIso: storm.steps[0]!.asOf, endIso: storm.steps[storm.steps.length - 1]!.asOf };
}

async function main() {
  const args = process.argv.slice(2);
  const flag = (name: string) => args.indexOf(name) >= 0 ? args[args.indexOf(name) + 1] : undefined;
  const storm = flag("--storm");
  const files = (flag("--files") ?? "").split(",").filter(Boolean);
  if (!storm || !files.length) throw new Error("Usage: --storm <id> --files a.csv[,b.csv] [--customers c.csv] [--doi <doi>]");
  const win = stormWindow(JSON.parse(readFileSync(`public-data/storms/${storm}.json`, "utf8")));
  const customers = flag("--customers") ? await readCustomerFile(flag("--customers")!) : null;
  const rows = (await Promise.all(files.map((file) => readOutageFile(file, win)))).flat();
  const counties = summarize(rows, win, customers);
  const out = {
    storm, window: win, source: { name: "EAGLE-I (ORNL / DOE CESER)", doi: flag("--doi") ?? null },
    denominator: customers ? "customer counts file" : "none: raw customer counts only",
    intervalHours: INTERVAL_HOURS, timeNote: "File timestamps are read as UTC; check the metadata DOI before relying on hour-level numbers.",
    counties,
  };
  mkdirSync("lib/data/outages", { recursive: true });
  writeFileSync(`lib/data/outages/${storm}.json`, `${JSON.stringify(out)}\n`);
  console.log(`${storm}: ${counties.length} counties with any outage row in the window`);
}

if (process.argv[1]?.endsWith("bench/eaglei/compute.ts")) main().catch((error) => { console.error(String(error.message ?? error)); process.exit(1); });
