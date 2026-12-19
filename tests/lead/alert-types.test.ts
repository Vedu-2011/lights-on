import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { makeDataDir, readSample } from "../data/helpers";

// Round 10 (JUDGES-PROF round 2): tonight's count is split by alert type (warning / watch / advisory), with an
// "active as of" time, so the headline never mixes them silently. Made-up homes and made-up counties only.
vi.mock("next/server", () => ({ connection: async () => undefined }));
const testAlerts = vi.hoisted(() => ({ value: null as null | { counties: unknown[] } }));
vi.mock("@/app/api/v1/_lib/alerts", () => ({
  loadAlertsWithAreas: async () => {
    const base = await (await import("@/lib/data")).resolveAlerts(null);
    return { ...base, counties: testAlerts.value?.counties ?? base.counties, areas: {} };
  },
}));

import { GET as tonightRoute } from "@/app/api/v1/tonight/route";
import Home from "@/app/page";
import { countyLevel, joinAlerts } from "@/lib/data";
import type { CountyAlert } from "@/lib/schema";
import { levelsInUse } from "@/components/ui/AlertTypes";
import { localStamp } from "@/components/ui/LocalStamp";

const alert = (fips: string, events: string[]): CountyAlert =>
  ({ fips, events, headline: events[0], expires: "2026-12-07T00:00:00.000Z" }) as CountyAlert;

// 99001 has the E0041 home 999001; 99002 has the E0015 home 999003 (sample data).
const WATCH_AND_ADVISORY = [alert("99001", ["Winter Weather Advisory", "Winter Storm Watch"]), alert("99002", ["Winter Weather Advisory"])];

beforeEach(() => {
  makeDataDir({
    "sample/homes.json": readSample("homes.json"),
    "sample/citations-ZZ.json": readSample("citations-ZZ.json"),
    "sample/meta.json": readSample("meta.json"),
    "sample/alerts.json": readSample("alerts.json"),
  });
});
afterEach(() => {
  testAlerts.value = null;
  delete process.env.LIGHTS_ON_DATA_DIR;
});

describe("alert types", () => {
  it("a county counts once, under its strongest alert", () => {
    expect(countyLevel(alert("1", ["Winter Weather Advisory", "Blizzard Warning"]))).toBe("warning");
    expect(countyLevel(alert("1", ["Winter Weather Advisory", "Winter Storm Watch"]))).toBe("watch");
    expect(countyLevel(alert("1", ["Cold Weather Advisory"]))).toBe("advisory");
  });

  it("joinAlerts splits counties, homes and cited homes by type, and the parts add up to the total", () => {
    const t = joinAlerts(WATCH_AND_ADVISORY);
    expect(t.byLevel.warning).toEqual({ counties: 0, homes: 0, lampCited: 0, inside: { homes: 0, lampCited: 0, anyCited: 0 } });
    expect(t.byLevel.watch).toMatchObject({ counties: 1, homes: 2, lampCited: 1 });
    expect(t.byLevel.advisory).toMatchObject({ counties: 1, homes: 2, lampCited: 1 });
    const sum = (k: "counties" | "homes" | "lampCited") => t.byLevel.warning[k] + t.byLevel.watch[k] + t.byLevel.advisory[k];
    expect({ counties: sum("counties"), homes: sum("homes"), lampCited: sum("lampCited") }).toEqual({
      counties: t.totals.counties,
      homes: t.totals.homes,
      lampCited: t.totals.lampCited,
    });
    expect(levelsInUse(t.byLevel)).toBe("watches or advisories");
  });

  it("/api/v1/tonight has the same split, and the home page shows it with the time and says which types", async () => {
    testAlerts.value = { counties: WATCH_AND_ADVISORY };
    const api = await (await tonightRoute()).json();
    expect(api.totals.byLevel.warning).toMatchObject({ counties: 0, cited: 0 });
    expect(api.totals.byLevel.watch).toMatchObject({ counties: 1, homes: 2, cited: 1, inside: { homes: 2, cited: 1 } });
    expect(api.counties.map((c: { level: string }) => c.level).sort()).toEqual(["advisory", "watch"]);
    const html = renderToStaticMarkup(await Home());
    expect(html).toContain("are under winter weather watches or advisories.");
    expect(html).toMatch(/ctive as of <time dateTime="2026-12-06T21:02:47.000Z">Sun Dec 6, 1:02 PM PT<\/time>/);
    expect(html).toMatch(/data-level="warning" data-counties="0"/);
    // No "Start with <county>" button: the jump button goes to the map + full list.
    expect(html).not.toContain("Start with");
    expect(html).toContain('href="#tonight-map"');
  });

  it("the stamp switches to the reader's own time zone", () => {
    expect(localStamp("2026-12-06T21:02:47.000Z", "America/New_York")).toBe("Sun Dec 6, 4:02 PM EST");
    expect(localStamp("not a date")).toBeNull();
  });
});
