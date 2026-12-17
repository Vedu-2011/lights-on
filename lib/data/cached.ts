import { cacheLife } from "next/cache";
import { fetchAlerts } from "./alerts";

/** Cached for 5 minutes, same as the NWS route. Next-only (uses "use cache"). */
export async function loadAlerts() {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  return fetchAlerts();
}
