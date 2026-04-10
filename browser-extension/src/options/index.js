import {
  AI_SITE_EXAMPLES,
  SHORTCUT_SETTINGS_URL,
  attachShortcutRefreshListeners,
  buildShortcutRows
} from "../shared/extension-ui.js";
import { buildDiagnosticsSummary } from "../shared/diagnostics.js";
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
        <span>${row.description}${row.customized ? "" : " Set this in chrome://extensions/shortcuts."}</span>
      </div>
      <span data-shortcut-value="true">${row.shortcut}</span>
    `;
    list.append(item);
  }
}

function formatTimestamp(timestamp) {
  if (!timestamp) {
    return "Not recorded yet.";
  }

  return new Date(timestamp).toLocaleString();
}

function formatBinding(binding) {
  if (!binding) {
    return "No composer has been bound in this profile yet.";
  }

  const surfaces = [];
  if (binding.inFrame) {
    surfaces.push("iframe");
  }
  if (binding.inShadowTree) {
    surfaces.push("Shadow DOM");
  }

  return [
    `${binding.composerTag ?? "Unknown"}${binding.composerRole ? ` (${binding.composerRole})` : ""}`,
    surfaces.length ? `Surface: ${surfaces.join(" + ")}` : "Surface: top-level document",
    `Captured at: ${formatTimestamp(binding.createdAt)}`
  ].join(" • ");
}

function formatFailure(failure) {
  if (!failure) {
    return "No recent health failures recorded.";
  }

  return `${failure.reason ?? "unknown_failure"} • ${formatTimestamp(failure.createdAt)}`;
}

function formatEvent(entry) {
  const detail =
    entry.kind === "composer_bound"
      ? `${entry.composerTag ?? "Unknown"}${entry.inShadowTree ? " • Shadow DOM" : ""}${entry.inFrame ? " • iframe" : ""}`
      : entry.reason ?? entry.outcome ?? entry.path ?? "";

  return `${entry.kind}${detail ? ` • ${detail}` : ""} • ${formatTimestamp(entry.createdAt)}`;
}

async function renderDiagnostics() {
  const exported = await db.exportAll();
  const summary = buildDiagnosticsSummary(exported);
  const status = document.querySelector("[data-diagnostics-status='true']");
  const binding = document.querySelector("[data-diagnostics-binding='true']");
  const failure = document.querySelector("[data-diagnostics-failure='true']");
  const events = document.querySelector("[data-diagnostics-events='true']");

  status.textContent = summary.status.label;
  status.dataset.variant = summary.status.variant;
  binding.textContent = formatBinding(summary.latestComposerBinding);
  failure.textContent = formatFailure(summary.latestHealthFailure);
  events.innerHTML = "";

  if (!summary.recentEvents.length) {
    events.innerHTML = "<li>No recent diagnostics events.</li>";
    return;
  }

  for (const entry of summary.recentEvents) {
    const item = document.createElement("li");
    item.textContent = formatEvent(entry);
    events.append(item);
  }
}

function scheduleDiagnosticsRefresh() {
  window.setTimeout(() => {
    void renderDiagnostics();
  }, 250);
  window.setTimeout(() => {
    void renderDiagnostics();
  }, 1000);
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
    await renderDiagnostics();
  });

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

  void renderExamples();
  void renderShortcuts();
  void renderDiagnostics();
  scheduleDiagnosticsRefresh();

  window.addEventListener("focus", () => {
    void renderDiagnostics();
  });
});
