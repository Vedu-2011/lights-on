import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const noSideScroll = async (page: import("@playwright/test").Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);

test.describe("at 375px", () => {
  test.use({ viewport: { width: 375, height: 667 } });

  test("/ shows its one button above the fold and the whole nav fits", async ({ page }) => {
    await page.goto("/");
    // One button on the first screen, always there: the top county's call list, or a past storm on a quiet night.
    const btn = page.locator(".hm-hero .btn");
    await expect(btn).toHaveCount(1);
    const box = await btn.boundingBox();
    expect(box && box.y + box.height).toBeLessThanOrEqual(667);
    await expect(btn).toHaveAttribute("href", /^(\/county\/\d{5}#list|\/storm\/uri-2021)$/);
    const rights = await page.$$eval(".nav a", (as) => as.map((a) => a.getBoundingClientRect().right));
    for (const r of rights) expect(r).toBeLessThanOrEqual(375);
    await noSideScroll(page);
  });

  test("the first button lands on a real, ordered call list", async ({ page }) => {
    await page.goto("/");
    const btn = page.locator(".hm-hero .btn");
    const href = await btn.getAttribute("href");
    await btn.click();
    if (href?.startsWith("/county/")) {
      await page.waitForURL(/\/county\/\d{5}#list$/);
      await expect(page.locator("#list h2")).toBeInViewport();
      await expect(page.locator("#list ol.homes > li").first()).toBeInViewport();
    } else {
      await page.waitForURL(/\/storm\/uri-2021$/);
      await expect(page.locator("h1")).toBeInViewport();
    }
  });

  test("skip link moves focus to main", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    expect(await page.evaluate(() => document.activeElement?.id)).toBe("main");
  });

  test("a very long search word wraps", async ({ page }) => {
    // /find?q= sends the reader on to /search/<q> with a meta refresh; check the page it lands on.
    await page.goto(`/find?q=${"w".repeat(500)}`);
    await page.waitForURL(/\/search\//);
    await page.waitForLoadState("load");
    await noSideScroll(page);
  });
});

test("county list shows 10 homes, a Show all, a reason per home, and passes axe", async ({ page }) => {
  await page.goto("/county/53033");
  // Round 8: rows sit in one <ol class="homes"> per rank group; rows past the first 10 are inside "Show all".
  const first = page.locator("#list > div > ol.homes > li");
  const total = await page.locator("#list ol.homes > li").count();
  expect(await first.count()).toBe(Math.min(10, total));
  if (total > 10) await expect(page.locator("details.all-homes summary")).toHaveText(`Show all ${total} homes`);
  await expect(first.first().locator(".st")).not.toBeEmpty();
  await expect(page.locator("#list")).not.toContainText(/still open|unsafe|dangerous/i);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
});

test("print hides the nav on a county page", async ({ page }) => {
  await page.goto("/county/53033");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("header .nav")).toBeHidden();
});

test("/search?q= goes to the results page", async ({ page }) => {
  await page.goto("/search?q=seattle");
  await expect(page).toHaveURL(/\/search\/seattle$/);
  await expect(page.getByRole("status")).toContainText("match");
});

test("county and home pages show the home's phone as a tel: link when the data has one", async ({ page }) => {
  await page.goto("/county/53033");
  const tel = page.locator("#list a.tel").first();
  if (await tel.count()) {
    await expect(tel).toHaveAttribute("href", /^tel:\+1\d{10}$/);
    await expect(tel).toHaveText(/^Call .*\(\d{3}\) \d{3}-\d{4}$/);
  }
  await page.goto("/home/505182");
  const call = page.locator("a[href^='tel:']").first();
  if (await call.count()) await expect(call).toHaveText(/^Call the home: \(\d{3}\) \d{3}-\d{4}$/);
});
