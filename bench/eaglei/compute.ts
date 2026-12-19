// EAGLE-I county outage summary for one replay window. Pure functions + a streaming CSV reader (the yearly files are big).
// Run: npx vite-node --script bench/eaglei/compute.ts -- --storm uri-2021 --files ~/Hackathons/_data/lightson/eaglei/<file>.csv [--customers <file>.csv]
// Output: lib/data/outages/<storm>.json (small, safe to commit). Raw EAGLE-I files are never committed.
// Rules (round 10):
//  - MISSING IS NOT ZERO. EAGLE-I writes no row for a county with nobody out AND when collection failed; the file cannot tell which.
//    A county with no row in the window is simply absent from `counties` (= "no data"), never written as 0. A county that has some rows
//    reports how many 15-minute rows it HAS (rowsListed) out of how many there could be (rowsExpected); customerHoursOut sums only
//    the listed rows, so it is a floor, not a total.
//  - TIME IS UTC. File timestamps are UTC (Brelsford et al. 2024) and so are the saved storm steps (the script refuses a step without a
//    "Z"). A time with any other offset is not read (counted as unreadable), never guessed.
//  - FIXED 15-MINUTE STEP. customer-hours = customers x 0.25 h per row, which is only right if rows sit on a 15-minute grid. checkInterval()
//    verifies that in the real window and the script stops if any row is off the grid.
import { createReadStream, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";

export const INTERVAL_HOURS = 0.25; // EAGLE-I rows are 15-minute snapshots (checked on the real files: 15-minute spacing, no row for a county with nobody out).
export const BIG_OUTAGE_SHARE = 0.1;
const STEP_MS = 6 * 60 * 60 * 1000;
/** Legend buckets for the map, by peak share of customers out inside one replay step. 0 = no row listed (zero out OR a gap). */
export const SHARE_BUCKETS = [0.01, 0.1, 0.5] as const; // digits: 1 under 1% · 2 1% to under 10% · 3 10% to under 50% · 4 50% or more

export type OutageRow = { fips: string; customersOut: number; time: string };
export type Window = { startIso: string; endIso: string };
export type StepTimes = readonly string[];
export type CountyOutage = {
  fips: string;
  peakCustomersOut: number;
  customerHoursOut: number;
  /** null when no customer count for the county was supplied. */
  peakShare: number | null;
  hoursAtLeast10Pct: number | null;
  /** How many 15-minute rows this county HAS in the window (a county with none is not in the list at all: "no data"). */
  rowsListed: number;
  /** How many 15-minute rows the window has room for. rowsListed < rowsExpected = some rows missing (zero out OR a gap). */
  rowsExpected: number;
};
type Acc = { peak: number; customerHours: number; bigSlots: Set<string>; slots: Set<string> };

export const SLOT_MS = INTERVAL_HOURS * 60 * 60 * 1000;

/** Number of 15-minute slots from start to end, both included. */
export function expectedSlots(win: Window): number {
  return Math.floor((Date.parse(win.endIso) - Date.parse(win.startIso)) / SLOT_MS) + 1;
}

/** The saved storm steps are UTC instants ("...Z"). Anything else could shift every step by hours without a sound. */
export function assertUtcSteps(steps: readonly string[]): void {
  const bad = steps.find((iso) => !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/.test(iso) || Number.isNaN(Date.parse(iso)));
  if (bad !== undefined) throw new Error(`Storm step time "${bad}" is not UTC (needs a trailing Z). EAGLE-I times are UTC, so the script will not guess.`);
}

export type IntervalCheck = {
  expectedSlots: number;
  /** Distinct snapshot times that have at least one county row. */
  snapshotsFound: number;
  /** Snapshot times not on the 15-minute grid (minute not 0/15/30/45, or seconds not 0). Must be 0. */
  offGrid: number;
  /** Grid slots in the window where NO county has a row (a whole-state gap in collection, or a window edge). */
  emptySlots: number;
  longestEmptyRunMinutes: number;
};

/** Checks that rows sit on a fixed 15-minute grid (the customer-hours math needs it) and reports whole-window gaps. */
export function checkInterval(times: Iterable<string>, win: Window): IntervalCheck {
  const start = Date.parse(win.startIso);
  const found = new Set<number>();
  let offGrid = 0;
  for (const iso of new Set(times)) {
    const at = Date.parse(iso);
    if ((at - start) % SLOT_MS !== 0) offGrid += 1;
    else found.add((at - start) / SLOT_MS);
  }
  const slots = expectedSlots(win);
  let empty = 0;
  let run = 0;
  let longest = 0;
  for (let i = 0; i < slots; i += 1) {
    if (found.has(i)) run = 0;
    else { empty += 1; run += 1; longest = Math.max(longest, run); }
  }
  return { expectedSlots: slots, snapshotsFound: found.size, offGrid, emptySlots: empty, longestEmptyRunMinutes: longest * 15 };
}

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
    const acc = byCounty.get(row.fips) ?? { peak: 0, customerHours: 0, bigSlots: new Set<string>(), slots: new Set<string>() };
    acc.slots.add(row.time);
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
        rowsListed: acc.slots.size,
        rowsExpected: expectedSlots(win),
      };
    })
    .sort((a, b) => a.fips.localeCompare(b.fips));
}

export function bucketOf(share: number): "1" | "2" | "3" | "4" {
  if (share >= SHARE_BUCKETS[2]) return "4";
  if (share >= SHARE_BUCKETS[1]) return "3";
  return share >= SHARE_BUCKETS[0] ? "2" : "1";
}

