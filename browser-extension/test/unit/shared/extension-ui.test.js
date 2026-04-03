import { describe, expect, it } from "vitest";

import {
  AI_SITE_EXAMPLES,
  SHORTCUT_DEFINITIONS,
  SHORTCUT_SETTINGS_URL,
  buildShortcutRows,
  formatShortcutForDisplay,
  getShortcutFallback
} from "../../../src/shared/extension-ui.js";

describe("extension UI metadata", () => {
  it("uses Command+Shift+D as the restore shortcut fallback on macOS", () => {
    expect(getShortcutFallback("restore-latest-draft", "mac")).toBe(
      "Command+Shift+D"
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
    expect(rows[1].shortcut).toBe("⇧⌘L");
    expect(SHORTCUT_SETTINGS_URL).toBe("chrome://extensions/shortcuts");
  });

  it("formats mac shortcuts into symbol notation", () => {
    expect(formatShortcutForDisplay("Command+Shift+D", "mac")).toBe("⇧⌘D");
    expect(formatShortcutForDisplay("Alt+Shift+L", "default")).toBe("Alt+Shift+L");
  });
});
