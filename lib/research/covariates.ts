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

/** public-data/covariates.json: CCN -> ownership, chain, urban (CMS Provider Info). Empty when the file is missing or bad. */
export function loadCovariates(): Record<string, Covariates> {
  if (dataSource() !== "real") return {};
  const raw = readJson("covariates.json");
  if (raw === null) return {};
  if (memo && memo.key === raw) return memo.value;
  const parsed = CovariatesFileSchema.safeParse(raw);
  memo = { key: raw, value: parsed.success ? parsed.data : {} };
  return memo.value;
}