/**
 * One digit per replay step per county: the biggest share of customers out in the 6 hours ending at that step
 * (step 0 = just that snapshot). Counties with no number for every step are left out. A county with no customer count is left out.
 */
export function stepSeries(rows: Iterable<OutageRow>, steps: StepTimes, customers: ReadonlyMap<string, number> | null): Record<string, string> {
  const stepMs = steps.map((iso) => Date.parse(iso));
  const peaks = new Map<string, number[]>();
  for (const row of rows) {
    const total = customers?.get(row.fips);
    if (!total) continue;
    const at = Date.parse(row.time);
    const i = stepMs.findIndex((end, k) => at <= end && (k === 0 ? at === end : at > end - STEP_MS));
    if (i < 0) continue;
    const list = peaks.get(row.fips) ?? new Array<number>(steps.length).fill(-1);
    list[i] = Math.max(list[i]!, row.customersOut / total);
    peaks.set(row.fips, list);
  }
  const out: Record<string, string> = {};
  for (const [fips, list] of [...peaks].sort(([a], [b]) => a.localeCompare(b))) {
    out[fips] = list.map((share) => (share < 0 ? "0" : bucketOf(share))).join("");
  }
  return out;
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

export type FileRead = { rows: OutageRow[]; emptyCountRows: number; emptyCountRowsInWindow: number };

/** The real files have rows with a county and time but an EMPTY customers_out cell (about 4% of 2021). Those are "not reported", not zero: skipped, and counted so the output says how many. */
export async function readOutageFile(path: string, win: Window): Promise<FileRead> {
  const rows: OutageRow[] = [];
  let dataLines = 0;
  let bad = 0;
  let emptyCountRows = 0;
  let emptyCountRowsInWindow = 0;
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
    if (!row) {
      const time = parseTime(cells[cols.time] ?? "");
      if (padFips(cells[cols.fips] ?? "") && time && (cells[cols.out] ?? "").trim() === "") {
        emptyCountRows += 1;
        const at = Date.parse(time);
        if (at >= start && at <= end) emptyCountRowsInWindow += 1;
      } else bad += 1;
      continue;
    }
    const at = Date.parse(row.time);
    if (at >= start && at <= end) rows.push(row); // keep only the replay window in memory
  }
  if (dataLines && bad / dataLines > MAX_BAD_ROW_SHARE) throw new Error(`${path}: ${bad} of ${dataLines} rows could not be read (bad county code, empty count or unknown time format). Check the file format.`);
  if (bad) console.warn(`${path}: skipped ${bad} unreadable rows of ${dataLines}`);
  return { rows, emptyCountRows, emptyCountRowsInWindow };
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
export function stormSteps(storm: { steps: { asOf: string }[] }): string[] {
  return storm.steps.map((step) => step.asOf);
}

export function stormWindow(storm: { steps: { asOf: string }[] }): Window {
  return { startIso: storm.steps[0]!.asOf, endIso: storm.steps[storm.steps.length - 1]!.asOf };
}

async function main() {
  const args = process.argv.slice(2);
  const flag = (name: string) => args.indexOf(name) >= 0 ? args[args.indexOf(name) + 1] : undefined;
  const storm = flag("--storm");
  const files = (flag("--files") ?? "").split(",").filter(Boolean);
  if (!storm || !files.length) throw new Error("Usage: --storm <id> --files a.csv[,b.csv] [--customers c.csv] [--doi <doi>]");
  const stormFile = JSON.parse(readFileSync(`public-data/storms/${storm}.json`, "utf8"));
  const win = stormWindow(stormFile);
  const steps = stormSteps(stormFile);
  assertUtcSteps(steps);
  const customers = flag("--customers") ? await readCustomerFile(flag("--customers")!) : null;
  const reads = await Promise.all(files.map((file) => readOutageFile(file, win)));
  const rows = reads.flatMap((read) => read.rows);
  const emptyCountRowsInWindow = reads.reduce((sum, read) => sum + read.emptyCountRowsInWindow, 0);
  const counties = summarize(rows, win, customers);
  const intervalCheck = checkInterval(rows.map((row) => row.time), win);
  if (intervalCheck.offGrid) throw new Error(`${intervalCheck.offGrid} snapshot times are off the 15-minute grid; customer-hours would be wrong. Stopping.`);
  const out = {
    storm, window: win, source: { name: "EAGLE-I (ORNL / DOE CESER)", doi: flag("--doi") ?? null },
    denominator: customers ? "customer counts file" : "none: raw customer counts only",
    intervalHours: INTERVAL_HOURS, timeZone: "UTC", intervalCheck, timeNote: "File timestamps are UTC (Brelsford et al. 2024). A missing row means zero customers out OR a gap in collection; it is NOT counted as zero (a county with no row is no data; customerHoursOut sums listed rows only). Rows with an empty count are skipped.",
    rowsInWindow: rows.length,
    emptyCountRowsInWindow,
    steps,
    legend: { digits: "1 under 1% · 2 1% to under 10% · 3 10% to under 50% · 4 50% or more; 0 or missing = no row listed", thresholds: SHARE_BUCKETS },
    series: stepSeries(rows, steps, customers),
    snapshotsInWindow: new Set(rows.map((row) => row.time)).size,
    counties,
  };
  mkdirSync("lib/data/outages", { recursive: true });
  writeFileSync(`lib/data/outages/${storm}.json`, `${JSON.stringify(out)}\n`);
  console.log(`${storm}: ${counties.length} counties with any outage row in the window; ${JSON.stringify(intervalCheck)}`);
}

if (process.argv[1]?.endsWith("bench/eaglei/compute.ts")) main().catch((error) => { console.error(String(error.message ?? error)); process.exit(1); });
