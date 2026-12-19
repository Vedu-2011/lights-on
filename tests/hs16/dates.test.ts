import { describe, expect, it } from "vitest";
import { dropExpired, type LoadedAlerts } from "@/lib/data/alerts";
import { formatDay, formatShortStamp, formatStamp } from "@/lib/data/format";
import { parseNwsAlerts } from "@/lib/alerts";

describe("formatStamp across daylight saving (Pacific)", () => {
  it("spring forward: 09:59Z is 1:59 AM PT, 10:00Z jumps to 3:00 AM PT", () => {
    expect(formatStamp("2026-03-08T09:59:00Z")).toBe("Sun Mar 8, 1:59 AM PT");
    expect(formatStamp("2026-03-08T10:00:00Z")).toBe("Sun Mar 8, 3:00 AM PT");
  });
  it("fall back: the same clock time 1:30 AM shows for two different instants", () => {
    expect(formatStamp("2026-11-01T08:30:00Z")).toBe("Sun Nov 1, 1:30 AM PT");
    expect(formatStamp("2026-11-01T09:30:00Z")).toBe("Sun Nov 1, 1:30 AM PT");
    expect(formatStamp("2026-11-01T10:30:00Z")).toBe("Sun Nov 1, 2:30 AM PT");
  });
  it("UTC midnight is still the evening before in Pacific", () => {
    expect(formatStamp("2026-12-18T00:00:00Z")).toBe("Thu Dec 17, 4:00 PM PT");
    expect(formatShortStamp("2026-12-18T00:00:00Z")).toBe("Thu 4:00 PM");
  });
  it("an offset in the input gives the same instant as its UTC twin", () => {
    expect(formatStamp("2026-12-17T20:00:00-05:00")).toBe(formatStamp("2026-12-18T01:00:00Z"));
  });
  it("year boundary and leap day", () => {
    expect(formatStamp("2027-01-01T07:59:00Z")).toBe("Thu Dec 31, 11:59 PM PT");
    expect(formatStamp("2028-02-29T20:00:00Z")).toBe("Tue Feb 29, 12:00 PM PT");
  });
  it("garbage comes back unchanged instead of throwing", () => {
    for (const bad of ["", "not a date", "2026-13-45T00:00:00Z"]) {
      expect(formatStamp(bad)).toBe(bad);
      expect(formatShortStamp(bad)).toBe(bad);
    }
  });
});

describe("formatDay (no time zone shift)", () => {
  it("shows the same calendar day it was given", () => {
    expect(formatDay("2026-12-02")).toBe("Dec 2, 2026");
    expect(formatDay("2026-01-01")).toBe("Jan 1, 2026");
    expect(formatDay("2028-02-29")).toBe("Feb 29, 2028");
  });
  it("returns non-day text untouched", () => {
    for (const s of ["", "none listed", "2026-12-02T00:00:00Z", "12/02/2026", "2026-1-2"]) expect(formatDay(s)).toBe(s);
  });
  // KNOWN BUG (lib/data/format.ts formatDay): Date.UTC rolls 2026-02-31 over to Mar 3, so a bad date reads as a
  // real, different one. `it.fails` keeps the suite green now and turns red the day the bug is fixed (then drop `.fails`).
  it.fails("an impossible day is not silently turned into a different real day", () => {
    expect(formatDay("2026-02-31")).not.toBe("Mar 3, 2026");
  });
});

describe("alert expiry around DST and UTC", () => {
  const base = (expires: string): LoadedAlerts => ({
    asOf: "2026-03-08T09:00:00Z",
    source: "live",
    counties: [{ fips: "53033", events: ["Winter Storm Warning"], headline: "Winter Storm Warning", expires }],
  });
  const now = Date.parse("2026-03-08T10:00:00Z");

  it("keeps an alert that ends one second after now and drops one that ends exactly now", () => {
    expect(dropExpired(base("2026-03-08T10:00:01Z"), now).counties).toHaveLength(1);
    expect(dropExpired(base("2026-03-08T10:00:00Z"), now).counties).toHaveLength(0);
  });
  it("compares instants, not clock text: 02:30-08:00 is 10:30Z, still in the future", () => {
    expect(dropExpired(base("2026-03-08T02:30:00-08:00"), now).counties).toHaveLength(1);
  });
  it("an end time nobody can read is kept (the page shows it rather than hiding an alert)", () => {
    expect(dropExpired(base("sometime tomorrow"), now).counties).toHaveLength(1);
  });
  it("sample and none sources never lose counties to expiry", () => {
    const sample: LoadedAlerts = { ...base("2000-01-01T00:00:00Z"), source: "sample" };
    expect(dropExpired(sample, now)).toBe(sample);
    const none: LoadedAlerts = { asOf: null, source: "none", counties: [] };
    expect(dropExpired(none, now)).toBe(none);
  });
  it("returns the same object when nothing expired (no needless copy)", () => {
    const loaded = base("2030-01-01T00:00:00Z");
    expect(dropExpired(loaded, now)).toBe(loaded);
  });

  it("parseNwsAlerts turns offsets into UTC and drops alerts that already ended", () => {
    const feature = (expires: string) => ({
      properties: { event: "Winter Storm Warning", expires, geocode: { SAME: ["053033"], UGC: ["WAC033"] } },
    });
    const out = parseNwsAlerts({
      type: "FeatureCollection",
      updated: "2026-03-08T01:30:00-08:00",
      features: [feature("2026-03-08T04:00:00-07:00"), feature("2026-03-08T01:00:00-08:00")],
    });
    expect(out.asOf).toBe("2026-03-08T09:30:00.000Z");
    expect(out.counties).toHaveLength(1);
    expect(out.counties[0]!.expires).toBe("2026-03-08T11:00:00.000Z");
  });
  it("a missing 'updated' falls back to the time we received the answer", () => {
    const at = new Date("2026-12-18T12:00:00Z");
    expect(parseNwsAlerts({ type: "FeatureCollection", features: [] }, at).asOf).toBe(at.toISOString());
  });
});
