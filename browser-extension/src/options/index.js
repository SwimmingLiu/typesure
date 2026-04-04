import {
  AI_SITE_EXAMPLES,
  SHORTCUT_SETTINGS_URL,
  buildShortcutRows
} from "../shared/extension-ui.js";
import { createDraftDatabase } from "../storage/indexed-db.js";

const db = createDraftDatabase();

function downloadJson(payload) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `typesure-export-${Date.now()}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function getPlatformKey() {
  return /mac/i.test(navigator.platform) ? "mac" : "default";
}

async function getShortcutRows() {
  try {
    const commands = await chrome.commands?.getAll?.();
    return buildShortcutRows(commands ?? [], getPlatformKey());
  } catch {
    return buildShortcutRows([], getPlatformKey());
  }
}

async function openShortcutSettings(status) {
  try {
    await chrome.tabs.create({
      url: SHORTCUT_SETTINGS_URL
    });
    status.textContent = "Shortcut settings opened in a new tab.";
  } catch {
    status.textContent = `Open ${SHORTCUT_SETTINGS_URL} to customize shortcuts.`;
  }
}

async function renderExamples() {
  const list = document.querySelector("[data-ai-example-list='true']");
  list.innerHTML = "";

  for (const name of AI_SITE_EXAMPLES) {
    const item = document.createElement("li");
    item.innerHTML = `
      <div>
        <strong>${name}</strong>
        <span>Covered by dedicated adapter logic or generic chat-input protection.</span>
      </div>
    `;
    list.append(item);
  }
}

async function renderShortcuts() {
  const list = document.querySelector("[data-shortcut-list='true']");
  list.innerHTML = "";

  for (const row of await getShortcutRows()) {
    const item = document.createElement("li");
    item.innerHTML = `
      <div>
        <strong>${row.title}</strong>
        <span>${row.description}</span>
      </div>
      <span data-shortcut-value="true">${row.shortcut}</span>
    `;
    list.append(item);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const status = document.querySelector("[data-options-status='true']");

  document.querySelector("[data-export='true']")?.addEventListener("click", async () => {
    downloadJson(await db.exportAll());
    status.textContent = "Local data exported.";
  });

  document.querySelector("[data-reset='true']")?.addEventListener("click", async () => {
    await db.clearAll();
    status.textContent = "Local state reset.";
  });

  document
    .querySelector("[data-open-shortcuts='true']")
    ?.addEventListener("click", async () => {
      await openShortcutSettings(status);
    });

  void renderExamples();
  void renderShortcuts();
});
