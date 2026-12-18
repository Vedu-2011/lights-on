import { describe, expect, test } from "vitest";
import { countProof, loadProof } from "@/components/method/proof";

const HEADER = "round,ccn,state,status,tag,our_survey_date,our_correction_date,page_correction_date,note";

describe("countProof (made-up rows)", () => {
  const csv = [
    HEADER,
    "r1,000001,ZZ,MATCH,E0041,2024-01-02,2024-02-01,2024-02-01,",
    "r1,000001,ZZ,MATCH,K0918,2024-01-02,,,",
    "r1,000002,ZZ,ON_PAGE_NOT_IN_OURS,K0918,2023-05-01,,2023-06-01,\"page cycle 3, inspection 2023-05-01\"",
    "r2,000003,ZZ,NOT_FOUND,E0015,2025-03-03,,,",
    "r2,000004,ZZ,ZERO_CONFIRMED,,,,,",
    "r2,000005,ZZ,ON_PAGE_BEFORE_WINDOW,K0911,2024-06-01,,,",
  ].join("\n");
  const p = countProof(csv, "2023-12-02");

  test("counts matched vs checked and homes", () => {
    expect(p.matched).toBe(2);
    expect(p.checked).toBe(3);
    expect(p.homesWithCitations).toBe(2);
    expect(p.zeroConfirmed).toBe(1);
  });

  test("splits Care Compare-only items by the window start", () => {
    expect(p.olderOnPage).toBe(1);
    expect(p.missingInWindow).toBe(1);
  });

  test("per round", () => {
    expect(p.rounds).toEqual([
      { round: "r1", homes: 2, matched: 2, citations: 2 },
      { round: "r2", homes: 3, matched: 0, citations: 1 },
    ]);
  });
});

describe("saved hand check (public-data/proof/handcheck-all-citations.csv)", () => {
  const p = loadProof();

  test("203 of 203 matched, 10 zero homes, nothing missing inside the window", () => {
    expect(p).not.toBeNull();
    expect(p!.matched).toBe(203);
    expect(p!.checked).toBe(203);
    expect(p!.zeroConfirmed).toBe(10);
    expect(p!.missingInWindow).toBe(0);
    expect(p!.rounds.map((r) => `${r.round}:${r.matched}/${r.citations}`)).toEqual(["r1:44/44", "r3:55/55", "r4:104/104"]);
  });
});
