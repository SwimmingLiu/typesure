import { readComposerText, writeComposerText } from "../shared/text.js";

export function isElementHidden(element) {
  if (!element) {
    return true;
  }

  if (
    element.hidden ||
    element.getAttribute("aria-hidden") === "true" ||
    element.closest("[hidden],[aria-hidden='true']")
  ) {
    return true;
  }

  const { display, visibility } = element.style ?? {};
  return display === "none" || visibility === "hidden";
}

export function isEditableTextElement(element) {
  if (!element || isElementHidden(element)) {
    return false;
  }

  if (element instanceof HTMLInputElement) {
    const type = (element.type || "text").toLowerCase();
    if (
      ["password", "email", "number", "tel", "url", "date", "datetime-local"].includes(
        type
      )
    ) {
      return false;
    }
  }

  if ("disabled" in element && element.disabled) {
    return false;
  }

  if ("readOnly" in element && element.readOnly) {
    return false;
  }

  return "value" in element || element.getAttribute("contenteditable") === "true";
}

export function queryFirst(document, selectors) {
  const hiddenMatches = [];

  for (const selector of selectors) {
    const matches = queryAllDeep(document, selector);
    for (const match of matches) {
      if (!isElementHidden(match)) {
        return match;
      }
      hiddenMatches.push(match);
    }
  }

  return hiddenMatches[0] ?? null;
}

function createRootWalker(root) {
  const queue = [root];
  const seen = new Set();

  return {
    next() {
      while (queue.length) {
        const current = queue.shift();
        if (!current || seen.has(current)) {
          continue;
        }

        seen.add(current);
        const descendants = current.querySelectorAll ? Array.from(current.querySelectorAll("*")) : [];
        for (const element of descendants) {
          if (element.shadowRoot) {
            queue.push(element.shadowRoot);
          }
        }

        return current;
      }

      return null;
    }
  };
}

export function queryAllDeep(root, selector) {
  const walker = createRootWalker(root);
  const matches = [];

  for (let current = walker.next(); current; current = walker.next()) {
    if (!current.querySelectorAll) {
      continue;
    }
    matches.push(...current.querySelectorAll(selector));
  }

  return matches;
}

export function getDeepActiveElement(document) {
  let activeElement = document.activeElement ?? null;

  while (activeElement?.shadowRoot?.activeElement) {
    activeElement = activeElement.shadowRoot.activeElement;
  }

  return activeElement;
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
      const usedNativeInsertion = writeComposerText(composer, text);
      if (usedNativeInsertion) {
        return;
      }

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
