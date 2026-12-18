import { describe, expect, it } from "vitest";
import { HEADLINE_IN, rankHome, rankHomes } from "@/lib/data/rank";
import type { Citation, Home } from "@/lib/schema";

// Made-up homes only.
const base: Home = {
  ccn: "999200", state: "ZZ", name: "Made Up Home", address: "1 Pretend Way", city: "Nowhere", zip: "00010",
  countyFips: "99001", latitude: 45, longitude: -93, beds: 50, residents: 40, tags: [], citationCount: 0, orderGroup: null,
};
const home = (ccn: string, o: Partial<Home> = {}): Home => ({ ...base, ccn, ...o });
const cite = (tag: string, o: Partial<Citation> = {}): Citation => ({
  tag, date: "2025-03-01", description: "made up", scopeSeverity: "D", corrected: true, correctionDate: "2025-04-01",
  correctionStatus: "Deficient, Provider has date of correction", cycle: 1, standard: true, complaint: false, ...o,
});

describe("rankHome (planner decision 5)", () => {
  it("a: cited home with a no-date citation; the no-date citation sets the rank", () => {
    const r = rankHome({ tags: ["E0041", "K0918"], citationCount: 2 }, [cite("E0041"), cite("K0918", { correctionDate: null, corrected: false })]);
    expect(r).toMatchObject({ tier: 1, inHeadline: true });
    expect(r.setBy?.tag).toBe("K0918");
    expect(r.reason).toBe("Citation for generator testing, no correction date listed");
  });
  it("b: not cited, generator citation with no date", () => {
    const r = rankHome({ tags: ["K0918"], citationCount: 1 }, [cite("K0918", { correctionDate: null, corrected: false })]);
    expect(r).toMatchObject({ tier: 2, inHeadline: false });
  });
  it("c: cited home, all dated: the E0041/E0015 citation sets the rank, not a repeat generator citation", () => {
    const r = rankHome({ tags: ["E0015", "K0918"], citationCount: 3 }, [
      cite("E0015", { date: "2024-10-01" }),
      cite("K0918", { cycle: 1 }),
      cite("K0918", { cycle: 2, date: "2023-01-01" }),
    ]);
    expect(r.tier).toBe(3);
    expect(r.setBy?.tag).toBe("E0015");
    expect(r.reason).toMatch(/^Cited for heat and power plan on Oct 1, 2024, CMS lists it as corrected on [A-Z][a-z]{2} \d+, \d{4}$/);
  });
  it("d and e", () => {
    expect(rankHome({ tags: ["K0918"], citationCount: 1 }, [cite("K0918")]).tier).toBe(4);
    expect(rankHome({ tags: [], citationCount: 0 }, []).tier).toBe(5);
    expect(rankHome({ tags: ["E0041"], citationCount: 1 }, []).tier).toBe(3);
    expect(rankHome({ tags: ["E0041"], citationCount: 1, orderGroup: 1 }, []).tier).toBe(1);
    expect(HEADLINE_IN).toMatch(/headline/);
  });
});

describe("rankHomes", () => {
  it("orders a → e; repeat first, then newest, then more residents, then CCN", () => {
    const cites: Record<string, Citation[]> = {
      "999201": [],
      "999202": [cite("K0918")],
      "999203": [cite("E0041", { date: "2024-01-01" })],
      "999204": [cite("E0041", { date: "2025-06-01" })],
      "999205": [cite("E0041", { date: "2023-01-01" }), cite("E0041", { date: "2022-01-01", cycle: 2 })],
      "999206": [cite("K0918", { correctionDate: null, corrected: false })],
      "999207": [cite("E0015", { correctionDate: null, corrected: false })],
      "999208": [cite("K0918", { date: "2022-01-01" }), cite("K0918", { date: "2021-01-01", cycle: 2 })],
      "999209": [cite("K0918")],
    };
    const homes = [
      home("999201"),
      home("999202", { tags: ["K0918"], citationCount: 1, residents: 10 }),
      home("999203", { tags: ["E0041"], citationCount: 1 }),
      home("999204", { tags: ["E0041"], citationCount: 1 }),
      home("999205", { tags: ["E0041"], citationCount: 2 }),
      home("999206", { tags: ["K0918"], citationCount: 1 }),
      home("999207", { tags: ["E0015"], citationCount: 1 }),
      home("999208", { tags: ["K0918"], citationCount: 2 }),
      home("999209", { tags: ["K0918"], citationCount: 1, residents: 90 }),
    ];
    const order = rankHomes(homes, (h) => cites[h.ccn]).map((h) => h.ccn);
    expect(order).toEqual(["999207", "999206", "999205", "999204", "999203", "999208", "999209", "999202", "999201"]);
  });
});
