import { loadAlertsWithAreas } from "@/app/api/v1/_lib/alerts";
import { joinAlerts } from "@/lib/data";
import { countyMap, homeMaps, type MapData } from "@/lib/ui/map";
import { renderMapSvg } from "@/lib/ui/map-svg";

const VIEW = /^(region|us|\d{5})\.svg$/;

/** Same 5-minute rhythm as the alerts; a stale copy is fine while a new one is made. */
const CACHE = "public, max-age=60, s-maxage=300, stale-while-revalidate=3600";
/** Pages ask with ?v=<alerts time>, so a changed map has a new address: browsers may keep this one for a year. */
const CACHE_VERSIONED = "public, max-age=31536000, s-maxage=300, stale-while-revalidate=3600, immutable";

/**
 * Map pictures for the pages: /map/region.svg and /map/us.svg (home page), /map/<county code>.svg (county page).
 * Pages link them with ?v=<alerts time> so a new alert set gets a fresh picture.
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
  // Only call the picture "forever" when the address names the same alerts time this picture was built from;
  // otherwise this server is a refresh behind the page and the short cache keeps a stale picture from sticking.
  const v = new URL(req.url).searchParams.get("v") ?? "";
  const versioned = v !== "" && v === (alerts.asOf ?? "");
  return new Response(renderMapSvg(map), {
    headers: { "content-type": "image/svg+xml; charset=utf-8", "cache-control": versioned ? CACHE_VERSIONED : CACHE },
  });
}
