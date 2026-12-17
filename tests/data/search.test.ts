import { describe, expect, it } from "vitest";
import { searchHomes, searchKey } from "@/lib/data/homes";

describe("searchKey", () => {
  it("treats Mount/Mt and Saint/St the same and ignores spacing and dots", () => {
    expect(searchKey("PROVIDENCE MOUNT  ST. VINCENT")).toBe("providence mt st vincent");
    expect(searchKey("providence mt saint vincent")).toBe("providence mt st vincent");
    expect(searchKey("Fort Worth & Rehab")).toBe("ft worth and rehab");
  });
});

describe("searchHomes short forms", () => {
  it("does not turn 'saint' into every word that starts with st", () => {
    const saint = searchHomes("saint", 100000).results;
    for (const h of saint) expect(/saint|\bst\b/i.test(`${h.name} ${h.city}`)).toBe(true);
  });
});
