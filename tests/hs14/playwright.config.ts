import { defineConfig } from "@playwright/test";

// Run against an already-started server:  PORT=3036 npx playwright test -c tests/hs14/playwright.config.ts
const port = Number(process.env.PORT ?? 3036);

export default defineConfig({
  testDir: ".",
  testMatch: /.*\.spec\.ts/,
  use: {
    baseURL: `http://localhost:${port}`,
    // Chrome blocks one local address from framing another (a rule about private networks, not about our page); the flag only affects this test run.
    launchOptions: { args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights,BlockInsecurePrivateNetworkRequests"] },
  },
});
