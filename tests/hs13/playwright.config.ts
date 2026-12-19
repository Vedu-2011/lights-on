import { defineConfig } from "@playwright/test";

// Run against an already-started server:  PORT=3026 npx playwright test -c tests/hs13/playwright.config.ts
const port = Number(process.env.PORT ?? 3026);
export default defineConfig({
  testDir: ".",
  testMatch: "*.spec.ts",
  use: { baseURL: `http://localhost:${port}` },
});
