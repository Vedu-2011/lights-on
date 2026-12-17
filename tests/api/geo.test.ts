import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { expect, it } from "vitest";
import { countyInfo } from "../../lib/geo";

it("looks up county equivalents and preserves leading zeroes", () => {
  expect(countyInfo("01001")).toEqual({ name: "Autauga County", state: "AL" });
  expect(countyInfo("06075")).toEqual({ name: "San Francisco County", state: "CA" });
  expect(countyInfo("51510")).toEqual({ name: "Alexandria city", state: "VA" });
  expect(countyInfo("02261")).toEqual({ name: "Former Valdez-Cordova Census Area", state: "AK" });
  expect(countyInfo("1001")).toBeUndefined();
  expect(countyInfo("99999")).toBeUndefined();
});

it("ships county geometry with a compressed size below 1 MB", () => {
  const bytes = readFileSync(new URL("../../public-data/counties-10m.json", import.meta.url));
  const { type, objects } = JSON.parse(bytes.toString());
  expect(type).toBe("Topology");
  expect(Object.keys(objects)).toEqual(["counties"]);
  expect(objects.counties.geometries).toHaveLength(3231);
  expect(gzipSync(bytes).length).toBeLessThan(1_000_000);
});
