import path from "node:path";
import { defineConfig } from "@playwright/test";

/**
 * Lights On end-to-end safety net (hs7). Runs against a production build.
 *
 *   Normal run (port 3026):   npx next build && npx playwright test -c playwright.e2e.config.ts
 *   NWS-down run (port 3027): E2E_NWS_DOWN=1 npx playwright test -c playwright.e2e.config.ts
 *
 * The NWS-down run builds AND serves with tests/e2e/block-nws.cjs preloaded, so every server-side call to
 * api.weather.gov fails (the app fetches NWS on the server, so a browser-only route block would not reach it).
 * It rebuilds .next, so run it after the normal run, not at the same time.
 */
const nwsDown = process.env.E2E_NWS_DOWN === "1";
const port = Number(process.env.E2E_PORT ?? (nwsDown ? 3027 : 3026));
const block = `NODE_OPTIONS="--require ${path.resolve("tests/e2e/block-nws.cjs")}"`;

export default defineConfig({
  testDir: "tests/e2e",
  testIgnore: nwsDown ? [/^(?!.*nws-down).*\.spec\.ts$/] : [/nws-down\.spec\.ts$/],
  timeout: 90_000,
  expect: { timeout: 15_000 },
  workers: 3,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${port}` },
  projects: [
    // Every page at phone width; the number checks only need one width.
    { name: "phone-375", use: { viewport: { width: 375, height: 667 } }, testMatch: /(pages|nws-down)\.spec\.ts$/ },
    { name: "desktop-1440", use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: nwsDown
      ? `${block} npx next build && ${block} npx next start -p ${port}`
      : `npx next start -p ${port}`,
    url: `http://localhost:${port}/api/health`,
    reuseExistingServer: process.env.E2E_REUSE === "1",
    timeout: 300_000,
  },
});
