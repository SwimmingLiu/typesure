import { readComposerText, writeComposerText } from "../shared/text.js";

export function queryFirst(document, selectors) {
  for (const selector of selectors) {
    const match = document.querySelector(selector);
    if (match) {
      return match;
    }
  }

  return null;
}

export function createBaseAdapter({
  site,
  hosts,
  composerSelectors,
  sendButtonSelectors,
  messageSelectors,
  deriveConversationKey
}) {
  return {
    site,
    hosts,

    locateComposer(document) {
      return queryFirst(document, composerSelectors);
    },

    readText(composer) {
      return readComposerText(composer);
    },

    deriveIdentity({ composer, document, location }) {
      const accountScope =
        document.body?.dataset.typesureAccount ||
        document.documentElement?.dataset.typesureAccount ||
        "default";

      const composerSlot =
        composer?.dataset.typesureComposer ||
        composer?.dataset.typesureComposerSlot ||
        "primary";

      const conversationKey = deriveConversationKey(location);

      return {
        site,
        accountScope,
        conversationKey,
        composerSlot,
        temporary: String(conversationKey).startsWith("temp:")
      };
    },

    detectSubmitAttempt({ event, document }) {
      if (event?.type === "keydown" && event.key === "Enter" && !event.shiftKey) {
        return { kind: "keyboard-enter" };
      }

      const sendButton = queryFirst(document, sendButtonSelectors);
      if (event?.type === "click" && sendButton && sendButton.contains(event.target)) {
        return { kind: "send-button" };
      }

      return null;
    },

    confirmSubmitted({ document, text }) {
      const normalized = String(text || "").trim();
      if (!normalized) {
        return false;
      }

      return Array.from(document.querySelectorAll(messageSelectors.join(","))).some(
        (node) => node.textContent?.trim() === normalized
      );
    },

    applyRestore({ composer, text }) {
      writeComposerText(composer, text);
      composer.dispatchEvent(
        new InputEvent("input", {
          bubbles: true,
          inputType: "insertFromPaste",
          data: text
        })
      );
    },

    healthCheck(document) {
      if (!this.locateComposer(document)) {
        return {
          healthy: false,
          reason: "composer_not_found"
        };
      }

      return {
        healthy: true
      };
    }
  };
}

