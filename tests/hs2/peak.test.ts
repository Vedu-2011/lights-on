import { describe, expect, it } from "vitest";
import { peakIndex } from "@/components/storm/peak";

const f = (citedHomes: number, counties: number, tx?: [number, number]) => ({
  counties,
  citedHomes,
  homes: counties * 2,
  texasWarn: tx ? { citedHomes: tx[0], counties: tx[1], homes: tx[1] * 2 } : undefined,
});

describe("peakIndex", () => {
  it("returns 0 for no frames", () => {
    expect(peakIndex([], false)).toBe(0);
  });
  it("picks the snapshot with the most cited homes, then most counties", () => {
    expect(peakIndex([f(0, 0), f(3, 10), f(5, 2), f(5, 9), f(1, 50)], false)).toBe(3);
  });
  it("keeps the earliest snapshot on a full tie", () => {
    expect(peakIndex([f(0, 0), f(4, 4), f(4, 4)], false)).toBe(1);
  });
  it("uses Texas warning counts when Texas focus is on", () => {
    expect(peakIndex([f(0, 0, [0, 0]), f(90, 500, [2, 10]), f(40, 300, [7, 120])], true)).toBe(2);
  });
});
