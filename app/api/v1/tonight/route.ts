import { loadAlertsWithAreas } from "../_lib/alerts";
import { tonightBody } from "../_lib/build";
import { apiJson, apiOptions, CACHE_LIVE, serve } from "../_lib/http";
import { TonightSchema } from "../_lib/schemas";

/** Counties under a winter alert right now, with how many homes and how many are cited. */
export async function GET(): Promise<Response> {
  return serve(async () => apiJson(TonightSchema, tonightBody(await loadAlertsWithAreas()), CACHE_LIVE));
}

export const OPTIONS = apiOptions;
