/* eslint-disable @typescript-eslint/no-require-imports -- a preload script must be CommonJS */
// Preloaded with NODE_OPTIONS="--require ..." for security tests and local break-in tests.
// Answers every server-side call to api.weather.gov with made-up alerts and forecasts, so nothing local
// ever reaches the real weather service. County codes come from the committed homes file. Nothing else changes.
const fs = require("node:fs");
const path = require("node:path");

const original = globalThis.fetch;
const NWS = /^https?:\/\/api\.weather\.gov(\/|$)/i;
const ALERT_COUNTIES = 300;
const EVENTS = ["Winter Storm Warning", "Extreme Cold Warning", "Winter Weather Advisory"];
const HOUR = 3_600_000;

function urlOf(input) {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.href;
  return input && typeof input.url === "string" ? input.url : "";
}

function alertPayload() {
  const homes = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../public-data/homes.json"), "utf8"));
  const fips = [...new Set(homes.map((h) => h.countyFips))].sort().filter((_, i) => i % 10 === 0).slice(0, ALERT_COUNTIES);
  const now = Date.now();
  return {
    type: "FeatureCollection",
    updated: new Date(now).toISOString(),
    features: fips.map((code, i) => ({
      geometry: null,
      properties: {
        event: EVENTS[i % EVENTS.length],
        messageType: "Alert",
        expires: new Date(now + 24 * HOUR).toISOString(),
        geocode: { SAME: [`0${code}`], UGC: [] },
      },
    })),
  };
}

function periodPayload(hours, count) {
  const start = Date.now() - HOUR;
  return {
    properties: {
      updateTime: new Date(start).toISOString(),
      periods: Array.from({ length: count }, (_, i) => ({
        number: i + 1,
        name: "Tonight",
        isDaytime: false,
        startTime: new Date(start + i * hours * HOUR).toISOString(),
        endTime: new Date(start + (i + 1) * hours * HOUR).toISOString(),
        temperature: 8,
        temperatureUnit: "F",
        shortForecast: "Made-up snow",
        detailedForecast: "Made-up snow. Wind chill values as low as -4.",
      })),
    },
  };
}

function answer(url) {
  const { pathname } = new URL(url);
  if (pathname === "/alerts/active") return alertPayload();
  if (pathname.startsWith("/points/")) {
    const grid = "https://api.weather.gov/gridpoints/TST/1,1/forecast";
    return { properties: { gridId: "TST", gridX: 1, gridY: 1, forecast: grid, forecastHourly: `${grid}/hourly`, timeZone: "America/Chicago" } };
  }
  return pathname.endsWith("/hourly") ? periodPayload(1, 24) : periodPayload(12, 4);
}

globalThis.fetch = async function standInFetch(input, init) {
  const url = urlOf(input);
  if (!NWS.test(url)) return original.call(this, input, init);
  return Response.json(answer(url));
};
