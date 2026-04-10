import { getRecoverableText } from "../core/draft-engine.js";
import {
  attachShortcutRefreshListeners,
  SHORTCUT_SETTINGS_URL,
  buildShortcutRows
} from "../shared/extension-ui.js";
import { writeTextToClipboard } from "../shared/clipboard.js";
import { resolveSiteKeyFromHostname } from "../shared/sites.js";
import { createDraftDatabase } from "../storage/indexed-db.js";

const db = createDraftDatabase();

function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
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

async function renderShortcuts() {
  const list = document.querySelector("[data-shortcut-list='true']");
  list.innerHTML = "";

  for (const row of await getShortcutRows()) {
    const item = document.createElement("li");
    item.setAttribute("data-shortcut-item", "true");
    item.innerHTML = `
      <div>
        <strong>${row.title}</strong>
        <span>${row.description}${row.customized ? "" : " Set this in chrome://extensions/shortcuts."}</span>
      </div>
      <span data-shortcut-value="true">${row.shortcut}</span>
    `;
    list.append(item);
  }
}

async function render() {
  const drafts = await db.listDraftHeads();
  const status = document.querySelector("[data-popup-status='true']");
  const list = document.querySelector("[data-draft-list='true']");
  list.innerHTML = "";

  const [activeTab] = await chrome.tabs.query({
    active: true,
    currentWindow: true
  });

  let site = null;
  let host = null;
  try {
    if (activeTab?.url) {
      const parsed = new URL(activeTab.url);
      if (["http:", "https:"].includes(parsed.protocol)) {
        host = parsed.hostname;
        site = resolveSiteKeyFromHostname(parsed.hostname);
      }
    }
  } catch {
    site = null;
    host = null;
  }

  const filtered = drafts
    .filter((draft) => draft.status !== "submitted")
    .filter((draft) => !site || draft.site === site)
    .sort((left, right) => (right.updatedAt ?? 0) - (left.updatedAt ?? 0));

  status.textContent = site
    ? `Current site: ${host ?? site}`
    : "Open a webpage with a recoverable draft to restore into the active tab.";

  if (!filtered.length) {
    list.innerHTML =
      '<li data-draft-card="true"><p>No recoverable drafts in local storage.</p></li>';
    return;
  }

  for (const draft of filtered) {
    const item = document.createElement("li");
    item.setAttribute("data-draft-card", "true");
    const preview = getRecoverableText(draft).slice(0, 180);
    item.innerHTML = `
      <strong>${escapeHtml(draft.site)}</strong>
      <p>${escapeHtml(preview) || "No recoverable text available."}</p>
      <div data-draft-actions="true">
        <button type="button" data-action="restore">Restore</button>
        <button type="button" data-action="copy">Copy</button>
      </div>
    `;

    item
      .querySelector("[data-action='copy']")
      ?.addEventListener("click", async () => {
        await writeTextToClipboard(getRecoverableText(draft));
      });

    item
      .querySelector("[data-action='restore']")
      ?.addEventListener("click", async () => {
        if (!activeTab?.id) {
          return;
        }

        const response = await chrome.tabs.sendMessage(activeTab.id, {
          type: "typesure:restore-draft",
          mode: "restore",
          sessionKey: draft.sessionKey
        });

        if (!response?.ok) {
          await writeTextToClipboard(getRecoverableText(draft));
        }
      });

    list.append(item);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const status = document.querySelector("[data-popup-status='true']");

  document
    .querySelector("[data-open-options='true']")
    ?.addEventListener("click", () => chrome.runtime.openOptionsPage());

  document
    .querySelector("[data-open-shortcuts='true']")
    ?.addEventListener("click", async () => {
      await openShortcutSettings(status);
    });

  attachShortcutRefreshListeners({
    documentObject: document,
    windowObject: window,
    onRefresh: renderShortcuts,
    pollMs: 1000
  });

  void render();
  void renderShortcuts();
});
