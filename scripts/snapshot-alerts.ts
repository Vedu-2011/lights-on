import { randomUUID } from "node:crypto";
import { rename, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fetchNwsAlerts } from "../lib/alerts/index";

async function main() {
  const live = await fetchNwsAlerts();
  const destination = resolve("public-data/alerts-snapshot.json");
  const staging = `${destination}.${randomUUID()}.tmp`;
  const snapshot = { asOf: live.asOf, source: "snapshot", counties: live.counties };
  await writeFile(staging, JSON.stringify(snapshot, null, 2) + "\n", { flag: "wx" });
  await rename(staging, destination);
  console.log(`Saved ${snapshot.counties.length} counties as of ${snapshot.asOf}`);
}

main().catch((error: unknown) => {
  console.error("Could not refresh the NWS snapshot:", error);
  process.exitCode = 1;
});
