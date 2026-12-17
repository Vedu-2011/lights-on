import type { ReplayMapData } from "./map";
import styles from "./storm.module.css";

/** Server-rendered county map. ReplayPlayer shades counties and lights dots for the current snapshot with a small style rule. */
export function ReplayMap({ map, label }: { map: ReplayMapData; label: string }) {
  return (
    <svg className={styles.mapSvg} viewBox={map.viewBox} role="img" aria-label={label} preserveAspectRatio="xMidYMid meet">
      <path d={map.land} className={styles.land} />
      <g className={styles.counties}>
        {map.counties.map((c) => (
          <path key={c.fips} d={c.d} data-c={c.fips} />
        ))}
      </g>
      <g className={styles.dots} strokeWidth={map.dot * 2} strokeLinecap="round">
        {map.dots.map((c) => (
          <path key={c.fips} d={c.d} data-d={c.fips} />
        ))}
      </g>
    </svg>
  );
}
