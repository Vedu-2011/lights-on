"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { frameFromParam, frameHref } from "./peak";
import type { Frame } from "./replay";
import styles from "./storm.module.css";

const PLAY_MS = 700;
const MAP_ID = "replay-map";
const fmt = (n: number) => n.toLocaleString("en-US");

/** A frame without the county lists (those travel once, as `cells`). */
export type PlayerFrame = Omit<Frame, "alertFips" | "warnFips">;
/** One map county: its code and one character per snapshot: 0 none, 1 alert, 2 warning. */
export type MapCell = { fips: string; s: string };

/** Power outage layer: `cells` carry one digit per snapshot (0 none listed, 1 under 1%, 2 1-10%, 3 10-50%, 4 50%+ of customers out). */
export type OutageLayer = { cells: MapCell[]; citedByFips: Record<string, number>; key: ReactNode };

type Props = {
  frames: PlayerFrame[];
  cells: MapCell[];
  map: ReactNode;
  mapKey: ReactNode;
  texasFocus: boolean;
  start: number;
  outage?: OutageLayer | null;
};

/** From this digit up a county counts as "10% or more of customers out". */
const BIG_DIGIT = "3";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
/** Focus on these means Space already does something there (press a button, follow a link, type). */
const OWN_SPACE = "input, select, textarea, button, a, summary, [contenteditable='true']";
/** Focus on these means the arrows already do something there (the slider, a picker, typing). */
const OWN_ARROWS = "input, select, textarea, [contenteditable='true']";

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
    warn.length ? `${warn.join(",")}{fill:var(--replay-warn)}` : "",
    lit.length ? `${lit.join(",")}{stroke:var(--lamp);stroke-opacity:1}` : "",
  ].join("");
}

/** Style rule for the outage layer: shades counties by outage share, rings cited homes where 10%+ were out. */
export function outageStyle(cells: MapCell[], index: number): string {
  const byDigit: Record<string, string[]> = { "1": [], "2": [], "3": [], "4": [] };
  const lit: string[] = [];
  for (const c of cells) {
    const digit = c.s[index];
    if (digit === undefined || digit === "0") continue;
    byDigit[digit]?.push(`#${MAP_ID} [data-c="${c.fips}"]`);
    if (digit >= BIG_DIGIT) lit.push(`#${MAP_ID} [data-d="${c.fips}"]`);
  }
  const fills = Object.entries(byDigit).map(([d, sel]) => (sel.length ? `${sel.join(",")}{fill:var(--outage-${d})}` : ""));
  return [...fills, lit.length ? `${lit.join(",")}{stroke:var(--lamp);stroke-opacity:1}` : ""].join("");
}

/** How many map counties had 10%+ of customers out at this snapshot, and how many cited homes sit in them. */
export function bigOutageCounts(cells: MapCell[], citedByFips: Record<string, number>, index: number): { counties: number; citedHomes: number } {
  let counties = 0;
  let citedHomes = 0;
  for (const c of cells) {
    const digit = c.s[index];
    if (digit === undefined || digit < BIG_DIGIT) continue;
    counties += 1;
    citedHomes += citedByFips[c.fips] ?? 0;
  }
  return { counties, citedHomes };
}

const noSubscribe = () => () => {};
const searchNow = () => window.location.search;
const searchOnServer = () => "";
function subscribeMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const motionNow = () => window.matchMedia(REDUCED_MOTION).matches;
const motionOnServer = () => false;

/** Chart label with the numbers a blind reader wants: the tallest bar and the most cited homes, each with its time. */
export function chartLabel(frames: Pick<PlayerFrame, "counties" | "citedHomes" | "label">[]): string {
  const base = "Counties under an alert at each snapshot, taken six hours apart.";
  if (frames.length === 0) return base;
  const top = frames.reduce((a, b) => (b.counties > a.counties ? b : a));
  const lit = frames.reduce((a, b) => (b.citedHomes > a.citedHomes ? b : a));
  return `${base} Most counties: ${fmt(top.counties)} at ${top.label}. Most homes cited for emergency power or supplies in one snapshot: ${fmt(lit.citedHomes)} at ${lit.label}.`;
}

