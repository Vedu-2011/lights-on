import { afterEach, describe, expect, it } from "vitest";
import { resolveAlerts } from "@/lib/data/alerts";
import { makeDataDir, readSample } from "./helpers";

const homes = readSample("homes.json");
const snapshot = { asOf: "2026-12-17T20:48:53.000Z", source: "snapshot", counties: [
  { fips: "99001", events: ["Winter Storm Warning"], headline: "Winter Storm Warning", expires: "2026-12-18T01:45:00.000Z" },
] };

afterEach(() => { delete process.env.LIGHTS_ON_DATA_DIR; });

describe("resolveAlerts", () => {
  it("sample mode uses the made-up sample and never calls live", async () => {
    makeDataDir({ "sample/alerts.json": readSample("alerts.json"), "alerts-snapshot.json": snapshot });
    let calls = 0;
    const out = await resolveAlerts(async () => { calls++; return snapshot; });
    expect(out.source).toBe("sample");
    expect(calls).toBe(0);
  });

  it("real mode prefers live NWS", async () => {
    makeDataDir({ "homes.json": homes, "alerts-snapshot.json": snapshot });
    const live = { ...snapshot, asOf: "2026-12-17T22:00:00.000Z", source: "live" };
    const out = await resolveAlerts(async () => live);
    expect(out.source).toBe("live");
    expect(out.asOf).toBe(live.asOf);
  });

  it("falls back to the saved copy when live throws or is malformed", async () => {
    makeDataDir({ "homes.json": homes, "alerts-snapshot.json": snapshot });
    expect((await resolveAlerts(async () => { throw new Error("down"); })).source).toBe("snapshot");
    expect((await resolveAlerts(async () => ({ nope: true }))).source).toBe("snapshot");
  });

  it("a broken snapshot gives 'none', never sample alerts, and does not block live", async () => {
    makeDataDir({ "homes.json": homes, "alerts-snapshot.json": "{\"olderSchema\":true}", "sample/alerts.json": readSample("alerts.json") });
    expect((await resolveAlerts(null)).source).toBe("none");
    expect((await resolveAlerts(async () => snapshot)).source).toBe("live");
  });
});
