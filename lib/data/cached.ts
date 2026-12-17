import { cacheLife } from "next/cache";
import { fetchNwsAlerts } from "@/lib/alerts";
import { resolveAlerts } from "./alerts";

/**
 * Tonight's alerts, cached 5 minutes like the NWS route. Next-only (uses "use cache").
 * Live NWS first (lib/alerts), then the saved snapshot if NWS is slow or down.
 */
export async function loadAlerts() {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  return resolveAlerts(() => fetchNwsAlerts());
}
