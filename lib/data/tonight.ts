import type { CountyAlert, Home } from "@/lib/schema";
import type { AlertAreas, CountyArea } from "@/lib/alerts/areas";
import { insideFor } from "@/lib/geo/inside";
import { levelOf, type AlertLevel } from "@/lib/alerts/exposure";
import { homesInCounty, isLampCited } from "./homes";
import { place, type Place } from "./places";

/** Homes whose point is inside the alert's own forecast zones or shape (lib/geo/inside.ts), not just in the county. */
export type InsideCounts = { homes: number; lampCited: number; anyCited: number };

export type { AlertLevel };
/** Strongest first. Every page lists the alert types in this order. */
export const ALERT_LEVELS: readonly AlertLevel[] = ["warning", "watch", "advisory"];

/** The strongest NWS alert type on a county (warning > watch > advisory). Unknown names count as advisories. */
export function countyLevel(alert: Pick<CountyAlert, "events">): AlertLevel {
  const levels = alert.events.map((e) => levelOf(e) ?? "advisory");
  return ALERT_LEVELS.find((l) => levels.includes(l)) ?? "advisory";
}

/** Counts for the counties whose strongest alert is one type. */
export type LevelCounts = { counties: number; homes: number; lampCited: number; inside: InsideCounts };

export type CountySummary = Place & {
  alert: CountyAlert;
  /** Strongest alert type on this county. */
  level: AlertLevel;
  /** Inside the warned zones. Without alert areas (sample data, storm replays) every home counts (county rule). */
  inside: InsideCounts;
  homes: number;
  lampCited: number;
  anyCited: number;
  residents: number;
  /** Homes with a resident count in the CMS file; when fewer than all, `residents` covers only these. */
  residentsReported: number;
};

export type Tonight = {
  counties: CountySummary[];
  /** homes / lampCited / anyCited = every home in an alerted county; `inside` = only homes inside the warned zones. */
  totals: { counties: number; homes: number; lampCited: number; anyCited: number; inside: InsideCounts };
  /**
   * The same totals split by each county's strongest alert type (JUDGES-PROF round 2: don't mix them silently). A county's
   * homes all count under that type, even ones inside only a weaker alert's piece: areas don't keep each piece's type.
   */
  byLevel: Record<AlertLevel, LevelCounts>;
};

const NO_INSIDE: InsideCounts = { homes: 0, lampCited: 0, anyCited: 0 };

function addInside(a: InsideCounts, b: InsideCounts): InsideCounts {
  return { homes: a.homes + b.homes, lampCited: a.lampCited + b.lampCited, anyCited: a.anyCited + b.anyCited };
}

function countByLevel(counties: CountySummary[]): Record<AlertLevel, LevelCounts> {
  const empty = (): LevelCounts => ({ counties: 0, homes: 0, lampCited: 0, inside: NO_INSIDE });
  const out: Record<AlertLevel, LevelCounts> = { warning: empty(), watch: empty(), advisory: empty() };
  for (const c of counties) {
    const t = out[c.level];
    out[c.level] = { counties: t.counties + 1, homes: t.homes + c.homes, lampCited: t.lampCited + c.lampCited, inside: addInside(t.inside, c.inside) };
  }
  return out;
}

/** Count the homes inside the alert's real area. This is the one place the API, the home page and share cards get it. */
export function insideCounts(homes: Home[], area: CountyArea | undefined): InsideCounts {
  const inside = homes.filter((h) => insideFor(h, area).inside === "yes");
  return {
    homes: inside.length,
    lampCited: inside.filter(isLampCited).length,
    anyCited: inside.filter((h) => h.citationCount > 0).length,
  };
}

function summarize(alert: CountyAlert, homes: Home[], areas: AlertAreas | undefined): CountySummary {
  return {
    ...place(alert.fips),
    alert,
    level: countyLevel(alert),
    inside: insideCounts(homes, areas?.[alert.fips]),
    homes: homes.length,
    lampCited: homes.filter(isLampCited).length,
    anyCited: homes.filter((h) => h.citationCount > 0).length,
    residents: Math.round(homes.reduce((sum, h) => sum + (h.residents ?? 0), 0)),
    residentsReported: homes.filter((h) => h.residents != null).length,
  };
}

/**
 * Join alert counties to homes (`homesFor` = which homes belong to a county; storm replays pass the old-county crosswalk;
 * `areas` = which part of each county the alert really covers, from the NWS feed). Counties sorted by cited homes INSIDE
 * the warned zones, then homes inside, then cited homes anywhere in the county, then any cited, then homes.
 */
export function joinAlerts(
  alerts: CountyAlert[],
  homesFor: (fips: string) => Home[] = homesInCounty,
  areas?: AlertAreas,
): Tonight {
  const seen = new Set<string>();
  const counties = alerts
    .filter((a) => (seen.has(a.fips) ? false : (seen.add(a.fips), true)))
    .map((a) => summarize(a, homesFor(a.fips), areas))
    .sort(
      (a, b) =>
        b.inside.lampCited - a.inside.lampCited ||
        b.inside.homes - a.inside.homes ||
        b.lampCited - a.lampCited ||
        b.anyCited - a.anyCited ||
        b.homes - a.homes ||
        a.countyFull.localeCompare(b.countyFull),
    );
  const totals = counties.reduce(
    (t, c) => ({
      counties: t.counties + 1,
      homes: t.homes + c.homes,
      lampCited: t.lampCited + c.lampCited,
      anyCited: t.anyCited + c.anyCited,
      inside: addInside(t.inside, c.inside),
    }),
    { counties: 0, homes: 0, lampCited: 0, anyCited: 0, inside: NO_INSIDE },
  );
  return { counties, totals, byLevel: countByLevel(counties) };
}

/** Summary for one county, whether or not it is under an alert. */
export function countySummary(fips: string, alert: CountyAlert | null) {
  const homes = homesInCounty(fips);
  return {
    ...place(fips),
    alert,
    homes,
    lampCited: homes.filter(isLampCited).length,
    anyCited: homes.filter((h) => h.citationCount > 0).length,
    residents: Math.round(homes.reduce((sum, h) => sum + (h.residents ?? 0), 0)),
    residentsReported: homes.filter((h) => h.residents != null).length,
  };
}
