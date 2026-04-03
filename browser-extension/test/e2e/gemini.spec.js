import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { chromium, expect, test } from "@playwright/test";

import { startFixtureServer } from "./helpers/fixture-server.js";

const ROOT_DIR = path.resolve(process.cwd());

async function launchPersistentFixture() {
  const userDataDir = await mkdtemp(path.join(os.tmpdir(), "typesure-gemini-"));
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

test("Gemini fixture restores after refresh", async () => {
  const fixture = await launchPersistentFixture();

  try {
    const page = await fixture.context.newPage();
    await page.goto(
      `${fixture.origin}/gemini/app/gem-77?site=gemini&dbName=gemini-refresh`
    );
    await page.waitForFunction(() => Boolean(window.__typesure__));
    await page.locator("[data-testid='composer']").click();
    await page.keyboard.type("gemini draft");
    await page.waitForTimeout(150);
    await page.reload();

    await expect(page.locator("[data-typesure-restore-bar]")).toBeVisible();
    await page.locator("[data-typesure-action='restore']").click();
    await expect(page.locator("[data-testid='composer']")).toContainText(
      "gemini draft"
    );
  } finally {
    await fixture.close();
  }
});
