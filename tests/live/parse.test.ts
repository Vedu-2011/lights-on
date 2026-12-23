import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { amberWords, CountyAlertView, methodWords, receiptWords, StripView } from "@/components/live/words";
import { readCounty, readTonight, type TonightAlerts } from "@/lib/live/parse";
import { pickStamp, type Live } from "@/lib/live/store";

const NOW = Date.parse("2026-12-23T12:00:00Z");
const asOf = "2026-12-23T11:55:00Z";
const county = (fips: string, expires: string) => ({ fips, headline: "Winter Storm Warning", events: ["Winter Storm Warning"], expires });

describe("readTonight", () => {
  it("drops alerts that have ended, like the server does", () => {
    const body = { source: "live", asOf, counties: [county("99001", "2026-12-23T11:00:00Z"), county("99002", "2026-12-24T00:00:00Z")], extra: 1 };
    expect(readTonight(body, NOW)?.counties.map((c) => c.fips)).toEqual(["99002"]);
    expect(readTonight({ ...body, source: "sample" }, NOW)?.counties).toHaveLength(2);
  });
  it.each([null, "x", {}, { source: "live" }, { source: "guess", asOf, counties: [] }])("refuses %j", (body) => {
    expect(readTonight(body, NOW)).toBeNull();
  });
});

describe("readCounty", () => {
  it("an alert that has ended counts as no alert and marks no row", () => {
    const body = (expires: string) => ({
      data: { alerts: { source: "live", asOf } },
      alert: { headline: "Winter Storm Warning", events: ["Winter Storm Warning"], expires },
      totals: { homes: 1, inside: { homes: 0, cited: 0 } },
      homes: [{ ccn: "990001", inside: "county-only", insideBy: null }],
    });
    expect(readCounty(body("2026-12-24T00:00:00Z"), NOW)?.outside).toEqual(["990001"]);
    expect(readCounty(body("2026-12-23T11:59:00Z"), NOW)).toMatchObject({ alert: null, outside: [] });
  });
  it.each([null, {}, { data: {}, totals: {}, homes: [] }, { error: { code: "not_found" } }])("refuses %j", (body) => {
    expect(readCounty(body)).toBeNull();
  });
});

const ok = (value: TonightAlerts): Live<TonightAlerts> => ({ state: "ok", value });
const text = (el: React.ReactElement) => renderToStaticMarkup(el).replace(/<!-- -->/g, "").replace(/<[^>]+>/g, "");
const strip = (live: Live<TonightAlerts>) => text(createElement(StripView, { live: pickStamp(null, live) }));

describe("wording", () => {
  const live = ok({ source: "live", asOf, counties: [county("99002", "2026-12-24T00:00:00Z")] });
  const saved = ok({ source: "snapshot", asOf, counties: [] });
  it("header strip", () => {
    expect(strip(live)).toBe("NWS alerts as of Wed Dec 23, 3:55 AM PT");
    expect(strip(saved)).toBe("NWS alerts as of Wed Dec 23, 3:55 AM PT (saved copy)");
    expect(strip({ state: "down" })).toBe("NWS alerts: not available right now");
    expect(strip({ state: "loading" })).toContain("Checking tonight");
  });
  it("footer and method", () => {
    expect(receiptWords(pickStamp(null, live))).toBe("checked Wed Dec 23, 3:55 AM PT · 1 county");
    expect(receiptWords(pickStamp(null, saved))).toBe("saved copy from Wed Dec 23, 3:55 AM PT · 0 counties");
    expect(methodWords(live)).toBe("As of Wed Dec 23, 3:55 AM PT, it listed 1 county under a winter alert.");
  });
  it("a failed request never reads as 'no alert'", () => {
    const line = text(createElement(CountyAlertView, { live: { state: "down" } }));
    expect(line).toContain("so I can&#x27;t say if there is an alert here");
    expect(line).not.toContain("No winter alert");
    const old = text(createElement(CountyAlertView, { live: { state: "ok", value: { source: "snapshot", asOf, alert: null } } }));
    expect(old).toContain("last saved NWS copy (Wed Dec 23, 3:55 AM PT)");
  });
  it("amber dots", () => {
    expect(amberWords(0)).toMatch(/^No amber dots/);
    expect(amberWords(1)).toMatch(/^One amber dot is a home/);
    expect(amberWords(12)).toMatch(/^12 amber dots are homes/);
  });
});
