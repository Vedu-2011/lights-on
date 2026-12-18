import { describe, expect, it } from "vitest";
import { wantsShowAll, withShowAll } from "@/components/ui/ShareTools";

describe("?show=all in the county URL", () => {
  it("adds show=all when the list opens and keeps other values", () => {
    expect(withShowAll("https://x.test/county/53033?a=1", true)).toBe("https://x.test/county/53033?a=1&show=all");
  });
  it("removes it when the list closes", () => {
    expect(withShowAll("https://x.test/county/53033?show=all&a=1", false)).toBe("https://x.test/county/53033?a=1");
    expect(withShowAll("https://x.test/county/53033?show=all", false)).toBe("https://x.test/county/53033");
  });
  it("reads it back", () => {
    expect(wantsShowAll("?show=all")).toBe(true);
    expect(wantsShowAll("?show=some")).toBe(false);
    expect(wantsShowAll("")).toBe(false);
  });
});
