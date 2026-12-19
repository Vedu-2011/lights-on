import { citationsFor } from "@/lib/data/citations";
import { isCited } from "@/lib/data/cited";
import { homeName, titleCase } from "@/lib/data/format";
import { loadHomes } from "@/lib/data/homes";
import type { FindRowWire } from "@/components/find/search";

/**
 * The small list /find searches in the browser: one short row per home, built once at build time from the CMS files.
 * Name, city and ZIP for search; the cited flag; and the newest power or heat citation CMS lists for the home.
 */
export function GET() {
  const rows: FindRowWire[] = loadHomes().map((h) => {
    const newest = citationsFor(h)[0];
    return [h.ccn, homeName(h.name), titleCase(h.city), h.state, h.zip, isCited(h) ? 1 : 0, newest?.tag ?? "", newest?.date ?? ""];
  });
  return Response.json(rows, { headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" } });
}
