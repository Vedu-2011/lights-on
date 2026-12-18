import { afterEach, describe, expect, it, vi } from "vitest";
import { forgetLastLive, resolveAlerts, resolveAlertsWithPayload } from "@/lib/data/alerts";
import { makeDataDir, readSample } from "./helpers";

const homes = readSample("homes.json");
const snapshot = { asOf: "2026-12-17T20:48:53.000Z", source: "snapshot", counties: [
  { fips: "99001", events: ["Winter Storm Warning"], headline: "Winter Storm Warning", expires: "2026-12-18T01:45:00.000Z" },
] };

afterEach(() => { delete process.env.LIGHTS_ON_DATA_DIR; forgetLastLive(); vi.restoreAllMocks(); });
const BEFORE_END = () => Date.parse("2026-12-17T21:00:00.000Z");
const AFTER_END = () => Date.parse("2026-12-18T02:00:00.000Z");
const quiet = () => vi.spyOn(console, "error").mockImplementation(() => {});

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

  it("retries NWS once before giving up", async () => {
    makeDataDir({ "homes.json": homes, "alerts-snapshot.json": snapshot });
    const errors = quiet();
    const live = { ...snapshot, asOf: "2026-12-17T22:00:00.000Z", source: "live" };
    let calls = 0;
    const out = await resolveAlerts(async () => { calls++; if (calls === 1) throw new Error("timeout"); return live; }, BEFORE_END);
    expect(calls).toBe(2);
    expect(out.source).toBe("live");
    expect(errors).toHaveBeenCalledTimes(1);
  });

  it("uses the last good live answer (not the older saved copy) when NWS fails later", async () => {
    makeDataDir({ "homes.json": homes, "alerts-snapshot.json": snapshot });
    quiet();
    const live = { ...snapshot, asOf: "2026-12-17T22:00:00.000Z", source: "live", areas: { "99001": { zones: ["XXZ001"] } } };
    await resolveAlerts(async () => live, BEFORE_END);
    const out = await resolveAlertsWithPayload(async () => { throw new Error("down"); }, BEFORE_END);
    expect(out.loaded.source).toBe("live");
    expect(out.loaded.asOf).toBe(live.asOf);
    expect(out.payload).toBe(live);
  });

  it("does not call a remembered live answer 'live' once it is over 20 minutes old (saved copy instead)", async () => {
    makeDataDir({ "homes.json": homes, "alerts-snapshot.json": snapshot });
    quiet();
    const live = { ...snapshot, asOf: "2026-12-17T22:00:00.000Z", source: "live" };
    await resolveAlerts(async () => live, BEFORE_END);
    const out = await resolveAlerts(async () => { throw new Error("down"); }, () => Date.parse("2026-12-17T22:30:00.000Z"));
    expect(out.source).toBe("snapshot");
  });

  it("does not retry a malformed NWS answer", async () => {
    makeDataDir({ "homes.json": homes, "alerts-snapshot.json": snapshot });
    quiet();
    let calls = 0;
    await resolveAlerts(async () => { calls++; return { nope: true }; }, BEFORE_END);
    expect(calls).toBe(1);
  });

  it("logs every failed try", async () => {
    makeDataDir({ "homes.json": homes, "alerts-snapshot.json": snapshot });
    const errors = quiet();
    await resolveAlerts(async () => { throw new Error("down"); }, BEFORE_END);
    expect(errors).toHaveBeenCalledTimes(2);
    expect(String(errors.mock.calls[0]?.[0])).toContain("down");
  });

  it("drops alerts that have already ended, from the saved copy and from live", async () => {
    makeDataDir({ "homes.json": homes, "alerts-snapshot.json": snapshot });
    quiet();
    expect((await resolveAlerts(null, BEFORE_END)).counties).toHaveLength(1);
    const ended = await resolveAlerts(null, AFTER_END);
    expect(ended.source).toBe("snapshot");
    expect(ended.counties).toHaveLength(0);
    const live = { ...snapshot, asOf: "2026-12-17T22:00:00.000Z", source: "live" };
    expect((await resolveAlerts(async () => live, AFTER_END)).counties).toHaveLength(0);
  });
});
