import { homesInCounty, isKnownPlace } from "@/lib/data";
import { loadAlertsWithAreas } from "../../_lib/alerts";
import { countyBody } from "../../_lib/build";
import { apiError, apiJson, apiOptions, CACHE_LIVE, serve } from "../../_lib/http";
import { CountyBodySchema, FipsParam } from "../../_lib/schemas";

type Ctx = { params: Promise<{ fips: string }> };

/** Every home in one county, in call order, with tonight's alert for that county (or null). */
export async function GET(_req: Request, { params }: Ctx): Promise<Response> {
  return serve(async () => {
    const parsed = FipsParam.safeParse((await params).fips);
    if (!parsed.success) return apiError(400, "bad_request", parsed.error.issues[0].message);
    const fips = parsed.data;
    if (!isKnownPlace(fips) && homesInCounty(fips).length === 0) {
      return apiError(404, "not_found", `No county with id ${fips}.`);
    }
    return apiJson(CountyBodySchema, countyBody(fips, await loadAlertsWithAreas()), CACHE_LIVE);
  });
}

export const OPTIONS = apiOptions;
