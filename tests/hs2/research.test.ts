import { describe, expect, test } from "vitest";
import { CONTACT_URL, DATASET_READY, citationText, datasetDownloads } from "@/components/research/downloads";
import { OPEN_QUESTIONS } from "@/components/research/questions";
import { researchSources } from "@/components/research/sources";
import { loadValidation, lowerBoundAllAgree } from "@/components/research/validation";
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
