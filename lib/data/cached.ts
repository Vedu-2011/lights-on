import { cacheLife } from "next/cache";
import { resolveAlerts } from "./alerts";

/**
 * Tonight's alerts, cached 5 minutes like the NWS route. Next-only (uses "use cache").
 * Live source: none wired yet. When lib/alerts (alerts lane) lands on next, pass its fetchNwsAlerts here.
 */
export async function loadAlerts() {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  return resolveAlerts(null);
}