export function ReplayPlayer({ frames, cells, map, mapKey, texasFocus, start, outage = null }: Props) {
  // "Share this frame": ?t=13 opens on snapshot 13 (read in the browser; the server page opens on the peak).
  const search = useSyncExternalStore(noSubscribe, searchNow, searchOnServer);
  const asked = frameFromParam(new URLSearchParams(search).get("t"), frames.length);
  // The snapshot someone picked (null = still the one the page opened on).
  const [chosen, setChosen] = useState<number | null>(null);
  const index = chosen ?? asked ?? start;
  const setIndex = (next: number | ((i: number) => number)) =>
    setChosen((c) => {
      const now = c ?? asked ?? start;
      return typeof next === "function" ? next(now) : next;
    });
  const [playingWanted, setPlaying] = useState(false);
  // The page opens on the peak; the first Play runs the storm from its first snapshot.
  const [movedByHand, setMoved] = useState(false);
  const moved = movedByHand || asked !== null;
  const shared = asked !== null && chosen === null;
  // People who ask for less motion get one snapshot per press instead of an auto-playing loop.
  const reduced = useSyncExternalStore(subscribeMotion, motionNow, motionOnServer);
  const playing = playingWanted && !reduced;
  const [copyNote, setCopyNote] = useState("");
  const [layer, setLayer] = useState<"alerts" | "outages">("alerts");
  const showOutage = layer === "outages" && outage !== null;
  const pathname = usePathname() ?? "";
  const last = frames.length - 1;
  const frame = frames[index];

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setChosen((c) => {
        const i = c ?? asked ?? start;
        if (i >= last) {
          setPlaying(false);
          return i;
        }
        return i + 1;
      });
    }, PLAY_MS);
    return () => clearInterval(timer);
  }, [playing, last, asked, start]);

  function playOrPause() {
    const fresh = !moved;
    setMoved(true);
    setCopyNote("");
    if (reduced) {
      setIndex((i) => (fresh || i >= last ? 0 : i + 1));
      return;
    }
    if (!playing && (fresh || index >= last)) setIndex(0);
    setPlaying((p) => !p);
  }

  function step(delta: number) {
    setPlaying(false);
    setMoved(true);
    setCopyNote("");
    setIndex((i) => Math.min(last, Math.max(0, i + delta)));
  }

  // Space = play or pause, ← → = one snapshot, anywhere on the page except where the key already does something.
  function onKey(e: KeyboardEvent) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const target = e.target instanceof Element ? e.target : null;
    const own = e.key === " " ? OWN_SPACE : OWN_ARROWS;
    if (target?.closest(own)) return;
    // Only while the player is on screen: further down the page Space scrolls as usual.
    const box = stage.current?.getBoundingClientRect();
    if (!box || box.bottom <= 0 || box.top >= window.innerHeight) return;
    if (e.key === " " && e.repeat) {
      e.preventDefault();
      return;
    }
    if (e.key === " ") playOrPause();
    else if (e.key === "ArrowRight") step(1);
    else if (e.key === "ArrowLeft") step(-1);
    else return;
    e.preventDefault();
  }
  const stage = useRef<HTMLDivElement>(null);
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keys.current = onKey;
  });
  useEffect(() => {
    const listen = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  const shareHref = frameHref(pathname, index);
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(new URL(shareHref, window.location.origin).toString());
      setCopyNote("Link copied.");
    } catch {
      setCopyNote("Copy did not work here. Use the link next to the button.");
    }
  }

  const playLabel = reduced
    ? moved
      ? index >= last
        ? "Back to the start"
        : "Next snapshot"
      : "Start from the first snapshot"
    : playing
      ? "Pause"
      : moved
        ? "Play"
        : "Play from the start";

  const css = useMemo(
    () => (showOutage && outage ? outageStyle(outage.cells, index) : snapshotStyle(cells, index)),
    [cells, index, showOutage, outage],
  );
  const big = outage ? bigOutageCounts(outage.cells, outage.citedByFips, index) : null;
  const maxCounties = Math.max(1, ...frames.map((f) => f.counties));
  const maxCited = Math.max(0, ...frames.map((f) => f.citedHomes));
  const status = reduced ? "" : playing ? "Playing" : moved ? "Paused" : "";
  const barW = 10;
  const w = frames.length * barW;

  return (
    <div className={styles.stage} ref={stage}>
      {/* While playing, the snapshot line changes every step; a screen reader hears it only once paused or moved by hand. */}
      <p className={styles.when} aria-live={playing ? "off" : "polite"}>
        Snapshot {index + 1} of {frames.length} · alerts in effect at <b>{frame.label}</b>
      </p>
      <style>{css}</style>
      {outage && (
        <div className={styles.layers} role="group" aria-label="Map layer">
          <button type="button" className={`${styles.btn} ${layer === "alerts" ? "" : styles.ghostBtn}`} aria-pressed={layer === "alerts"} onClick={() => setLayer("alerts")}>
            Winter alerts
          </button>
          <button type="button" className={`${styles.btn} ${layer === "outages" ? "" : styles.ghostBtn}`} aria-pressed={layer === "outages"} onClick={() => setLayer("outages")}>
            Power outages (EAGLE-I)
          </button>
        </div>
      )}
      <div id={MAP_ID} className={styles.map}>{map}</div>
      <div className={styles.controls}>
        <button type="button" className={styles.btn} onClick={playOrPause} aria-keyshortcuts="Space">
          {playLabel}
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
            setCopyNote("");
                    setIndex(Number(e.target.value));
          }}
        />
      </div>
      {!moved && start > 0 && (
        <p className={styles.chartNote}>
          Opening on the worst snapshot ({frame.label}): the one with the most{" "}
          {texasFocus ? "Texas homes cited for emergency power or supplies under a warning" : "homes cited for emergency power or supplies under an alert"}.
          Press play to watch the storm from its start.
        </p>
      )}
      {shared && <p className={styles.chartNote}>Opened on snapshot {index + 1} from a shared link.</p>}
      <p className={styles.share}>
        <button type="button" className={`${styles.btn} ${styles.ghostBtn}`} onClick={copyLink}>
          Copy link to this snapshot
        </button>
        <a href={shareHref} className={styles.shareLink}>
          Link to snapshot {index + 1}
        </a>
        <span role="status" className={styles.chartNote}>{copyNote}</span>
        <span role="status" className={styles.srOnly}>{status}</span>
      </p>
      <p className={styles.chartNote}>
        Keys: <kbd>Space</kbd> {reduced ? "next snapshot" : "play or pause"} · <kbd>←</kbd> <kbd>→</kbd> one snapshot back or forward.
        {reduced ? " Your device asks for less motion, so the replay moves one snapshot per press." : ""}
      </p>
      {showOutage && outage ? outage.key : mapKey}
      {showOutage && big && (
        <p className={styles.outageLine} role="status">
          <b>{fmt(big.counties)}</b> {texasFocus ? (big.counties === 1 ? "Texas county has" : "Texas counties have") : big.counties === 1 ? "county has" : "counties have"} 10% or more of customers out in the 6 hours up to this snapshot.{" "}
          <b className={styles.lamp}>{fmt(big.citedHomes)}</b> {big.citedHomes === 1 ? "home" : "homes"} cited for emergency power or supplies {big.citedHomes === 1 ? "is" : "are"} in {big.citedHomes === 1 ? "it" : "them"}.
        </p>
      )}
      {texasFocus && <p className={styles.chartNote}>Nationwide at this snapshot (the map shows Texas only):</p>}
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
          <span>of those cited for emergency power or supplies</span>
        </div>
        <div className={styles.fact}>
          <b>{fmt(frame.anyHomes)}</b>
          <span>with any power or emergency-supply citation (including generator tests)</span>
        </div>
      </div>
      {texasFocus && (
        <div className={styles.focus}>
          <h2>Texas, under a warning</h2>
          <p className={styles.sub}>
            {fmt(frame.texasWarn.counties)} counties · {fmt(frame.texasWarn.homes)} homes · <b>{fmt(frame.texasWarn.citedHomes)}</b> cited for emergency power or
            supplies · {fmt(frame.texasWarn.anyHomes)} with any power or emergency-supply citation (including generator tests).
          </p>
          <p className={styles.types}>
            {frame.texasWarnTypes.length
              ? frame.texasWarnTypes.map((t) => `${t.event}: ${fmt(t.counties)}`).join(" · ")
              : "No warnings in Texas at this snapshot. Advisories may still be active."}
          </p>
        </div>
      )}
      <svg className={styles.chart} viewBox={`0 0 ${w} 60`} preserveAspectRatio="none" role="img" aria-label={chartLabel(frames)}>
        <g className={styles.bars}>
          {frames.map((f, i) => {
            const h = (f.counties / maxCounties) * 56;
            return <rect key={f.asOf} x={i * barW + 1} y={58 - h} width={barW - 2} height={h} className={i === index ? styles.now : undefined} />;
          })}
        </g>
      </svg>
      <p className={styles.chartNote}>Bars: counties under an alert at each snapshot, six hours apart (tallest = {fmt(maxCounties)}). Most homes cited for emergency power or supplies in one snapshot: {fmt(maxCited)}.</p>
    </div>
  );
}
