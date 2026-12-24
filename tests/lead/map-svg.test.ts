import { describe, expect, it } from "vitest";
import type { MapData } from "@/lib/ui/map";
import { renderMapSvg, roomForLabels } from "@/lib/ui/map-svg";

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

describe("roomForLabels", () => {
  const box = "0.0 0.0 400.0 200.0";
  const at = (x: number, y: number, text: string) => ({ x, y, text });

  it("moves a name in from the edge so none of it is cut off", () => {
    const [left, right] = roomForLabels({ viewBox: box, labels: [at(2, 50, "Alder"), at(399, 150, "Birch")] }, 10);
    const half = (5 * 10 * 0.6 + 5) / 2;
    expect(left!.x).toBeCloseTo(half);
    expect(right!.x).toBeCloseTo(400 - half);
  });

  it("moves a name down from the top edge", () => {
    expect(roomForLabels({ viewBox: box, labels: [at(200, 3, "Alder")] }, 10)[0]!.y).toBe(16);
  });

  it("leaves out a name that would print over an earlier one, and keeps the rest in order", () => {
    const labels = [at(200, 100, "Alder"), at(210, 104, "Birch"), at(200, 140, "Cedar")];
    expect(roomForLabels({ viewBox: box, labels }, 10).map((l) => l.text)).toEqual(["Alder", "Cedar"]);
  });

  it("does not touch names that already fit", () => {
    const labels = [at(100, 50, "Alder"), at(300, 50, "Birch")];
    expect(roomForLabels({ viewBox: box, labels }, 10)).toEqual(labels);
  });
});
