// What one home was exposed to in the saved past storms (Uri, Elliott). Pure: pass in the storm files.
import { buildExposure, type AlertLevel, type StormSteps } from "./exposure";
import { loadOutage, outageFor, shareWords } from "./outage";
import { replayCounty, type ReplayCountyHome } from "@/lib/geo/replay-county";

export type PastStormLine = {
  stormId: string;
  name: string;
  /** Null when the home's county was never under an alert in this storm. */
  level: AlertLevel | null;
  highestEvent: string | null;
  warningHours: number;
  /** Hours under any alert (advisory, watch or warning). */
  alertHours: number;
  /** "county peak: 38% of customers out (EAGLE-I)" or a plain reason there is no number. */
  outageText: string;
};

const LEVEL_WORDS: Record<AlertLevel, string> = { warning: "a warning", watch: "a watch", advisory: "an advisory" };

export const levelWords = (level: AlertLevel) => LEVEL_WORDS[level];

export function pastStormLine(stormId: string, name: string, storm: StormSteps | null, home: ReplayCountyHome): PastStormLine | null {
  if (!storm) return null;
  const fips = replayCounty(home).fips;
  if (!fips) return null;
  const found = buildExposure(storm).get(fips);
  const outage = loadOutage(stormId);
  const row = outage ? outageFor(outage, fips) : null;
  const outageText = !outage
    ? "no outage data for this storm"
    : !row
      ? "no EAGLE-I outage row for this county in the storm (zero out, or a gap in collection)"
      : row.peakShare === null
        ? "county peak: EAGLE-I has no customer total for this county, so no percent"
        : row.peakShare > 1
          ? "county peak: over 100% of customers out (EAGLE-I lists more customers out than its modeled total for this county)"
          : `county peak: ${shareWords(row.peakShare)} of customers out (EAGLE-I)`;
  return {
    stormId,
    name,
    level: found?.level ?? null,
    highestEvent: found?.highestEvent ?? null,
    warningHours: found?.warningHours ?? 0,
    alertHours: found?.alertHours ?? 0,
    outageText,
  };
}
