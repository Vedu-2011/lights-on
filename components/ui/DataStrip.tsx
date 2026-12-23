import { StripAlerts } from "@/components/live/LiveAlerts";
import { dataSource } from "@/lib/data/files";
import { formatDay } from "@/lib/data/format";
import { loadMeta } from "@/lib/data/meta";

/** In every page, so it must never load alerts itself: the alert time comes in after the page (components/live). */
export function DataStrip() {
  const meta = loadMeta();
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
          <StripAlerts />
        </span>
        <span>
          CMS inspection data released <b>{formatDay(meta.release)}</b>
        </span>
      </div>
    </aside>
  );
}
