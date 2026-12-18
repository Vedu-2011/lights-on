import { describe, expect, it } from "vitest";
import { GET } from "@/app/for-responders/csv/route";
import { isKnownCounty } from "@/components/storm/responders";

const get = (qs: string) => GET(new Request(`http://localhost/for-responders/csv${qs}`));

describe("call list CSV county check", () => {
  it("knows 5-digit county codes and rejects junk", () => {
    expect(isKnownCounty("53033")).toBe(true);
    expect(isKnownCounty("xyz")).toBe(false);
    expect(isKnownCounty("5303")).toBe(false);
    expect(isKnownCounty("")).toBe(false);
    expect(isKnownCounty("99999")).toBe(false);
  });
  it.each(["?county=xyz", "?county=", "?county=99999", "?county=53033x"])("answers 400 for %s", async (qs) => {
    const res = await get(qs);
    expect(res.status).toBe(400);
    expect(await res.text()).toMatch(/county code/);
  });
});
