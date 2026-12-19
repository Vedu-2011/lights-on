import { serveDataset } from "@/lib/research/respond";

/** One row per power or emergency-supply citation. ?format=csv (default) or ?format=json. Columns: docs/DATA-DICTIONARY.md. */
export async function GET(request: Request) {
  return serveDataset(request, "citations");
}
