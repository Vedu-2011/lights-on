import { loadAlerts } from "@/lib/data/cached";
import { dataSource } from "@/lib/data/files";
import { formatDay, formatStamp } from "@/lib/data/format";
import { loadMeta } from "@/lib/data/meta";

export async function DataStrip() {
  const [alerts, meta] = [await loadAlerts(), loadMeta()];
  if (dataSource() === "sample") {
    return (
      <aside className="strip" aria-label="Data dates">
        <div className="wrap">
          <span>
            <b>Made-up sample data.</b> The real CMS and NWS files are not loaded in this copy.
          </span>
        </div>
      </aside>
    );
  }
  return (
    <aside className="strip" aria-label="Data dates">
      <div className="wrap">
        <span>
          {alerts.asOf ? (
            <>
              NWS alerts as of <b>{formatStamp(alerts.asOf)}</b>
              {alerts.source === "snapshot" ? " (saved copy)" : ""}
            </>
          ) : (
            <>NWS alerts: <b>not available right now</b></>
          )}
        </span>
        <span>
          CMS inspection data released <b>{formatDay(meta.release)}</b>
        </span>
      </div>
    </aside>
  );
}
