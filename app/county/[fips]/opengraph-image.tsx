import { countySummary, formatDay, isKnownPlace, loadMeta } from "@/lib/data";
import { loadAlerts } from "@/lib/data/cached";
import { OG_SIZE, OG_TYPE, shareImage } from "@/lib/ui/og-card";
import { countyShare } from "@/lib/ui/share";

export const alt = "Lights On county card: nursing homes in this county and how many were cited for emergency power or emergency supplies";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

const FIPS = /^\d{5}$/;
const NOT_FOUND = { kicker: "Lights On", sentence: "County not found.", foot: "" };

export default async function Image({ params }: { params: Promise<{ fips: string }> }) {
  const { fips } = await params;
  const release = loadMeta().release;
  const day = release ? formatDay(release) : null;
  if (!FIPS.test(fips)) return shareImage(NOT_FOUND);
  const alerts = await loadAlerts();
  const alert = alerts.counties.find((c) => c.fips === fips) ?? null;
  const c = countySummary(fips, alert);
  if (c.homes.length === 0 && !alert && !isKnownPlace(fips)) return shareImage(NOT_FOUND);
  return shareImage(
    countyShare({ countyFull: c.countyFull, stateName: c.stateName, homes: c.homes.length, lampCited: c.lampCited }, alert?.headline ?? null, alerts.source, day),
  );
}
