import { describe, expect, it } from "vitest";
import type { MapData } from "@/lib/ui/map";
import { renderMapSvg } from "@/lib/ui/map-svg";

const base: MapData = {
  viewBox: "0.0 0.0 975.0 610.0",
  dot: 1,
  land: "M0 0L1 1Z",
  alert: "M2 2L3 3Z",
  selected: "",
  dim: "",
  bright: "M5.0 5.0h0",
  lamp: "M6.0 6.0h0",
  labels: [{ x: 10, y: 20, text: `St. Mary's <"A&B">` }],
  counts: { dim: 0, bright: 1, lamp: 1 },
};

describe("renderMapSvg", () => {
  it("makes a standalone SVG with the map box and escaped labels", () => {
    const svg = renderMapSvg(base);
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0.0 0.0 975.0 610.0"')).toBe(true);
    expect(svg).toContain("St. Mary's &lt;&quot;A&amp;B&quot;&gt;");
    expect(svg).not.toContain('fill="#3F6283"');
  });

  it("draws the selected county lighter when there is one", () => {
    expect(renderMapSvg({ ...base, selected: "M9 9Z" })).toContain('<path d="M9 9Z" fill="#3F6283"/>');
  });
});
