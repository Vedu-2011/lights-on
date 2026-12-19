import path from "node:path";
import { defineConfig } from "@playwright/test";

/**
 * Lights On end-to-end safety net (hs7). Runs against a production build.
 *
 *   Normal run (port 3026):   npx playwright test -c playwright.e2e.config.ts   (builds first by itself)
 *   NWS-down run (port 3027): E2E_NWS_DOWN=1 npx playwright test -c playwright.e2e.config.ts
 *
 * The NWS-down run builds AND serves with tests/e2e/block-nws.cjs preloaded, so every server-side call to
 * api.weather.gov fails (the app fetches NWS on the server, so a browser-only route block would not reach it).
 * It rebuilds .next (with the saved NWS copy baked in), so run it after the normal run, never at the same time,
 * and run `npx next build` again before serving the app normally (the normal e2e run does this itself).
 */
const nwsDown = process.env.E2E_NWS_DOWN === "1";
// BASE_URL=https://... tests an already-running site (production): no build, no local server.
const remoteBase = process.env.BASE_URL?.replace(/\/$/, "");
const port = Number(process.env.E2E_PORT ?? (nwsDown ? 3027 : 3026));
const block = `NODE_OPTIONS="--require ${path.resolve("tests/e2e/block-nws.cjs")}"`;
// Next keeps old NWS answers in .next/cache/fetch-cache and would reuse them instead of calling NWS.
// Move that folder out of the way (into a fresh temp folder, nothing is deleted) so the build really sees NWS down.
const parkFetchCache = `if [ -d .next/cache/fetch-cache ]; then mv .next/cache/fetch-cache "$(mktemp -d)/" || exit 1; fi`;

export default defineConfig({
  testDir: "tests/e2e",
  testIgnore: nwsDown ? [/^(?!.*nws-down).*\.spec\.ts$/] : [/nws-down\.spec\.ts$/],
  timeout: 90_000,
  expect: { timeout: 15_000 },
  workers: 3,
  reporter: [["list"]],
  use: { baseURL: remoteBase ?? `http://localhost:${port}` },
  projects: [
    // Every page at phone width; the number checks only need one width.
    { name: "phone-375", use: { viewport: { width: 375, height: 667 } }, testMatch: /(pages|nws-down)\.spec\.ts$/ },
    { name: "desktop-1440", use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: remoteBase ? undefined : {
    command: nwsDown
      ? `${parkFetchCache} && ${block} npx next build && ${block} npx next start -p ${port}`
      : `npx next build && npx next start -p ${port}`, // always rebuild: an earlier NWS-down run leaves a saved-copy build
    url: `http://localhost:${port}/api/health`,
    reuseExistingServer: process.env.E2E_REUSE === "1",
    timeout: 300_000,
  },
});
