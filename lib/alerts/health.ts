import type { Meta } from "../schema";

export type AlertsSource = "live" | "snapshot" | "sample" | "none";

export type HealthReport = {
  /** "ok" = live alerts and the CMS files are loaded. "degraded" = something is on its backup. */
  status: "ok" | "degraded";
  checkedAt: string;
  alerts: {
    source: AlertsSource;
    asOf: string | null;
    /** Whole minutes between asOf and checkedAt. Null when there is no asOf. */
    ageMinutes: number | null;
    counties: number;
  };
  cms: {
    /** The CMS release day (YYYY-MM-DD). Null when meta.json could not be read. */
    release: string | null;
    window: { from: string; through: string } | null;
    homes: number | null;
    /** Homes with any power or heat citation (E0041, E0015, K0918, K0911, K0916, F0584 heat). */
    homesAnyPowerHeatCitation: number | null;
    /** Homes cited for E0041 or E0015: the headline "cited" number. */
    citedHomesE0041E0015: number | null;
  };
};

type AlertsInput = { source: AlertsSource; asOf: string | null; counties: readonly unknown[] };

const MS_PER_MINUTE = 60_000;

function ageInMinutes(asOf: string | null, now: Date): number | null {
  if (!asOf) return null;
  const time = Date.parse(asOf);
  return Number.isFinite(time) ? Math.max(0, Math.floor((now.getTime() - time) / MS_PER_MINUTE)) : null;
}

/** Pure: turns what the pages already load into the small report that /api/health returns. */
export function buildHealth(alerts: AlertsInput, meta: Meta | null, now: Date = new Date()): HealthReport {
  return {
    status: alerts.source === "live" && meta !== null ? "ok" : "degraded",
    checkedAt: now.toISOString(),
    alerts: {
      source: alerts.source,
      asOf: alerts.asOf,
      ageMinutes: ageInMinutes(alerts.asOf, now),
      counties: alerts.counties.length,
    },
    cms: {
      release: meta?.release ?? null,
      window: meta ? { from: meta.window.from, through: meta.window.through } : null,
      homes: meta?.counts.homes ?? null,
      homesAnyPowerHeatCitation: meta?.counts.homesAnyPowerHeatCitation ?? null,
      citedHomesE0041E0015: meta?.counts.citedHomesE0041E0015 ?? null,
    },
  };
}
