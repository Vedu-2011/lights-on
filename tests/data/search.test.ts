import { describe, expect, it } from "vitest";
import { searchKey } from "@/lib/data/homes";

describe("searchKey", () => {
  it("treats Mount/Mt and Saint/St the same and ignores spacing and dots", () => {
    expect(searchKey("PROVIDENCE MOUNT  ST. VINCENT")).toBe("providence mt st vincent");
    expect(searchKey("providence mt saint vincent")).toBe("providence mt st vincent");
    expect(searchKey("Fort Worth & Rehab")).toBe("ft worth and rehab");
  });
});
