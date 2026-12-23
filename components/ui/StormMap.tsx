import { CITED_WORDS } from "@/lib/data/cited";
import type { MapData } from "@/lib/ui/map";

/**
 * The map picture. The SVG itself is drawn by /map/<view>.svg (lib/ui/map-svg.ts), so its thousands of path points
 * stay out of the page HTML. Width and height come from the map box, so nothing jumps while it loads.
 */
export function StormMap({ map, label, src, lazy = false }: { map: Pick<MapData, "viewBox">; label: string; src: string; lazy?: boolean }) {
  const [, , w, h] = map.viewBox.split(" ").map(Number);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- plain SVG from our own route; next/image adds nothing here
    <img
      className="mapimg"
      src={src}
      alt={label}
      width={Math.round(w * 4)}
      height={Math.round(h * 4)}
      loading={lazy ? "lazy" : "eager"}
      decoding="async"
    />
  );
}

export function MapKey({ dim = true, label = `In an alerted county and ${CITED_WORDS}` }: { dim?: boolean; label?: string }) {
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
        In an alerted county
      </span>
      <span>
        <i className="dot a" />
        {label}
      </span>
    </div>
  );
}
