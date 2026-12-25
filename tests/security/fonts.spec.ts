import { expect, test } from "@playwright/test";

/** Font files split by alphabet would tell the host which letters somebody typed. */
const SAMPLES = ["Ελληνικά", "Привет мир", "Tiếng Việt ạ ữ", "Łódź żółć ęą"];

test("typing or pasting other alphabets asks for no new file at all", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (r) => asked.push(r.url()));
  await page.goto("/find", { waitUntil: "networkidle" });
  await page.fill("#find-q", "pines");
  await expect(page.locator("#find-status")).toContainText("match");
  await page.waitForLoadState("networkidle");
  const before = asked.length;
  for (const text of SAMPLES) {
    await page.fill("#find-q", text);
    await expect(page.locator("#find-status")).toContainText(text);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
  }
  expect(asked.slice(before)).toEqual([]);
});
