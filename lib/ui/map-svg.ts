import type { MapData } from "./map";

const FONT = "Public Sans, system-ui, -apple-system, Segoe UI, sans-serif";

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

type Named = MapData["labels"][number];

/** County names that fit: moved in from the picture's sides and top, and a name that would print over an earlier one is left out. */
export function roomForLabels(map: Pick<MapData, "viewBox" | "labels">, font: number): Named[] {
  const [x0, y0, w] = map.viewBox.split(" ").map(Number);
  const kept: (Named & { half: number })[] = [];
  for (const l of map.labels) {
    const half = Math.min((l.text.length * font * 0.6 + font / 2) / 2, w / 2);
    const x = Math.min(Math.max(l.x, x0 + half), x0 + w - half);
    const y = Math.max(l.y, y0 + font * 1.6); // the name is printed 0.6 of a letter above its point
    if (kept.some((k) => Math.abs(k.x - x) < k.half + half && Math.abs(k.y - y) < font * 1.15)) continue;
    kept.push({ ...l, x, y, half });
  }
  return kept.map(({ x, y, text }) => ({ x, y, text }));
}

/**
 * The map as a standalone SVG file (served from /map/...). Same look as the old inline map:
 * land by tone only, alert counties lighter, three dot kinds, a few county labels.
 * Kept out of the page HTML so the page stays small and paints fast.
 */
export function renderMapSvg(map: MapData): string {
  const [, , w] = map.viewBox.split(" ").map(Number);
  const font = w / 42;
  const d = map.dot * 2;
  const n = (x: number) => Number(x.toFixed(2));
  const labels = roomForLabels(map, font)
    .map((l) => `<text x="${n(l.x)}" y="${n(l.y - font * 0.6)}">${esc(l.text)}</text>`)
    .join("");
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${map.viewBox}" preserveAspectRatio="xMidYMid meet">`,
    `<path d="${map.land}" fill="#18222E"/>`,
    `<path d="${map.alert}" fill="#2B4157"/>`,
    map.selected ? `<path d="${map.selected}" fill="#3F6283"/>` : "",
    `<g fill="none" stroke-linecap="round">`,
    `<path d="${map.dim}" stroke="#5E6E80" stroke-opacity="0.55" stroke-width="${n(d * 0.8)}"/>`,
    `<path d="${map.bright}" stroke="#C9D6E2" stroke-width="${n(d)}"/>`,
    // Dark ring + bigger dot: amber homes differ from pale-blue ones by shape and size, not hue only.
    `<path d="${map.lamp}" stroke="#0D141C" stroke-width="${n(d * 2)}"/>`,
    `<path d="${map.lamp}" stroke="#F5B544" stroke-width="${n(d * 1.4)}"/>`,
    `</g>`,
    `<g font-family="${FONT}" font-weight="600" font-size="${n(font)}" fill="#F3EFE6" stroke="#0D141C" stroke-width="${n(font / 4)}" paint-order="stroke" stroke-linejoin="round" text-anchor="middle">${labels}</g>`,
    `</svg>`,
  ].join("");
}
