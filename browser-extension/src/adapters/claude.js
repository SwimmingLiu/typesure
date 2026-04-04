import { createBaseAdapter } from "./helpers.js";

function deriveClaudeConversationKey(location) {
  const match = location.pathname.match(/\/chat\/([^/?#]+)/);
  if (match) {
    return match[1];
  }

  return `temp:${location.pathname || "new"}`;
}

export const claudeAdapter = createBaseAdapter({
  site: "claude",
  hosts: ["claude.ai"],
  composerSelectors: [
    "[data-testid='chat-input'] [contenteditable='true']",
    "main .ProseMirror[contenteditable='true']",
    "main [contenteditable='true'][role='textbox']",
    "main [data-slate-editor='true'][contenteditable='true']",
    "main [contenteditable='true'][enterkeyhint='send']",
    "[contenteditable='true'][data-typesure-composer='primary']",
    "textarea[data-typesure-composer='primary']",
    "textarea"
  ],
  sendButtonSelectors: [
    "[data-testid='send-button']",
    "button[aria-label*='Send']",
    "button[type='submit']"
  ],
  messageSelectors: [
    "[data-testid='user-message']",
    "[data-role='user-message']",
    "[data-typesure-message='user']"
  ],
  deriveConversationKey: deriveClaudeConversationKey
});
