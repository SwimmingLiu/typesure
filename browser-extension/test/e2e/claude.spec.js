import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { chromium, expect, test } from "@playwright/test";

import { startFixtureServer } from "./helpers/fixture-server.js";

const ROOT_DIR = path.resolve(process.cwd());

async function launchPersistentFixture() {
  const userDataDir = await mkdtemp(path.join(os.tmpdir(), "typesure-e2e-"));
  const server = await startFixtureServer(ROOT_DIR);
  const context = await chromium.launchPersistentContext(userDataDir, {
    headless: true
  });

  return {
    context,
    origin: server.origin,
    userDataDir,
    async close() {
      await context.close();
      await server.close();
      await rm(userDataDir, { recursive: true, force: true });
    }
  };
}

async function openClaudePage(context, url) {
  const page = await context.newPage();
  await page.goto(url);
  await page.waitForFunction(() => Boolean(window.__typesure__));
  await page.locator("[data-testid='composer']").click();
  return page;
}

async function clearComposer(page) {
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
}

test.describe("Claude fixture flow", () => {
  test("recovers after accidental clear with inline restore", async () => {
    const fixture = await launchPersistentFixture();

    try {
      const page = await openClaudePage(
        fixture.context,
        `${fixture.origin}/claude/chat/abc123?site=claude&dbName=inline-clear`
      );

      await page.keyboard.type("point one point two point three");
      await page.waitForTimeout(150);
      await clearComposer(page);

      await expect(page.locator("[data-typesure-restore-bar]")).toBeVisible();
      await page.locator("[data-typesure-action='restore']").click();
      await expect(page.locator("[data-typesure-restore-bar]")).toHaveCount(0);

      await expect(page.locator("[data-testid='composer']")).toContainText(
        "point one point two point three"
      );
    } finally {
      await fixture.close();
    }
  });

  test("offers restore after refresh", async () => {
    const fixture = await launchPersistentFixture();

    try {
      const page = await openClaudePage(
        fixture.context,
        `${fixture.origin}/claude/chat/refresh-1?site=claude&dbName=refresh-flow`
      );

      await page.keyboard.type("recover me after reload");
      await page.waitForTimeout(150);
      await page.reload();
      await expect(page.locator("[data-typesure-restore-bar]")).toBeVisible();
      await page.locator("[data-typesure-action='restore']").click();

      await expect(page.locator("[data-testid='composer']")).toContainText(
        "recover me after reload"
      );
    } finally {
      await fixture.close();
    }
  });

  test("recovers after a cold start with the same browser profile", async () => {
    const fixture = await launchPersistentFixture();
    const coldStartDb = "cold-start-flow";

    try {
      const page = await openClaudePage(
        fixture.context,
        `${fixture.origin}/claude/chat/cold-start?site=claude&dbName=${coldStartDb}`
      );

      await page.keyboard.type("survive a restart");
      await page.waitForTimeout(180);
      await fixture.context.close();

      const restarted = await chromium.launchPersistentContext(fixture.userDataDir, {
        headless: true
      });
      fixture.context = restarted;

      const nextPage = await openClaudePage(
        restarted,
        `${fixture.origin}/claude/chat/cold-start?site=claude&dbName=${coldStartDb}`
      );

      await expect(nextPage.locator("[data-typesure-restore-bar]")).toBeVisible();
      await nextPage.locator("[data-typesure-action='restore']").click();
      await expect(nextPage.locator("[data-testid='composer']")).toContainText(
        "survive a restart"
      );
    } finally {
      await fixture.close();
    }
  });

  test("shows conflict actions instead of overwriting non-empty text", async () => {
    const fixture = await launchPersistentFixture();
    const dbName = "conflict-flow";

    try {
      const firstPage = await openClaudePage(
        fixture.context,
        `${fixture.origin}/claude/chat/conflict-1?site=claude&dbName=${dbName}`
      );

      await firstPage.keyboard.type("original draft");
      await firstPage.waitForTimeout(150);
      await firstPage.close();

      const page = await openClaudePage(
        fixture.context,
        `${fixture.origin}/claude/chat/conflict-1?site=claude&dbName=${dbName}&prefill=live%20text`
      );

      await expect(page.locator("[data-typesure-restore-bar]")).toBeVisible();
      await expect(page.locator("[data-typesure-action='replace']")).toBeVisible();
      await page.locator("[data-typesure-action='replace']").click();

      await expect(page.locator("[data-testid='composer']")).toContainText(
        "original draft"
      );
    } finally {
      await fixture.close();
    }
  });

  test("does not durably checkpoint partial Simplified Pinyin composition", async () => {
    const fixture = await launchPersistentFixture();

    try {
      const page = await openClaudePage(
        fixture.context,
        `${fixture.origin}/claude/chat/pinyin-1?site=claude&dbName=pinyin-flow`
      );

      await page.evaluate(() => window.__typesure__.typePinyin("ni", "你"));
      await page.waitForTimeout(150);

      const state = await page.evaluate(() => window.__typesure__.exportState());
      expect(
        state.draftHeads.find((entry) => entry.sessionKey.includes("pinyin-1"))
          ?.currentText
      ).toBe("你");
      expect(
        state.checkpoints.find((entry) => entry.sessionKey.includes("pinyin-1"))
          ?.text
      ).toBe("你");
    } finally {
      await fixture.close();
    }
  });
});
