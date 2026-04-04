import {
  createBrowserController
} from "../../src/content/controller.js";
import { defaultAdapterRegistry } from "../../src/adapters/index.js";

const search = new URLSearchParams(window.location.search);
const site = search.get("site") ?? window.location.pathname.split("/")[1] ?? "claude";
const tabId = Number(search.get("tabId") ?? 1);
const prefill = search.get("prefill") ?? "";
const dbName = search.get("dbName") ?? "typesure-fixture-db";

const composer = document.querySelector("[data-testid='composer']");
if (composer && prefill) {
  composer.textContent = prefill;
}

const controller = createBrowserController({
  adapterRegistry: defaultAdapterRegistry,
  dbName,
  document,
  idleCheckpointMs: 80,
  forceCheckpointMs: 160,
  location: window.location,
  siteOverride: site,
  tabId
});

const messages = document.querySelector("[data-testid='messages']");
document
  .querySelector("[data-testid='send-button']")
  ?.addEventListener("click", () => {
    const text = composer?.textContent?.trim() ?? "";
    if (!text) {
      return;
    }

    messages?.insertAdjacentHTML(
      "beforeend",
      `<article class="message" data-testid="user-message">${text}</article>`
    );
    composer.textContent = "";
    composer.dispatchEvent(
      new InputEvent("input", {
        bubbles: true,
        inputType: "deleteContentBackward"
      })
    );
  });

await controller.start();

window.__typesure__ = {
  destroy: () => controller.destroy(),
  exportState: async () => controller.exportState(),
  getDrafts: async () => controller.listDrafts(),
  recheck: async () => controller.recheck(),
  reset: async () => controller.reset(),
  setSiteEnabled: async (enabled) => controller.setSiteEnabled(enabled),
  typePinyin(text, committedText) {
    composer.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
    composer.textContent = text;
    composer.dispatchEvent(
      new InputEvent("input", {
        bubbles: true,
        inputType: "insertCompositionText",
        data: text
      })
    );
    composer.textContent = committedText;
    composer.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: committedText }));
  }
};

