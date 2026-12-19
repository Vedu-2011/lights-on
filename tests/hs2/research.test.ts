import { describe, expect, test } from "vitest";
import { CONTACT_URL, DATASET_READY, citationText, datasetDownloads } from "@/components/research/downloads";
import { OPEN_QUESTIONS } from "@/components/research/questions";
import { researchSources } from "@/components/research/sources";
import { loadValidation, lowerBoundAllAgree, wilson95 } from "@/components/research/validation";
import { CHECKS } from "@/lib/research/validation";

describe("research validation helpers", () => {
  test("exact 95% lower bound when all n agree", () => {
    expect(lowerBoundAllAgree(203)).toBeCloseTo(0.982, 3);
    expect(lowerBoundAllAgree(10)).toBeCloseTo(0.6915, 3);
    expect(lowerBoundAllAgree(0)).toBe(0);
  });

  test("every check has a denominator and never claims more than it checked", () => {
    const checks = loadValidation();
    expect(checks.length).toBeGreaterThanOrEqual(3);
    for (const c of checks) {
      expect(c.total).toBeGreaterThan(0);
      expect(c.agreed).toBeLessThanOrEqual(c.total);
      expect(c.file).not.toBe("");
      expect(c.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(c.what.endsWith(".")).toBe(false);
    }
  });

  test("numbers come from hs3's lib/research/validation.ts, plus the replay recount", () => {
    const checks = loadValidation();
    for (const src of CHECKS) {
      const c = checks.find((x) => x.id === src.id);
      expect(c).toMatchObject({ agreed: src.agreed, total: src.of, unit: src.unit });
    }
    expect(checks.find((x) => x.id === "replay")).toMatchObject({ agreed: 24, total: 24 });
  });

  test("hs6 VALIDATION-2 numbers are on the page with denominators, seed and date", () => {
    const checks = loadValidation();
    expect(checks.find((x) => x.id === "census-county")).toMatchObject({ agreed: 99, total: 100, seed: 20261217, date: "2026-12-17" });
    const inside = checks.find((x) => x.id === "alert-inside");
    expect(inside).toMatchObject({ agreed: 115, total: 115, date: "2026-12-17" });
    expect(inside?.misses).toContain("0 wrongly marked inside, 0 missed");
    expect(checks.find((x) => x.id === "alert-points")).toMatchObject({ agreed: 344, total: 344 });
  });

  test("Wilson interval for 99 of 100 matches the 94.6%–99.8% in README and DEVPOST", () => {
    const [lo, hi] = wilson95(99, 100);
    expect(Math.round(lo * 1000) / 10).toBe(94.6);
    expect(Math.round(hi * 1000) / 10).toBe(99.8);
    expect(wilson95(0, 0)).toEqual([0, 0]);
  });
});

describe("research sources and questions", () => {
  test("every source has an https link; EAGLE-I carries its OSTI DOI and is marked not used yet", () => {
    const sources = researchSources();
    for (const s of sources) expect(s.url).toMatch(/^https:\/\//);
    const eagle = sources.find((s) => s.id === "eagle-i");
    expect(eagle?.doi).toBe("10.13139/ORNLNCCS/3012826");
    expect(eagle?.status).toBe("proposed");
    expect(sources.filter((s) => s.id.includes("-") && s.name.startsWith("CMS")).length).toBe(3);
  });

  test("4 to 6 open questions, each naming the data it needs", () => {
    expect(OPEN_QUESTIONS.length).toBeGreaterThanOrEqual(4);
    expect(OPEN_QUESTIONS.length).toBeLessThanOrEqual(6);
    for (const q of OPEN_QUESTIONS) {
      expect(q.question.endsWith("?")).toBe(true);
      expect(q.data.length).toBeGreaterThan(0);
    }
  });

  test("never says unsafe or dangerous", () => {
    const text = JSON.stringify([OPEN_QUESTIONS, researchSources()]).toLowerCase();
    expect(text).not.toMatch(/unsafe|dangerous/);
  });
});

describe("downloads and citation", () => {
  test("dataset links are on now that hs3's routes are on next", () => {
    expect(DATASET_READY).toBe(true);
    expect(datasetDownloads().map((d) => d.href)).toContain("/research/dataset/citations");
  });

  test("citation names the CMS release; contact is not an email", () => {
    expect(citationText("2026-12-02")).toContain("CMS release 2026-12-02");
    expect(CONTACT_URL).not.toMatch(/mailto|@/);
  });
});

describe("limits list (fix #8)", () => {
  // Guard on purpose: SURVEYS is hand-copied from the 2026-12-02 CMS release. A new release must fail here until it is recounted.
  test("survey-count groups add up to every home and every cited home", async () => {
    const { SURVEYS } = await import("@/components/research/Limits");
    const { methodNumbers } = await import("@/components/method/numbers");
    const n = methodNumbers();
    const groups = [SURVEYS.one, SURVEYS.twoOrMore, SURVEYS.none];
    expect(groups.reduce((a, g) => a + g.homes, 0)).toBe(n.homes);
    expect(groups.reduce((a, g) => a + g.cited, 0)).toBe(n.lampCited);
  }, 60_000); // the first import loads the full CMS file; under a busy machine that takes longer than 5 s

  test("never says unsafe or dangerous", async () => {
    const { readFileSync } = await import("node:fs");
    const text = readFileSync("components/research/Limits.tsx", "utf8").toLowerCase();
    expect(text).not.toMatch(/unsafe|dangerous/);
  });
});

describe("VALIDATION-2 and VALIDATION-3 live in lib/research/validation.ts (round 10)", () => {
  test("county 99/100 and alert 115/115 are in the one source list", () => {
    expect(CHECKS.find((c) => c.id === "census-county")).toMatchObject({ agreed: 99, of: 100, seed: 20261217 });
    expect(CHECKS.find((c) => c.id === "alert-inside")).toMatchObject({ agreed: 115, of: 115 });
  });

  test("VALIDATION-3 checks: split rebuilt 4 of 4, every citation CCN is in the provider file", () => {
    expect(CHECKS.find((c) => c.id === "winter-split-rebuild")).toMatchObject({ agreed: 4, of: 4, date: "2026-12-18" });
    expect(CHECKS.find((c) => c.id === "health-ccns-in-provider")).toMatchObject({ agreed: 14620, of: 14620 });
    expect(CHECKS.find((c) => c.id === "fire-ccns-in-provider")).toMatchObject({ agreed: 13904, of: 13904 });
  });

  test("no check id appears twice on /research", () => {
    const ids = loadValidation().map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
