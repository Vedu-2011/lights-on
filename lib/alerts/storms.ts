import { z } from "zod";
import { AlertsResponseSchema, CountyAlertSchema } from "../schema";

const replayFootprint = AlertsResponseSchema.extend({
  asOf: z.iso.datetime(),
  source: z.literal("snapshot"),
  counties: z.array(CountyAlertSchema.extend({ expires: z.iso.datetime() })),
});

export const StormReplaySchema = replayFootprint.extend({
  id: z.enum(["uri-2021", "elliott-2022", "jan-2024-cold"]),
  title: z.string().min(1),
  meta: z.object({ boundaryNote: z.string().min(1) }),
  steps: z.array(replayFootprint).min(1),
});

export type StormReplay = z.infer<typeof StormReplaySchema>;

export async function loadStormReplay(id: string): Promise<StormReplay | undefined> {
  switch (id) {
    case "uri-2021":
      return StormReplaySchema.parse((await import("../../public-data/storms/uri-2021.json")).default);
    case "elliott-2022":
      return StormReplaySchema.parse((await import("../../public-data/storms/elliott-2022.json")).default);
    case "jan-2024-cold":
      return StormReplaySchema.parse((await import("../../public-data/storms/jan-2024-cold.json")).default);
    default:
      return undefined;
  }
}
