import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    setupFiles: ["./browser-extension/test/setup/vitest.setup.js"],
    include: ["browser-extension/test/unit/**/*.test.js"]
  }
});
