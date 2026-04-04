import { handleShortcutCommand } from "./shortcuts.js";

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== "typesure:get-tab-context") {
    return undefined;
  }

  sendResponse({
    tabId: sender.tab?.id ?? null,
    incognito: sender.tab?.incognito ?? false,
    url: sender.tab?.url ?? null
  });
  return false;
});

chrome.commands?.onCommand?.addListener((command) => {
  void handleShortcutCommand(command);
});
