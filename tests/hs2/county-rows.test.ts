import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Groups, groupsHtml, esc, type Row } from "@/app/county/[fips]/rows";
import type { Home } from "@/lib/schema";
import type { Rank, Tier } from "@/lib/data/rank";
import { citationsFor, countySummary, rankHome } from "@/lib/data";

// Made-up homes only (data rule). CCNs are fake.
const home = (ccn: string, name: string, extra: Partial<Home> = {}): Home => ({
  ccn,
  state: "TX",
  name,
  address: "1 Test Road",
  city: "SAMPLE CITY",
  zip: "77000",
  countyFips: "48201",
  latitude: 29.7,
  longitude: -95.3,
  beds: 100,
  residents: 80.4,
  tags: [],
  citationCount: 0,
  orderGroup: null,
  phone: "7135550100",
  ...extra,
});

const rank = (tier: Tier, reason: string, tag: string | null): Rank =>
  ({ tier, inHeadline: tag === "E0041", setBy: tag ? { tag } : null, cycles: 1, reason }) as Rank;

const rows: Row[] = [
  { home: home("990001", "MAPLE & OAK <CARE> \"CENTER\""), n: 11, r: rank(1, "Cited for generator, no correction date listed", "E0041"), outside: false },
  { home: home("990002", "O'BRIEN HOUSE"), n: 12, r: rank(1, "Cited for generator", "E0041"), outside: true },
  { home: home("990003", "BIRCH LODGE", { residents: null, phone: null }), n: 13, r: rank(3, "Cited for emergency plan", "E0004"), outside: false },
  { home: home("990004", "CEDAR HALL"), n: 14, r: rank(5, "No power or emergency-supply citation", null), outside: false },
];

const react = (after: Tier | null) => renderToStaticMarkup(createElement(Groups, { rows, after }));

describe("county list: hidden rows as one HTML string (PERF-R10 fix 1)", () => {
  it("is exactly the markup React makes for the same rows", () => {
    expect(groupsHtml(rows, null)).toBe(react(null));
    expect(groupsHtml(rows, 1)).toBe(react(1));
    expect(groupsHtml(rows, 3)).toBe(react(3));
  });

  it("drops the heading only when the first run continues the group shown before it", () => {
    expect(groupsHtml(rows, 1).startsWith("<div><ol")).toBe(true);
    expect(groupsHtml(rows, 2).startsWith('<div><h3 class="grp">Then · ')).toBe(true);
  });

  it("escapes names from the data so they can't add tags", () => {
    const html = groupsHtml(rows, null);
    expect(html).not.toContain("<CARE>");
    expect(html).toContain("&lt;Care&gt;");
    expect(html).toContain("O&#x27;Brien House");
    expect(esc(`<a href="x">&'`)).toBe("&lt;a href=&quot;x&quot;&gt;&amp;&#x27;");
  });

  it("keeps the call link, the outside note and the no-date flag", () => {
    const html = groupsHtml(rows, null);
    expect(html).toContain('<a class="tel" href="tel:+17135550100">Call ');
    expect(html).toContain(" · outside the alert area");
    expect(html).toContain('<span class="alert">no correction date listed</span>');
    expect(html).toContain('<ol class="homes" start="11">');
  });

  it("matches React on the real Harris County rows (real names, real reasons)", () => {
    const homes = countySummary("48201", null).homes;
    expect(homes.length).toBeGreaterThan(10);
    const real: Row[] = homes.map((h, i) => ({ home: h, n: i + 1, r: rankHome(h, citationsFor(h)), outside: i % 2 === 0 }));
    const rest = real.slice(10);
    const after = real[9].r.tier;
    expect(groupsHtml(rest, after)).toBe(renderToStaticMarkup(createElement(Groups, { rows: rest, after })));
  }, 60_000);
});
