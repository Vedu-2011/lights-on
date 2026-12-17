import type { CountyAlert } from "@/lib/schema";
import { formatStamp } from "@/lib/data";

export function AlertLine({ alert, prefix = "" }: { alert: CountyAlert; prefix?: string }) {
  const others = alert.events.filter((e) => e !== alert.headline);
  return (
    <p className="alertline">
      <span>
        {prefix}
        {alert.headline}
      </span>{" "}
      until {formatStamp(alert.expires)}
      {others.length ? ` · also ${others.join(", ")}` : ""}
    </p>
  );
}
