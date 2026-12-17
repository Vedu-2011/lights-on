import { defineConfig } from "@playwright/test";

const port = Number(process.env.PORT ?? 3020);

export default defineConfig({
  testDir: "tests/ui",
  use: { baseURL: `http://localhost:${port}` },
  webServer: {
    command: `npm run build && npx next start -p ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
