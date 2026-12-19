import { describe, expect, test } from "vitest";
import { loadFindings } from "@/components/method/findings";
import { WITHIN_STATE, WITHIN_STATE_DETAIL, WITHIN_STATE_SENTENCE } from "@/components/research/within-state";

describe("winter counties compared inside each state (hs6 VALIDATION-3)", () => {
  test("the sentence always says higher in 9 states, lower in 6, and 19 states compared", () => {
    expect(WITHIN_STATE_SENTENCE).toContain("higher in 9 states, lower in 6");
    expect(WITHIN_STATE_SENTENCE).toContain("19 states compared");
    expect(WITHIN_STATE_SENTENCE).toContain("about 1.4 times as often");
    expect(WITHIN_STATE.higher + WITHIN_STATE.lower + WITHIN_STATE.zeroBoth).toBe(WITHIN_STATE.states);
  });

  test("the detail says it is not a cause and gives both ranges", () => {
    expect(WITHIN_STATE_DETAIL).toContain("does not show that cold weather causes citations");
    expect(WITHIN_STATE_DETAIL).toContain("1.2 to 1.7");
    expect(WITHIN_STATE_DETAIL).toContain("1.1 to 1.8");
  });

  test("/method's winter-county finding no longer shows the pooled all-states split", () => {
    const found = loadFindings();
    expect(found).not.toBeNull();
    const f = found!.findings.find((x) => x.id === "winter-counties");
    expect(f).toBeDefined();
    const words = `${f!.title} ${f!.sentence} ${f!.caution}`;
    expect(words).not.toMatch(/12\.8|10\.1/);
    expect(f!.sentence).toBe(WITHIN_STATE_SENTENCE);
    expect(f!.query).toContain("Mantel-Haenszel");
  });
});
