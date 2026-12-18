import { describe, expect, test } from "vitest";
import { CONTACT_URL, DATASET_READY, citationText, datasetDownloads } from "@/components/research/downloads";
import { OPEN_QUESTIONS } from "@/components/research/questions";
import { researchSources } from "@/components/research/sources";
import { countZeroHomes, loadValidation, lowerBoundAllAgree } from "@/components/research/validation";

describe("research validation helpers", () => {
  test("exact 95% lower bound when all n agree", () => {
    expect(lowerBoundAllAgree(203)).toBeCloseTo(0.982, 3);
    expect(lowerBoundAllAgree(10)).toBeCloseTo(0.6915, 3);
    expect(lowerBoundAllAgree(0)).toBe(0);
  });

  test("zero-citation homes are counted by distinct CCN, any ZERO_ status is in the denominator", () => {
    const csv = ["round,ccn,state,status,tag", "r4,1,CA,ZERO_CONFIRMED,", "r4,1,CA,ZERO_CONFIRMED,", "r4,2,TX,ZERO_MISMATCH,", "r1,3,WA,MATCH,E0041"].join("\n");
    expect(countZeroHomes(csv)).toEqual({ checked: 2, confirmed: 1 });
  });

  test("every check has a denominator and never claims more than it checked", () => {
    const v = loadValidation();
    expect(v.checks.length).toBeGreaterThanOrEqual(3);
    for (const c of v.checks) {
      expect(c.total).toBeGreaterThan(0);
      expect(c.agreed).toBeLessThanOrEqual(c.total);
      expect(c.file).not.toBe("");
    }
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
  test("no dataset links until hs3's routes are ready", () => {
    expect(datasetDownloads().length).toBe(DATASET_READY ? 4 : 0);
  });

  test("citation names the CMS release; contact is not an email", () => {
    expect(citationText("2026-12-02")).toContain("CMS release 2026-12-02");
    expect(CONTACT_URL).not.toMatch(/mailto|@/);
  });
});
