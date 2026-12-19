import { serveDataset } from "@/lib/research/respond";

/** One row per home per saved storm (Uri 2021, Elliott 2022). ?format=csv (default) or ?format=json. Columns: docs/DATA-DICTIONARY.md. */
export async function GET(request: Request) {
  return serveDataset(request, "exposure");
}
