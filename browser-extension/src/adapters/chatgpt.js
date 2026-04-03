import { createBaseAdapter } from "./helpers.js";

function deriveChatgptConversationKey(location) {
  const match = location.pathname.match(/\/c\/([^/?#]+)/);
  if (match) {
    return match[1];
  }

  return `temp:${location.pathname || "new"}`;
}

export const chatgptAdapter = createBaseAdapter({
  site: "chatgpt",
  hosts: ["chat.openai.com", "chatgpt.com"],
  composerSelectors: [
    "#prompt-textarea",
    "textarea[data-typesure-composer='primary']",
    "textarea",
    "[contenteditable='true'][data-typesure-composer='primary']"
  ],
  sendButtonSelectors: [
    "button[data-testid='send-button']",
    "button[aria-label*='Send']",
    "button[type='submit']"
  ],
  messageSelectors: [
    "[data-message-author-role='user']",
    "[data-testid='user-message']",
    "[data-typesure-message='user']"
  ],
  deriveConversationKey: deriveChatgptConversationKey
});
