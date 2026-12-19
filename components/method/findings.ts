import { z } from "zod";
import { readJson } from "@/lib/data/files";
import { WITHIN_STATE_DETAIL, WITHIN_STATE_SENTENCE } from "@/components/research/within-state";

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
  return { release, definitions, findings: findings.map(withinState) };
}

/**
 * The pipeline's winter-county finding still states the all-states split (states mixed). Planner decision Dec 18:
 * show the inside-each-state comparison instead (hs6 VALIDATION-3). The query stays, since it is how the two groups
 * are made. Remove this once scripts/findings.ts writes the same words.
 */
function withinState(f: Finding): Finding {
  if (f.id !== "winter-counties") return f;
  return {
    ...f,
    title: "Homes in counties with 3 or more kinds of winter alerts, compared inside each state",
    sentence: WITHIN_STATE_SENTENCE,
    caution: WITHIN_STATE_DETAIL,
    query: `${f.query}\n-- Then the same count per state (add h.state to the SELECT and GROUP BY h.state, winter or not), keep the\n-- 19 states with 20+ homes in both groups, and combine them state by state (Mantel-Haenszel), so states are never mixed.`,
  };
}
