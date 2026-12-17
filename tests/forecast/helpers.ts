import points from "./fixtures/points.json";
import pointsUnr from "./fixtures/points-unr.json";
import points404 from "./fixtures/points-404.json";
import forecast from "./fixtures/forecast.json";
import forecastUnr from "./fixtures/forecast-unr.json";
import hourly from "./fixtures/hourly.json";
import hourlyUnr from "./fixtures/hourly-unr.json";
import type { HomeLocation } from "../../lib/forecast/service";

/**
 * Recorded NWS replies (Dec 17, 2026, city centers — not homes):
 * MPX/108,72 (Minneapolis): tonight low 14, no wind chill · UNR/97,58 (Rapid City): low 25, wind chill 19.
 * Points with lon < -100 answer UNR, lat < 35 answer 404, the rest MPX.
 */
export function fakeNws(opts: { failForecast?: boolean; failHourly?: boolean } = {}) {
  const calls: string[] = [];
  const reply = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/geo+json" } });

  const fetcher = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    calls.push(url);
    const ua = new Headers(init?.headers).get("User-Agent");
    if (!ua?.startsWith("LightsOn")) return reply({ title: "no UA" }, 403);

    const m = /\/points\/(-?[\d.]+),(-?[\d.]+)$/.exec(url);
    if (m) {
      const [lat, lon] = [Number(m[1]), Number(m[2])];
      if (lat < 35) return reply(points404, 404);
      return reply(lon < -100 ? pointsUnr : points);
    }
    if (url.endsWith("/forecast/hourly")) {
      if (opts.failHourly) return reply({}, 500);
      return reply(url.includes("/UNR/") ? hourlyUnr : hourly);
    }
    if (url.endsWith("/forecast")) {
      if (opts.failForecast) return reply({}, 503);
      return reply(url.includes("/UNR/") ? forecastUnr : forecast);
    }
    return reply({}, 404);
  }) as typeof fetch;

  return { fetcher, calls, count: (part: string) => calls.filter((c) => c.includes(part)).length };
}

/** Made-up homes in made-up county 99001. */
export function madeUpHome(n: number, lat: number | null, lon: number | null, countyFips = "99001"): HomeLocation {
  return { ccn: `99${String(n).padStart(4, "0")}`, countyFips, latitude: lat, longitude: lon };
}
