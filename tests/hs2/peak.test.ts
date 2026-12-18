import { describe, expect, it } from "vitest";
import { frameFromParam, frameHref, peakIndex } from "@/components/storm/peak";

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

describe("share this frame (?t=)", () => {
  it("reads the 1-based snapshot number and gives the 0-based index", () => {
    expect(frameFromParam("1", 40)).toBe(0);
    expect(frameFromParam("13", 40)).toBe(12);
    expect(frameFromParam(" 40 ", 40)).toBe(39);
  });

  it.each([null, undefined, "", "0", "41", "-1", "1.5", "abc", "12abc", "1e1", "0001"])("ignores %s", (raw) => {
    expect(frameFromParam(raw, 40)).toBeNull();
  });

  it("builds the link with the number people see", () => {
    expect(frameHref("/storm/uri-2021", 12)).toBe("/storm/uri-2021?t=13");
    expect(frameFromParam(frameHref("/storm/uri-2021", 12).split("=")[1], 40)).toBe(12);
  });
});
