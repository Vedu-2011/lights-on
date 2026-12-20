import Link from "next/link";
import { loadAlerts } from "@/lib/data/cached";
import { formatCount, formatDay, formatStamp } from "@/lib/data/format";
import { dataSource } from "@/lib/data/files";
import { fileNames, loadMeta } from "@/lib/data/meta";

export async function SiteFooter() {
  const [alerts, meta] = [await loadAlerts(), loadMeta()];
  const provider = meta.files.find((f) => f.id === "4pq5-n9py");
  const nextUpdate = meta.files.find((f) => f.nextUpdateDate)?.nextUpdateDate;
  if (dataSource() === "sample") {
    return (
      <footer className="foot">
        <div className="wrap">
          <p>
            <b>In an emergency, call 911.</b> Not affiliated with CMS or the National Weather Service.
          </p>
          <p>This copy shows made-up sample homes and alerts. The real site reads CMS nursing home files and api.weather.gov.</p>
          <p>
            <Link href="/find">Find a home</Link> · <Link href="/developers">For developers</Link> · <Link href="/extension">Chrome extension</Link>
          </p>
        </div>
      </footer>
    );
  }
  const citationFiles = meta.files.filter((f) => f.id !== "4pq5-n9py");
  return (
    <footer className="foot">
      <div className="wrap">
        <p>
          <b>In an emergency, call 911.</b> Not affiliated with CMS or the National Weather Service.
        </p>
        <dl className="receipt">
          <dt>Nursing homes</dt>
          <dd>
            {fileNames["4pq5-n9py"]}, released {formatDay(provider?.release ?? meta.release)} ·{" "}
            {formatCount(meta.counts.homes)} homes
          </dd>
          <dt>Citations</dt>
          <dd>
            {citationFiles.map((f) => fileNames[f.id] ?? f.id).join(" and ") || "CMS deficiency files"} ·{" "}
            {formatCount(meta.counts.citations)} power and emergency-supply citations kept ({formatDay(meta.window.from)} to{" "}
            {formatDay(meta.window.through)})
          </dd>
          <dt>Alerts</dt>
          <dd>
            api.weather.gov/alerts/active ·{" "}
            {alerts.asOf
              ? `${alerts.source === "snapshot" ? "saved copy from" : "checked"} ${formatStamp(alerts.asOf)} · ${formatCount(alerts.counties.length)} counties`
              : "not available right now"}
          </dd>
          {nextUpdate ? (
            <>
              <dt>Next CMS update</dt>
              <dd>{formatDay(nextUpdate)}</dd>
            </>
          ) : null}
        </dl>
        <p>
          Made by Vedhanth for Hackstead: Winterfest, 2026. <Link href="/method">How I check the data</Link> ·{" "}
          <Link href="/find">Find a home</Link> · <Link href="/research">For researchers</Link> · <Link href="/developers">For developers</Link> · <Link href="/extension">Chrome extension</Link>
        </p>
      </div>
    </footer>
  );
}
