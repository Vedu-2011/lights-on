import { describe, expect, it } from "vitest";
import { covariatesFromRow, CovariatesFileSchema } from "../../pipeline/covariates";
import { ownershipGroup } from "@/lib/research/covariates";

const base = { "Ownership Type": "For profit - Corporation", Urban: "Y", "Chain ID": "123", "Number of Facilities in Chain": "7" };

describe("covariatesFromRow", () => {
  it("reads a chain home", () => {
    expect(covariatesFromRow(base)).toEqual({ ownership: "For profit - Corporation", urban: true, chainId: "123", chainFacilities: 7 });
  });
  it("reads a home that is not in a chain and not urban", () => {
    const c = covariatesFromRow({ ...base, Urban: "N", "Chain ID": "", "Number of Facilities in Chain": "" });
    expect(c).toMatchObject({ urban: false, chainId: null, chainFacilities: null });
  });
  it("throws on an Urban value it does not know", () => {
    expect(() => covariatesFromRow({ ...base, Urban: "" })).toThrow(/Urban/);
  });
  it("throws when chain id and chain size disagree", () => {
    expect(() => covariatesFromRow({ ...base, "Number of Facilities in Chain": "" })).toThrow(/chain/i);
  });
  it("file schema rejects a bad CCN key", () => {
    expect(CovariatesFileSchema.safeParse({ "12": covariatesFromRow(base) }).success).toBe(false);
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
