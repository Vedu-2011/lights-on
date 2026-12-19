import { loadAlertsWithAreas } from "@/app/api/v1/_lib/alerts";
import { joinAlerts } from "@/lib/data";
import { countyMap, homeMaps, type MapData } from "@/lib/ui/map";
import { renderMapSvg } from "@/lib/ui/map-svg";
import { mapCacheHeader } from "./cache";

const VIEW = /^(region|us|\d{5})\.svg$/;

/**
 * Map pictures for the pages: /map/region.svg and /map/us.svg (home page), /map/<county code>.svg (county page).
 * Pages link them with ?v=<alerts time> so a new alert set gets a fresh picture (and a matching ?v= is cached for a year).
 */
export async function GET(req: Request, ctx: { params: Promise<{ view: string }> }) {
  const { view } = await ctx.params;
  const m = VIEW.exec(view);
  if (!m) return new Response("No such map.", { status: 404 });
  // Same alerts and areas as the home page, so the county labels follow the same order as its list.
  const alerts = await loadAlertsWithAreas();
  const alertFips = alerts.counties.map((c) => c.fips);
  let map: MapData | null;
  if (m[1] === "region" || m[1] === "us") {
    const maps = homeMaps(joinAlerts(alerts.counties, undefined, alerts.areas));
    map = m[1] === "region" ? maps.regionMap : maps.usMap;
  } else {
    map = countyMap(alertFips, m[1]);
  }
  if (!map) return new Response("No map shape for this place.", { status: 404 });
  return new Response(renderMapSvg(map), {
    headers: { "content-type": "image/svg+xml; charset=utf-8", "cache-control": mapCacheHeader(req.url, alerts.asOf) },
  });
}
