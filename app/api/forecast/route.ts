import { handleForecast } from "../../../lib/forecast/handler";
import { loadHomeIndex } from "../../../lib/forecast/homes";

/** Tonight's NWS forecast for one county (?fips=) or one home (?ccn=). Never throws to the visitor. */
export async function GET(request: Request): Promise<Response> {
  try {
    return await handleForecast(new URL(request.url), loadHomeIndex());
  } catch {
    return Response.json(
      { error: "Tonight's forecast is unavailable right now." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
