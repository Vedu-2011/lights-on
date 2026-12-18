// How exposed a county was to a saved past storm, worked out from the replay snapshots (public-data/storms/<id>.json).
// Same rules for every page, the API and the docs: see docs/EXPOSURE.md.

export type AlertLevel = "warning" | "watch" | "advisory";
const RANK: Record<AlertLevel, number> = { warning: 3, watch: 2, advisory: 1 };

export type StormSteps = { steps: { asOf: string; counties: { fips: string; events: string[] }[] }[] };

export type CountyExposure = {
  fips: string;
  /** Highest NWS alert level the county was ever under in a snapshot: warning > watch > advisory. */
  level: AlertLevel;
  /** The longest-lasting event at that level, e.g. "Winter Storm Warning". */
  highestEvent: string;
  /** Snapshots under any warning × the snapshot spacing. A count of snapshots, so it can be off by up to one spacing either way. */
  warningHours: number;
  /** Same, for any alert (advisory, watch or warning). */
  alertHours: number;
  /** First snapshot (UTC, ISO) with any alert in this county. */
  firstAlert: string;
  /** Last snapshot (UTC, ISO) with any alert in this county; the alert may have ended up to one spacing later. */
  lastAlert: string;
};

export function levelOf(event: string): AlertLevel | null {
  if (event.endsWith("Warning")) return "warning";
  if (event.endsWith("Watch")) return "watch";
  if (event.endsWith("Advisory")) return "advisory";
  return null;
}

const DEFAULT_SPACING_HOURS = 6;

/** Hours between snapshots, read from the file itself (the replays use 6). */
export function spacingHours(storm: StormSteps): number {
  const [a, b] = storm.steps;
  if (!a || !b) return DEFAULT_SPACING_HOURS;
  const hours = (Date.parse(b.asOf) - Date.parse(a.asOf)) / 3_600_000;
  return hours > 0 ? hours : DEFAULT_SPACING_HOURS;
}

type Acc = { alertSteps: number; warnSteps: number; first: string; last: string; events: Map<string, { level: AlertLevel; steps: number }> };

export function buildExposure(storm: StormSteps): Map<string, CountyExposure> {
  const spacing = spacingHours(storm);
  const acc = new Map<string, Acc>();
  for (const step of storm.steps) {
    for (const county of step.counties) {
      const levels = county.events.map((event) => ({ event, level: levelOf(event) })).filter((e): e is { event: string; level: AlertLevel } => e.level !== null);
      if (!levels.length) continue;
      const row = acc.get(county.fips) ?? { alertSteps: 0, warnSteps: 0, first: step.asOf, last: step.asOf, events: new Map() };
      row.alertSteps += 1;
      if (levels.some((e) => e.level === "warning")) row.warnSteps += 1;
      row.last = step.asOf;
      for (const { event, level } of new Map(levels.map((e) => [e.event, e])).values()) {
        const seen = row.events.get(event) ?? { level, steps: 0 };
        row.events.set(event, { level, steps: seen.steps + 1 });
      }
      acc.set(county.fips, row);
    }
  }
  const out = new Map<string, CountyExposure>();
  for (const [fips, row] of acc) {
    const ranked = [...row.events].sort(([nameA, a], [nameB, b]) => RANK[b.level] - RANK[a.level] || b.steps - a.steps || nameA.localeCompare(nameB));
    const [highestEvent, top] = ranked[0]!;
    out.set(fips, {
      fips,
      level: top.level,
      highestEvent,
      warningHours: row.warnSteps * spacing,
      alertHours: row.alertSteps * spacing,
      firstAlert: row.first,
      lastAlert: row.last,
    });
  }
  return out;
}
