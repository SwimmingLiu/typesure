import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { chromium, expect, test } from "@playwright/test";

import { startFixtureServer } from "./helpers/fixture-server.js";

const ROOT_DIR = path.resolve(process.cwd());

async function launchPersistentFixture() {
  const userDataDir = await mkdtemp(path.join(os.tmpdir(), "typesure-generic-"));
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

test("Generic fixture restores on an unknown host-shaped page", async () => {
  const fixture = await launchPersistentFixture();

  try {
    const page = await fixture.context.newPage();
    await page.goto(`${fixture.origin}/generic/chat/thread-9?site=generic&dbName=generic-clear`);
    await page.waitForFunction(() => Boolean(window.__typesure__));
    await page.locator("[data-testid='composer']").click();
    await page.keyboard.type("generic draft");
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
      "generic draft"
    );
  } finally {
    await fixture.close();
  }
});

test("Generic fixture preserves multiline markdown formatting after restore", async () => {
  const fixture = await launchPersistentFixture();

  try {
    const page = await fixture.context.newPage();
    await page.goto(
      `${fixture.origin}/generic/chat/thread-10?site=generic&dbName=generic-markdown`
    );
    await page.waitForFunction(() => Boolean(window.__typesure__));

    const markdown = "# Title\n\n- item one\n- item two  \n\n    const x = 1;";

    await page.evaluate((value) => {
      const composer = document.querySelector("[data-testid='composer']");
      composer.innerHTML = [
        "<div># Title</div>",
        "<div></div>",
        "<div>- item one</div>",
        "<div>- item two  </div>",
        "<div></div>",
        "<div>    const x = 1;</div>"
      ].join("");
      composer.dispatchEvent(
        new InputEvent("input", {
          bubbles: true,
          inputType: "insertText",
          data: value
        })
      );
    }, markdown);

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

    await expect
      .poll(() =>
        page.evaluate(() =>
          document
            .querySelector("[data-testid='composer']")
            .innerText.replace(/\u00A0/g, " ")
        )
      )
      .toBe(markdown);
  } finally {
    await fixture.close();
  }
});
