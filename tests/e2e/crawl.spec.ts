import { expect, test, type APIRequestContext } from "@playwright/test";
import { homes } from "./helpers";

/**
 * Follows every internal link (href and src) from the main pages, two levels deep, and asks each one for 200.
 * Capped so a run stays a few minutes: county pages link to every home, so homes are sampled after the cap.
 */
const MAX_URLS = 400;
const all = homes();
const START = ["/", "/search", "/search/seattle", "/method", "/for-responders", "/storm/uri-2021", "/storm/elliott-2022", `/county/${all[0]!.countyFips}`, `/home/${all[0]!.ccn}`];

function linksIn(html: string, from: string): string[] {
  const out: string[] = [];
  for (const m of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const raw = m[1]!.replace(/&amp;/g, "&");
    if (/^(mailto:|tel:|javascript:|data:|#)/i.test(raw)) continue;
    const u = new URL(raw, `http://x${from}`);
    if (u.host !== "x") continue; // external link
    if (u.pathname.startsWith("/_next/")) continue; // build assets are checked by the page loads
    out.push(u.pathname + u.search);
  }
  return out;
}

async function status(request: APIRequestContext, url: string): Promise<{ code: number; html: string }> {
  const res = await request.get(url, { maxRedirects: 5 });
  const type = res.headers()["content-type"] ?? "";
  return { code: res.status(), html: type.includes("text/html") ? await res.text() : "" };
}

test("every internal link answers 200 (crawl from the main pages)", async ({ request }) => {
  test.setTimeout(600_000);
  const seen = new Map<string, string>(); // url -> first page that linked it
  const bad: string[] = [];
  let level = START.map((u) => ({ url: u, from: "(start)" }));
  for (const u of START) seen.set(u, "(start)");
  for (let depth = 0; depth < 3 && level.length; depth++) {
    const next: { url: string; from: string }[] = [];
    for (const { url, from } of level) {
      const { code, html } = await status(request, url);
      if (code !== 200) bad.push(`${code} ${url} (linked from ${from})`);
      if (depth === 2) continue;
      for (const link of linksIn(html, url)) {
        if (seen.has(link) || seen.size >= MAX_URLS) continue;
        seen.set(link, url);
        next.push({ url: link, from: url });
      }
    }
    level = next;
  }
  test.info().annotations.push({ type: "crawled", description: String(seen.size) });
  expect(seen.size).toBeGreaterThan(30);
  expect(bad).toEqual([]);
});
