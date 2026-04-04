import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./browser-extension/test/e2e",
  timeout: 30_000,
  retries: 0,
  use: {
    headless: true
  }
});
