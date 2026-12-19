import { describe, expect, it } from "vitest";
import { findHomes, prepareRows, type FindRowWire } from "@/components/find/search";

// Made-up homes only.
const rows = prepareRows([
  ["990101", "Cedar Hill Care", "Riverton", "WA", "98001", 1, "E0041", "2025-03-04"],
  ["990102", "Riverton Manor", "Riverton", "OR", "97001", 0, "", ""],
  ["990103", "Pine Court Home", "Lakeview", "WA", "98002", 0, "", ""],
  ["990104", "Oak Ridge Nursing", "Riverton", "WA", "98003", 0, "", ""],
] as FindRowWire[]);
const names = (q: string) => findHomes(rows, q, 50).rows.map((r) => r.name);

describe("findHomes: a city or name followed by a state", () => {
  it("finds a city typed with its state code, only in that state", () => {
    expect(names("Riverton WA")).toEqual(["Cedar Hill Care", "Oak Ridge Nursing"]);
    expect(names("riverton, or")).toEqual(["Riverton Manor"]);
  });
  it("puts the exact city first and counts all matches", () => {
    const res = findHomes(rows, "Riverton, WA", 1);
    expect(res.total).toBe(2);
    expect(res.rows[0]!.city).toBe("Riverton");
  });
  it("works for a home name plus state", () => {
    expect(names("pine court wa")).toEqual(["Pine Court Home"]);
  });
  it("still needs 2 letters before the state", () => {
    expect(names("r, wa")).toEqual([]);
  });
  it("finds nothing when the state is wrong", () => {
    expect(names("Lakeview OR")).toEqual([]);
  });
  it("leaves plain searches as they were", () => {
    expect(names("Riverton")).toEqual(["Cedar Hill Care", "Oak Ridge Nursing", "Riverton Manor"]);
    expect(names("WA")).toEqual([]);
  });
});
