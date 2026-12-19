import { describe, expect, it } from "vitest";
import { gunzipSync, gzipSync } from "node:zlib";
import { ARCHIVE_SCHEMA, ArchiveSnapshotSchema, archivePath, buildArchiveSnapshot, serializeSnapshot } from "../../pipeline/archive";
import type { Home } from "../../lib/schema/index";

const home = (ccn: string, countyFips: string, latitude: number, longitude: number, tags: string[] = []): Home => ({
  ccn, state: "XX", name: `Made-up Home ${ccn}`, address: "1 Test Road", city: "Testville", zip: "00000", countyFips,
  latitude, longitude, beds: 50, residents: 40, tags, citationCount: tags.length, orderGroup: null,
});

// Square from lon -100..-99, lat 40..41.
const SQUARE = [[[-100, 40], [-99, 40], [-99, 41], [-100, 41], [-100, 40]]];
const feature = (props: Record<string, unknown>, geometry: unknown = null) => ({ type: "Feature", geometry, properties: props });
const base = { messageType: "Alert", sent: "2026-12-18T10:00:00-06:00", effective: "2026-12-18T10:00:00-06:00", ends: "2026-12-19T12:00:00Z" };

const payload = {
  type: "FeatureCollection",
  updated: "2026-12-18T20:00:00Z",
  features: [
    // Drawn shape in county 48001 (zone code present but the shape wins).
    feature({ ...base, id: "alert-shape", event: "Winter Storm Warning", expires: "2026-12-19T06:00:00Z",
      geocode: { SAME: ["048001"], UGC: ["TXZ001"] } }, { type: "Polygon", coordinates: SQUARE }),
    // County-coded alert in 48002: whole county.
    feature({ ...base, id: "alert-whole", event: "Ice Storm Warning", expires: "2026-12-19T06:00:00Z",
      geocode: { SAME: ["048002"], UGC: ["TXC002"] } }),
    // Not winter, cancelled, expired and duplicated alerts must not count.
    feature({ ...base, id: "alert-flood", event: "Flood Warning", expires: "2026-12-19T06:00:00Z", geocode: { SAME: ["048003"], UGC: ["TXC003"] } }),
    feature({ ...base, id: "alert-cancel", event: "Winter Storm Warning", messageType: "Cancel", expires: "2026-12-19T06:00:00Z", geocode: { SAME: ["048004"], UGC: ["TXC004"] } }),
    feature({ ...base, id: "alert-old", event: "Winter Storm Warning", expires: "2026-12-18T19:00:00Z", geocode: { SAME: ["048005"], UGC: ["TXC005"] } }),
    feature({ ...base, id: "alert-whole", event: "Ice Storm Warning", expires: "2026-12-19T06:00:00Z", geocode: { SAME: ["048002"], UGC: ["TXC002"] } }),
  ],
};

const homes = [
  home("900001", "48001", 40.5, -99.5, ["E0041", "K0918"]), // inside the shape, cited
  home("900002", "48001", 45, -90),                        // same county, outside the shape
  home("900003", "48002", 30, -80, ["K0911"]),             // whole county, not cited (only K0911)
  home("900004", "48003", 40.5, -99.5, ["E0015"]),         // county of a non-winter alert
  home("900005", "48004", 40.5, -99.5),
  home("900006", "48005", 40.5, -99.5),
];

const meta = { release: "2026-12-02", files: [{ id: "aaaa-1111", sha256: "abc" }] };
const build = () => buildArchiveSnapshot({ payload, homes, meta, code: { commit: "deadbeef", dirty: false }, capturedAt: new Date("2026-12-18T20:05:30Z") });

describe("buildArchiveSnapshot", () => {
  it("keeps only active winter alerts, once each, with their ids and times", () => {
    const { alerts, nws } = build();
    expect(alerts.map((a) => a.id)).toEqual(["alert-shape", "alert-whole"]);
    expect(nws.winterAlertsKept).toBe(2);
    expect(alerts[0]).toMatchObject({ sent: "2026-12-18T16:00:00.000Z", expires: "2026-12-19T06:00:00.000Z", counties: ["48001"], zones: ["TXZ001"] });
  });

  it("lists homes inside the alert's own area, with the alert ids and the citation flags", () => {
    const { homes: inside, counts } = build();
    expect(inside.map((h) => h.ccn)).toEqual(["900001", "900003"]);
    expect(inside[0]).toMatchObject({ by: "alert-shape", alertIds: ["alert-shape"], cited: true, tags: ["E0041", "K0918"], citationCount: 2 });
    expect(inside[1]).toMatchObject({ by: "whole-county", alertIds: ["alert-whole"], cited: false });
    expect(counts).toEqual({ counties: 2, homesInAlertedCounties: 3, homesInside: 2, citedInside: 1, anyCitationInside: 2 });
  });

  it("records the CMS release, the code commit and the capture time, and passes its own schema", () => {
    const snapshot = build();
    expect(snapshot).toMatchObject({ schema: ARCHIVE_SCHEMA, capturedAt: "2026-12-18T20:05:30.000Z", cms: meta, code: { commit: "deadbeef", dirty: false } });
    expect(ArchiveSnapshotSchema.safeParse(snapshot).success).toBe(true);
  });

  it("stores no names or addresses", () => {
    expect(JSON.stringify(build())).not.toMatch(/Made-up Home|Test Road|Testville/);
  });

  it("gives an empty record, not an error, when no winter alert is active", () => {
    const quiet = buildArchiveSnapshot({ payload: { type: "FeatureCollection", updated: "2026-12-18T20:00:00Z", features: [] }, homes, meta, code: { commit: "x", dirty: false }, capturedAt: new Date("2026-12-18T20:05:00Z") });
    expect(quiet.alerts).toEqual([]);
    expect(quiet.homes).toEqual([]);
  });

  it("throws on something that is not an NWS collection", () => {
    expect(() => buildArchiveSnapshot({ payload: { oops: true }, homes, meta, code: { commit: "x", dirty: false }, capturedAt: new Date() })).toThrow();
  });
});

describe("archivePath / serializeSnapshot", () => {
  it("names the file by UTC date and time", () => {
    expect(archivePath(new Date("2026-12-18T20:05:30Z"), false)).toEqual({ dir: "2026-12-18", file: "2005-tonight.json" });
    expect(archivePath(new Date("2026-12-18T20:05:30Z"), true).file).toBe("2005-tonight.json.gz");
  });

  it("stays plain JSON when small and asks for gzip past 1 MB", () => {
    const small = build();
    expect(serializeSnapshot(small).gzip).toBe(false);
    const filler = Array.from({ length: 8000 }, (_, i) => ({ ...small.homes[0]!, ccn: String(100000 + i) }));
    const big = serializeSnapshot({ ...small, homes: filler });
    expect(big.gzip).toBe(true);
    expect(JSON.parse(gunzipSync(gzipSync(big.text)).toString()).homes).toHaveLength(8000);
  });
});
