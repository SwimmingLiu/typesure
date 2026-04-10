export const SHORTCUT_SETTINGS_URL = "chrome://extensions/shortcuts";

export const SHORTCUT_DEFINITIONS = [
  {
    command: "restore-latest-draft",
    title: "Restore latest draft",
    description: "Restore the most recent recoverable draft for the current site",
    shortcuts: {
      mac: "Command+MacCtrl+D",
      default: "Alt+Shift+D"
    }
  },
  {
    command: "_execute_action",
    title: "Open TypeSure popup",
    description: "Open the TypeSure popup from the keyboard",
    shortcuts: {
      mac: "Command+Shift+L",
      default: "Alt+Shift+L"
    }
  }
];

export const AI_SITE_EXAMPLES = [
  "Claude",
  "ChatGPT",
  "Gemini",
  "Grok",
  "DeepSeek",
  "豆包",
  "通义千问",
  "MiniMax",
  "Kimi"
];

export const UNASSIGNED_SHORTCUT_LABEL = "Not set";

const MAC_SYMBOLS = {
  Command: "⌘",
  Cmd: "⌘",
  Meta: "⌘",
  MacCtrl: "⌃",
  Ctrl: "⌃",
  Control: "⌃",
  Shift: "⇧",
  Alt: "⌥",
  Option: "⌥"
};

const MAC_MODIFIER_ORDER = [
  "Shift",
  "MacCtrl",
  "Ctrl",
  "Control",
  "Command",
  "Cmd",
  "Meta",
  "Alt",
  "Option"
];

export function getShortcutFallback(commandName, platform = "mac") {
  const definition = SHORTCUT_DEFINITIONS.find(
    (entry) => entry.command === commandName
  );

  if (!definition) {
    return "";
  }

  return platform === "mac"
    ? definition.shortcuts.mac
    : definition.shortcuts.default;
}

export function formatShortcutForDisplay(shortcut, platform = "mac") {
  if (!shortcut || platform !== "mac") {
    return shortcut || "";
  }

  if (/[⌘⇧⌥⌃]/.test(shortcut)) {
    return shortcut;
  }

  const parts = String(shortcut)
    .split("+")
    .map((part) => part.trim())
    .filter(Boolean);

  if (!parts.length) {
    return "";
  }

  const modifiers = [];
  let primaryKey = "";

  for (const part of parts) {
    if (part in MAC_SYMBOLS) {
      modifiers.push(part);
    } else {
      primaryKey = part.length === 1 ? part.toUpperCase() : part;
    }
  }

  modifiers.sort(
    (left, right) =>
      MAC_MODIFIER_ORDER.indexOf(left) - MAC_MODIFIER_ORDER.indexOf(right)
  );

  return `${modifiers.map((part) => MAC_SYMBOLS[part]).join("")}${primaryKey}`;
}

export function buildShortcutRows(commands = [], platform = "mac") {
  return SHORTCUT_DEFINITIONS.map((definition) => {
    const assigned = commands.find((entry) => entry.name === definition.command)?.shortcut;
    return {
      ...definition,
      shortcut: assigned
        ? formatShortcutForDisplay(assigned, platform)
        : UNASSIGNED_SHORTCUT_LABEL,
      customized: Boolean(assigned)
    };
  });
}

export function attachShortcutRefreshListeners({
  documentObject = document,
  windowObject = window,
  onRefresh,
  pollMs = 0
}) {
  if (typeof onRefresh !== "function") {
    return () => {};
  }

  const runRefresh = () => {
    void onRefresh();
  };
  const onVisibilityChange = () => {
    if (documentObject.visibilityState === "visible") {
      runRefresh();
    }
  };

  windowObject.addEventListener("focus", runRefresh);
  documentObject.addEventListener("visibilitychange", onVisibilityChange);
  const intervalId = pollMs > 0 ? windowObject.setInterval(runRefresh, pollMs) : null;

  return () => {
    windowObject.removeEventListener("focus", runRefresh);
    documentObject.removeEventListener("visibilitychange", onVisibilityChange);
    if (intervalId != null) {
      windowObject.clearInterval(intervalId);
    }
  };
}
