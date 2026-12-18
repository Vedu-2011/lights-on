import { homeByCcn } from "@/lib/data";
import { loadAlertsWithAreas } from "../../_lib/alerts";
import { homeBody } from "../../_lib/build";
import { apiError, apiJson, apiOptions, CACHE_LIVE, serve } from "../../_lib/http";
import { CcnParam, HomeBodySchema } from "../../_lib/schemas";

type Ctx = { params: Promise<{ ccn: string }> };

/** One home: its power and heat citations, what CMS says about fixing each, and tonight's alert for its county. */
export async function GET(_req: Request, { params }: Ctx): Promise<Response> {
  return serve(async () => {
    const parsed = CcnParam.safeParse((await params).ccn);
    if (!parsed.success) return apiError(400, "bad_request", parsed.error.issues[0].message);
    const home = homeByCcn(parsed.data);
    if (!home) return apiError(404, "not_found", `No nursing home with id ${parsed.data} in the CMS file.`);
    return apiJson(HomeBodySchema, homeBody(home, await loadAlertsWithAreas()), CACHE_LIVE);
  });
}

export const OPTIONS = apiOptions;
