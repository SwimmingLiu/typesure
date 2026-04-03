import { getRecoverableText } from "../core/draft-engine.js";
import { createDraftDatabase } from "../storage/indexed-db.js";

const db = createDraftDatabase();
const SITE_BY_HOST = {
  "claude.ai": "claude",
  "chat.openai.com": "chatgpt",
  "chatgpt.com": "chatgpt",
  "gemini.google.com": "gemini"
};

async function copyText(text) {
  await navigator.clipboard.writeText(text);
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

  const site =
    activeTab?.url ? SITE_BY_HOST[new URL(activeTab.url).hostname] ?? null : null;

  const filtered = drafts
    .filter((draft) => draft.status !== "submitted")
    .filter((draft) => !site || draft.site === site)
    .sort((left, right) => (right.updatedAt ?? 0) - (left.updatedAt ?? 0));

  status.textContent = site
    ? `Current site: ${site}`
    : "Open a supported AI site to restore into the active tab.";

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
      <strong>${draft.site}</strong>
      <p>${preview || "No recoverable text available."}</p>
      <div data-draft-actions="true">
        <button type="button" data-action="restore">Restore</button>
        <button type="button" data-action="copy">Copy</button>
      </div>
    `;

    item
      .querySelector("[data-action='copy']")
      ?.addEventListener("click", async () => {
        await copyText(getRecoverableText(draft));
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
          await copyText(getRecoverableText(draft));
        }
      });

    list.append(item);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  document
    .querySelector("[data-open-options='true']")
    ?.addEventListener("click", () => chrome.runtime.openOptionsPage());
  void render();
});
