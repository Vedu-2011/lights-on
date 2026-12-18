import type { CountyForecastResponse, HomeForecastResponse, Precision, Tonight } from "./schema";

export const UNAVAILABLE_TEXT = "Tonight's forecast is unavailable right now.";

/** −4 with a real minus sign, so screen readers say "minus". */
export function degrees(n: number): string {
  const r = Math.round(n);
  return `${r < 0 ? "\u2212" : ""}${Math.abs(r)}°F`;
}

/** "2:15 PM CST" in the home's own time zone. */
export function issuedTime(iso: string, timeZone: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit", timeZoneName: "short" }).format(d);
  } catch {
    return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", hour: "numeric", minute: "2-digit", timeZoneName: "short" }).format(d);
  }
}

function hourOnly(iso: string, timeZone: string): string {
  const d = new Date(iso);
  try {
    return new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric" }).format(d);
  } catch {
    return "";
  }
}

/** "Tonight" for an evening run; NWS sometimes says "Overnight" late at night. */
function lead(periodName: string): string {
  return /overnight/i.test(periodName) ? "Overnight" : "Tonight";
}

export interface ForecastLine {
  main: string;
  source: string;
  note: string | null;
}

const PRECISION_NOTE: Record<Precision, string | null> = {
  home: null,
  area: "Forecast for this part of the county, the same one the county page shows.",
  county: "Forecast for the county, not the exact building.",
};

export function homeLine(res: HomeForecastResponse): ForecastLine | null {
  if (res.status !== "ok" || !res.forecast) return null;
  const t = res.forecast;
  const parts = [`${lead(t.periodName)}: low ${degrees(t.low)}`];
  if (t.windChill !== null) parts.push(`wind chill ${degrees(t.windChill)}`);
  return {
    main: parts.join(", "),
    source: `NWS forecast issued ${issuedTime(t.issued, t.timeZone)}`,
    note: res.precision ? PRECISION_NOTE[res.precision] : null,
  };
}

export function countyLine(res: CountyForecastResponse): ForecastLine | null {
  const s = res.summary;
  if (res.status === "unavailable" || !s) return null;
  const range = s.lowMin === s.lowMax ? `low ${degrees(s.lowMin)}` : `lows ${degrees(s.lowMin)} to ${degrees(s.lowMax)}`;
  const parts = [`${lead(res.areas[0]?.forecast.periodName ?? "")} near these homes: ${range}`];
  if (s.windChillMin !== null) parts.push(`wind chill as low as ${degrees(s.windChillMin)}`);
  const missing = res.homesTotal - res.homesCovered;
  return {
    main: parts.join(", "),
    source: `NWS forecast issued ${issuedTime(s.issued, s.timeZone)}`,
    note: missing > 0 ? `No forecast came back for ${missing} of ${res.homesTotal} homes.` : null,
  };
}

/**
 * Optional extra for the home page: "Coldest around 6 AM."
 * Only when the hourly forecast agrees with the official low; NWS hourly and period numbers can differ,
 * and two different "lows" on one line would confuse people.
 */
export function coldestText(t: Tonight): string | null {
  if (!t.coldestHour || Math.round(t.coldestHour.temp) !== Math.round(t.low)) return null;
  const hour = hourOnly(t.coldestHour.time, t.timeZone);
  return hour ? `Coldest around ${hour}.` : null;
}
