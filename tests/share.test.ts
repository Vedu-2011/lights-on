import { describe, expect, it } from "vitest";
import { countyShare, homeShare, stormShare, tonightShare } from "@/lib/ui/share";

describe("share card words", () => {
  it("tonight: counts in one sentence with the data dates", () => {
    const t = tonightShare({ counties: 12, homes: 340, lampCited: 1 }, "Thu Dec 17, 6:00 PM PT", "Dec 1, 2026");
    expect(t.sentence).toBe("12 counties under winter alerts. 340 nursing homes inside them. 1 was cited by federal inspectors for emergency power or heat.");
    expect(t.foot).toBe("NWS alerts as of Thu Dec 17, 6:00 PM PT · CMS inspection data released Dec 1, 2026");
  });

  it("tonight: no alerts says so", () => {
    expect(tonightShare({ counties: 0, homes: 0, lampCited: 0 }, null, null).sentence).toMatch(/^No winter weather alerts/);
  });

  it("county: uses the alert as the kicker, or says there is none", () => {
    const c = { countyFull: "Maple County", stateName: "Oregon", homes: 9, lampCited: 2 };
    expect(countyShare(c, "Winter Storm Warning", null).kicker).toBe("Winter Storm Warning");
    expect(countyShare(c, null, null).kicker).toBe("No winter alert here right now");
    expect(countyShare(c, null, null).sentence).toBe("Maple County, Oregon: 9 nursing homes. 2 were cited by federal inspectors for emergency power or heat.");
    expect(countyShare({ ...c, homes: 0 }, null, null).sentence).toMatch(/lists no Medicare or Medicaid nursing homes/);
  });

  it("home: count + the citation that ranks it, never scary words", () => {
    const h = homeShare({ name: "Pinecrest Care", place: "Elm, Maple County, OR", citations: 2, reason: "cited for generator testing, no correction date listed" }, "Dec 1, 2026");
    expect(h.sentence).toBe("Pinecrest Care: 2 power or heat citations in the last 3 years. Cited for generator testing, no correction date listed.");
    expect(h.sentence).not.toMatch(/unsafe|dangerous/i);
    expect(homeShare({ name: "Oak House", place: "x", citations: 0, reason: "" }, null).sentence).toMatch(/no citations/);
  });

  it("storm: peak counts, Texas wording for Uri", () => {
    const s = stormShare({ title: "Winter Storm Uri, Feb 2021", peakLabel: "Mon, Feb 15, 6:00 PM CST", counties: 254, homes: 1200, cited: 300, texas: true });
    expect(s.sentence).toContain("254 Texas counties under a warning");
    expect(s.sentence).toContain("1,200 nursing homes inside");
  });
});
