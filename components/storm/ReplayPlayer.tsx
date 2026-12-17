"use client";

import { useEffect, useState } from "react";
import type { Frame } from "./replay";
import styles from "./storm.module.css";

const PLAY_MS = 700;
const fmt = (n: number) => n.toLocaleString("en-US");
const when = (iso: string) =>
  new Date(iso).toLocaleString("en-US", { timeZone: "UTC", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) + " UTC";

export function ReplayPlayer({ frames, texasFocus }: { frames: Frame[]; texasFocus: boolean }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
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

  const maxCounties = Math.max(1, ...frames.map((f) => f.counties));
  const maxCited = Math.max(1, ...frames.map((f) => f.citedHomes));
  const barW = 10;
  const w = frames.length * barW;

  return (
    <div className={styles.stage}>
      <p className={styles.when} aria-live="polite">
        Snapshot {index + 1} of {frames.length} · alerts in effect at <b>{when(frame.asOf)}</b>
      </p>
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
          <span>of those cited in the last 3 years</span>
        </div>
      </div>
      {texasFocus && (
        <div className={styles.focus}>
          <h2>Texas, Winter Storm Warning</h2>
          <p className={styles.sub}>
            {fmt(frame.texasWarnCounties)} counties · {fmt(frame.texasWarnHomes)} homes ·{" "}
            <b>{fmt(frame.texasWarnCited)}</b> cited. Other alert types can still be active.
          </p>
        </div>
      )}
      <div className={styles.controls}>
        <button
          type="button"
          className={styles.btn}
          onClick={() => {
            if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
              setIndex((i) => (i >= last ? 0 : i + 1));
              return;
            }
            if (!playing && index >= last) setIndex(0);
            setPlaying((p) => !p);
          }}
        >
          {playing ? "Pause" : "Play"}
        </button>
        <input
          className={styles.slider}
          type="range"
          min={0}
          max={last}
          value={index}
          aria-label="Storm time, six-hour steps"
          aria-valuetext={`Snapshot ${index + 1} of ${frames.length}, ${when(frame.asOf)}`}
          onChange={(e) => {
            setPlaying(false);
            setIndex(Number(e.target.value));
          }}
        />
      </div>
      <svg className={styles.chart} viewBox={`0 0 ${w} 60`} role="img" aria-label="Counties under an alert at each snapshot, taken six hours apart">
        <g className={styles.bars}>
          {frames.map((f, i) => {
            const h = (f.counties / maxCounties) * 56;
            return <rect key={f.asOf} x={i * barW + 1} y={58 - h} width={barW - 2} height={h} className={i === index ? styles.now : undefined} />;
          })}
        </g>
      </svg>
      <p className={styles.chartNote}>Bars: counties under an alert at each snapshot, six hours apart (tallest = {fmt(maxCounties)}). Most cited homes in one snapshot: {fmt(maxCited)}.</p>
    </div>
  );
}
