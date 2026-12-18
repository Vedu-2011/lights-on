import { formatDay, formatStamp, joinAlerts, loadMeta } from "@/lib/data";
import { loadAlertsWithAreas } from "@/app/api/v1/_lib/alerts";
import { OG_SIZE, OG_TYPE, shareImage } from "@/lib/ui/og-card";
import { tonightShare } from "@/lib/ui/share";

export const alt = "Lights On: nursing homes inside tonight's warned areas, and how many were cited for emergency power or emergency supplies";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

export default async function Image() {
  // Same alerts and areas as the home page and /api/v1/tonight, so the card's number matches the hero.
  const alerts = await loadAlertsWithAreas();
  const t = joinAlerts(alerts.counties, undefined, alerts.areas).totals;
  const release = loadMeta().release;
  return shareImage(tonightShare(t, alerts.source, alerts.asOf ? formatStamp(alerts.asOf) : null, release ? formatDay(release) : null));
}
