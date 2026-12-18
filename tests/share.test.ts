import { describe, expect, it } from "vitest";
import { countyShare, homeShare, noAlertKicker, stormShare, tonightShare } from "@/lib/ui/share";

describe("share card words", () => {
  it("tonight: counts in one sentence with the data dates", () => {
    const t = tonightShare({ counties: 12, homes: 340, lampCited: 9, inside: { homes: 104, lampCited: 1 } }, "live", "Thu Dec 17, 6:00 PM PT", "Dec 1, 2026");
    expect(t.sentence).toBe("12 counties are under winter alerts. 104 nursing homes are inside the warned areas. 1 was cited by federal inspectors for emergency power or emergency supplies.");
    expect(t.foot).toBe("NWS alerts as of Thu Dec 17, 6:00 PM PT · CMS inspection data released Dec 1, 2026");
  });

  it("tonight: no alerts says so", () => {
    expect(tonightShare({ counties: 0, homes: 0, lampCited: 0, inside: { homes: 0, lampCited: 0 } }, "live", null, null).sentence).toMatch(/^No winter weather alerts/);
  });

  it("tonight: a dead feed is never shown as an all clear", () => {
    const t = tonightShare({ counties: 0, homes: 0, lampCited: 0, inside: { homes: 0, lampCited: 0 } }, "none", null, null);
    expect(t.sentence).toMatch(/^The National Weather Service alert feed is not answering/);
    expect(t.sentence).not.toMatch(/No winter weather alerts/);
  });

  it("tonight: a saved copy says so, in the past tense", () => {
    const t = tonightShare({ counties: 2, homes: 7, lampCited: 3, inside: { homes: 5, lampCited: 1 } }, "snapshot", "Thu Dec 17, 6:00 PM PT", null);
    expect(t.sentence).toBe("In the last saved NWS copy, 2 counties were under winter alerts. 5 nursing homes were inside the warned areas. 1 was cited by federal inspectors for emergency power or emergency supplies.");
    expect(t.foot).toContain("(saved copy)");
    expect(tonightShare({ counties: 0, homes: 0, lampCited: 0, inside: { homes: 0, lampCited: 0 } }, "snapshot", null, null).sentence).toMatch(/^The last saved NWS copy showed no/);
  });

  it("county: uses the alert as the kicker, or says there is none", () => {
    const c = { countyFull: "Maple County", stateName: "Oregon", homes: 9, lampCited: 2 };
    expect(countyShare(c, "Winter Storm Warning", "live", null).kicker).toBe("Winter Storm Warning");
    expect(countyShare(c, null, "live", null).kicker).toBe("No winter alert here right now");
    expect(countyShare(c, null, "none", null).kicker).toBe(noAlertKicker("none"));
    expect(noAlertKicker("none")).toMatch(/not answering/);
    expect(noAlertKicker("snapshot")).toMatch(/last saved NWS copy/);
    expect(countyShare(c, null, "live", null).sentence).toBe("Maple County, Oregon: 9 nursing homes. 2 were cited by federal inspectors for emergency power or emergency supplies.");
    expect(countyShare({ ...c, homes: 0 }, null, "live", null).sentence).toMatch(/lists no Medicare or Medicaid nursing homes/);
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
