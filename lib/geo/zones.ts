import zoneData from "./zone-counties.json";

/**
 * NWS UGC codes name either a county ("TXC201") or a public forecast zone ("TXZ213").
 * Zone → county table: NWS zone/county correlation file bp16ap26.dbx (https://www.weather.gov/gis/ZoneCounty).
 */
const states = zoneData.states as Record<string, string>;
const zones = zoneData.zones as Record<string, string[]>;
const ugcPattern = /^([A-Z]{2})([CZ])(\d{3})$/;

/** County FIPS codes a UGC code covers. Unknown codes return an empty list. */
export function ugcToFips(code: unknown): string[] {
  if (typeof code !== "string") return [];
  const match = ugcPattern.exec(code);
  if (!match) return [];
  const [, state, kind, number] = match;
  if (kind === "Z") return zones[`${state}Z${number}`] ?? [];
  const stateFips = states[state!];
  return stateFips ? [`${stateFips}${number}`] : [];
}
