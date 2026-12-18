import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { countProof } from "@/components/method/proof";
import { CARE_COMPARE, CHECKS } from "@/lib/research/validation";

describe("validation numbers", () => {
  it("never claim more agreement than comparisons", () => {
    for (const c of CHECKS) {
      expect(c.agreed, c.id).toBeLessThanOrEqual(c.of);
      expect(c.of, c.id).toBeGreaterThan(0);
    }
  });

  it("rounds add up to the totals", () => {
    expect(CARE_COMPARE.rounds.reduce((n, r) => n + r.homes, 0)).toBe(CARE_COMPARE.homesLookedUp);
    expect(CARE_COMPARE.rounds.reduce((n, r) => n + r.citationsMatched, 0)).toBe(CARE_COMPARE.citationsMatched);
    expect(CARE_COMPARE.rounds.reduce((n, r) => n + r.citationsChecked, 0)).toBe(CARE_COMPARE.citationsChecked);
  });

  it("Care Compare numbers equal a fresh count of the saved hand-check file", () => {
    const csv = fs.readFileSync(path.join(process.cwd(), "public-data/proof/handcheck-all-citations.csv"), "utf8");
    const p = countProof(csv, "2023-12-02");
    expect(p.matched).toBe(CARE_COMPARE.citationsMatched);
    expect(p.checked).toBe(CARE_COMPARE.citationsChecked);
    expect(p.homesWithCitations).toBe(CARE_COMPARE.homesWithCitations);
    expect(p.zeroConfirmed).toBe(CARE_COMPARE.zeroCitationHomesConfirmed);
    expect(p.olderOnPage).toBe(CARE_COMPARE.olderRowsOnPage);
    expect(p.missingInWindow).toBe(CARE_COMPARE.missingInWindow);
    for (const r of p.rounds) {
      const mine = CARE_COMPARE.rounds.find((x) => x.id === r.round);
      expect(mine?.citationsMatched, r.round).toBe(r.matched);
    }
  });

  it("round 1 really looked up 40 homes", () => {
    const csv = fs.readFileSync(path.join(process.cwd(), "public-data/proof/handcheck-40.csv"), "utf8");
    expect(csv.trim().split(/\r?\n/).length - 1).toBe(CARE_COMPARE.rounds[0].homes);
  });
});
