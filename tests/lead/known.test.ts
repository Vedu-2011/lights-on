import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { MAX_QUERY, isMissingPage, shortSearchPath } from "@/lib/data/known";
import { makeDataDir, readSample } from "../data/helpers";

afterEach(() => {
  delete process.env.LIGHTS_ON_DATA_DIR;
});

const sampleHome = (readSample("homes.json") as { ccn: string; countyFips: string }[])[0];

describe("isMissingPage", () => {
  it("leaves every other path alone", () => {
    expect(isMissingPage("/")).toBe(false);
    expect(isMissingPage("/search/seattle")).toBe(false);
    expect(isMissingPage("/home/123456/extra")).toBe(false);
  });

  it("404s links that are not a CMS number or county code at all", () => {
    expect(isMissingPage("/home/abc")).toBe(true);
    expect(isMissingPage("/home/%E0%A4%A")).toBe(true);
    expect(isMissingPage("/county/xx")).toBe(true);
    expect(isMissingPage("/county/1234")).toBe(true);
  });

  it("with the real file: 404s unknown homes and counties, keeps known ones (any letter case)", () => {
    makeDataDir({ "homes.json": [sampleHome] });
    expect(isMissingPage("/home/999999")).toBe(true);
    expect(isMissingPage(`/home/${sampleHome.ccn.toLowerCase()}`)).toBe(false);
    expect(isMissingPage("/county/99999")).toBe(true);
    expect(isMissingPage("/county/53033")).toBe(false);
  });

  it("without the real file, never 404s a well-formed link (the page handles it)", () => {
    process.env.LIGHTS_ON_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "lights-on-empty-"));
    expect(isMissingPage("/home/999999")).toBe(false);
    expect(isMissingPage("/county/99999")).toBe(false);
  });
});

describe("storm links", () => {
  it("404s unknown storm ids and keeps the two replays", () => {
    expect(isMissingPage("/storm/not-a-storm")).toBe(true);
    expect(isMissingPage("/storm/uri-2021")).toBe(false);
    expect(isMissingPage("/storm/elliott-2022/")).toBe(false);
  });
});

describe("shortSearchPath", () => {
  it("leaves normal searches and other pages alone", () => {
    expect(shortSearchPath("/search/seattle")).toBeNull();
    expect(shortSearchPath(`/search/${"w".repeat(MAX_QUERY)}`)).toBeNull();
    expect(shortSearchPath("/county/53033")).toBeNull();
  });

  it("cuts a 300-letter search to MAX_QUERY letters", () => {
    expect(shortSearchPath(`/search/${"w".repeat(300)}`)).toBe(`/search/${"w".repeat(MAX_QUERY)}`);
  });

  it("also keeps the encoded link short enough for a cache file name", () => {
    expect(shortSearchPath(`/search/${encodeURIComponent("é".repeat(20))}`)).toBeNull();
    const out = shortSearchPath(`/search/${encodeURIComponent("中".repeat(MAX_QUERY))}`)!;
    expect(out).toMatch(/^\/search\//);
    const seg = out.slice("/search/".length);
    expect(seg.length).toBeLessThanOrEqual(200);
    expect(decodeURIComponent(seg)).toBe("中".repeat(22));
    expect(shortSearchPath(out)).toBeNull();
  });
});
