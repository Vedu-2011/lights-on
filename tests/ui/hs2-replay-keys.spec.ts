import { expect, test } from "@playwright/test";

const URI = "/storm/uri-2021";
const snapshot = (n: number) => new RegExp(`^Snapshot ${n} of \\d+ ·`);

test("?t= opens a shared snapshot; arrows step; the share link follows", async ({ page }) => {
  await page.goto(`${URI}?t=5`);
  const when = page.locator("#main p[aria-live]").first();
  await expect(when).toHaveText(snapshot(5));
  await expect(page.getByText("Opened on snapshot 5 from a shared link.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Link to snapshot 5" })).toHaveAttribute("href", `${URI}?t=5`);

  await page.locator("h1").click();
  await page.keyboard.press("ArrowRight");
  await expect(when).toHaveText(snapshot(6));
  await expect(page.getByText(/from a shared link/)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Link to snapshot 6" })).toHaveAttribute("href", `${URI}?t=6`);
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(when).toHaveText(snapshot(4));
});

test("bad ?t= opens on the worst snapshot as usual", async ({ page }) => {
  await page.goto(`${URI}?t=999`);
  await expect(page.getByText(/Opening on the worst snapshot/)).toBeVisible();
  await expect(page.getByText(/from a shared link/)).toHaveCount(0);
});

test("Space plays and pauses without scrolling the page", async ({ page }) => {
  await page.goto(URI);
  await page.locator("h1").click();
  const y = await page.evaluate(() => window.scrollY);
  await page.keyboard.press("Space");
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await page.keyboard.press("Space");
  await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBe(y);
});

test("reduced motion: one snapshot per press, never auto-plays", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(URI);
  const when = page.locator("#main p[aria-live]").first();
  await page.getByRole("button", { name: "Start from the first snapshot" }).click();
  await expect(when).toHaveText(snapshot(1));
  await page.getByRole("button", { name: "Next snapshot" }).click();
  await expect(when).toHaveText(snapshot(2));
  await page.waitForTimeout(1600);
  await expect(when).toHaveText(snapshot(2));
  await expect(page.getByText(/asks for less motion/)).toBeVisible();
});

test("Copy link puts the full ?t= link on the clipboard", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "clipboard permission is Chromium-only");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(`${URI}?t=3`);
  await page.getByRole("button", { name: "Copy link to this snapshot" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Link copied." })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(new URL(copied).pathname + new URL(copied).search).toBe(`${URI}?t=3`);
});

test("arrows still step after clicking Play (focus on the button)", async ({ page }) => {
  await page.goto(`${URI}?t=5`);
  const when = page.locator("#main p[aria-live]").first();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await page.getByRole("button", { name: "Pause" }).click();
  const shown = Number((await when.innerText()).match(/^Snapshot (\d+)/i)?.[1]);
  await page.keyboard.press("ArrowRight");
  await expect(when).toHaveText(snapshot(shown + 1));
});

test("further down the page, Space scrolls instead of playing", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await page.goto(URI);
  await page.locator("h1").click();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(page.locator("#replay-map")).not.toBeInViewport();
  await page.keyboard.press("Space");
  await expect(page.getByRole("button", { name: "Play from the start" })).toBeAttached();
  await expect(page.getByRole("button", { name: "Pause" })).toHaveCount(0);
});
