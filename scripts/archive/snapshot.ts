import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { rename, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { z } from "zod";
import { HomeSchema, MetaSchema } from "../../lib/schema/index";
import { archivePath, buildArchiveSnapshot, serializeSnapshot, type ArchiveMeta } from "../../pipeline/archive";

const NWS_URL = "https://api.weather.gov/alerts/active";
const NWS_TIMEOUT_MS = 20_000;

function git(...args: string[]): string {
  return execFileSync("git", args, { encoding: "utf8" }).trim();
}

async function fetchRawAlerts(): Promise<unknown> {
  const response = await fetch(NWS_URL, {
    headers: { Accept: "application/geo+json", "User-Agent": "LightsOn (github.com/Vedu-2011/lights-on)" },
    signal: AbortSignal.timeout(NWS_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`NWS returned HTTP ${response.status}`);
  return response.json();
}

async function main() {
  const dataDir = resolve("public-data");
  const homes = z.array(HomeSchema).parse(JSON.parse(readFileSync(join(dataDir, "homes.json"), "utf8")));
  const meta = MetaSchema.parse(JSON.parse(readFileSync(join(dataDir, "meta.json"), "utf8")));
  const cms: ArchiveMeta = { release: meta.release, files: meta.files.map(({ id, sha256 }) => ({ id, sha256 })) };
  const code = { commit: git("rev-parse", "HEAD"), dirty: git("status", "--porcelain", "--", "lib", "pipeline", "scripts", "public-data").length > 0 };

  const capturedAt = new Date();
  const snapshot = buildArchiveSnapshot({ payload: await fetchRawAlerts(), homes, meta: cms, code, capturedAt });
  const { text, gzip } = serializeSnapshot(snapshot);
  const where = archivePath(capturedAt, gzip);
  const dir = resolve("archive", where.dir);
  mkdirSync(dir, { recursive: true });
  const destination = join(dir, where.file);
  if (existsSync(destination)) throw new Error(`${destination} already exists; the archive is append-only.`);

  const staging = `${destination}.${randomUUID()}.tmp`;
  await writeFile(staging, gzip ? gzipSync(text) : text, { flag: "wx" });
  await rename(staging, destination);
  const c = snapshot.counts;
  console.log(
    `Saved ${destination}\n  ${snapshot.alerts.length} winter alerts, ${c.counties} counties, ${c.homesInside} homes inside, ${c.citedInside} cited (E0041/E0015)`,
  );
}

main().catch((error: unknown) => {
  console.error("Could not save the archive snapshot:", error);
  process.exitCode = 1;
});
