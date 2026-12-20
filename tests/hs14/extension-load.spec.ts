import { createHash } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium, expect, test, type BrowserContext, type Route } from "@playwright/test";

// Loads the real unpacked extension in Chromium. Care Compare and the Lights On API are answered by fixtures
// (made-up homes), so the test never touches the network and never depends on live data.
const EXT = resolve(__dirname, "../../extension");
const SHOTS = resolve(__dirname, "../../docs/screenshots/extension");
const CARE = "https://www.medicare.gov/care-compare/details/nursing-home/999999?state=ZZ";
const API = "https://lights-on-theta.vercel.app";

// An unpacked extension without a "key" gets an id made from its folder path: sha256, first 32 hex digits, 0-f -> a-p.
const extensionId = createHash("sha256").update(EXT).digest("hex").slice(0, 32).replace(/./g, (c) => String.fromCharCode(97 + parseInt(c, 16)));

const dataBlock = { cms: { release: "2026-12-02", from: "2023-12-02", through: "2026-12-02" }, alerts: { source: "live", asOf: "2026-12-20T18:44:33.000Z" }, sample: false };
const county = { fips: "99001", county: "Madeup County", state: "ZZ", stateName: "Nowhere" };
const cited = {
  data: dataBlock,
  words: { cited: "cited for emergency power or supplies", anyPowerHeat: "x" },
  home: { ccn: "999999", name: "Example Care Center", county, inside: "yes" },
  alert: { headline: "Winter Storm Warning", events: ["Winter Storm Warning"], expires: "2026-12-21T04:00:00.000Z" },
  citations: [
    { tag: "E0041", label: "Emergency power", countsInHeadline: true, inspected: "2026-06-12", correction: { corrected: false, date: null } },
    { tag: "E0015", label: "Emergency supplies plan", countsInHeadline: true, inspected: "2025-01-03", correction: { corrected: true, date: "2025-02-10" } },
  ],
};
const tonight = {
  data: dataBlock,
  words: { cited: "cited for emergency power or supplies", anyPowerHeat: "x" },
  totals: { byLevel: { warning: { counties: 99, homes: 871, cited: 233, inside: { homes: 166, cited: 41, anyPowerHeat: 100 } } } },
  counties: [{ fips: "99001", county: "Madeup County", state: "ZZ", alert: { headline: "Winter Storm Warning" }, inside: { homes: 11, cited: 4 }, homes: 47, cited: 36 }],
};

const careCompareHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Example Care Center | Medicare Care Compare</title></head>
<body style="margin:0;font-family:system-ui"><div id="root"><header style="background:#00406b;color:#fff;padding:14px 24px;font-weight:700">Medicare Care Compare (test fixture)</header>
<main style="padding:24px"><h1>Example Care Center</h1><p>Made-up page standing in for Care Compare.</p></main></div></body></html>`;

let context: BrowserContext;
test.beforeAll(async () => {
  context = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), "lights-on-ext-")), {
    headless: false,
    args: ["--headless=new", `--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
    viewport: { width: 1200, height: 700 },
  });
});
test.afterAll(async () => { await context.close(); });

async function route(match: string | RegExp, handler: (route: Route) => Promise<void> | void) {
  await context.route(match, handler);
}

test("panel shows on a Care Compare page: cited, then updates for a clean home, then error text", async () => {
  await route(/medicare\.gov\/care-compare\//, (r) => r.fulfill({ contentType: "text/html", body: careCompareHtml }));
  await route(`${API}/api/v1/home/999999`, (r) => r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(cited) }));
  await route(`${API}/api/v1/home/111111`, (r) =>
    r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ ...cited, alert: null, citations: [] }) }),
  );
  await route(`${API}/api/v1/home/222222`, (r) => r.fulfill({ status: 500, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: "{}" }));

  const page = await context.newPage();
  await page.goto(CARE);
  const panel = page.locator("#lights-on-extension-host");
  await expect(panel).toBeAttached();
  const text = panel.locator("css=section");
  await expect(text).toContainText("Cited for backup power or supplies, Dec 2023–Dec 2026");
  await expect(text).toContainText("E0041 Emergency power");
  await expect(text).toContainText("no correction date listed");
  await expect(text).toContainText("CMS lists it as corrected on Feb 10, 2025");
  await expect(text).toContainText("Madeup County has a Winter Storm Warning until");
  await expect(text.getByRole("link", { name: "Open in Lights On" })).toHaveAttribute("href", `${API}/home/999999`);
  await page.screenshot({ path: join(SHOTS, "panel-cited.png"), clip: { x: 0, y: 0, width: 1200, height: 300 } });

  // Care Compare changes pages without reloading: the panel must follow.
  await page.evaluate(() => history.pushState({}, "", "/care-compare/details/nursing-home/111111?state=ZZ"));
  await expect(text).toContainText("No backup-power citations in Dec 2023–Dec 2026", { timeout: 5000 });
  await expect(text).toContainText("No winter alert on Madeup County right now.");
  await page.screenshot({ path: join(SHOTS, "panel-none.png"), clip: { x: 0, y: 0, width: 1200, height: 220 } });

  await page.evaluate(() => history.pushState({}, "", "/care-compare/details/nursing-home/222222?state=ZZ"));
  await expect(text).toContainText("Lights On couldn't load this home right now.", { timeout: 5000 });

  await page.evaluate(() => history.pushState({}, "", "/care-compare/"));
  await expect(panel).toHaveCount(0, { timeout: 5000 });
  await page.close();
});

test("no panel on a page that is not a nursing home", async () => {
  await route(/medicare\.gov\/care-compare\//, (r) => r.fulfill({ contentType: "text/html", body: careCompareHtml }));
  const page = await context.newPage();
  await page.goto("https://www.medicare.gov/care-compare/");
  await page.waitForTimeout(1500);
  await expect(page.locator("#lights-on-extension-host")).toHaveCount(0);
  await page.close();
});

test("popup: tonight, save a county, print button points at that county's call list", async () => {
  await route(`${API}/api/v1/tonight`, (r) => r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(tonight) }));
  const page = await context.newPage();
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto(`chrome-extension://${extensionId}/popup.html`);
  await expect(page.locator("#tonight")).toContainText("99");
  await expect(page.locator("#tonight")).toContainText("166");
  await expect(page.locator("#tonight")).toContainText("cited for emergency power or supplies");
  await expect(page.locator("#tonight")).toContainText("Alert data read Dec 20");
  await page.fill("#county-input", "madeup");
  await page.click("#county-form button");
  await expect(page.locator("#county-line")).toContainText("Winter Storm Warning: 11 nursing homes inside the alert area, 4 cited.");
  await expect(page.locator("#print")).toHaveAttribute("href", `${API}/for-responders?county=99001`);
  await page.screenshot({ path: join(SHOTS, "popup.png") });
  // The saved county survives closing and reopening the popup.
  await page.reload();
  await expect(page.locator("#county-input")).toHaveValue("Madeup County, ZZ");
  await expect(page.locator("#print")).toHaveAttribute("href", `${API}/for-responders?county=99001`);
  await page.close();
});

test("popup: friendly text when tonight can't load; print button still works", async () => {
  await route(`${API}/api/v1/tonight`, (r) => r.fulfill({ status: 500, body: "nope" }));
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/popup.html`);
  await expect(page.locator("#tonight")).toContainText("couldn't load tonight's alerts right now");
  await expect(page.locator("#print")).toHaveAttribute("href", /for-responders/);
  await page.close();
});
