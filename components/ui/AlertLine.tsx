import type { CountyAlert } from "@/lib/schema";
import { countyLevel, formatStamp } from "@/lib/data";

/**
 * One county's alerts. `expires` is the latest end time across all listed events, so with more than one
 * event it is labelled as when the last one ends, not as the headline's end.
 */
/** `savedAt` = the saved NWS copy's time, set only when the page shows the saved copy (live feed down). */
type Props = { alert: CountyAlert; prefix?: string; savedAt?: string | null; note?: string };

export function AlertLine({ alert, prefix = "", savedAt = null, note }: Props) {
  const others = alert.events.filter((e) => e !== alert.headline);
  return (
    // data-level picks the NWS hazard color square (globals.css), same key as the home page board.
    <p className="alertline" data-level={countyLevel(alert)}>
      <span>
        {prefix && /^[AEIOU]/i.test(alert.headline) ? prefix.replace(/ a $/, " an ") : prefix}
        {alert.headline}
      </span>{" "}
      {others.length ? `· also ${others.join(", ")} · the last one ends ` : "until "}
      <time className="nowrap" dateTime={alert.expires}>{formatStamp(alert.expires)}</time>
      {savedAt ? ` · from the last saved NWS copy (${formatStamp(savedAt)}), may have ended` : ""}
      {note ? ` · ${note}` : ""}
    </p>
  );
}
