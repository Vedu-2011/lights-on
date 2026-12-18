import { formatDay, formatStamp, joinAlerts, loadMeta } from "@/lib/data";
import { loadAlerts } from "@/lib/data/cached";
import { OG_SIZE, OG_TYPE, shareImage } from "@/lib/ui/og-card";
import { tonightShare } from "@/lib/ui/share";

export const alt = "Lights On: nursing homes inside tonight's winter alerts, and how many were cited for emergency power or heat";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

export default async function Image() {
  const alerts = await loadAlerts();
  const t = joinAlerts(alerts.counties).totals;
  const release = loadMeta().release;
  return shareImage(tonightShare(t, alerts.source, alerts.asOf ? formatStamp(alerts.asOf) : null, release ? formatDay(release) : null));
}
