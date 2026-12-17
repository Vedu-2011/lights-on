import { countyLabel, loadAlerts, loadCountyNames, loadHomes, sortHomes } from "./data";
import type { Home } from "@/lib/schema";

export const TAG_WORDS: Readonly<Record<string, string>> = {
  E0041: "Backup power plan",
  E0015: "Emergency needs plan",
  K0918: "Generator start time",
  K0911: "Electrical systems",
  K0916: "Remote alarm panel",
  F0584: "Heat or temperature",
};

export type ResponderList = {
  rows: { home: Home; county: string }[];
  scope: string;
  asOf: string | null;
  sample: boolean;
  alertedCounties: { fips: string; label: string; cited: number }[];
  unknownCounty: boolean;
};

export async function buildResponderList(countyParam: string | undefined): Promise<ResponderList> {
  const [{ homes, sample }, alertData, names] = await Promise.all([loadHomes(), loadAlerts(), loadCountyNames()]);
  const alerted = new Set(alertData?.alerts.counties.map((c) => c.fips) ?? []);
  const cited = homes.filter((h) => h.citationCount > 0);
  const counts = new Map<string, number>();
  for (const h of cited) if (alerted.has(h.countyFips)) counts.set(h.countyFips, (counts.get(h.countyFips) ?? 0) + 1);
  const alertedCounties = [...alerted]
    .map((fips) => ({ fips, label: countyLabel(names, fips), cited: counts.get(fips) ?? 0 }))
    .sort((a, b) => b.cited - a.cited || a.label.localeCompare(b.label));

  const fips = countyParam && /^\d{5}$/.test(countyParam) ? countyParam : null;
  const picked = fips ? cited.filter((h) => h.countyFips === fips) : cited.filter((h) => alerted.has(h.countyFips));
  const rows = sortHomes(picked).map((home) => ({ home, county: countyLabel(names, home.countyFips) }));
  return {
    rows,
    scope: fips ? countyLabel(names, fips) : "All counties under a winter alert",
    asOf: alertData?.alerts.asOf ?? null,
    sample: sample || (alertData?.sample ?? false),
    alertedCounties,
    unknownCounty: countyParam !== undefined && fips === null,
  };
}

/** Stop spreadsheets from running text that starts with = + - or @ as a formula. */
function csvCell(value: string | number | null): string {
  const text = value === null ? "" : String(value);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCsv(list: ResponderList): string {
  const head = ["Home", "City", "State", "County", "Beds", "Residents per day", "Cited for", "Called", "Notes"];
  const lines = list.rows.map(({ home, county }) =>
    [home.name, home.city, home.state, county, home.beds, home.residents, home.tags.join(" "), "", ""].map(csvCell).join(","),
  );
  return [head.join(","), ...lines].join("\r\n") + "\r\n";
}
