import { buildResponderList, isKnownCounty, toCsv } from "@/components/storm/responders";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const county = params.get("county") || null;
  if (county !== null && !isKnownCounty(county)) {
    return new Response("That county code is not one I know. Use a 5-digit county code like 53033, or leave county off for every county under a winter alert.\n", {
      status: 400,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
  const list = await buildResponderList(county ?? undefined);
  return new Response(toCsv(list), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="lights-on-call-list.csv"',
      "cache-control": "no-store",
    },
  });
}
