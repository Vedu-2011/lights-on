"use client";

import { useEffect, useState } from "react";
import { coldestText, countyLine, homeLine } from "@/lib/forecast/format";
import { ForecastResponseSchema, type ForecastResponse } from "@/lib/forecast/schema";
import { ForecastLineView, type ForecastViewState } from "./ForecastLineView";

type TonightForecastProps =
  | { ccn: string; fips?: never; showColdest?: boolean; className?: string }
  | { fips: string; ccn?: never; showColdest?: never; className?: string };

/** Turn an /api/forecast answer into what the line shows. Exported for tests. */
export function toViewState(res: ForecastResponse, showColdest = false): ForecastViewState {
  if (res.kind === "home") {
    const line = homeLine(res);
    if (!line || !res.forecast) return { kind: "unavailable" };
    return { kind: "ok", line, extra: showColdest ? coldestText(res.forecast) : null };
  }
  const line = countyLine(res);
  return line ? { kind: "ok", line } : { kind: "unavailable" };
}

/**
 * "Tonight: low 9°F, wind chill −4°F · NWS forecast issued 2:15 PM CST"
 * Loads after the page, from /api/forecast, so a slow or down NWS never holds up the page.
 */
export function TonightForecast(props: TonightForecastProps) {
  const query = props.ccn !== undefined ? `ccn=${encodeURIComponent(props.ccn)}` : `fips=${encodeURIComponent(props.fips)}`;
  const showColdest = props.ccn !== undefined && props.showColdest === true;
  const key = `${query}|${showColdest}`;
  // Remember which request the answer belongs to, so a new ccn/fips shows "loading" again.
  const [result, setResult] = useState<{ key: string; state: ForecastViewState } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/forecast?${query}`, { signal: controller.signal })
      .then(async (r) => (r.ok ? ForecastResponseSchema.parse(await r.json()) : null))
      .then((res) => setResult({ key, state: res ? toViewState(res, showColdest) : { kind: "unavailable" } }))
      .catch(() => {
        if (!controller.signal.aborted) setResult({ key, state: { kind: "unavailable" } });
      });
    return () => controller.abort();
  }, [key, query, showColdest]);

  const state: ForecastViewState = result?.key === key ? result.state : { kind: "loading" };
  return <ForecastLineView state={state} className={props.className} />;
}
