import type { HomeIndex } from "./homes";
import { ForecastResponseSchema, type ForecastResponse } from "./schema";
import { forecastForCounty, forecastForHome, type ForecastDeps } from "./service";

const FIPS = /^\d{5}$/;
const CCN = /^[0-9A-Z]{6}$/;
/** Good answers can sit in the CDN for 15 min (forecast cache is 30); misses retry after 1 min. */
const CACHE_OK = "public, s-maxage=900, stale-while-revalidate=900";
const CACHE_MISS = "public, s-maxage=60";

function json(body: unknown, status: number, cache = "no-store"): Response {
  return Response.json(body, { status, headers: { "Cache-Control": cache } });
}

function reply(result: ForecastResponse): Response {
  const parsed = ForecastResponseSchema.parse(result);
  return json(parsed, 200, parsed.status === "unavailable" ? CACHE_MISS : CACHE_OK);
}

/** GET /api/forecast?fips=<5 digits> or ?ccn=<6 chars>. */
export async function handleForecast(url: URL, index: HomeIndex, deps: ForecastDeps = {}): Promise<Response> {
  const fips = url.searchParams.get("fips");
  const ccn = url.searchParams.get("ccn")?.toUpperCase() ?? null;

  if ((fips === null) === (ccn === null)) {
    return json({ error: "Ask for one county (?fips=<5-number county code>) or one home (?ccn=<6-character home ID>)." }, 400);
  }

  if (ccn !== null) {
    if (!CCN.test(ccn)) return json({ error: "A home ID is 6 letters or numbers." }, 400);
    const home = index.byCcn.get(ccn);
    if (!home) return json({ error: "No home with that ID." }, 404);
    return reply(await forecastForHome(home, index.byCounty.get(home.countyFips) ?? [], deps));
  }

  if (!FIPS.test(fips ?? "")) return json({ error: "A county code is 5 numbers." }, 400);
  const homes = index.byCounty.get(fips as string);
  if (!homes?.length) return json({ error: "No homes listed in that county." }, 404);
  return reply(await forecastForCounty(fips as string, homes, deps));
}
