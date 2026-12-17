import { cacheLife } from "next/cache";
import { fetchNwsAlerts } from "../../../lib/alerts";
import { AlertsResponseSchema, type AlertsResponse } from "../../../lib/schema";
import snapshot from "../../../public-data/alerts-snapshot.json";

const fallback: AlertsResponse = AlertsResponseSchema.parse({
  ...snapshot,
  source: "snapshot",
});

async function getAlerts(): Promise<AlertsResponse> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 600 });

  try {
    return AlertsResponseSchema.parse(await fetchNwsAlerts());
  } catch {
    return fallback;
  }
}

export async function GET(): Promise<Response> {
  return Response.json(await getAlerts());
}
