import {
  createBaseAdapter,
  getDeepActiveElement,
  isEditableTextElement,
  queryAllDeep
} from "./helpers.js";

const GENERIC_SEND_BUTTON_SELECTORS = [
  "button[aria-label*='Send']",
  "button[aria-label*='send']",
  "button[aria-label*='Ask']",
  "button[aria-label*='ask']",
  "button[aria-label*='Submit']",
  "button[aria-label*='submit']",
  "button[aria-label*='发送']",
  "button[aria-label*='提问']",
  "button[type='submit']"
];

const GENERIC_COMPOSER_SELECTORS = [
  "textarea",
  "[contenteditable='true'][role='textbox']",
  "[contenteditable='true'][aria-multiline='true']",
  "[contenteditable='true']",
  "input[type='text']"
];

function deriveGenericConversationKey(location) {
  return `url:${location.origin}${location.pathname}${location.search}`;
}

function scoreGenericComposer(candidate, document) {
  let score = 0;
  const activeElement = getDeepActiveElement(document);
  const tagName = candidate.tagName?.toLowerCase() ?? "";
  const role = candidate.getAttribute("role") ?? "";
  const ariaMultiline = candidate.getAttribute("aria-multiline");
  const enterKeyHint = candidate.getAttribute("enterkeyhint") ?? "";
  const labelText = [
    candidate.getAttribute("placeholder"),
    candidate.getAttribute("aria-label"),
    candidate.getAttribute("data-testid"),
    candidate.getAttribute("name")
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (candidate === activeElement) {
    score += 100;
  }

  if (tagName === "textarea") {
    score += 70;
  }

  if (candidate.getAttribute("contenteditable") === "true") {
    score += 60;
  }

  if (role === "textbox") {
    score += 35;
  }

  if (ariaMultiline === "true") {
    score += 30;
  }

  if (enterKeyHint.toLowerCase() === "send") {
    score += 25;
  }

  if (
    /(prompt|message|chat|ask|assistant|composer|input|send|ai|提问|消息|输入|发送)/.test(
      labelText
    )
  ) {
    score += 20;
  }

  const container = candidate.closest("form, main, section, article, div") ?? document.body;
  if (container?.querySelector(GENERIC_SEND_BUTTON_SELECTORS.join(","))) {
    score += 25;
  }

  const rows = Number(candidate.getAttribute?.("rows") ?? 0);
  if (rows > 1) {
    score += 15;
  }

  return score;
}

function locateGenericComposer(document) {
  const activeElement = getDeepActiveElement(document);
  if (isEditableTextElement(activeElement)) {
    return activeElement;
  }

  const candidates = queryAllDeep(
    document,
    GENERIC_COMPOSER_SELECTORS.join(",")
  ).filter((candidate) => isEditableTextElement(candidate));

  if (!candidates.length) {
    return null;
  }

  return candidates
    .map((candidate) => ({
      candidate,
      score: scoreGenericComposer(candidate, document)
    }))
    .sort((left, right) => right.score - left.score)[0]?.candidate ?? null;
}

const baseAdapter = createBaseAdapter({
  site: "generic",
  hosts: [],
  composerSelectors: GENERIC_COMPOSER_SELECTORS,
  sendButtonSelectors: GENERIC_SEND_BUTTON_SELECTORS,
  messageSelectors: [
    "[data-message-author-role='user']",
    "[data-testid='user-message']",
    "[data-role='user-message']",
    "[data-typesure-message='user']"
  ],
  deriveConversationKey: deriveGenericConversationKey
});

export const genericAdapter = {
  ...baseAdapter,

  locateComposer(document) {
    return locateGenericComposer(document);
  },

  confirmSubmitted({ document, text }) {
    const normalized = String(text || "").trim();
    if (!normalized) {
      return false;
    }

    const composer = locateGenericComposer(document);
    const composerText = composer ? this.readText(composer) : "";
    if (composerText && composerText.includes(normalized)) {
      return false;
    }

    return false;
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
