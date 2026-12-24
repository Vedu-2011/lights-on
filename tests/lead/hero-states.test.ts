import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Hero } from "@/components/home/Hero";
import type { LoadedAlerts, Tonight } from "@/lib/data";

// The first screen in every state: live, saved copy, one home, no cited home, no alerts, feed down.
// The counties are real county codes with made-up counts; no nursing home is named.
const night = (cited: number, counties = 2): Tonight =>
  ({
    totals: { counties, homes: 40, lampCited: cited, inside: { homes: 30, lampCited: cited, anyCited: cited } },
    counties: counties ? [{ fips: "53033", county: "King", stateCode: "WA", homes: 40, lampCited: cited, inside: { homes: 30, lampCited: cited, anyCited: cited } }] : [],
  }) as unknown as Tonight;
const alerts = (source: "live" | "snapshot" | "none") =>
  ({ source, asOf: source === "none" ? null : "2026-12-06T21:02:47.000Z", counties: [] }) as unknown as LoadedAlerts;
const html = (a: LoadedAlerts, t: Tonight) => renderToStaticMarkup(createElement(Hero, { alerts: a, tonight: t, release: "2026-12-02" }));
const words = (h: string) => h.replace(/<[^>]+>/g, "").replace(/\s+/g, " ");
const button = (h: string) => /class="btn" href="([^"]+)"/.exec(h)?.[1];

describe("the first screen", () => {
  it("live: counts homes inside tonight's alerts and opens the top county's call list", () => {
    const h = html(alerts("live"), night(12));
    expect(words(h)).toContain("12 nursing homes inside tonight’s winter alerts were cited for emergency power or supplies.");
    expect(button(h)).toBe("/county/53033#list");
    expect(words(h)).toContain("in King County, WA");
  });

  it("saved copy: never says tonight", () => {
    const h = words(html(alerts("snapshot"), night(12)));
    expect(h).toContain("12 nursing homes inside the last saved winter alerts were cited");
    expect(h).not.toMatch(/tonight/i);
  });

  it("one home reads as one home", () => {
    expect(words(html(alerts("live"), night(1)))).toContain("1 nursing home inside tonight’s winter alerts was cited");
  });

  it("no cited home inside: the button opens a real past storm instead of an empty list", () => {
    expect(button(html(alerts("live"), night(0)))).toBe("/storm/uri-2021");
  });

  it("no alerts, or the feed is down: says so, and still has one button that works", () => {
    const quiet = html(alerts("live"), night(0, 0));
    expect(words(quiet)).toContain("No winter weather alerts are active right now.");
    const down = html(alerts("none"), night(0, 0));
    expect(words(down)).toContain("alert feed is not answering right now");
    for (const h of [quiet, down]) expect(button(h)).toBe("/storm/uri-2021");
  });
});
