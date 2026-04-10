import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { chromium, expect, test } from "@playwright/test";

const ROOT_DIR = path.resolve(process.cwd());
const EXTENSION_DIR = path.join(ROOT_DIR, "browser-extension", "dist");

async function launchExtensionPages() {
  const userDataDir = await mkdtemp(path.join(os.tmpdir(), "typesure-shortcut-ui-"));
  const context = await chromium.launchPersistentContext(userDataDir, {
    headless: false,
    args: [
      `--disable-extensions-except=${EXTENSION_DIR}`,
      `--load-extension=${EXTENSION_DIR}`
    ]
  });

  let [serviceWorker] = context.serviceWorkers();
  if (!serviceWorker) {
    serviceWorker = await context.waitForEvent("serviceworker", { timeout: 10_000 });
  }

  const extensionId = new URL(serviceWorker.url()).host;

  return {
    context,
    extensionId,
    async close() {
      await context.close();
      await rm(userDataDir, { recursive: true, force: true });
    }
  };
}

async function assignRestoreShortcut(shortcutsPage, shortcut = "Meta+Shift+Y") {
  const activated = await shortcutsPage.evaluate(() => {
    const manager = document.querySelector("extensions-manager");
    const shortcuts = manager?.shadowRoot?.querySelector("extensions-keyboard-shortcuts");
    const entries = Array.from(shortcuts?.shadowRoot?.querySelectorAll(".command-entry") ?? []);
    const restoreEntry = entries[1];
    const shortcutInput = restoreEntry?.querySelector("cr-shortcut-input");
    const editButton = shortcutInput?.shadowRoot?.querySelector("cr-icon-button");
    editButton?.click();
    return Boolean(editButton);
  });

  expect(activated).toBe(true);
  await shortcutsPage.keyboard.press(shortcut);
}

test("options and popup reflect updated shortcuts after returning from the browser shortcut editor", async () => {
  const fixture = await launchExtensionPages();

  try {
    const optionsPage = await fixture.context.newPage();
    await optionsPage.goto(`chrome-extension://${fixture.extensionId}/options.html`);
    await expect(optionsPage.locator("[data-shortcut-list='true']")).toContainText("⌃⌘D");

    const popupPage = await fixture.context.newPage();
    await popupPage.goto(`chrome-extension://${fixture.extensionId}/popup.html`);
    await expect(popupPage.locator("[data-shortcut-list='true']")).toContainText("⌃⌘D");

    const shortcutsPage = await fixture.context.newPage();
    await shortcutsPage.goto("chrome://extensions/shortcuts");
    await shortcutsPage.waitForTimeout(1500);
    await assignRestoreShortcut(shortcutsPage);

    await expect
      .poll(() =>
        optionsPage.evaluate(async () => {
          const commands = await chrome.commands.getAll();
          return commands.find((entry) => entry.name === "restore-latest-draft")?.shortcut ?? "";
        })
      )
      .toBe("⇧⌘Y");

    await optionsPage.bringToFront();
    await expect(optionsPage.locator("[data-shortcut-list='true']")).toContainText("⇧⌘Y");

    await popupPage.bringToFront();
    await expect(popupPage.locator("[data-shortcut-list='true']")).toContainText("⇧⌘Y");
  } finally {
    await fixture.close();
  }
});
