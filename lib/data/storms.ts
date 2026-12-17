import { z } from "zod";
import { AlertsResponseSchema } from "@/lib/schema";
import { readJson } from "./files";

export const StormSchema = AlertsResponseSchema.extend({ id: z.string(), title: z.string() }).passthrough();
export type Storm = z.infer<typeof StormSchema>;

/** A saved past storm (public-data/storms/<id>.json, from the alerts lane). Null if missing or malformed. */
export function loadStorm(id: string): Storm | null {
  if (!/^[a-z0-9-]{1,40}$/.test(id)) return null;
  const parsed = StormSchema.safeParse(readJson(`storms/${id}.json`));
  return parsed.success ? parsed.data : null;
}
