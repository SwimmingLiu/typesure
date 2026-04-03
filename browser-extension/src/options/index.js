import { createDraftDatabase } from "../storage/indexed-db.js";

const db = createDraftDatabase();
const SITES = ["claude", "chatgpt", "gemini"];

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

async function renderSiteSettings() {
  const form = document.querySelector("[data-site-settings='true']");
  form.innerHTML = "";

  for (const site of SITES) {
    const setting = await db.getSiteSetting(site);
    const row = document.createElement("label");
    row.setAttribute("data-site-row", "true");
    row.innerHTML = `
      <span>${site}</span>
      <input type="checkbox" ${setting.enabled ? "checked" : ""} />
    `;

    row.querySelector("input")?.addEventListener("change", async (event) => {
      await db.setSiteSetting(site, {
        enabled: event.currentTarget.checked,
        updatedAt: Date.now()
      });
    });

    form.append(row);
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
    await renderSiteSettings();
    status.textContent = "Local state reset.";
  });

  void renderSiteSettings();
});
