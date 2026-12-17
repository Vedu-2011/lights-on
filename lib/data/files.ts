import fs from "node:fs";
import path from "node:path";

/** Where the site's data lives. Tests can point this somewhere else with LIGHTS_ON_DATA_DIR. */
export function dataDir(): string {
  return process.env.LIGHTS_ON_DATA_DIR ?? path.join(/*turbopackIgnore: true*/ process.cwd(), "public-data");
}

export type DataSource = "real" | "sample";

/** Real pipeline output wins when homes.json is there; otherwise the made-up samples. */
export function dataSource(): DataSource {
  return fs.existsSync(path.join(/*turbopackIgnore: true*/ dataDir(), "homes.json")) ? "real" : "sample";
}

const cache = new Map<string, { mtimeMs: number; value: unknown }>();

/** Read and parse a JSON file under the data folder. Returns null if it is missing. Cached by mtime. */
export function readJson(relPath: string): unknown | null {
  const full = path.join(/*turbopackIgnore: true*/ dataDir(), relPath);
  let stat: fs.Stats;
  try {
    stat = fs.statSync(full);
  } catch {
    return null;
  }
  const hit = cache.get(full);
  if (hit && hit.mtimeMs === stat.mtimeMs) return hit.value;
  const value: unknown = JSON.parse(fs.readFileSync(full, "utf8"));
  cache.set(full, { mtimeMs: stat.mtimeMs, value });
  return value;
}

/** First file that exists, in order. */
export function readFirst(relPaths: string[]): { path: string; value: unknown } | null {
  for (const p of relPaths) {
    const value = readJson(p);
    if (value !== null) return { path: p, value };
  }
  return null;
}
