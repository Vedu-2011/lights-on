import path from "node:path";
import { defineConfig } from "@playwright/test";

/**
 * Safety checks against a production build on this computer only, with a stand-in for the weather service.
 *   npx next build && npx playwright test -c tests/security/playwright.config.ts
 */
const port = Number(process.env.SEC_PORT ?? 3026);
const base = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: ".",
  testMatch: /.*\.spec\.ts$/,
  timeout: 60_000,
  workers: 3,
  reporter: [["list"]],
  use: { baseURL: base },
  webServer: {
    command: `NODE_OPTIONS="--require ${path.resolve("tests/e2e/stand-in-nws.cjs")}" npx next start -H 127.0.0.1 -p ${port}`,
    cwd: path.resolve("."),
    url: `${base}/api/health`,
    reuseExistingServer: true,
  },
});
