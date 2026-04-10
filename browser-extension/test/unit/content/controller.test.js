import { beforeEach, describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";

import { defaultAdapterRegistry } from "../../../src/adapters/index.js";
import { createBrowserController } from "../../../src/content/controller.js";
import { createSubmittedTombstoneStore } from "../../../src/content/submitted-tombstones.js";

function createFixtureDocument({
  site = "claude",
  pathname = "/chat/abc123",
  withComposer = true
} = {}) {
  const host =
    site === "chatgpt"
      ? "chat.openai.com"
      : site === "gemini"
        ? "gemini.google.com"
        : "claude.ai";

  const composerMarkup = withComposer
    ? '<div data-testid="chat-input"><div contenteditable="true" data-typesure-composer="primary" data-testid="composer"></div></div><button data-testid="send-button">Send</button>'
    : "";

  const dom = new JSDOM(
    `<!doctype html><html><body data-typesure-account="fixture-user"><section data-testid="messages"></section>${composerMarkup}</body></html>`,
    {
      url: `https://${host}${pathname}`
    }
  );

  return dom.window.document;
}

async function waitForSettledWork(ms = 25) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForDraftHeads(controller, expectedLength, timeoutMs = 500) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    const state = await controller.exportState();
    if (state.draftHeads.length === expectedLength) {
      return state;
    }

    await waitForSettledWork(20);
  }

  return controller.exportState();
}

