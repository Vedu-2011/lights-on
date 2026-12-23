import Link from "next/link";
import type { CSSProperties } from "react";
import { formatCount, plural, type CountySummary, type LoadedAlerts, type Tonight } from "@/lib/data";
import type { MapData } from "@/lib/ui/map";
import { LineArt } from "./Hero";
import type { CallRow } from "./proof";

type Spot = { x: number; y: number };

function MapPanel({ map, src, zoom, children }: { map: MapData; src: string; zoom?: Spot; children?: React.ReactNode }) {
  const [, , w, h] = map.viewBox.split(" ").map(Number);
  const style = { "--ar": (w / h).toFixed(3), "--zx": `${zoom?.x ?? 50}%`, "--zy": `${zoom?.y ?? 50}%` } as CSSProperties;
  return (
    <div className={`hm-panel hm-mapbox${zoom ? " is-zoomed" : ""}`} data-panel style={style}>
      <div className="hm-mapzoom" data-mapzoom>
        {/* eslint-disable-next-line @next/next/no-img-element -- our own SVG route; the big map below carries the full text description */}
        <img src={src} alt="" width={Math.round(w * 4)} height={Math.round(h * 4)} loading="lazy" decoding="async" />
        {zoom ? <i className="hm-ring" style={{ left: `${zoom.x}%`, top: `${zoom.y}%` }} /> : null}
      </div>
      {children}
    </div>
  );
}

/** One pinned scene, three steps, all with tonight's real data: the alerts, the homes inside them, who to call first. */
export function Scene({ alerts, tonight, map, region, near, rows }: {
  alerts: LoadedAlerts; tonight: Tonight; map: MapData; region: string; near: { county: CountySummary; spot: Spot }; rows: CallRow[];
}) {
  const src = `/map/region.svg?v=${encodeURIComponent(alerts.asOf ?? "")}`;
  const { county, spot } = near;
  const saved = alerts.source === "snapshot";
  return (
    <section className="hm-scene" data-pin aria-label="How it works, with tonight's data">
      <div className="hm-stick">
        <div className="hm-stage">
          <div className="hm-step" data-step>
            <div className="hm-step-text">
              <h2>Start with the storm</h2>
              <p>
                Winter alerts the National Weather Service has {saved ? "in the last saved copy" : "active right now"} in the {region},
                drawn on the map.
              </p>
            </div>
            <MapPanel map={map} src={src} />
          </div>
          <div className="hm-step" data-step>
            <div className="hm-step-text">
              <h2>Find the homes inside it</h2>
              <p>An alert often covers only part of a county, so each nursing home is checked by its own point on the map.</p>
            </div>
            <MapPanel map={map} src={src} zoom={spot}>
              <Link className={`hm-pinned${spot.y > 50 ? " is-high" : ""}`} href={`/county/${county.fips}`}>
                <b>
                  {county.county}, {county.stateCode}
                </b>
                <span>
                  {county.inside.homes === county.homes
                    ? `${plural(county.homes, "home")} inside the alert area`
                    : `${formatCount(county.inside.homes)} of ${plural(county.homes, "home")} inside the alert area`}
                </span>
                <span className="hm-amber">{formatCount(county.inside.lampCited)} cited</span>
              </Link>
            </MapPanel>
          </div>
          <div className="hm-step" data-step>
            <div className="hm-step-text">
              <h2>Know who to call first</h2>
              <p>The cited homes line up in the order to call them. It&apos;s an order for the phone, not a grade.</p>
            </div>
            <div className="hm-panel hm-calls" data-panel>
              <p className="hm-calls-top">
                Cited homes inside the alert {tonight.counties.length === 1 ? "area" : "areas"}, in the order to call
              </p>
              <ol>
                {rows.map((r) => (
                  <li key={r.ccn}>
                    <Link href={`/home/${r.ccn}`}>
                      <b>{r.name}</b>
                      <span>{r.where}</span>
                      <span className="hm-call-why">
                        {r.why}. {r.fix}
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
              <Link className="btn" href="/for-responders">
                Open the full call list
              </Link>
            </div>
          </div>
        </div>
      </div>
      <LineArt slot="pin" />
    </section>
  );
}
