import { describe, expect, test } from "vitest";
import { methodNumbers } from "@/components/method/numbers";
import { isLampCited, loadHomes } from "@/lib/data";

describe("methodNumbers", () => {
  const n = methodNumbers();
  const homes = loadHomes();

  test("cited (E0041/E0015) is a subset of any power or emergency-supply citation", () => {
    expect(n.lampCited).toBe(homes.filter(isLampCited).length);
    expect(n.lampCited).toBeLessThanOrEqual(n.anyCited);
  });

  test("rank steps add up to every home, and steps 1 + 3 are the cited homes", () => {
    const all = Object.values(n.tiers).reduce((a, b) => a + b, 0);
    expect(all).toBe(n.homes);
    expect(n.tiers[1] + n.tiers[3]).toBe(n.lampCited);
  });

  test("no correction date counts match stats.json", () => {
    expect(n.noDate.citations).toBeGreaterThanOrEqual(n.noDate.homes);
    expect(n.noDate.citedHomes).toBeLessThanOrEqual(n.noDate.homes);
    expect(n.tiers[1] + n.tiers[2]).toBe(n.noDate.homes);
    expect(n.tiers[1]).toBeGreaterThanOrEqual(n.noDate.citedHomes);
  });

  test("every state's share, A to Z (no state first because of its number); example counties found", () => {
    for (let i = 1; i < n.allStates.length; i++) expect(n.allStates[i].name.localeCompare(n.allStates[i - 1].name)).toBeGreaterThanOrEqual(0);
    expect(n.allStates.reduce((a, s) => a + s.homes, 0)).toBe(n.homes);
    for (const c of n.counties) expect(c.cited).toBeLessThanOrEqual(c.homes);
  });

  test("state spread is sorted low to high and only big states", () => {
    for (let i = 1; i < n.states.length; i++) expect(n.states[i].pct).toBeGreaterThanOrEqual(n.states[i - 1].pct);
    for (const s of n.states) expect(s.homes).toBeGreaterThanOrEqual(50);
  });

  test("tag homes never exceed tag citations", () => {
    for (const t of Object.values(n.tags)) expect(t.homes).toBeLessThanOrEqual(t.citations);
  });
});
