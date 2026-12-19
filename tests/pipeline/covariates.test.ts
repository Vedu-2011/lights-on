import { describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { covariatesFromRow, CovariatesFileSchema, standardSurveysInWindow } from "../../pipeline/covariates";
import { CONNECTICUT_OLD_COUNTIES, oldCountyFips } from "../../pipeline/connecticut";
import { ownershipGroup } from "@/lib/research/covariates";

const window = { from: "2023-12-02", through: "2026-12-02" };
const base = {
  "Ownership Type": "For profit - Corporation", Urban: "Y", "Chain ID": "123", "Number of Facilities in Chain": "7",
  State: "ZZ", "Provider SSA County Code": "010",
  "Rating Cycle 1 Standard Survey Health Date": "2026-03-01", "Rating Cycle 2 Standard Health Survey Date": "2025-02-01",
};

describe("covariatesFromRow", () => {
  it("reads a chain home", () => {
    expect(covariatesFromRow(base, window)).toEqual({ ownership: "For profit - Corporation", urban: true, chainId: "123", chainFacilities: 7, oldCountyFips: null, standardSurveysInWindow: 2 });
  });
  it("reads a home that is not in a chain and not urban", () => {
    const c = covariatesFromRow({ ...base, Urban: "N", "Chain ID": "", "Number of Facilities in Chain": "" }, window);
    expect(c).toMatchObject({ urban: false, chainId: null, chainFacilities: null });
  });
  it("throws on an Urban value it does not know", () => {
    expect(() => covariatesFromRow({ ...base, Urban: "" }, window)).toThrow(/Urban/);
  });
  it("throws when chain id and chain size disagree", () => {
    expect(() => covariatesFromRow({ ...base, "Number of Facilities in Chain": "" }, window)).toThrow(/chain/i);
  });
  it("file schema rejects a bad CCN key", () => {
    expect(CovariatesFileSchema.safeParse({ "12": covariatesFromRow(base, window) }).success).toBe(false);
  });
});

describe("ownershipGroup", () => {
  it("maps the three CMS groups and leaves anything else empty", () => {
    expect(ownershipGroup("For profit - Partnership")).toBe("for-profit");
    expect(ownershipGroup("Non profit - Church related")).toBe("non-profit");
    expect(ownershipGroup("Government - County")).toBe("government");
    expect(ownershipGroup("Something new")).toBe("");
  });
});

const dates = (a: string, b: string) => ({ "Rating Cycle 1 Standard Survey Health Date": a, "Rating Cycle 2 Standard Health Survey Date": b });

describe("standardSurveysInWindow", () => {
  it("counts the listed dates inside the window, both end days included", () => {
    expect(standardSurveysInWindow(dates("2026-12-02", "2023-12-02"), window)).toBe(2);
    expect(standardSurveysInWindow(dates("2026-12-03", "2023-12-01"), window)).toBe(0);
    expect(standardSurveysInWindow(dates("2026-03-01", "2022-01-01"), window)).toBe(1);
    expect(standardSurveysInWindow(dates("", ""), window)).toBe(0);
  });
  it("counts a date listed twice once", () => {
    expect(standardSurveysInWindow(dates("2025-05-05", "2025-05-05"), window)).toBe(1);
  });
  it("throws on a date it cannot read", () => {
    expect(() => standardSurveysInWindow(dates("03/01/2026", ""), window)).toThrow(/YYYY-MM-DD/);
  });
});

describe("Connecticut old counties", () => {
  it("maps the eight CMS codes and leaves other states empty", () => {
    expect(oldCountyFips("CT", "010")).toBe("09003");
    expect(oldCountyFips("CT", "0")).toBe("09001");
    expect(oldCountyFips("TX", "010")).toBeNull();
  });
  it("throws on a Connecticut code it does not know", () => {
    expect(() => oldCountyFips("CT", "080")).toThrow(/000 to 070/);
    expect(() => oldCountyFips("CT", "")).toThrow();
  });
  it("covariatesFromRow carries it for a Connecticut home", () => {
    expect(covariatesFromRow({ ...base, State: "CT", "Provider SSA County Code": "070" }, window).oldCountyFips).toBe("09015");
  });
  const nber = path.join(os.homedir(), "Hackathons/_data/lightson/reference/ssa_fips_state_county_2026.csv");
  it.skipIf(!fs.existsSync(nber))("names match the NBER crosswalk (ssa_code 07000 to 07070)", () => {
    const lines = fs.readFileSync(nber, "utf8").split(/\r?\n/).filter((l) => /^,,CT,,,070\d0,/.test(l));
    expect(lines).toHaveLength(8);
    for (const line of lines) {
      const [, , , , , ssa, , name] = line.split(",");
      const entry = (CONNECTICUT_OLD_COUNTIES as Record<string, { name: string }>)[ssa.slice(2)];
      expect(entry.name.toUpperCase()).toBe(name);
    }
  });
});
