import { describe, expect, it } from "vitest";
import type { Citation } from "@/lib/schema";
import { anyPowerHeat, groupReason, isCited, tagLabel, TAGS } from "@/lib/data";
import { collapseSpaces, formatPhone, homeName, residentsText, telHref, wholeResidents } from "@/lib/data/format";

const cite = (tag: string, over: Partial<Citation> = {}): Citation => ({
  tag, date: "2025-03-01", description: "made-up rule text", scopeSeverity: "D", corrected: false,
  correctionDate: null, correctionStatus: "Deficient, Provider has plan of correction", cycle: 1, standard: true, complaint: false, ...over,
});

describe("cited rule", () => {
  it("counts only E0041 and E0015 as cited", () => {
    expect(isCited({ tags: ["E0041"] })).toBe(true);
    expect(isCited({ tags: ["E0015", "K0918"] })).toBe(true);
    expect(isCited({ tags: ["K0918", "K0911", "F0584"] })).toBe(false);
  });
  it("names the broader count separately", () => {
    expect(anyPowerHeat({ citationCount: 2 })).toBe(true);
    expect(anyPowerHeat({ citationCount: 0 })).toBe(false);
  });
});

describe("one label per tag", () => {
  it("has a single label for each tag", () => {
    expect(tagLabel("K0918")).toBe("Generator testing");
    expect(tagLabel("E0015")).toBe("Heat and power plan");
    expect(tagLabel("Z9999")).toBe("Power or heat rule");
    for (const t of Object.values(TAGS)) expect(t.label.length).toBeGreaterThan(3);
  });
});

describe("groupReason", () => {
  it("group 1 names the rule and never says still open", () => {
    const r = groupReason({ orderGroup: 1 }, [cite("E0041"), cite("K0918", { correctionDate: "2025-04-01" })]);
    expect(r).toBe("Cited for emergency power, no correction date listed");
    expect(r).not.toMatch(/still|open|unsafe|dangerous/i);
  });
  it("group 2 names the repeated rule", () => {
    const r = groupReason({ orderGroup: 2 }, [cite("K0918", { correctionDate: "2024-01-01" }), cite("K0918", { cycle: 2, correctionDate: "2025-01-01" })]);
    expect(r).toBe("Repeat citation for generator testing, in two or more inspections");
  });
  it("group 3 says actual harm or immediate jeopardy", () => {
    expect(groupReason({ orderGroup: 3 }, [cite("K0918", { scopeSeverity: "G", correctionDate: "2025-01-01" })])).toMatch(/actual harm \(severity G\)/);
    expect(groupReason({ orderGroup: 3 }, [cite("E0041", { scopeSeverity: "K", correctionDate: "2025-01-01" })])).toMatch(/immediate jeopardy/);
  });
  it("group 4 says CMS lists it as corrected", () => {
    expect(groupReason({ orderGroup: 4 }, [cite("E0015", { corrected: true, correctionDate: "2025-02-01" })])).toBe(
      "Cited for heat and power plan, CMS lists it as corrected",
    );
  });
  it("group 5 lists the other rules; no group = no citations", () => {
    expect(groupReason({ orderGroup: 5 }, [cite("K0918", { correctionDate: "2025-01-01" }), cite("K0911", { correctionDate: "2025-01-01" })])).toBe(
      "Citation for generator testing and electrical wiring only",
    );
    expect(groupReason({ orderGroup: 5 }, [cite("E0041", { correctionDate: "2025-01-01" })])).toBe("Cited for emergency power, not listed as corrected");
    expect(groupReason({ orderGroup: 4 }, [cite("E0041", { corrected: true, correctionDate: "2025-02-01" }), cite("E0015", { corrected: true, correctionDate: "2025-02-01" })])).toMatch(/lists them as corrected/);
    expect(groupReason({ orderGroup: null })).toBe("No power or heat citations in the last 3 years");
    expect(groupReason({ orderGroup: 1 })).toMatch(/no correction date listed/);
  });
});

describe("format helpers", () => {
  it("cleans CMS names", () => {
    expect(collapseSpaces("  BALLARD   CENTER ")).toBe("BALLARD CENTER");
    expect(homeName("MAPLE  HILL CENTER FOR REHAB LLC")).toBe("Maple Hill Center for Rehab LLC");
    expect(homeName("4831 35TH AVENUE SW 1ST FLOOR")).toBe("4831 35th Avenue SW 1st Floor");
    expect(homeName("(OLD) ST. MARY'S")).toBe("(Old) St. Mary's");
  });
  it("rounds residents", () => {
    expect(wholeResidents(108.3)).toBe(108);
    expect(wholeResidents(null)).toBeNull();
    expect(wholeResidents(0.4)).toBeNull();
    expect(residentsText(108.3)).toBe("about 108 residents");
  });
  it("formats phones and tel links", () => {
    expect(formatPhone("2065550100")).toBe("(206) 555-0100");
    expect(telHref("206-555-0100")).toBe("tel:+12065550100");
    expect(formatPhone("12345")).toBeNull();
    expect(telHref(null)).toBeNull();
  });
});

describe("phone in the schema", () => {
  it("cleans odd phones and nulls bad ones instead of failing", async () => {
    const { HomeSchema } = await import("@/lib/schema");
    const base = { ccn: "999001", state: "ZZ", name: "Made-up Home", address: "1 Road", city: "Town", zip: "00001", countyFips: "99001",
      latitude: null, longitude: null, beds: 10, residents: 9, tags: [], citationCount: 0, orderGroup: null };
    expect(HomeSchema.parse({ ...base, phone: "2065550100.0" }).phone).toBe("2065550100");
    expect(HomeSchema.parse({ ...base, phone: "(206) 555-0100" }).phone).toBe("2065550100");
    expect(HomeSchema.parse({ ...base, phone: "555" }).phone).toBeNull();
    expect(HomeSchema.parse(base).phone).toBeUndefined();
  });
});
