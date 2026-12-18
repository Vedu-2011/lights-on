// The one outage number for the method page and docs/FINDINGS.md, with the exact rule that makes it.
import { BIG_OUTAGE_SHARE, outageFor, type OutageData } from "./outage";
import { TEXAS_PREFIX, texasWarned, type PerCounty, type StormCounties } from "./storm-numbers";

export type BigOutageFinding = {
  /** Y: counties in the footprint with at least one home cited for emergency power or heat (E0041 or E0015). */
  counties: number;
  /** X: of those, counties where the most customers listed out in any 15-minute row reached 10% or more of the county's modeled customers. */
  over10: number;
  /** Of X, counties where the peak was larger than the modeled total itself (the model and the outage count do not match there). */
  overModeledTotal: number;
  /** Counties with a modeled total but no outage row at all in the window (zero customers out OR a gap in collection; the file cannot say which). */
  noRows: number;
  /** Counties with no modeled customer total (cannot be put on a percent scale). */
  noTotal: number;
};

/**
 * Footprint = the Texas counties with a warning at some snapshot (Uri) or every county with an alert (any other storm).
 * Rule: peakShare >= 10%, using the exact fraction (never a rounded percent).
 */
export function bigOutageFinding(storm: StormCounties, outage: OutageData, perCounty: PerCounty, stateFips: string | null): BigOutageFinding {
  const footprint = stateFips === TEXAS_PREFIX ? texasWarned(storm.counties) : storm.counties;
  const fips = [...new Set(footprint.map((c) => c.fips))].filter((code) => (perCounty.get(code)?.cited ?? 0) > 0);
  const result: BigOutageFinding = { counties: fips.length, over10: 0, overModeledTotal: 0, noRows: 0, noTotal: 0 };
  for (const code of fips) {
    const row = outageFor(outage, code);
    if (!row) result.noRows += 1;
    else if (row.peakShare === null) result.noTotal += 1;
    else if (row.peakShare >= BIG_OUTAGE_SHARE) {
      result.over10 += 1;
      if (row.peakShare > 1) result.overModeledTotal += 1;
    }
  }
  return result;
}
