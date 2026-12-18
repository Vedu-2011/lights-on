"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { Frame } from "./replay";
import styles from "./storm.module.css";

const PLAY_MS = 700;
const MAP_ID = "replay-map";
const fmt = (n: number) => n.toLocaleString("en-US");

/** A frame without the county lists (those travel once, as `cells`). */
export type PlayerFrame = Omit<Frame, "alertFips" | "warnFips">;
/** One map county: its code and one character per snapshot: 0 none, 1 alert, 2 warning. */
export type MapCell = { fips: string; s: string };

type Props = { frames: PlayerFrame[]; cells: MapCell[]; map: ReactNode; mapKey: ReactNode; texasFocus: boolean; start: number };

/** Style rule that shades this snapshot's counties and lights the cited homes inside them. */
function snapshotStyle(cells: MapCell[], index: number): string {
  const alert: string[] = [];
  const warn: string[] = [];
  const lit: string[] = [];
  for (const c of cells) {
    const code = c.s[index];
    if (code === "0" || code === undefined) continue;
    (code === "2" ? warn : alert).push(`#${MAP_ID} [data-c="${c.fips}"]`);
    lit.push(`#${MAP_ID} [data-d="${c.fips}"]`);
  }
  return [
    alert.length ? `${alert.join(",")}{fill:var(--color-map-alert)}` : "",
    warn.length ? `${warn.join(",")}{fill:var(--color-map-selected)}` : "",
    lit.length ? `${lit.join(",")}{stroke:var(--lamp);stroke-opacity:1}` : "",
  ].join("");
}

export function ReplayPlayer({ frames, cells, map, mapKey, texasFocus, start }: Props) {
  const [index, setIndex] = useState(start);
  const [playing, setPlaying] = useState(false);
  // The page opens on the peak; the first Play runs the storm from its first snapshot.
  const [moved, setMoved] = useState(false);
  const last = frames.length - 1;
  const frame = frames[index];

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setIndex((i) => {
        if (i >= last) {
          setPlaying(false);
          return i;
        }
        return i + 1;
      });
    }, PLAY_MS);
    return () => clearInterval(timer);
  }, [playing, last]);

  const css = useMemo(() => snapshotStyle(cells, index), [cells, index]);
  const maxCounties = Math.max(1, ...frames.map((f) => f.counties));
  const maxCited = Math.max(0, ...frames.map((f) => f.citedHomes));
  const barW = 10;
  const w = frames.length * barW;

  return (
    <div className={styles.stage}>
      <p className={styles.when} aria-live="polite">
        Snapshot {index + 1} of {frames.length} · alerts in effect at <b>{frame.label}</b>
      </p>
      <style>{css}</style>
      <div id={MAP_ID} className={styles.map}>{map}</div>
      <div className={styles.controls}>
        <button
          type="button"
          className={styles.btn}
          onClick={() => {
            const fresh = !moved;
            setMoved(true);
            if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
              setIndex((i) => (fresh || i >= last ? 0 : i + 1));
              return;
            }
            if (!playing && (fresh || index >= last)) setIndex(0);
            setPlaying((p) => !p);
          }}
        >
          {playing ? "Pause" : moved ? "Play" : "Play from the start"}
        </button>
        <input
          className={styles.slider}
          type="range"
          min={0}
          max={last}
          value={index}
          aria-label="Storm time, six-hour steps"
          aria-valuetext={`Snapshot ${index + 1} of ${frames.length}, ${frame.label}`}
          onChange={(e) => {
            setPlaying(false);
            setMoved(true);
            setIndex(Number(e.target.value));
          }}
        />
      </div>
      {!moved && start > 0 && (
        <p className={styles.chartNote}>Opening on the worst snapshot ({frame.label}). Press play to watch the storm from its start.</p>
      )}
      {mapKey}
      <div className={styles.facts}>
        <div className={styles.fact}>
          <b>{fmt(frame.counties)}</b>
          <span>counties under a winter alert</span>
        </div>
        <div className={styles.fact}>
          <b>{fmt(frame.homes)}</b>
          <span>nursing homes inside them</span>
        </div>
        <div className={styles.fact}>
          <b className={styles.lamp}>{fmt(frame.citedHomes)}</b>
          <span>of those cited for emergency power or heat</span>
        </div>
        <div className={styles.fact}>
          <b>{fmt(frame.anyHomes)}</b>
          <span>with any power or heat citation (including generator tests)</span>
        </div>
      </div>
      {texasFocus && (
        <div className={styles.focus}>
          <h2>Texas, under a warning</h2>
          <p className={styles.sub}>
            {fmt(frame.texasWarn.counties)} counties · {fmt(frame.texasWarn.homes)} homes · <b>{fmt(frame.texasWarn.citedHomes)}</b> cited for emergency power or
            heat · {fmt(frame.texasWarn.anyHomes)} with any power or heat citation (including generator tests).
          </p>
          <p className={styles.types}>
            {frame.texasWarnTypes.length
              ? frame.texasWarnTypes.map((t) => `${t.event}: ${fmt(t.counties)}`).join(" · ")
              : "No warnings in Texas at this snapshot. Advisories may still be active."}
          </p>
        </div>
      )}
      <svg className={styles.chart} viewBox={`0 0 ${w} 60`} preserveAspectRatio="none" role="img" aria-label="Counties under an alert at each snapshot, taken six hours apart">
        <g className={styles.bars}>
          {frames.map((f, i) => {
            const h = (f.counties / maxCounties) * 56;
            return <rect key={f.asOf} x={i * barW + 1} y={58 - h} width={barW - 2} height={h} className={i === index ? styles.now : undefined} />;
          })}
        </g>
      </svg>
      <p className={styles.chartNote}>Bars: counties under an alert at each snapshot, six hours apart (tallest = {fmt(maxCounties)}). Most homes cited for emergency power or heat in one snapshot: {fmt(maxCited)}.</p>
    </div>
  );
}
