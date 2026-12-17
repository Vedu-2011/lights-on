import type { CountyAlert } from "@/lib/schema";
import { formatStamp } from "@/lib/data";

/**
 * One county's alerts. `expires` is the latest end time across all listed events, so with more than one
 * event it is labelled as when the last one ends, not as the headline's end.
 */
type Props = { alert: CountyAlert; prefix?: string; saved?: boolean; note?: string };

export function AlertLine({ alert, prefix = "", saved = false, note }: Props) {
  const others = alert.events.filter((e) => e !== alert.headline);
  return (
    <p className="alertline">
      <span>
        {prefix}
        {alert.headline}
      </span>{" "}
      {others.length ? `· also ${others.join(", ")} · the last one ends ` : "until "}
      {formatStamp(alert.expires)}
      {saved ? " · from the last saved NWS copy, may have ended" : ""}
      {note ? ` · ${note}` : ""}
    </p>
  );
}
