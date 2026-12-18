import { serveDataset } from "@/lib/research/respond";

/** One row per nursing home. ?format=csv (default) or ?format=json. Columns: docs/DATA-DICTIONARY.md. */
export async function GET(request: Request) {
  return serveDataset(request, "homes");
}
