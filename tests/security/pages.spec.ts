import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { homes } from "../e2e/helpers";

const SITE = "https://lights-on-theta.vercel.app";
const home = homes()[0]!;
/** address -> the canonical path it should name (what a phone's share menu sends, so it keeps the county or search) */
const PAGES: Record<string, string> = {
  "/": "/",
  "/find": "/find",
  "/search": "/search",
  "/search/houston": "/search/houston",
  [`/home/${home.ccn}`]: `/home/${home.ccn}`,
  "/county/17031": "/county/17031",
  "/storm": "/storm",
  "/storm/uri-2021": "/storm/uri-2021",
  "/for-responders": "/for-responders",
  "/for-responders?county=17031&show=all": "/for-responders?county=17031",
  "/for-responders/brief?county=17031": "/for-responders/brief?county=17031",
  "/method": "/method",
  "/research": "/research",
  "/developers": "/developers",
  "/extension": "/extension",
  "/privacy": "/privacy",
};

function watch(page: Page) {
  const errors: string[] = [];
  const outside: string[] = [];
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (/^https?:$/.test(u.protocol) && u.hostname !== "127.0.0.1") outside.push(r.url());
  });
  return { errors, outside };
}

for (const width of [375, 1440]) {
  for (const [url, canonical] of Object.entries(PAGES)) {
    test(`${url} at ${width}: headers, tags, quiet console, nothing stored, axe 0`, async ({ page, context }) => {
      const seen = watch(page);
      await page.setViewportSize({ width, height: 900 });
      const res = (await page.goto(url, { waitUntil: "networkidle" }))!;
      expect(res.status()).toBe(200);
      const h = res.headers();
      expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
      expect(h["x-content-type-options"]).toBe("nosniff");
      expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
      expect(h["x-powered-by"]).toBeUndefined();

      const full = canonical === "/" ? SITE : SITE + canonical;
      const links = page.locator('link[rel="canonical"]');
      await expect(links).toHaveCount(1);
      await expect.poll(async () => (await links.getAttribute("href"))!.replace(/\/$/, "")).toBe(full);
      for (const tag of ["og:title", "og:description", "og:image"]) await expect(page.locator(`meta[property="${tag}"]`)).toHaveCount(1);
      const image = await page.locator('meta[property="og:image"]').getAttribute("content");
      const own = /^\/(home|county|storm)\/[^/]+$/.test(url) ? url : "";
      expect(new URL(image!).pathname).toBe(`${own}/opengraph-image`);
      await expect(page.locator('meta[name="description"]')).toHaveCount(1);
      await expect(page.locator('footer a[href="/privacy"]')).toHaveCount(1);

      const stored = await page.evaluate(() => localStorage.length + sessionStorage.length);
      expect(stored).toBe(0);
      expect(await context.cookies()).toEqual([]);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(wide).toBeLessThanOrEqual(0);
      const axe = await new AxeBuilder({ page }).analyze();
      expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(" ")}`)).toEqual([]);
      expect(seen.errors).toEqual([]);
      expect(seen.outside).toEqual([]);
    });
  }
}

test("the county card can be framed anywhere but can run no script; other pages cannot be framed", async ({ request }) => {
  const card = (await request.get("/embed/county/17031")).headers()["content-security-policy"]!;
  expect(card).toContain("frame-ancestors *");
  expect(card).toContain("default-src 'none'");
  for (const url of ["/", "/no-such-page", "/embed/county/17031/x", "/api/v1/tonight"])
    expect((await request.get(url)).headers()["content-security-policy"], url).toContain("frame-ancestors 'none'");
});

test("robots.txt names the sitemap, and every address in the sitemap answers 200", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  expect(robots).not.toMatch(/disallow/i);
  const xml = await (await request.get("/sitemap.xml")).text();
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!);
  expect(urls.length).toBeGreaterThan(10);
  for (const u of urls) expect((await request.get(u.replace(SITE, "") || "/")).status(), u).toBe(200);
});

test("the address in the page source has no query and no typed words", async ({ request }) => {
  for (const [url, plain] of [["/search/houston", "/search"], ["/for-responders?county=17031", "/for-responders"], ["/for-responders/brief?county=17031", "/for-responders/brief"]] as const) {
    const html = await (await request.get(url)).text();
    expect(html).toContain(`<link rel="canonical" href="${SITE}${plain}"/>`);
    expect(html).not.toContain('property="og:url"');
  }
});

test("odd searches show the search page, never the crash page", async ({ page }) => {
  const long = "a".repeat(79) + "\u{1F600}"; // cut at 80 half-letters, this used to leave half an emoji and crash
  for (const q of [long, `${long}more`, "\u{1F600}".repeat(45), "<script>alert(1)</script>", '"><img src=x onerror=alert(1)>', "__proto__", "../../etc/passwd", "a\u0000b"]) {
    const res = await page.goto(`/search/${encodeURIComponent(q)}`);
    expect(res!.status(), q).toBeLessThan(500);
    await expect(page.locator("h1"), q).toBeVisible();
    await expect(page.locator("body"), q).not.toContainText("server error");
  }
});
