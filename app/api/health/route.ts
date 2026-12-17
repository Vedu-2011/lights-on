import { buildHealth } from "../../../lib/alerts/health";
import { loadAlerts } from "../../../lib/data/cached";
import { loadMeta } from "../../../lib/data/meta";

const NO_STORE = { "Cache-Control": "no-store" };

/** What the site is running on right now: alerts source and time, counties, CMS release. Never throws. */
export async function GET(): Promise<Response> {
  const [alerts, meta] = await Promise.all([
    loadAlerts().catch(() => ({ source: "none" as const, asOf: null, counties: [] })),
    Promise.resolve().then(loadMeta).catch(() => null),
  ]);
  return Response.json(buildHealth(alerts, meta), { headers: NO_STORE });
}
