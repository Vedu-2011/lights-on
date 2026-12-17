import { beforeEach, describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { handleForecast } from "../../lib/forecast/handler";
import { buildIndex } from "../../lib/forecast/homes";
import { clearForecastCaches } from "../../lib/forecast/service";
import { ForecastResponseSchema, type CountyForecastResponse, type HomeForecastResponse, type Tonight } from "../../lib/forecast/schema";
import { coldestText, countyLine, degrees, homeLine, issuedTime } from "../../lib/forecast/format";
import { ForecastLineView } from "../../components/forecast/ForecastLineView";
import { toViewState } from "../../components/forecast/TonightForecast";
import sampleHomes from "../../public-data/sample/homes.json";
import { fakeNws, madeUpHome } from "./helpers";

beforeEach(() => clearForecastCaches());

const index = buildIndex([
  madeUpHome(1, 44.97, -93.26),
  madeUpHome(2, 44.98, -93.25),
  madeUpHome(3, 30, -140, "99002"),
]);
const get = (q: string, fetcher = fakeNws().fetcher) =>
  handleForecast(new URL(`http://localhost/api/forecast?${q}`), index, { fetcher, now: () => new Date("2026-12-17T21:00:00Z") });

describe("/api/forecast", () => {
  it("answers a county with Zod-valid JSON and a CDN cache header", async () => {
    const res = await get("fips=99001");
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toContain("s-maxage=900");
    const body = ForecastResponseSchema.parse(await res.json());
    expect(body).toMatchObject({ kind: "county", fips: "99001", status: "ok", homesTotal: 2 });
  });

  it("answers a home (lowercase id is fine)", async () => {
    const body = ForecastResponseSchema.parse(await (await get("ccn=990001")).json());
    expect(body).toMatchObject({ kind: "home", ccn: "990001", status: "ok", precision: "home" });
  });

  it("returns 200 + unavailable (short cache) when NWS has nothing", async () => {
    const res = await get("ccn=990003");
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("public, s-maxage=60");
    expect((await res.json()).status).toBe("unavailable");
  });

  it.each([
    ["", 400],
    ["fips=99001&ccn=990001", 400],
    ["fips=9901", 400],
    ["fips=abcde", 400],
    ["ccn=99-001", 400],
    ["fips=12345", 404],
    ["ccn=ZZZZZZ", 404],
  ])("rejects %s with %i and a plain message", async (q, status) => {
    const res = await get(q);
    expect(res.status).toBe(status);
    expect(typeof (await res.json()).error).toBe("string");
  });

  it("reads the made-up sample homes file", () => {
    const sample = buildIndex(sampleHomes);
    expect(sample.byCcn.size).toBe(sampleHomes.length);
  });
});

const tonight = (over: Partial<Tonight> = {}): Tonight => ({
  grid: "MPX/108,72",
  periodName: "Tonight",
  startTime: "2026-12-17T18:00:00-06:00",
  endTime: "2026-12-18T06:00:00-06:00",
  low: 9,
  windChill: -4,
  shortForecast: "Snow",
  detailedForecast: "Snow. Low around 9. Wind chill values as low as -4.",
  coldestHour: { temp: 9, time: "2026-12-18T05:00:00-06:00" },
  issued: "2026-12-17T20:15:00Z",
  timeZone: "America/Chicago",
  ...over,
});
const home = (over: Partial<HomeForecastResponse> = {}): HomeForecastResponse => ({
  kind: "home",
  ccn: "990001",
  status: "ok",
  precision: "home",
  forecast: tonight(),
  fetchedAt: "2026-12-17T21:00:00Z",
  ...over,
});

describe("forecast words", () => {
  it("writes the home line like the job asks", () => {
    expect(homeLine(home())).toEqual({
      main: "Tonight: low 9°F, wind chill \u22124°F",
      source: "NWS forecast issued 2:15 PM CST",
      note: null,
    });
  });

  it("says when the forecast is for the county, not the building", () => {
    expect(homeLine(home({ precision: "county" }))?.note).toBe("Forecast for the county, not the exact building.");
  });

  it("leaves out wind chill when NWS does not name one", () => {
    expect(homeLine(home({ forecast: tonight({ windChill: null }) }))?.main).toBe("Tonight: low 9°F");
  });

  it("shows nothing for an unavailable answer", () => {
    expect(homeLine(home({ status: "unavailable", forecast: null }))).toBeNull();
  });

  it("writes a county range and counts missing homes", () => {
    const county: CountyForecastResponse = {
      kind: "county",
      fips: "99001",
      status: "partial",
      areas: [],
      summary: { lowMin: -3, lowMax: 6, windChillMin: -21, issued: "2026-12-17T20:15:00Z", timeZone: "America/Chicago" },
      homesTotal: 12,
      homesCovered: 9,
      fetchedAt: "2026-12-17T21:00:00Z",
    };
    expect(countyLine(county)).toEqual({
      main: "Tonight near these homes: lows \u22123°F to 6°F, wind chill as low as \u221221°F",
      source: "NWS forecast issued 2:15 PM CST",
      note: "No forecast came back for 3 of 12 homes.",
    });
  });

  it("formats degrees and time", () => {
    expect(degrees(0)).toBe("0°F");
    expect(degrees(-0.4)).toBe("0°F");
    expect(degrees(-12)).toBe("\u221212°F");
    expect(issuedTime("2026-12-17T20:15:00Z", "America/Denver")).toBe("1:15 PM MST");
    expect(issuedTime("2026-12-17T20:15:00Z", "Not/AZone")).toBe("8:15 PM UTC");
  });

  it("names the coldest hour only when hourly agrees with the low", () => {
    expect(coldestText(tonight())).toBe("Coldest around 5 AM.");
    expect(coldestText(tonight({ coldestHour: { temp: 17, time: "2026-12-18T05:00:00-06:00" } }))).toBeNull();
  });
});

describe("ForecastLineView", () => {
  const html = (state: Parameters<typeof ForecastLineView>[0]["state"]) =>
    renderToStaticMarkup(createElement(ForecastLineView, { state }));

  it("renders the line, the source and the note", () => {
    const out = html(toViewState(home({ precision: "county" }), true));
    expect(out).toContain("Tonight: low 9°F, wind chill \u22124°F");
    expect(out).toContain("NWS forecast issued 2:15 PM CST");
    expect(out).toContain("Coldest around 5 AM.");
    expect(out).toContain("Forecast for the county, not the exact building.");
    expect(out).not.toMatch(/border/);
  });

  it("renders loading and unavailable text", () => {
    expect(html({ kind: "loading" })).toContain("Checking tonight");
    expect(html(toViewState(home({ status: "unavailable", forecast: null })))).toContain(
      "Tonight&#x27;s forecast is unavailable right now.",
    );
  });
});
