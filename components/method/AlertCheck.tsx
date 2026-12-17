import { loadAlerts } from "@/lib/data/cached";
import { formatStamp, plural } from "@/lib/data/format";

/** The /method alerts line, read from the same alert loader as the header strip (never a hardcoded check). */
export async function AlertCheck() {
  const alerts = await loadAlerts();
  if (alerts.source === "sample") return <>This copy uses made-up sample alerts.</>;
  if (!alerts.asOf) return <>The alerts service and the saved copy are both unavailable right now.</>;
  const counties = new Set(alerts.counties.map((c) => c.fips)).size;
  const saved = alerts.source === "snapshot" ? " in the last saved copy" : "";
  return (
    <>
      As of {formatStamp(alerts.asOf)}, it listed {plural(counties, "county", "counties")} under a winter alert{saved}.
    </>
  );
}
