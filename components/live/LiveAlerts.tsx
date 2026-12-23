"use client";

import { useEffect, useRef } from "react";
import { StormMap } from "@/components/ui/StormMap";
import type { AlertStamp } from "@/lib/live/parse";
import { setPageStamp, useCounty, useStamp, useTonight } from "@/lib/live/store";
import { amberWords, CountyAlertView, InsideView, methodWords, OUTSIDE_WORDS, receiptWords, StripView } from "./words";

/*
 * Everything that changes with tonight's alerts loads here, after the page. The page HTML must stay free of live alerts:
 * one alert time in the shared header made every page on the site save again every 5 minutes (Vercel ISR writes).
 */

const NoScript = () => <noscript> (needs JavaScript)</noscript>;

export function StripAlerts() {
  return <StripView live={useStamp()} />;
}

/** Put this on a page that lists alerts itself: the strip and footer then show the same check as the list. */
export function PageStamp({ source, asOf, counties }: AlertStamp) {
  useEffect(() => {
    setPageStamp({ source, asOf, counties });
    return () => setPageStamp(null);
  }, [source, asOf, counties]);
  return null;
}

export function ReceiptAlerts() {
  return <>{receiptWords(useStamp())}<NoScript /></>;
}

export function MethodAlerts() {
  return <>{methodWords(useTonight())}<NoScript /></>;
}

/** Home page: the alert on the county this home sits in. */
export function HomeAlert({ fips }: { fips: string }) {
  const live = useTonight();
  const view =
    live.state === "ok"
      ? { state: "ok" as const, value: { source: live.value.source, asOf: live.value.asOf, alert: live.value.counties.find((c) => c.fips === fips) ?? null } }
      : live;
  return (
    <div aria-live="polite">
      <CountyAlertView live={view} note="it may not cover this home's part of the county" />
    </div>
  );
}

/** County page: the alert line above the name. */
export function CountyAlert({ fips }: { fips: string }) {
  return (
    <div aria-live="polite">
      <CountyAlertView live={useCounty(fips)} />
    </div>
  );
}

/** County page: how many homes are inside the alert's own area. */
export function CountyInside({ fips, county }: { fips: string; county: string }) {
  const live = useCounty(fips);
  return live.state === "ok" ? <InsideView live={live.value} county={county} /> : null;
}

/** County list row: says so when this home is outside the alert's area. */
export function OutsideNote({ ccn, fips }: { ccn: string; fips: string }) {
  const live = useCounty(fips);
  return <span data-outside={ccn}>{live.state === "ok" && live.value.outside.includes(ccn) ? OUTSIDE_WORDS : null}</span>;
}

/** The rows under "Show all", sent as one HTML string (see rows.tsx groupsHtml); fills in the same note by hand. */
export function HiddenRows({ fips, html }: { fips: string; html: string }) {
  const box = useRef<HTMLDivElement>(null);
  const live = useCounty(fips);
  useEffect(() => {
    if (live.state !== "ok") return;
    const outside = new Set(live.value.outside);
    box.current?.querySelectorAll<HTMLElement>("[data-outside]").forEach((el) => {
      el.textContent = outside.has(el.dataset.outside ?? "") ? OUTSIDE_WORDS : "";
    });
  }, [live]);
  return <div ref={box} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** County close-up map. `cited` = cited homes in the map's box by county, so the text can count the amber dots. */
export function CountyMap({ fips, viewBox, label, cited }: { fips: string; viewBox: string; label: string; cited: Record<string, number> }) {
  const live = useTonight();
  const amber = live.state === "ok" ? ` ${amberWords(live.value.counties.reduce((n, c) => n + (cited[c.fips] ?? 0), 0))}` : "";
  return <StormMap map={{ viewBox }} label={`${label}${amber}`} src={`/map/${fips}.svg`} />;
}
