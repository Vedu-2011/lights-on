/** What the live parts say, as plain components with no fetching, so tests can check every wording. */
import Link from "next/link";
import { AlertLine } from "@/components/ui/AlertLine";
import { CITED_WORDS } from "@/lib/data/cited";
import { formatCount, formatStamp, plural } from "@/lib/data/format";
import type { AlertWords, CountyLive, LiveSource, TonightAlerts } from "@/lib/live/parse";
import type { Live } from "@/lib/live/store";

/** In the page HTML until the browser has asked. Reads fine alone, and says where to look with JavaScript off. */
export function Checking() {
  return (
    <>
      Checking tonight&apos;s alerts…
      <noscript> This part needs JavaScript. Without it, use the list on the <Link href="/">front page</Link>.</noscript>
    </>
  );
}

/** The request from this browser failed: could be the visitor's signal, so NWS isn't blamed. */
export const DOWN_WORDS = "I couldn't load tonight's alerts just now, so I can't say if there is an alert here. Reload to try again, or check weather.gov.";

export function noAlertWords(source: LiveSource, asOf: string | null): string {
  if (source === "live" || source === "sample") return "No winter alert here right now.";
  if (source === "snapshot") {
    return `No winter alert here in the last saved NWS copy${asOf ? ` (${formatStamp(asOf)})` : ""}. The live feed did not answer, so this may have changed.`;
  }
  return "The NWS alert feed is not answering right now, so I can't say if there is an alert here.";
}

/** One county's alert line, or a plain sentence when there is none. */
export function CountyAlertView({ live, note }: { live: Live<{ source: LiveSource; asOf: string | null; alert: AlertWords | null }>; note?: string }) {
  if (live.state === "loading") return <p className="alertline"><Checking /></p>;
  if (live.state === "down") return <p className="alertline">{DOWN_WORDS}</p>;
  const { source, asOf, alert } = live.value;
  if (!alert) return <p className="alertline">{noAlertWords(source, asOf)}</p>;
  return <AlertLine alert={alert} prefix="All or part of this county is under a " savedAt={source === "snapshot" ? asOf : null} note={note} />;
}

/**
 * Homes inside the alert's own zones or shape vs every home in the county (JUDGES-PROF round 2, King County WA:
 * a Cascades-only warning covers none of Seattle's homes). Same count as the home page and /api/v1/county.
 */
export function InsideView({ live, county }: { live: CountyLive; county: string }) {
  const { homes: all, inside, insideCited, whole } = live;
  if (!live.alert || all === 0) return null;
  const data = { "data-testid": "county-inside", "data-inside": inside, "data-homes": all, "data-inside-cited": insideCited };
  if (inside === all) {
    return (
      <p className="inside-line" {...data}>
        {whole ? "The alert covers the whole county, so " : ""}
        {all === 1 ? "the home here counts" : `all ${formatCount(all)} homes here count`} as inside the alert area.
      </p>
    );
  }
  const out = all - inside;
  return (
    <p className="inside-line" {...data}>
      Inside the alert area: <strong>{formatCount(inside)}</strong> of {plural(all, "home")}
      {inside > 0 ? (
        <>
          , <em>{formatCount(insideCited)}</em> cited
        </>
      ) : null}
      . The other {formatCount(out)} {out === 1 ? "is" : "are"} in {county} but outside the forecast zones or map shape
      the alert names.
    </p>
  );
}

/** Added to a home's row when its county has an alert but its map point is outside the alert's area. */
export const OUTSIDE_WORDS = " · outside the alert area";

/** Alt-text sentence for the amber dots (homes in an alerted county and cited, anywhere in the map's box). */
export function amberWords(n: number): string {
  return n === 0
    ? `No amber dots: no home on this map is both in an alerted county and ${CITED_WORDS}.`
    : `${n === 1 ? "One amber dot is a home" : `${formatCount(n)} amber dots are homes`} in an alerted county and ${CITED_WORDS}.`;
}

/** Header strip: "NWS alerts as of <time>". */
export function StripView({ live }: { live: Live<TonightAlerts> }) {
  if (live.state === "loading") return <Checking />;
  if (live.state === "down" || !live.value.asOf) return <>NWS alerts: <b>not available right now</b></>;
  return (
    <>
      NWS alerts as of <b>{formatStamp(live.value.asOf)}</b>
      {live.value.source === "snapshot" ? " (saved copy)" : ""}
    </>
  );
}

/** Footer receipt: when the alerts were checked and how many counties they list. */
export function receiptWords(live: Live<TonightAlerts>): string {
  if (live.state === "loading") return "checking tonight's alerts…";
  if (live.state === "down" || !live.value.asOf) return "not available right now";
  const { source, asOf, counties } = live.value;
  return `${source === "snapshot" ? "saved copy from" : "checked"} ${formatStamp(asOf)} · ${plural(counties.length, "county", "counties")}`;
}

/** The /method sentence. */
export function methodWords(live: Live<TonightAlerts>): string {
  if (live.state === "loading") return "Checking tonight's alerts…";
  if (live.state === "down" || !live.value.asOf) return "The alerts service and the saved copy are both unavailable right now.";
  const { source, asOf, counties } = live.value;
  if (source === "sample") return "This copy uses made-up sample alerts.";
  const n = new Set(counties.map((c) => c.fips)).size;
  return `As of ${formatStamp(asOf)}, it listed ${plural(n, "county", "counties")} under a winter alert${source === "snapshot" ? " in the last saved copy" : ""}.`;
}
