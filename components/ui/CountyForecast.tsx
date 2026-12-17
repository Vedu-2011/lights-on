"use client";

import { useEffect, useState } from "react";
import { ForecastLineView, type ForecastViewState } from "@/components/forecast/ForecastLineView";
import { countyLine, degrees } from "@/lib/forecast/format";
import { CountyForecastResponseSchema, type CountyForecastResponse } from "@/lib/forecast/schema";

/** How many home names to show per forecast area before "and N more". */
const NAMES_SHOWN = 3;

export interface AreaLine {
  key: string;
  weather: string;
  homes: string;
}

/** One plain line per NWS forecast area: "Low 12°F, wind chill −4°F" + which homes. Exported for tests. */
export function areaLines(res: CountyForecastResponse, names: Record<string, string>): AreaLine[] {
  if (res.areas.length < 2) return [];
  return [...res.areas]
    .sort((a, b) => a.forecast.low - b.forecast.low)
    .map((a) => {
      const shown = a.homes.slice(0, NAMES_SHOWN).map((ccn) => names[ccn] ?? `CMS number ${ccn}`);
      const more = a.homes.length - shown.length;
      const weather = [`Low ${degrees(a.forecast.low)}`];
      if (a.forecast.windChill !== null) weather.push(`wind chill ${degrees(a.forecast.windChill)}`);
      return {
        key: a.forecast.grid,
        weather: weather.join(", "),
        homes: more > 0 ? `${shown.join(", ")} and ${more} more` : shown.join(", "),
      };
    });
}

type Loaded = { state: ForecastViewState; areas: AreaLine[] };

/**
 * County page: tonight's range for the whole county, then one line per NWS forecast area
 * with the homes in it. Loads after the page so a slow NWS never holds the page up.
 */
export function CountyForecast({ fips, names }: { fips: string; names: Record<string, string> }) {
  const [loaded, setLoaded] = useState<{ fips: string; data: Loaded } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/forecast?fips=${encodeURIComponent(fips)}`, { signal: controller.signal })
      .then(async (r) => (r.ok ? CountyForecastResponseSchema.parse(await r.json()) : null))
      .then((res) => {
        const line = res ? countyLine(res) : null;
        const data: Loaded =
          res && line
            ? { state: { kind: "ok", line }, areas: areaLines(res, names) }
            : { state: { kind: "unavailable" }, areas: [] };
        setLoaded({ fips, data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoaded({ fips, data: { state: { kind: "unavailable" }, areas: [] } });
      });
    return () => controller.abort();
  }, [fips, names]);

  const data: Loaded = loaded?.fips === fips ? loaded.data : { state: { kind: "loading" }, areas: [] };
  return (
    <div className="county-forecast">
      <ForecastLineView state={data.state} />
      {data.areas.length > 0 ? (
        <ul className="fc-areas" aria-label="Tonight's forecast by area">
          {data.areas.map((a) => (
            <li key={a.key}>
              <b>{a.weather}</b> · {a.homes}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
