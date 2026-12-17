import { MetaSchema, type Meta } from "@/lib/schema";
import { readFirst } from "./files";

export function loadMeta(): Meta {
  const hit = readFirst(["meta.json", "sample/meta.json"]);
  if (!hit) throw new Error("meta.json is missing from public-data/ and public-data/sample/");
  return MetaSchema.parse(hit.value);
}

/** CMS file id -> plain name, for the footer receipt. */
export const fileNames: Record<string, string> = {
  "4pq5-n9py": "CMS Provider Information",
  "ifjz-ge4w": "CMS Fire Safety Deficiencies",
  "r5ix-sfxw": "CMS Health Deficiencies",
};
