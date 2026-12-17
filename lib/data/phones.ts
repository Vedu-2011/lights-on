import { z } from "zod";
import type { Home } from "@/lib/schema";
import { dataSource, readJson } from "./files";

const PhonesSchema = z.record(z.string(), z.string());
let memo: { key: unknown; phones: Record<string, string> } | null = null;

/** public-data/phones.json from hs3: CCN -> the home's own 10-digit business phone (CMS Provider Info). */
function phones(): Record<string, string> {
  if (dataSource() !== "real") return {};
  const raw = readJson("phones.json");
  if (raw === null) return {};
  if (memo && memo.key === raw) return memo.phones;
  const parsed = PhonesSchema.safeParse(raw);
  memo = { key: raw, phones: parsed.success ? parsed.data : {} };
  return memo.phones;
}

/** The home's public phone (10 digits) or null. Uses home.phone if the homes file ever carries it. */
export function phoneFor(home: Pick<Home, "ccn" | "phone">): string | null {
  const p = home.phone ?? phones()[home.ccn] ?? null;
  return p && /^\d{10}$/.test(p) ? p : null;
}
