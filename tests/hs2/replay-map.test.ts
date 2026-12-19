import { describe, expect, it } from "vitest";
import { mapMarkup } from "@/components/storm/ReplayMap";
import type { ReplayMapData } from "@/components/storm/map";

const classes = { land: "land_a1", counties: "counties_b2", dots: "dots_c3" };
const sample: ReplayMapData = {
  viewBox: "0 0 100 100",
  dot: 1.5,
  land: "M0,0l10,0l0,10z",
  counties: [
    { fips: "48201", d: "M1,1l2,0l0,2z" },
    { fips: "48113", d: "M5,5l-2,0l0,2z" },
  ],
  dots: [{ fips: "48201", d: "M2,2h0" }],
};

describe("mapMarkup (one string instead of one node per county)", () => {
  it("keeps every county and dot with the data-c / data-d codes the snapshot style targets", () => {
    const html = mapMarkup(sample, classes);
    expect(html).toContain('<path d="M0,0l10,0l0,10z" class="land_a1"/>');
    expect(html).toContain('<g class="counties_b2"><path d="M1,1l2,0l0,2z" data-c="48201"/><path d="M5,5l-2,0l0,2z" data-c="48113"/></g>');
    expect(html).toContain('<g class="dots_c3" stroke-width="3" stroke-linecap="round"><path d="M2,2h0" data-d="48201"/></g>');
  });

  it("refuses anything that is not a county code or path numbers", () => {
    const badFips = { ...sample, counties: [{ fips: '1"><script>', d: "M1,1z" }] };
    const badPath = { ...sample, dots: [{ fips: "48201", d: 'M1,1"/><img src=x>' }] };
    expect(() => mapMarkup(badFips, classes)).toThrow(/county code/);
    expect(() => mapMarkup(badPath, classes)).toThrow(/path/);
    expect(() => mapMarkup(sample, { ...classes, land: 'x" onload="y' })).toThrow(/class name/);
  });
});

describe("mapMarkup on the real replay maps", () => {
  it.each(["uri-2021", "elliott-2022"] as const)("%s passes the checks and keeps every county", async (id) => {
    const { loadStormFile, STORM_VIEW } = await import("@/components/storm/replay");
    const { loadHomes } = await import("@/components/storm/data");
    const { buildReplayMap } = await import("@/components/storm/map");
    const storm = await loadStormFile(id);
    if (!storm) return; // replay file not on this machine
    const { homes } = await loadHomes();
    const view = { map: buildReplayMap({ state: STORM_VIEW[id].state, stormFips: storm.counties.map((c) => c.fips), homes }) };
    expect(view.map.counties.length).toBeGreaterThan(0);
    const html = mapMarkup(view.map, classes);
    expect(html.match(/data-c="/g)?.length ?? 0).toBe(view.map.counties.length);
    expect(html.match(/data-d="/g)?.length ?? 0).toBe(view.map.dots.length);
  }, 60_000);
});
