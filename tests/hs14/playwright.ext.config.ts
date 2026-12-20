import { defineConfig } from "@playwright/test";

// Loads the unpacked extension: no dev server needed.  npx playwright test -c tests/hs14/playwright.ext.config.ts
export default defineConfig({ testDir: ".", testMatch: /extension-load\.spec\.ts/, workers: 1, timeout: 60000 });
