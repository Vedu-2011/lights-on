import type { MapData } from "@/lib/ui/map";

/** Server-rendered SVG map. Land by tone only (no outlines), three dot kinds, a few county labels. */
export function StormMap({ map, label, id = "map" }: { map: MapData; label: string; id?: string }) {
  const glow = `${id}-glow`;
  const [, , w] = map.viewBox.split(" ").map(Number);
  const font = w / 42;
  const d = map.dot * 2;
  return (
    <svg viewBox={map.viewBox} role="img" aria-label={label} preserveAspectRatio="xMidYMid meet">
      <defs>
        <filter id={glow} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={map.dot * 1.4} />
        </filter>
      </defs>
      <path d={map.land} fill="#18222E" />
      <path d={map.alert} fill="#2B4157" />
      {map.selected ? <path d={map.selected} fill="#3F6283" /> : null}
      <g fill="none" strokeLinecap="round">
        <path d={map.dim} stroke="#5E6E80" strokeOpacity={0.55} strokeWidth={d * 0.8} />
        <path d={map.bright} stroke="#C9D6E2" strokeWidth={d} />
        <path d={map.lamp} stroke="#F5B544" strokeOpacity={0.55} strokeWidth={d * 2.6} filter={`url(#${glow})`} />
        <path d={map.lamp} stroke="#F5B544" strokeWidth={d * 1.1} />
      </g>
      <g
        fontFamily="var(--sans)"
        fontWeight={600}
        fontSize={font}
        fill="#F3EFE6"
        stroke="#0D141C"
        strokeWidth={font / 4}
        paintOrder="stroke"
        strokeLinejoin="round"
        textAnchor="middle"
      >
        {map.labels.map((l) => (
          <text key={l.text + l.x} x={l.x} y={l.y - font * 0.6}>
            {l.text}
          </text>
        ))}
      </g>
    </svg>
  );
}

export function MapKey({ dim = true, label = "Inside an alert and cited for emergency power or heat" }: { dim?: boolean; label?: string }) {
  return (
    <div className="key">
      {dim ? (
        <span>
          <i className="dot d" />
          Nursing home
        </span>
      ) : null}
      <span>
        <i className="dot b" />
        Inside an alert
      </span>
      <span>
        <i className="dot a" />
        {label}
      </span>
    </div>
  );
}
