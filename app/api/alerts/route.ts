import { cacheLife } from "next/cache";
import { fetchNwsAlerts, LiveAlertsResponseSchema, type LiveAlertsResponse } from "../../../lib/alerts";
import snapshot from "../../../public-data/alerts-snapshot.json";

const fallback: LiveAlertsResponse = LiveAlertsResponseSchema.parse({
  ...snapshot,
  source: "snapshot",
});

async function getAlerts(): Promise<LiveAlertsResponse> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 600 });

  try {
    return LiveAlertsResponseSchema.parse(await fetchNwsAlerts());
  } catch {
    return fallback;
  }
}

export async function GET(): Promise<Response> {
  return Response.json(await getAlerts());
}
