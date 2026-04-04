import { createBaseAdapter } from "./helpers.js";

function deriveGeminiConversationKey(location) {
  const match = location.pathname.match(/\/app\/([^/?#]+)/);
  if (match) {
    return match[1];
  }

  return `temp:${location.pathname || "new"}`;
}

export const geminiAdapter = createBaseAdapter({
  site: "gemini",
  hosts: ["gemini.google.com"],
  composerSelectors: [
    "textarea[data-typesure-composer='primary']",
    "[contenteditable='true'][data-typesure-composer='primary']",
    "textarea",
    "[role='textbox'][contenteditable='true']"
  ],
  sendButtonSelectors: [
    "button[data-testid='send-button']",
    "button[aria-label*='Send']",
    "button[type='submit']"
  ],
  messageSelectors: [
    "[data-testid='user-message']",
    "[data-test-id='user-message']",
    "[data-typesure-message='user']"
  ],
  deriveConversationKey: deriveGeminiConversationKey
});
