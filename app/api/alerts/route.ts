import { fetchNwsAlerts, type AlertsResponse } from "../../../lib/alerts";
import snapshot from "../../../public-data/alerts-snapshot.json";

export const dynamic = "force-static";
export const revalidate = 300;

export async function GET(): Promise<Response> {
  let result: AlertsResponse | typeof snapshot;
  try {
    // The route output is cached. Consult NWS again whenever Next rebuilds it.
    result = await fetchNwsAlerts();
  } catch {
    result = snapshot;
  }
  return Response.json(result);
}
