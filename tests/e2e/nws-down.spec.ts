import { expect, test } from "@playwright/test";
import { data, expectNoSideScroll, homesIn, watchErrors } from "./helpers";

/**
 * NWS DOWN. Run with E2E_NWS_DOWN=1: the server is built and started with tests/e2e/block-nws.cjs, so every
 * server-side call to api.weather.gov fails. The browser side is blocked too (route below).
 * Every page must still render, say it is the saved copy, and show the saved copy's time.
 */
type Snapshot = { asOf: string; counties: { fips: string }[] };
const snap = data<Snapshot>("alerts-snapshot.json");
// same words lib/data/format.ts formatStamp writes: "Thu Dec 17, 2:03 PM PT"
const clock = new Date(snap.asOf).toLocaleTimeString("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", minute: "2-digit" });
const day = new Date(snap.asOf).toLocaleDateString("en-US", { timeZone: "America/Los_Angeles", month: "short", day: "numeric" });
const county = snap.counties.map((c) => c.fips).find((f) => homesIn(f).length > 0) ?? snap.counties[0]!.fips;
const home = homesIn(county)[0];

test.beforeEach(async ({ context }) => {
  await context.route(/api\.weather\.gov/, (route) => route.abort("internetdisconnected"));
});

// scope "main": the page body itself must say it (it shows alert times). "body": the top data strip is enough.
const PAGES: { url: string; savedWords: RegExp; scope: "main" | "body" }[] = [
  { url: "/", savedWords: /saved copy/i, scope: "main" },
  { url: `/county/${county}`, savedWords: /last saved NWS copy/i, scope: "main" },
  { url: "/for-responders", savedWords: /saved copy/i, scope: "main" },
  { url: `/for-responders?county=${county}`, savedWords: /saved copy/i, scope: "main" },
  ...(home ? [{ url: `/home/${home.ccn}`, savedWords: /saved copy/i, scope: "body" as const }] : []),
  { url: "/search/seattle", savedWords: /saved copy/i, scope: "body" },
];

for (const p of PAGES) {
  test(`NWS down: ${p.url} renders the saved copy and its time`, async ({ page }) => {
    const errors = watchErrors(page, [/api\.weather\.gov/, /ERR_INTERNET_DISCONNECTED/]);
    const res = await page.goto(p.url);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
    // The alert parts load after the page.
    await expect(page.locator(p.scope)).toContainText(p.savedWords, { timeout: 30_000 });
    const body = (await page.locator(p.scope).textContent())?.replace(/\s+/g, " ") ?? "";
    expect(body).not.toMatch(/Application error|TypeError|fetch failed/);
    expect(body, "says it is the saved copy").toMatch(p.savedWords);
    expect(body, `shows the saved copy's time (${day}, ${clock} PT)`).toMatch(new RegExp(`${day}, ${clock} PT`));
    await expectNoSideScroll(page);
    expect(errors(), "console errors").toEqual([]);
  });
}

test("NWS down: the county forecast box says it can't load, no endless spinner", async ({ page }) => {
  test.skip(!home, "no homes in the saved alert counties");
  await page.goto(`/county/${county}`);
  const box = page.locator("[data-forecast]").first();
  await expect(box).toHaveAttribute("data-forecast", "unavailable", { timeout: 30_000 });
});

test("NWS down: /api/alerts answers the saved copy", async ({ request }) => {
  const res = await request.get("/api/alerts");
  expect(res.status()).toBe(200);
  const body = (await res.json()) as { source: string; asOf: string };
  expect(body.source).toBe("snapshot");
  expect(body.asOf).toBe(snap.asOf);
});
