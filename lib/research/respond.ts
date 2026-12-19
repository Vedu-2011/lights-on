import { connection } from "next/server";
import { CITATION_COLUMNS, EXPOSURE_COLUMNS, HOME_COLUMNS, type CitationRow, type Column, type ExposureRow, type HomeRow } from "./columns";
import { toCsv } from "./csv";
import { buildMeta, datasetVersion, loadCitationRows, loadHomeRows } from "./dataset";
import { loadExposureRows } from "./exposure-rows";
import { loadMeta } from "@/lib/data/meta";

export type DatasetFile = "homes" | "citations" | "exposure";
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

const ROWS_PER_CHUNK = 500;

/** `{"meta":…,"rows":[…]}` in pieces. The JSON files are 5 to 7 MB, over the ~4.5 MB a serverless reply may hold in one piece, so they stream. */
export function* jsonChunks(meta: unknown, rows: readonly unknown[]): Generator<string> {
  yield `{"meta":${JSON.stringify(meta)},"rows":[`;
  for (let i = 0; i < rows.length; i += ROWS_PER_CHUNK) {
    const part = rows.slice(i, i + ROWS_PER_CHUNK).map((r) => JSON.stringify(r)).join(",");
    yield (i === 0 ? "" : ",") + part;
  }
  yield "]}";
}

function jsonStream(meta: unknown, rows: readonly unknown[]): ReadableStream<Uint8Array> {
  const chunks = jsonChunks(meta, rows);
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      const next = chunks.next();
      if (next.done) controller.close();
      else controller.enqueue(encoder.encode(next.value));
    },
  });
}

function respond(file: DatasetFile, columns: readonly Column[], rows: (HomeRow | CitationRow | ExposureRow)[], format: DatasetFormat): Response {
  const release = loadMeta().release;
  const base = { "cache-control": CACHE, ...CORS, ...versionHeaders(release) };
  if (format === "json") {
    return new Response(jsonStream(buildMeta(file, rows.length), rows), {
      headers: { ...base, "content-type": "application/json; charset=utf-8", "content-disposition": `attachment; filename="lights-on-${file}-${release}.json"` },
    });
  }
  const filename = `lights-on-${file}-${release}.csv`;
  return new Response(toCsv(columns, rows as Record<string, string | number | boolean | null>[]), {
    headers: { ...base, "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${filename}"` },
  });
}

/** Shared GET for the three files. Runs at request time; a crash becomes a friendly 500 and is logged on the server only. */
export async function serveDataset(request: Request, file: DatasetFile): Promise<Response> {
  await connection();
  const format = parseFormat(request.url);
  if (format === null) return plain(400, "Use ?format=csv or ?format=json. CSV is the default.");
  try {
    if (file === "homes") return respond("homes", HOME_COLUMNS, loadHomeRows(), format);
    if (file === "exposure") return respond("exposure", EXPOSURE_COLUMNS, loadExposureRows(), format);
    return respond("citations", CITATION_COLUMNS, loadCitationRows(), format);
  } catch (err) {
    console.error("[research/dataset]", err);
    return plain(500, "Something went wrong on our side. Please try again in a minute.");
  }
}
