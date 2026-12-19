"use client";

import { useSyncExternalStore } from "react";

const noSubscribe = () => () => {};

/** "Fri Dec 18, 9:41 AM EST" in the reader's own time zone. */
export function localStamp(iso: string, timeZone?: string): string | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const day = new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short", month: "short", day: "numeric" }).format(d);
  const time = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit", timeZoneName: "short" }).format(d);
  return `${day.replace(",", "")}, ${time}`;
}

/**
 * Shows the server's Pacific time first (works with JavaScript off), then the reader's local time after the page loads.
 * `fallback` = the server text, e.g. "Fri Dec 18, 9:41 AM PT".
 */
export function LocalStamp({ iso, fallback }: { iso: string; fallback: string }) {
  const local = useSyncExternalStore(
    noSubscribe,
    () => localStamp(iso),
    () => null,
  );
  return (
    <time dateTime={iso} suppressHydrationWarning>
      {local ?? fallback}
    </time>
  );
}
