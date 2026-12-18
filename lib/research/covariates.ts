import { dataSource, readJson } from "@/lib/data/files";
import { CovariatesFileSchema, type Covariates } from "../../pipeline/covariates";

/** "For profit - Corporation" -> "for-profit". CMS writes the group first; anything else is left empty rather than guessed. */
export function ownershipGroup(ownership: string): "for-profit" | "non-profit" | "government" | "" {
  const first = ownership.split(" - ")[0].trim().toLowerCase();
  if (first === "for profit") return "for-profit";
  if (first === "non profit") return "non-profit";
  if (first === "government") return "government";
  return "";
}

let memo: { key: unknown; value: Record<string, Covariates> } | null = null;

/** public-data/covariates.json: CCN -> ownership, chain, urban (CMS Provider Info). Real data only; a missing or bad file throws, so the dataset never ships six silent blanks. */
export function loadCovariates(): Record<string, Covariates> {
  if (dataSource() !== "real") return {};
  const raw = readJson("covariates.json");
  if (raw === null) throw new Error("public-data/covariates.json is missing or unreadable (run scripts/covariates.ts or a refresh)");
  if (memo && memo.key === raw) return memo.value;
  const parsed = CovariatesFileSchema.safeParse(raw);
  if (!parsed.success) throw new Error(`public-data/covariates.json does not match its schema: ${parsed.error.issues[0]?.message ?? "unknown"}`);
  memo = { key: raw, value: parsed.data };
  return memo.value;
}
