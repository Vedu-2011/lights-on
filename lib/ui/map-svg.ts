import type { MapData } from "./map";

const FONT = "Public Sans, system-ui, -apple-system, Segoe UI, sans-serif";

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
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
  const labels = map.labels
    .map((l) => `<text x="${n(l.x)}" y="${n(l.y - font * 0.6)}">${esc(l.text)}</text>`)
    .join("");
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${map.viewBox}" preserveAspectRatio="xMidYMid meet">`,
    `<defs><filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${n(map.dot * 1.4)}"/></filter></defs>`,
    `<path d="${map.land}" fill="#18222E"/>`,
    `<path d="${map.alert}" fill="#2B4157"/>`,
    map.selected ? `<path d="${map.selected}" fill="#3F6283"/>` : "",
    `<g fill="none" stroke-linecap="round">`,
    `<path d="${map.dim}" stroke="#5E6E80" stroke-opacity="0.55" stroke-width="${n(d * 0.8)}"/>`,
    `<path d="${map.bright}" stroke="#C9D6E2" stroke-width="${n(d)}"/>`,
    `<path d="${map.lamp}" stroke="#F5B544" stroke-opacity="0.55" stroke-width="${n(d * 2.6)}" filter="url(#glow)"/>`,
    // Dark ring + bigger dot: amber homes differ from pale-blue ones by shape and size, not hue only.
    `<path d="${map.lamp}" stroke="#0D141C" stroke-width="${n(d * 2)}"/>`,
    `<path d="${map.lamp}" stroke="#F5B544" stroke-width="${n(d * 1.4)}"/>`,
    `</g>`,
    `<g font-family="${FONT}" font-weight="600" font-size="${n(font)}" fill="#F3EFE6" stroke="#0D141C" stroke-width="${n(font / 4)}" paint-order="stroke" stroke-linejoin="round" text-anchor="middle">${labels}</g>`,
    `</svg>`,
  ].join("");
}
