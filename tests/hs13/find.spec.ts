import AxeBuilder from "@axe-core/playwright";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

type Wire = [string, string, string, string, string, 0 | 1, string, string];

/** Test homes come from the live index, so this file never names a real home and survives a data refresh. */
async function sample(request: APIRequestContext) {
  const rows = (await (await request.get("/find/index")).json()) as Wire[];
  const cited = rows.find((r) => r[5] === 1 && r[1].length > 12 && rows.filter((o) => o[1] === r[1]).length === 1);
  const plain = rows.find((r) => r[6] === "" && r[1].length > 12 && rows.filter((o) => o[1] === r[1]).length === 1);
  if (!cited || !plain) throw new Error("index has no cited or uncited home to test with");
  return { cited, plain };
}

const seriousAxe = async (page: Page) => {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.help}`);
};

for (const width of [375, 1440]) {
  test(`/find at ${width}px: search by name, city and ZIP, no side scroll, axe 0 serious/critical`, async ({ page, request }) => {
    const { cited } = await sample(request);
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/find");
    await expect(page.locator("h1")).toHaveText("Find a nursing home");
    const box = page.getByRole("searchbox", { name: /home name, city or zip/i });
    await expect(page.locator("#find-status")).toContainText("Type at least 2 letters");
    await box.fill(cited[2]); // its city
    await expect(page.locator("#find-status")).toContainText(/homes? match/);
    const first = page.locator("ol.homes > li").first();
    await expect(first).toBeVisible();
    await expect(first.locator("a")).toHaveAttribute("href", /^\/home\/\d{6}$/);
    await expect(first).toContainText(/newest power or heat citation|no power or heat citations/i);
    await box.fill("zzzzqqqq");
    await expect(page.locator("#find-status")).toContainText("No homes match");
    await box.fill(cited[4].slice(0, 3)); // first 3 digits of its ZIP
    await expect(page.locator("ol.homes > li").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: /questions to ask a nursing home about backup power/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /appendix z/i })).toHaveAttribute("href", /som107ap_z_emergprep\.pdf/);
    await expect(page.locator("main")).not.toContainText(/unsafe|dangerous/i);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    expect(await seriousAxe(page)).toEqual([]);
  });
}

test("cited homes show the cited flag, uncited homes do not", async ({ page, request }) => {
  const { cited, plain } = await sample(request);
  await page.goto("/find");
  const box = page.getByRole("searchbox");
  await box.fill(cited[1]);
  await expect(page.locator(`a[href="/home/${cited[0]}"]`)).toContainText("Cited for emergency power or supplies");
  await box.fill(plain[1]);
  const link = page.locator(`a[href="/home/${plain[0]}"]`);
  await expect(link).toBeVisible();
  await expect(link).not.toContainText("Cited for emergency power");
});

test("Show more adds results and keeps keyboard focus on the first new one", async ({ page }) => {
  await page.goto("/find");
  await page.getByRole("searchbox").fill("care");
  const rows = page.locator("ol.homes > li");
  await expect(rows.first()).toBeVisible();
  await expect(rows).toHaveCount(25);
  await page.getByRole("button", { name: /show \d+ more/i }).click();
  await expect(rows).toHaveCount(50);
  await expect(rows.nth(25).locator("a")).toBeFocused();
});

test("keyboard: type, tab to a result, Enter opens the home page", async ({ page, request }) => {
  const { cited } = await sample(request);
  await page.goto("/find");
  await page.getByRole("searchbox").fill(cited[1]);
  await expect(page.locator("ol.homes > li").first()).toBeVisible();
  await page.keyboard.press("Tab"); // Search button
  await page.keyboard.press("Tab"); // first result
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/home\/\d{6}$/);
});

test("keyboard: Enter in the box jumps to the first result, and each result reads with pauses", async ({ page }) => {
  await page.goto("/find");
  const box = page.getByRole("searchbox");
  await box.fill("care");
  const first = page.locator("ol.homes > li").first();
  await expect(first).toBeVisible();
  await box.press("Enter");
  await expect(first.locator("a")).toBeFocused();
  await expect(page.getByRole("list", { name: "Matching nursing homes" })).toBeVisible();
  // the name, the place and the newest citation are separated for screen readers
  expect(await first.locator("a").evaluate((a) => a.textContent ?? "")).toMatch(/\w\. \w.*, [A-Z]{2} \d{5}/);
});

test("a ZIP+4 and a very long search do not break the page", async ({ page, request }) => {
  const { cited } = await sample(request);
  await page.goto("/find");
  await page.getByRole("searchbox").fill(`${cited[4]}-1234`);
  await expect(page.locator(`a[href="/home/${cited[0]}"]`)).toBeVisible();
  const res = await page.goto(`/find?q=${"a".repeat(79)}%F0%9F%98%80tail`);
  expect(res?.status()).toBeLessThan(500);
  await page.waitForURL(/\/search\//);
});

test("/find?q=… still sends readers to the plain /search/<q> page", async ({ page }) => {
  await page.goto("/find?q=seattle");
  await expect(page).toHaveURL(/\/search\/seattle$/);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("/find?q=… still reaches the plain results page", async ({ page }) => {
    await page.goto("/find?q=seattle");
    await page.waitForURL(/\/search\/seattle$/, { timeout: 10_000 });
    await expect(page.locator("h1")).toContainText("Find a nursing home");
  });
  test("/find shows no stuck loading message", async ({ page }) => {
    await page.goto("/find");
    await expect(page.locator("#find-status")).toHaveText("");
  });
});
