import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  use: {
    baseURL: "http://127.0.0.1:4319",
    ...devices["Desktop Chrome"],
    launchOptions: { executablePath: process.env.JOBRADAR_CHROMIUM },
  },
  webServer: {
    command:
      "node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 4319",
    url: "http://127.0.0.1:4319",
    reuseExistingServer: false,
  },
});
