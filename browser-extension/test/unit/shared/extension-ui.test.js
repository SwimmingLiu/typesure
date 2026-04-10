import { describe, expect, it, vi } from "vitest";

import {
  AI_SITE_EXAMPLES,
  SHORTCUT_DEFINITIONS,
  SHORTCUT_SETTINGS_URL,
  attachShortcutRefreshListeners,
  buildShortcutRows,
  formatShortcutForDisplay,
  getShortcutFallback
} from "../../../src/shared/extension-ui.js";

describe("extension UI metadata", () => {
  it("uses Command+MacCtrl+D as the restore shortcut fallback on macOS", () => {
    expect(getShortcutFallback("restore-latest-draft", "mac")).toBe(
      "Command+MacCtrl+D"
    );
  });

  it("includes common AI chat products in the example site list", () => {
    expect(AI_SITE_EXAMPLES).toEqual(
      expect.arrayContaining([
        "Claude",
        "ChatGPT",
        "Gemini",
        "Grok",
        "DeepSeek",
        "豆包",
        "通义千问",
        "MiniMax",
        "Kimi"
      ])
    );
  });

  it("builds shortcut rows from chrome.commands output", () => {
    const rows = buildShortcutRows(
      [
        {
          name: "restore-latest-draft",
          shortcut: "Command+Shift+D"
        }
      ],
      "mac"
    );

    expect(rows).toHaveLength(SHORTCUT_DEFINITIONS.length);
    expect(rows[0].shortcut).toBe("⇧⌘D");
    expect(rows[1].shortcut).toBe("Not set");
    expect(SHORTCUT_SETTINGS_URL).toBe("chrome://extensions/shortcuts");
  });

  it("shows an unassigned restore shortcut as not set instead of faking a default binding", () => {
    const rows = buildShortcutRows(
      [
        {
          name: "_execute_action",
          shortcut: "Command+Shift+L"
        },
        {
          name: "restore-latest-draft",
          shortcut: ""
        }
      ],
      "mac"
    );

    expect(rows[0].shortcut).toBe("Not set");
    expect(rows[0].customized).toBe(false);
    expect(rows[1].shortcut).toBe("⇧⌘L");
  });

  it("formats mac shortcuts into symbol notation", () => {
    expect(formatShortcutForDisplay("Command+MacCtrl+D", "mac")).toBe("⌃⌘D");
    expect(formatShortcutForDisplay("Alt+Shift+L", "default")).toBe("Alt+Shift+L");
  });

  it("refreshes shortcut UI when the page regains focus", () => {
    const refresh = vi.fn();
    attachShortcutRefreshListeners({
      documentObject: document,
      windowObject: window,
      onRefresh: refresh
    });

    window.dispatchEvent(new window.Event("focus"));
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});
