import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { chromium, expect, test } from "@playwright/test";

import { startFixtureServer } from "./helpers/fixture-server.js";

const ROOT_DIR = path.resolve(process.cwd());
const SITE_PATHS = {
  claude: "/claude/chat/ship-1",
  chatgpt: "/chatgpt/c/ship-1",
  gemini: "/gemini/app/ship-1"
};

async function launchPersistentFixture() {
  const userDataDir = await mkdtemp(path.join(os.tmpdir(), "typesure-cross-"));
  const server = await startFixtureServer(ROOT_DIR);
  const context = await chromium.launchPersistentContext(userDataDir, {
    headless: true
  });

  return {
    context,
    origin: server.origin,
    async close() {
      await context.close();
      await server.close();
      await rm(userDataDir, { recursive: true, force: true });
    }
  };
}

for (const site of Object.keys(SITE_PATHS)) {
  test(`${site} suppresses submitted text and respects the site kill-switch`, async () => {
    const fixture = await launchPersistentFixture();

    try {
      const page = await fixture.context.newPage();
      await page.goto(
        `${fixture.origin}${SITE_PATHS[site]}?site=${site}&dbName=${site}-submit`
      );
      await page.waitForFunction(() => Boolean(window.__typesure__));
      await page.locator("[data-testid='composer']").click();
      await page.keyboard.type(`${site} ship me`);
      await page.locator("[data-testid='send-button']").click();
      await page.locator("[data-testid='user-message']").waitFor();
      await page.reload();
      await expect(page.locator("[data-typesure-restore-bar]")).toHaveCount(0);

      await page.evaluate(() => window.__typesure__.setSiteEnabled(false));
      await page.keyboard.type("disabled");
      await page.waitForTimeout(150);

      const state = await page.evaluate(() => window.__typesure__.exportState());
      const disabledEntry = state.timeline.find((entry) => entry.kind === "site_disabled");
      expect(disabledEntry?.reason).toBe("user_setting");
    } finally {
      await fixture.close();
    }
  });
}
