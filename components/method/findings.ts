import { z } from "zod";
import { readJson } from "@/lib/data/files";

const FindingSchema = z.object({
  id: z.string(),
  title: z.string(),
  sentence: z.string(),
  caution: z.string(),
  query: z.string(),
  strongest: z.boolean().optional(),
});

const FindingsFileSchema = z
  .object({
    release: z.string(),
    definitions: z.array(z.string()),
    findings: z.array(FindingSchema).min(1),
  })
  .passthrough();

export type Finding = z.infer<typeof FindingSchema>;
export type FindingsFile = { release: string; definitions: string[]; findings: Finding[] };

/** Findings written by the pipeline (scripts/findings.ts → public-data/findings.json). Null when the file is missing or bad. */
export function loadFindings(): FindingsFile | null {
  const parsed = FindingsFileSchema.safeParse(readJson("findings.json"));
  if (!parsed.success) return null;
  const { release, definitions, findings } = parsed.data;
  return { release, definitions, findings };
}
