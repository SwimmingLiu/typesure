import { describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";

import {
  createAdapterRegistry,
  getAdapterForHost
} from "../../../src/adapters/index.js";
import { claudeAdapter } from "../../../src/adapters/claude.js";
import { chatgptAdapter } from "../../../src/adapters/chatgpt.js";
import { genericAdapter } from "../../../src/adapters/generic.js";
import { geminiAdapter } from "../../../src/adapters/gemini.js";

function createComposerFixture({
  site = "claude",
  pathname = "/chat/abc123",
  composerMarkup = '<div data-testid="chat-input"><div contenteditable="true" data-typesure-composer="primary"></div></div>',
  bodyAttrs = "",
  host = null
} = {}) {
  const dom = new JSDOM(
    `<!doctype html><html><body ${bodyAttrs}>
      <main data-site="${site}">
        <section data-testid="messages">
          <article data-testid="user-message">older message</article>
        </section>
        ${composerMarkup}
        <button data-testid="send-button">Send</button>
      </main>
    </body></html>`,
    {
      url: `https://${host ?? (site === "chatgpt" ? "chat.openai.com" : site === "gemini" ? "gemini.google.com" : "claude.ai")}${pathname}`
    }
  );

  return dom.window.document;
}

describe("site adapters", () => {
  it("resolves the correct adapter for each supported host", () => {
    const registry = createAdapterRegistry([
      claudeAdapter,
      chatgptAdapter,
      geminiAdapter,
      genericAdapter
    ]);

    expect(getAdapterForHost(registry, "claude.ai")?.site).toBe("claude");
    expect(getAdapterForHost(registry, "chat.openai.com")?.site).toBe(
      "chatgpt"
    );
    expect(getAdapterForHost(registry, "chatgpt.com")?.site).toBe("chatgpt");
    expect(getAdapterForHost(registry, "gemini.google.com")?.site).toBe(
      "gemini"
    );
    expect(getAdapterForHost(registry, "example.com")?.site).toBe("generic");
  });

  it("derives Claude identity from the conversation url and composer slot", () => {
    const document = createComposerFixture({
      site: "claude",
      pathname: "/chat/abc123",
      bodyAttrs: 'data-typesure-account="alpha"'
    });

    const composer = claudeAdapter.locateComposer(document);
    const identity = claudeAdapter.deriveIdentity({
      composer,
      document,
      location: document.defaultView.location
    });

    expect(identity).toEqual({
      site: "claude",
      accountScope: "alpha",
      conversationKey: "abc123",
      composerSlot: "primary",
      temporary: false
    });
  });

  it("locates Claude fallback composers when the primary test id is absent", () => {
    const document = createComposerFixture({
      site: "claude",
      pathname: "/chat/fallback-1",
      composerMarkup:
        '<main><div class="ProseMirror" contenteditable="true" role="textbox"></div></main>'
    });

    const composer = claudeAdapter.locateComposer(document);
    expect(composer).toBeTruthy();
    expect(composer.getAttribute("contenteditable")).toBe("true");
  });

  it("prefers a visible Claude composer over hidden fallbacks", () => {
    const document = createComposerFixture({
      site: "claude",
      pathname: "/chat/fallback-2",
      composerMarkup: `
        <main>
          <div class="ProseMirror" contenteditable="true" aria-hidden="true"></div>
          <div class="ProseMirror" contenteditable="true" data-testid="visible-composer"></div>
        </main>
      `
    });

    const composer = claudeAdapter.locateComposer(document);
    expect(composer?.getAttribute("data-testid")).toBe("visible-composer");
  });

  it("uses a temporary identity until a conversation key exists", () => {
    const document = createComposerFixture({
      site: "claude",
      pathname: "/new"
    });

    const composer = claudeAdapter.locateComposer(document);
    const identity = claudeAdapter.deriveIdentity({
      composer,
      document,
      location: document.defaultView.location
    });

    expect(identity.conversationKey).toMatch(/^temp:/);
    expect(identity.temporary).toBe(true);
  });

  it("detects a supported submit attempt and confirms submission from the transcript", () => {
    const document = createComposerFixture({
      site: "claude",
      pathname: "/chat/abc123"
    });

    const composer = claudeAdapter.locateComposer(document);
    composer.textContent = "ship this";

    const attempt = claudeAdapter.detectSubmitAttempt({
      event: new KeyboardEvent("keydown", { key: "Enter" }),
      composer,
      document
    });

    expect(attempt?.kind).toBe("keyboard-enter");

    document
      .querySelector("[data-testid='messages']")
      .insertAdjacentHTML(
        "beforeend",
        '<article data-testid="user-message">ship this</article>'
      );

    expect(
      claudeAdapter.confirmSubmitted({
        document,
        text: "ship this"
      })
    ).toBe(true);
  });

  it("reports degraded health when the composer is missing", () => {
    const document = new JSDOM("<body></body>", {
      url: "https://claude.ai/chat/abc123"
    }).window.document;

    expect(claudeAdapter.healthCheck(document)).toEqual({
      healthy: false,
      reason: "composer_not_found"
    });
  });

  it("derives ChatGPT identity from /c/ routes", () => {
    const document = createComposerFixture({
      site: "chatgpt",
      pathname: "/c/thread-42",
      composerMarkup:
        '<textarea id="prompt-textarea" data-typesure-composer="primary"></textarea>'
    });

    const composer = chatgptAdapter.locateComposer(document);
    const identity = chatgptAdapter.deriveIdentity({
      composer,
      document,
      location: document.defaultView.location
    });

    expect(identity.conversationKey).toBe("thread-42");
    expect(identity.site).toBe("chatgpt");
  });

  it("supports ChatGPT on chatgpt.com routes too", () => {
    const document = createComposerFixture({
      site: "chatgpt",
      host: "chatgpt.com",
      pathname: "/c/thread-84",
      composerMarkup:
        '<textarea id="prompt-textarea" data-typesure-composer="primary"></textarea>'
    });

    const composer = chatgptAdapter.locateComposer(document);
    const identity = chatgptAdapter.deriveIdentity({
      composer,
      document,
      location: document.defaultView.location
    });

    expect(getAdapterForHost([chatgptAdapter], "chatgpt.com")?.site).toBe(
      "chatgpt"
    );
    expect(identity.conversationKey).toBe("thread-84");
  });

  it("derives Gemini identity from /app/ routes", () => {
    const document = createComposerFixture({
      site: "gemini",
      pathname: "/app/gem-77",
      composerMarkup:
        '<textarea data-typesure-composer="primary" data-testid="composer"></textarea>'
    });

    const composer = geminiAdapter.locateComposer(document);
    const identity = geminiAdapter.deriveIdentity({
      composer,
      document,
      location: document.defaultView.location
    });

    expect(identity.conversationKey).toBe("gem-77");
    expect(identity.site).toBe("gemini");
  });

  it("locates a generic textarea composer on unknown hosts", () => {
    const document = createComposerFixture({
      site: "claude",
      host: "mirror.example.ai",
      pathname: "/chat",
      composerMarkup:
        '<textarea placeholder="Message AI" data-testid="generic-composer"></textarea>'
    });

    const composer = genericAdapter.locateComposer(document);
    const identity = genericAdapter.deriveIdentity({
      composer,
      document,
      location: document.defaultView.location
    });

    expect(composer?.getAttribute("data-testid")).toBe("generic-composer");
    expect(identity.site).toBe("generic");
    expect(identity.conversationKey).toContain("mirror.example.ai");
  });

  it("locates a generic composer inside an open shadow root", () => {
    const document = createComposerFixture({
      site: "claude",
      host: "shadow.example.ai",
      pathname: "/chat",
      composerMarkup: '<div id="shadow-host"></div>'
    });

    const host = document.querySelector("#shadow-host");
    const shadowRoot = host.attachShadow({ mode: "open" });
    shadowRoot.innerHTML =
      '<textarea placeholder="Message AI" data-testid="shadow-composer"></textarea>';

    const composer = genericAdapter.locateComposer(document);
    const identity = genericAdapter.deriveIdentity({
      composer,
      document,
      location: document.defaultView.location
    });

    expect(composer?.getAttribute("data-testid")).toBe("shadow-composer");
    expect(identity.site).toBe("generic");
    expect(identity.conversationKey).toContain("shadow.example.ai");
  });
});
