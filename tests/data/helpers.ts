import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/** Make a throwaway data folder with made-up files and point the loaders at it. */
export function makeDataDir(files: Record<string, unknown>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lights-on-data-"));
  for (const [rel, value] of Object.entries(files)) {
    const full = path.join(dir, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, typeof value === "string" ? value : JSON.stringify(value));
  }
  process.env.LIGHTS_ON_DATA_DIR = dir;
  return dir;
}

export const sampleDir = path.join(__dirname, "../../public-data/sample");
export const readSample = (f: string): unknown => JSON.parse(fs.readFileSync(path.join(sampleDir, f), "utf8"));
