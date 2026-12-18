import { readFileSync, writeFileSync } from "node:fs";
import { buildReplay, type HistoricalAlert } from "./replay";
import { isWinterEvent } from "./index";
import { stormBoundaryNote } from "./storm-meta";

const storms = [
  { id: "uri-2021", title: "Winter Storm Uri", start: "2021-02-13T00:00:00.000Z", end: "2021-02-21T00:00:00.000Z" },
  { id: "elliott-2022", title: "Winter Storm Elliott", start: "2022-12-21T00:00:00.000Z", end: "2022-12-27T00:00:00.000Z" },
  // Dates only: no named storm covers this cold wave. Jan 12–17, 2024 UTC.
  { id: "jan-2024-cold", title: "January 2024 cold wave", start: "2024-01-12T00:00:00.000Z", end: "2024-01-18T00:00:00.000Z" },
];

// Optional extra arguments limit the run to those storm ids (the saved files of the others stay untouched).
const only = process.argv.slice(3);
const unknown = only.filter((id) => !storms.some((storm) => storm.id === id));
if (unknown.length > 0) throw new Error(`Unknown storm ids: ${unknown.join(", ")}`);
for (const { id, title, start, end } of storms.filter(({ id }) => only.length === 0 || only.includes(id))) {
  const source: HistoricalAlert[] = JSON.parse(readFileSync(`${process.argv[2]}/${id}.json`, "utf8"));
  if (source.length === 0 || source.some(({ event }) => !isWinterEvent(event))) {
    throw new Error(`Missing or invalid events for ${id}`);
  }
  const replay = buildReplay(id, title, start, end, source);
  const texas = replay.counties.filter(({ fips, events }) =>
    fips.startsWith("48") && events.includes("Winter Storm Warning"));
  if (id === "uri-2021" && texas.length <= 127) throw new Error("Uri should cover most of Texas");
  writeFileSync(`public-data/storms/${id}.json`, JSON.stringify({ ...replay, meta: { boundaryNote: stormBoundaryNote } }) + "\n");
  const peakCount = Math.max(...replay.steps.map(({ counties }) => counties.length));
  console.log(`${id}: ${replay.counties.length} counties, ${replay.steps.length} frames, peak ${peakCount}, Texas winter storm warnings ${texas.length}`);
}
