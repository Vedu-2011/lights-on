import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { REPO_URL, datasetDownloads } from "@/components/research/downloads";

const ROOT = path.resolve(__dirname, "../..");

describe("/research links the starter notebook", () => {
  it("lists the notebook with the downloads, pointing at a file that is in the repo", () => {
    const nb = datasetDownloads().find((d) => d.href.endsWith(".ipynb"));
    expect(nb).toBeDefined();
    expect(nb!.href.startsWith(`${REPO_URL}/blob/main/`)).toBe(true);
    const rel = nb!.href.slice(`${REPO_URL}/blob/main/`.length);
    expect(fs.existsSync(path.join(ROOT, rel))).toBe(true);
    expect(nb!.label).toMatch(/notebook/i);
  });
});
