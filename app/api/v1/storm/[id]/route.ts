import { loadStorm } from "@/lib/data";
import { stormBody } from "../../_lib/build";
import { apiError, apiJson, apiOptions, CACHE_PAST, serve } from "../../_lib/http";
import { StormBodySchema, StormParam } from "../../_lib/schemas";

type Ctx = { params: Promise<{ id: string }> };

/** A saved past storm (uri-2021, elliott-2022, jan-2024-cold): the counties it covered, joined to today's CMS file. */
export async function GET(_req: Request, { params }: Ctx): Promise<Response> {
  return serve(async () => {
    const parsed = StormParam.safeParse((await params).id);
    if (!parsed.success) return apiError(400, "bad_request", parsed.error.issues[0].message);
    const storm = loadStorm(parsed.data);
    if (!storm) return apiError(404, "not_found", `No saved storm with id ${parsed.data}. Try uri-2021, elliott-2022 or jan-2024-cold.`);
    return apiJson(StormBodySchema, stormBody(storm), CACHE_PAST);
  });
}

export const OPTIONS = apiOptions;
