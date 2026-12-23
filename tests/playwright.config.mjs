import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  testMatch: "*.spec.mjs",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  workers: process.env.CI ? 2 : undefined,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:4173",
    locale: "en-NZ",
    timezoneId: "Pacific/Auckland"
  },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testIgnore: "rules.spec.mjs" }
  ],
  webServer: {
    command: "node server.mjs",
    url: "http://127.0.0.1:4173/index.html",
    reuseExistingServer: false
  }
});
