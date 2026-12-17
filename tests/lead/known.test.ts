import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { isMissingPage } from "@/lib/data/known";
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
