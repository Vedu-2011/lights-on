import { describe, expect, it } from "vitest";
import { buildMap, describeOffMap, hasShape } from "@/lib/ui/map";

describe("whole-US map + off-map wording", () => {
  it("names Connecticut planning regions in words, since the map has no shapes for them", () => {
    expect(hasShape("09110")).toBe(false);
    expect(hasShape("26001")).toBe(true);
    expect(describeOffMap(["09110"])).toBe("the Capitol planning region in Connecticut");
    expect(describeOffMap(["02013", "02016", "09170", "09110"])).toBe(
      "2 Alaska counties and the Capitol and South Central Connecticut planning regions in Connecticut",
    );
  });

  it("draws the whole atlas box with no gray dots", () => {
    const us = buildMap({ alertFips: ["26001"], focus: [], wholeUs: true });
    expect(us?.viewBox).toBe("0.0 0.0 975.0 610.0");
    expect(us?.counts.dim).toBe(0);
    expect(us?.alert.length).toBeGreaterThan(0);
  });
});
