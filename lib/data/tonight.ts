import type { CountyAlert, Home } from "@/lib/schema";
import { homesInCounty, isLampCited } from "./homes";
import { place, type Place } from "./places";

export type CountySummary = Place & {
  alert: CountyAlert;
  homes: number;
  lampCited: number;
  anyCited: number;
  residents: number;
  /** Homes with a resident count in the CMS file; when fewer than all, `residents` covers only these. */
  residentsReported: number;
};

export type Tonight = {
  counties: CountySummary[];
  totals: { counties: number; homes: number; lampCited: number; anyCited: number };
};

function summarize(alert: CountyAlert, homes: Home[]): CountySummary {
  return {
    ...place(alert.fips),
    alert,
    homes: homes.length,
    lampCited: homes.filter(isLampCited).length,
    anyCited: homes.filter((h) => h.citationCount > 0).length,
    residents: Math.round(homes.reduce((sum, h) => sum + (h.residents ?? 0), 0)),
    residentsReported: homes.filter((h) => h.residents != null).length,
  };
}

/** Join alert counties to homes (`homesFor` = which homes belong to a county; storm replays pass the old-county crosswalk). Counties sorted by E0041/E0015-cited homes, then any cited, then homes. */
export function joinAlerts(alerts: CountyAlert[], homesFor: (fips: string) => Home[] = homesInCounty): Tonight {
  const seen = new Set<string>();
  const counties = alerts
    .filter((a) => (seen.has(a.fips) ? false : (seen.add(a.fips), true)))
    .map((a) => summarize(a, homesFor(a.fips)))
    .sort(
      (a, b) =>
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
    }),
    { counties: 0, homes: 0, lampCited: 0, anyCited: 0 },
  );
  return { counties, totals };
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
