import { describe, expect, test } from "vitest";
import { methodNumbers } from "@/components/method/numbers";
import { isLampCited, loadHomes } from "@/lib/data";

describe("methodNumbers", () => {
  const n = methodNumbers();
  const homes = loadHomes();

  test("cited (E0041/E0015) is a subset of any power or heat citation", () => {
    expect(n.lampCited).toBe(homes.filter(isLampCited).length);
    expect(n.lampCited).toBeLessThanOrEqual(n.anyCited);
  });

  test("groups plus ungrouped add up to every home", () => {
    const grouped = Object.values(n.groups).reduce((a, b) => a + b, 0);
    expect(grouped + n.ungrouped).toBe(n.homes);
  });

  test("state spread is sorted low to high and only big states", () => {
    for (let i = 1; i < n.states.length; i++) expect(n.states[i].pct).toBeGreaterThanOrEqual(n.states[i - 1].pct);
    for (const s of n.states) expect(s.homes).toBeGreaterThanOrEqual(50);
  });

  test("tag homes never exceed tag citations", () => {
    for (const t of Object.values(n.tags)) expect(t.homes).toBeLessThanOrEqual(t.citations);
  });
});
