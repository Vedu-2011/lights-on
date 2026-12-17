import { loadAlerts } from "@/lib/data/cached";
import { formatDay, formatStamp } from "@/lib/data/format";
import { loadMeta } from "@/lib/data/meta";

export async function DataStrip() {
  const [alerts, meta] = [await loadAlerts(), loadMeta()];
  return (
    <aside className="strip" aria-label="Data dates">
      <div className="wrap">
        <span>
          NWS alerts as of <b>{formatStamp(alerts.asOf)}</b>
          {alerts.source === "snapshot" ? " (saved copy)" : ""}
        </span>
        <span>
          CMS inspection data released <b>{formatDay(meta.release)}</b>
        </span>
      </div>
    </aside>
  );
}
