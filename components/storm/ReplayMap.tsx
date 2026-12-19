import type { ReplayMapData } from "./map";
import styles from "./storm.module.css";

const FIPS = /^\d{5}$/;
const PATH = /^[MLHVZmlhvz0-9.,\s-]*$/;
const CLASS = /^[A-Za-z0-9_-]*$/;

type MapClasses = { land: string; counties: string; dots: string };

function safe(value: string, rule: RegExp, what: string): string {
  if (!rule.test(value)) throw new Error(`Replay map: unexpected ${what}`);
  return value;
}

/**
 * The inside of the map as one string. React hydrates a string as one node instead of one node per county
 * (3,600+ shapes on the Elliott map), which keeps the phone's main thread free after the page loads.
 * Every value is checked against a strict pattern first, so nothing but path numbers and county codes gets in.
 */
export function mapMarkup(map: ReplayMapData, classes: MapClasses): string {
  const cls = (c: string) => safe(c, CLASS, "class name");
  const shape = (attr: "data-c" | "data-d") => (c: { fips: string; d: string }) =>
    `<path d="${safe(c.d, PATH, "path")}" ${attr}="${safe(c.fips, FIPS, "county code")}"/>`;
  const dotWidth = safe(String(map.dot * 2), /^[0-9.]+$/, "dot size");
  return (
    `<path d="${safe(map.land, PATH, "path")}" class="${cls(classes.land)}"/>` +
    `<g class="${cls(classes.counties)}">${map.counties.map(shape("data-c")).join("")}</g>` +
    `<g class="${cls(classes.dots)}" stroke-width="${dotWidth}" stroke-linecap="round">${map.dots.map(shape("data-d")).join("")}</g>`
  );
}

/** Server-rendered county map. ReplayPlayer shades counties and lights dots for the current snapshot with a small style rule. */
export function ReplayMap({ map, label }: { map: ReplayMapData; label: string }) {
  return (
    <svg
      className={styles.mapSvg}
      viewBox={map.viewBox}
      role="img"
      aria-label={label}
      preserveAspectRatio="xMidYMid meet"
      dangerouslySetInnerHTML={{ __html: mapMarkup(map, { land: styles.land, counties: styles.counties, dots: styles.dots }) }}
    />
  );
}