describe("browser controller", () => {
  let dbName;

  beforeEach(() => {
    dbName = `typesure-controller-${crypto.randomUUID()}`;
  });

  it("records a health failure when the composer cannot be found", async () => {
    const document = createFixtureDocument({
      withComposer: false
    });

    const controller = createBrowserController({
      adapterRegistry: defaultAdapterRegistry,
      dbName,
      document,
      location: document.defaultView.location,
      siteOverride: "claude",
      tabId: 1
    });

    await controller.start();
    const state = await controller.exportState();

    expect(state.timeline.some((entry) => entry.kind === "health_failure")).toBe(
      true
    );
  });

  it("starts capturing once the composer appears after bootstrap", async () => {
    const document = createFixtureDocument({
      withComposer: false
    });

    const controller = createBrowserController({
      adapterRegistry: defaultAdapterRegistry,
      dbName,
      document,
      location: document.defaultView.location,
      siteOverride: "claude",
      tabId: 1,
      idleCheckpointMs: 10,
      forceCheckpointMs: 20
    });

    await controller.start();

    document.body.insertAdjacentHTML(
      "beforeend",
      '<div data-testid="chat-input"><div contenteditable="true" data-typesure-composer="primary" data-testid="composer"></div></div><button data-testid="send-button">Send</button>'
    );
    await waitForSettledWork();

    const composer = document.querySelector("[data-testid='composer']");
    composer.textContent = "late draft";
    composer.dispatchEvent(
      new document.defaultView.InputEvent("input", {
        bubbles: true,
        inputType: "insertText",
        data: "late draft"
      })
    );
    const state = await waitForDraftHeads(controller, 1);
    expect(state.draftHeads).toHaveLength(1);
    expect(state.draftHeads[0].currentText).toBe("late draft");
  });

  it("records a composer_bound event with composer metadata after startup", async () => {
    const document = createFixtureDocument({
      site: "claude"
    });

    const controller = createBrowserController({
      adapterRegistry: defaultAdapterRegistry,
      dbName,
      document,
      location: document.defaultView.location,
      siteOverride: "claude",
      tabId: 1
    });

    await controller.start();
    const state = await controller.exportState();
    const boundEvent = state.timeline.find((entry) => entry.kind === "composer_bound");

    expect(boundEvent).toMatchObject({
      composerTag: "DIV",
      composerRole: "",
      inFrame: false,
      inShadowTree: false
    });
  });

  it("keeps a dismissed restore offer hidden until the draft changes", async () => {
    const document = createFixtureDocument();
    const controller = createBrowserController({
      adapterRegistry: defaultAdapterRegistry,
      dbName,
      document,
      location: document.defaultView.location,
      siteOverride: "chatgpt",
      tabId: 1,
      idleCheckpointMs: 10,
      forceCheckpointMs: 20
    });

    await controller.start();

    const composer = document.querySelector("[data-testid='composer']");
    composer.textContent = "recover me";
    composer.dispatchEvent(
      new document.defaultView.InputEvent("input", {
        bubbles: true,
        inputType: "insertText",
        data: "recover me"
      })
    );
    await waitForSettledWork();

    composer.dispatchEvent(
      new document.defaultView.InputEvent("beforeinput", {
        bubbles: true,
        inputType: "deleteContentBackward"
      })
    );
    composer.textContent = "";
    composer.dispatchEvent(
      new document.defaultView.InputEvent("input", {
        bubbles: true,
        inputType: "deleteContentBackward"
      })
    );
    await waitForSettledWork();

    document.querySelector("[data-typesure-action='dismiss']")?.click();
    await waitForSettledWork();

    composer.dispatchEvent(
      new document.defaultView.FocusEvent("focusin", {
        bubbles: true
      })
    );
    await waitForSettledWork();

    expect(document.querySelector("[data-typesure-restore-bar]")).toBeNull();

    composer.textContent = "new draft";
    composer.dispatchEvent(
      new document.defaultView.InputEvent("input", {
        bubbles: true,
        inputType: "insertText",
        data: "new draft"
      })
    );
    await waitForSettledWork();

    composer.dispatchEvent(
      new document.defaultView.InputEvent("beforeinput", {
        bubbles: true,
        inputType: "deleteContentBackward"
      })
    );
    composer.textContent = "";
    composer.dispatchEvent(
      new document.defaultView.InputEvent("input", {
        bubbles: true,
        inputType: "deleteContentBackward"
      })
    );
    await waitForSettledWork();

    const state = await controller.exportState();
    expect(
      state.timeline.filter((entry) => entry.kind === "restore_offer").length
    ).toBeGreaterThanOrEqual(2);
  });

  it("hides the restore offer after copy and keeps it hidden until the draft changes", async () => {
    const document = createFixtureDocument({
      site: "gemini"
    });
    document.defaultView.navigator.clipboard = {
      writeText: async () => {}
    };

    const controller = createBrowserController({
      adapterRegistry: defaultAdapterRegistry,
      dbName,
      document,
      location: document.defaultView.location,
      siteOverride: "gemini",
      tabId: 1,
      idleCheckpointMs: 10,
      forceCheckpointMs: 20
    });

    await controller.start();

    const composer = document.querySelector("[data-testid='composer']");
    composer.textContent = "copy me";
    composer.dispatchEvent(
      new document.defaultView.InputEvent("input", {
        bubbles: true,
        inputType: "insertText",
        data: "copy me"
      })
    );
    await waitForSettledWork();

    composer.dispatchEvent(
      new document.defaultView.InputEvent("beforeinput", {
        bubbles: true,
        inputType: "deleteContentBackward"
      })
    );
    composer.textContent = "";
    composer.dispatchEvent(
      new document.defaultView.InputEvent("input", {
        bubbles: true,
        inputType: "deleteContentBackward"
      })
    );
    await waitForSettledWork();

    document.querySelector("[data-typesure-action='copy']")?.click();
    await waitForSettledWork();

    expect(document.querySelector("[data-typesure-restore-bar]")).toBeNull();

    composer.dispatchEvent(
      new document.defaultView.FocusEvent("focusin", {
        bubbles: true
      })
    );
    await waitForSettledWork();

    expect(document.querySelector("[data-typesure-restore-bar]")).toBeNull();
  });

  it("treats zero-width placeholder residue as empty for inline restore", async () => {
    const document = createFixtureDocument({
      site: "gemini"
    });
    const controller = createBrowserController({
      adapterRegistry: defaultAdapterRegistry,
      dbName,
      document,
      location: document.defaultView.location,
      siteOverride: "gemini",
      tabId: 1,
      idleCheckpointMs: 10,
      forceCheckpointMs: 20
    });

    await controller.start();

    const composer = document.querySelector("[data-testid='composer']");
    composer.textContent = "recover zero width";
    composer.dispatchEvent(
      new document.defaultView.InputEvent("input", {
        bubbles: true,
        inputType: "insertText",
        data: "recover zero width"
      })
    );
    await waitForSettledWork();

    composer.dispatchEvent(
      new document.defaultView.InputEvent("beforeinput", {
        bubbles: true,
        inputType: "deleteContentBackward"
      })
    );
    composer.textContent = "\u200B";
    composer.dispatchEvent(
      new document.defaultView.InputEvent("input", {
        bubbles: true,
        inputType: "deleteContentBackward"
      })
    );
    await waitForSettledWork();

    const state = await controller.exportState();
    expect(
      state.timeline.some((entry) => entry.kind === "restore_offer")
    ).toBe(true);
  });

  it("treats whitespace-only placeholder residue as empty for inline restore", async () => {
    const document = createFixtureDocument({
      site: "chatgpt"
    });
    const controller = createBrowserController({
      adapterRegistry: defaultAdapterRegistry,
      dbName,
      document,
      location: document.defaultView.location,
      siteOverride: "chatgpt",
      tabId: 1,
      idleCheckpointMs: 10,
      forceCheckpointMs: 20
    });

    await controller.start();

    const composer = document.querySelector("[data-testid='composer']");
    composer.textContent = "recover whitespace";
    composer.dispatchEvent(
      new document.defaultView.InputEvent("input", {
        bubbles: true,
        inputType: "insertText",
        data: "recover whitespace"
      })
    );
    await waitForSettledWork();

    composer.dispatchEvent(
      new document.defaultView.InputEvent("beforeinput", {
        bubbles: true,
        inputType: "deleteContentBackward"
      })
    );
    composer.textContent = "\n  ";
    composer.dispatchEvent(
      new document.defaultView.InputEvent("input", {
        bubbles: true,
        inputType: "deleteContentBackward"
      })
    );
    await waitForSettledWork();

    const state = await controller.exportState();
    expect(
      state.timeline.some((entry) => entry.kind === "restore_offer")
    ).toBe(true);
  });

  it("preserves existing drafts when a site kill-switch is enabled", async () => {
    const document = createFixtureDocument();
    const controller = createBrowserController({
      adapterRegistry: defaultAdapterRegistry,
      dbName,
      document,
      location: document.defaultView.location,
      siteOverride: "claude",
      tabId: 1,
      idleCheckpointMs: 10,
      forceCheckpointMs: 20
    });

    await controller.start();

    const composer = document.querySelector("[data-testid='composer']");
    composer.textContent = "first draft";
    composer.dispatchEvent(
      new document.defaultView.InputEvent("input", {
        bubbles: true,
        inputType: "insertText",
        data: "first draft"
      })
    );
    await waitForSettledWork();

    await controller.setSiteEnabled(false);

    composer.textContent = "should not save";
    composer.dispatchEvent(
      new document.defaultView.InputEvent("input", {
        bubbles: true,
        inputType: "insertText",
        data: "should not save"
      })
    );
    await waitForSettledWork();

    const state = await controller.exportState();
    expect(state.draftHeads).toHaveLength(1);
    expect(state.draftHeads[0].currentText).toBe("first draft");
    expect(state.timeline.some((entry) => entry.kind === "site_disabled")).toBe(
      true
    );
  });

  it("treats incognito as an unsupported V1 context", async () => {
    const document = createFixtureDocument();
    const controller = createBrowserController({
      adapterRegistry: defaultAdapterRegistry,
      dbName,
      document,
      incognito: true,
      location: document.defaultView.location,
      siteOverride: "claude",
      tabId: 1
    });

    await controller.start();
    const state = await controller.exportState();

    expect(state.draftHeads).toHaveLength(0);
    expect(
      state.timeline.some((entry) => entry.kind === "unsupported_context")
    ).toBe(true);
  });

  it("suppresses restore on startup when a recent submitted tombstone matches", async () => {
    const document = createFixtureDocument();
    const firstController = createBrowserController({
      adapterRegistry: defaultAdapterRegistry,
      dbName,
      document,
      location: document.defaultView.location,
      siteOverride: "claude",
      tabId: 1,
      idleCheckpointMs: 10,
      forceCheckpointMs: 20
    });

    await firstController.start();

    const composer = document.querySelector("[data-testid='composer']");
    composer.textContent = "already sent";
    composer.dispatchEvent(
      new document.defaultView.InputEvent("input", {
        bubbles: true,
        inputType: "insertText",
        data: "already sent"
      })
    );
    await waitForSettledWork();

    const stateBeforeReload = await firstController.exportState();
    const draft = stateBeforeReload.draftHeads[0];

    createSubmittedTombstoneStore({
      storage: document.defaultView.localStorage,
      now: () => draft.updatedAt
    }).write({
      sessionKey: draft.sessionKey,
      text: "already sent",
      createdAt: draft.updatedAt
    });

    await firstController.destroy();
    composer.textContent = "";

    const secondController = createBrowserController({
      adapterRegistry: defaultAdapterRegistry,
      dbName,
      document,
      location: document.defaultView.location,
      siteOverride: "claude",
      tabId: 2,
      idleCheckpointMs: 10,
      forceCheckpointMs: 20
    });

    await secondController.start();
    const stateAfterReload = await secondController.exportState();

    expect(stateAfterReload.draftHeads[0].status).toBe("submitted");
    expect(
      document.querySelector("[data-typesure-restore-bar]")
    ).not.toBeTruthy();
  });

  it("suppresses restore when a stale pre-submit snapshot is a prefix of the submitted tombstone", async () => {
    const document = createFixtureDocument();
    const firstController = createBrowserController({
      adapterRegistry: defaultAdapterRegistry,
      dbName,
      document,
      location: document.defaultView.location,
      siteOverride: "claude",
      tabId: 1,
      idleCheckpointMs: 10,
      forceCheckpointMs: 20
    });

    await firstController.start();

    const composer = document.querySelector("[data-testid='composer']");
    composer.textContent = "already";
    composer.dispatchEvent(
      new document.defaultView.InputEvent("input", {
        bubbles: true,
        inputType: "insertText",
        data: "already"
      })
    );
    await waitForSettledWork();

    const stateBeforeReload = await firstController.exportState();
    const draft = stateBeforeReload.draftHeads[0];

    createSubmittedTombstoneStore({
      storage: document.defaultView.localStorage,
      now: () => draft.updatedAt + 10
    }).write({
      sessionKey: draft.sessionKey,
      text: "already sent",
      createdAt: draft.updatedAt + 10
    });

    await firstController.destroy();
    composer.textContent = "";

    const secondController = createBrowserController({
      adapterRegistry: defaultAdapterRegistry,
      dbName,
      document,
      location: document.defaultView.location,
      siteOverride: "claude",
      tabId: 2,
      idleCheckpointMs: 10,
      forceCheckpointMs: 20
    });

    await secondController.start();
    const stateAfterReload = await secondController.exportState();

    expect(stateAfterReload.draftHeads[0].status).toBe("submitted");
    expect(
      document.querySelector("[data-typesure-restore-bar]")
    ).not.toBeTruthy();
  });
});
