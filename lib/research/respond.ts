import { connection } from "next/server";
import { CITATION_COLUMNS, HOME_COLUMNS, type CitationRow, type Column, type HomeRow } from "./columns";
import { toCsv } from "./csv";
import { buildMeta, datasetVersion, loadCitationRows, loadHomeRows } from "./dataset";
import { loadMeta } from "@/lib/data/meta";

export type DatasetFile = "homes" | "citations";
export type DatasetFormat = "csv" | "json";

const CACHE = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800";
const CORS = { "Access-Control-Allow-Origin": "*" } as const;

/** ?format=csv (default) or ?format=json. Anything else is a friendly 400. */
export function parseFormat(url: string): DatasetFormat | null {
  const raw = new URL(url).searchParams.get("format");
  if (raw === null || raw === "csv") return "csv";
  return raw === "json" ? "json" : null;
}

function plain(status: number, text: string): Response {
  return new Response(text + "\n", { status, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", ...CORS } });
}

/** Version and release go in headers too, so a script can read them without opening the file. */
function versionHeaders(release: string): Record<string, string> {
  return { "x-lights-on-dataset-version": datasetVersion(release), "x-lights-on-cms-release": release };
}

function respond(file: DatasetFile, columns: readonly Column[], rows: (HomeRow | CitationRow)[], format: DatasetFormat): Response {
  const release = loadMeta().release;
  const base = { "cache-control": CACHE, ...CORS, ...versionHeaders(release) };
  if (format === "json") {
    return Response.json({ meta: buildMeta(file, rows.length), rows }, { headers: base });
  }
  const filename = `lights-on-${file}-${release}.csv`;
  return new Response(toCsv(columns, rows as Record<string, string | number | boolean | null>[]), {
    headers: { ...base, "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${filename}"` },
  });
}

/** Shared GET for both files. Runs at request time; a crash becomes a friendly 500 and is logged on the server only. */
export async function serveDataset(request: Request, file: DatasetFile): Promise<Response> {
  await connection();
  const format = parseFormat(request.url);
  if (format === null) return plain(400, "Use ?format=csv or ?format=json. CSV is the default.");
  try {
    return file === "homes"
      ? respond("homes", HOME_COLUMNS, loadHomeRows(), format)
      : respond("citations", CITATION_COLUMNS, loadCitationRows(), format);
  } catch (err) {
    console.error("[research/dataset]", err);
    return plain(500, "Something went wrong on our side. Please try again in a minute.");
  }
}
