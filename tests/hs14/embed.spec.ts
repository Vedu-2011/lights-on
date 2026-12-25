import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const seriousAxe = async (page: Page) => {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.help}`);
};

for (const scheme of ["light", "dark"] as const) {
  for (const width of [375, 1440]) {
    test(`embed card, ${scheme} at ${width}px: no side scroll, no cookies, axe 0 serious/critical`, async ({ page, context }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.setViewportSize({ width, height: 700 });
      const res = await page.goto("/embed/county/53033");
      expect(res?.status()).toBe(200);
      expect(res?.headers()["content-security-policy"]).toBe(
        "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors *",
      );
      await expect(page.locator("h1")).toContainText("King County");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      expect(await context.cookies()).toEqual([]);
      expect(await seriousAxe(page)).toEqual([]);
    });
  }
}

test("the card works inside an iframe on another origin", async ({ page, baseURL }) => {
  // 127.0.0.1 and localhost are different origins; Chrome blocks a public host page from framing localhost, so both stay local.
  const host = (baseURL ?? "").replace("localhost", "127.0.0.1");
  await page.route(`${host}/host-page`, (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<iframe id="f" src="${baseURL}/embed/county/53033?theme=dark" width="400" height="300"></iframe>`,
    }),
  );
  await page.goto(`${host}/host-page`);
  const frame = page.frameLocator("#f");
  await expect(frame.locator("h1")).toContainText("King County");
  await expect(frame.getByRole("link", { name: /See every home/ })).toBeVisible();
});

test("unknown county code gives a small 404 card", async ({ request }) => {
  const res = await request.get("/embed/county/99999");
  expect(res.status()).toBe(404);
  expect(await res.text()).toContain("County not found");
});
