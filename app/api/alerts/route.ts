import { fetchNwsAlerts } from "../../../lib/alerts";
import { AlertsResponseSchema, type AlertsResponse } from "../../../lib/schema";
import snapshot from "../../../public-data/alerts-snapshot.json";

export const dynamic = "force-static";
export const revalidate = 300;

const fallback: AlertsResponse = AlertsResponseSchema.parse({
  ...snapshot,
  source: "snapshot",
});

export async function GET(): Promise<Response> {
  let alerts: AlertsResponse;
  try {
    alerts = AlertsResponseSchema.parse(await fetchNwsAlerts());
  } catch {
    alerts = fallback;
  }
  return Response.json(alerts);
}
