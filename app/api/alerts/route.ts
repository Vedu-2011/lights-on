import { cacheLife } from "next/cache";
import { connection } from "next/server";
import { CACHE_LIVE, CORS } from "../v1/_lib/http";
import { fetchNwsAlerts, LiveAlertsResponseSchema, type LiveAlertsResponse } from "../../../lib/alerts";
import { resolveAlertsWithPayload } from "../../../lib/data/alerts";
import snapshot from "../../../public-data/alerts-snapshot.json";

const fallback: LiveAlertsResponse = LiveAlertsResponseSchema.parse({
  ...snapshot,
  source: "snapshot",
});

/** Live NWS with the same retry and "last good answer" rules the pages use, then the saved copy. */
async function getAlerts(): Promise<LiveAlertsResponse> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 600 });
  const { payload } = await resolveAlertsWithPayload(() => fetchNwsAlerts());
  const live = LiveAlertsResponseSchema.safeParse(payload);
  return live.success ? live.data : fallback;
}

/** Answered per request and kept 5 minutes by the CDN, never saved as a page (that was an ISR write every 5 minutes). */
export async function GET(): Promise<Response> {
  await connection();
  return Response.json(await getAlerts(), { headers: { ...CORS, "Cache-Control": CACHE_LIVE } });
}
