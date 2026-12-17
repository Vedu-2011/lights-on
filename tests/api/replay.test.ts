import { expect, it } from "vitest";
import { buildReplay, type HistoricalAlert } from "../../lib/alerts/replay";

it("uses six-hour UTC steps and excludes alerts that ended at a frame boundary", () => {
  const alert: HistoricalAlert = {
    event: "Winter Storm Warning", fips: "48001",
    starts: "2021-02-13T06:00:00.000Z", expires: "2021-02-13T12:00:00.000Z",
  };
  const replay = buildReplay("demo", "Demo", "2021-02-13T00:00:00.000Z", "2021-02-14T00:00:00.000Z", [alert]);
  expect(replay.steps.map(({ counties }) => counties.length)).toEqual([0, 1, 0, 0]);
  expect(replay.counties[0]?.fips).toBe("48001");
  expect(replay.steps[1]?.asOf).toBe(alert.starts);
  expect(replay.steps[1]?.source).toBe("snapshot");
});
