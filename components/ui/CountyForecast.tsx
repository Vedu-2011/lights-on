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

/**
 * One plain line per forecast: "Low 12°F, wind chill −4°F" + which homes. NWS areas with the same numbers are
 * merged into one line (King County had two "Low 47°F" lines). Empty when only one line would be left.
 * Exported for tests.
 */
export function areaLines(res: CountyForecastResponse, names: Record<string, string>): AreaLine[] {
  const groups = new Map<string, { grids: string[]; homes: string[] }>();
  for (const a of [...res.areas].sort((x, y) => x.forecast.low - y.forecast.low)) {
    const parts = [`Low ${degrees(a.forecast.low)}`];
    if (a.forecast.windChill !== null) parts.push(`wind chill ${degrees(a.forecast.windChill)}`);
    const weather = parts.join(", ");
    const group = groups.get(weather) ?? { grids: [], homes: [] };
    groups.set(weather, { grids: [...group.grids, a.forecast.grid], homes: [...group.homes, ...a.homes] });
  }
  if (groups.size < 2) return [];
  return [...groups.entries()].map(([weather, { grids, homes }]) => {
    const shown = homes.slice(0, NAMES_SHOWN).map((ccn) => names[ccn] ?? `CMS number ${ccn}`);
    const more = homes.length - shown.length;
    return {
      key: grids.join(" "),
      weather,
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
