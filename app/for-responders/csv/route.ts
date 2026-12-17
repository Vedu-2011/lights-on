import { buildResponderList, toCsv } from "@/components/storm/responders";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const county = new URL(request.url).searchParams.get("county") ?? undefined;
  const list = await buildResponderList(county);
  return new Response(toCsv(list), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="lights-on-call-list.csv"',
      "cache-control": "no-store",
    },
  });
}
