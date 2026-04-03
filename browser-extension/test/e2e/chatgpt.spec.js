import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { chromium, expect, test } from "@playwright/test";

import { startFixtureServer } from "./helpers/fixture-server.js";

const ROOT_DIR = path.resolve(process.cwd());

async function launchPersistentFixture() {
  const userDataDir = await mkdtemp(path.join(os.tmpdir(), "typesure-chatgpt-"));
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

test("ChatGPT fixture restores after accidental clear", async () => {
  const fixture = await launchPersistentFixture();

  try {
    const page = await fixture.context.newPage();
    await page.goto(
      `${fixture.origin}/chatgpt/c/thread-42?site=chatgpt&dbName=chatgpt-clear`
    );
    await page.waitForFunction(() => Boolean(window.__typesure__));
    await page.locator("[data-testid='composer']").click();
    await page.keyboard.type("chatgpt draft");
    await page.waitForTimeout(150);
    await page.evaluate(() => {
      const composer = document.querySelector("[data-testid='composer']");
      composer.dispatchEvent(
        new InputEvent("beforeinput", {
          bubbles: true,
          inputType: "deleteContentBackward"
        })
      );
      composer.textContent = "";
      composer.dispatchEvent(
        new InputEvent("input", {
          bubbles: true,
          inputType: "deleteContentBackward"
        })
      );
    });

    await expect(page.locator("[data-typesure-restore-bar]")).toBeVisible();
    await page.locator("[data-typesure-action='restore']").click();
    await expect(page.locator("[data-testid='composer']")).toContainText(
      "chatgpt draft"
    );
  } finally {
    await fixture.close();
  }
});
