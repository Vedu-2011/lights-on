import { describe, expect, test } from "vitest";
import { CSV_HEAD, groupHeading, groupRows, type ResponderRow } from "@/components/storm/responders";
import { chartLabel } from "@/components/storm/ReplayPlayer";
import { mapCells, stormWarningCounties } from "@/components/storm/view";
import type { Replay, StormFile } from "@/components/storm/replay";

// Made-up rows only: groupRows looks at group and keeps order.
const row = (ccn: string, group: number | null) => ({ ccn, group }) as ResponderRow;

describe("call list groups (round 8)", () => {
  test("splits rows into rank groups in order, keeping each row's place number", () => {
    const groups = groupRows([row("a", 1), row("b", 1), row("c", 2), row("d", 4)]);
    expect(groups.map((g) => [g.group, g.rows.map((r) => `${r.row.ccn}${r.n}`)])).toEqual([
      [1, ["a1", "b2"]],
      [2, ["c3"]],
      [4, ["d4"]],
    ]);
    expect(groups.map((g) => g.heading.split(" · ")[0])).toEqual(["Call first", "Then", "Then"]);
    expect(groups[1]!.heading).toBe(groupHeading(2, false));
  });
  test("no 'headline count' words in group headings or CSV header", () => {
    const words = [1, 2, 3, 4].map((g) => groupHeading(g, g === 1)).concat(CSV_HEAD).join(" ");
    expect(words).not.toMatch(/headline count/i);
    expect(CSV_HEAD).toContain("Cited for emergency power or supplies (E0041/E0015)");
  });
  test("empty list has no groups", () => {
    expect(groupRows([])).toEqual([]);
  });
});

describe("replay chart label (a11y #3)", () => {
  test("names the peak counties and peak cited homes with their times", () => {
    const label = chartLabel([
      { counties: 10, citedHomes: 2, label: "Mon 6 AM" },
      { counties: 1200, citedHomes: 5, label: "Tue 6 AM" },
      { counties: 900, citedHomes: 31, label: "Wed 6 AM" },
    ]);
    expect(label).toContain("Most counties: 1,200 at Tue 6 AM");
    expect(label).toContain("31 at Wed 6 AM");
  });
  test("no frames keeps the plain label", () => {
    expect(chartLabel([])).toBe("Counties under an alert at each snapshot, taken six hours apart.");
  });
});

describe("storm view helpers", () => {
  test("Winter Storm Warning counties in the focus state only", () => {
    const storm = {
      counties: [
        { fips: "48001", events: ["Winter Storm Warning"] },
        { fips: "48003", events: ["Wind Chill Warning"] },
        { fips: "40001", events: ["Winter Storm Warning"] },
      ],
    } as StormFile;
    expect(stormWarningCounties(storm, "48")).toBe(1);
    expect(stormWarningCounties(storm, null)).toBe(0);
  });
  test("map cells: 2 = warning, 1 = alert, 0 = none per snapshot", () => {
    const replay = { frames: [{ alertFips: ["1", "2"], warnFips: ["2"] }, { alertFips: [], warnFips: [] }] } as unknown as Replay;
    expect(mapCells(replay, ["1", "2", "3"])).toEqual([
      { fips: "1", s: "10" },
      { fips: "2", s: "20" },
      { fips: "3", s: "00" },
    ]);
  });
});
