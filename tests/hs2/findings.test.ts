import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, test } from "vitest";
import { loadFindings } from "@/components/method/findings";

const saved = process.env.LIGHTS_ON_DATA_DIR;
afterEach(() => {
  if (saved === undefined) delete process.env.LIGHTS_ON_DATA_DIR;
  else process.env.LIGHTS_ON_DATA_DIR = saved;
});

function dirWith(body: string): string {
  const dir = mkdtempSync(path.join(tmpdir(), "findings-"));
  writeFileSync(path.join(dir, "findings.json"), body);
  return dir;
}

describe("loadFindings", () => {
  test("reads the real file: every finding has a sentence and a careful note", () => {
    const f = loadFindings();
    expect(f).not.toBeNull();
    expect(f!.findings.length).toBeGreaterThanOrEqual(4);
    for (const x of f!.findings) {
      expect(x.sentence.length).toBeGreaterThan(20);
      expect(x.caution.length).toBeGreaterThan(20);
      expect(x.sentence + x.caution).not.toMatch(/\b(unsafe|dangerous|still open)\b/i);
    }
  });

  test("returns null when the file is missing", () => {
    process.env.LIGHTS_ON_DATA_DIR = mkdtempSync(path.join(tmpdir(), "nofindings-"));
    expect(loadFindings()).toBeNull();
  });

  test("returns null when the file has the wrong shape", () => {
    process.env.LIGHTS_ON_DATA_DIR = dirWith(JSON.stringify({ release: "x", definitions: [], findings: [] }));
    expect(loadFindings()).toBeNull();
  });
});
