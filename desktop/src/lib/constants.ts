export const DESKTOP_DB_URL = "sqlite:typesure-desktop.db";
export const DESKTOP_SETTINGS_PATH = "desktop-settings.json";

export const DEFAULT_QUICK_RESTORE_SHORTCUT = "CommandOrControl+Shift+K";

export const DRAFTS_CHANGED_EVENT = "typesure://drafts-changed";

export const WINDOW_LABELS = {
  bootstrap: "bootstrap",
  vault: "vault",
  compose: "compose",
  quickRestore: "quick-restore"
} as const;

export const SURFACES = {
  bootstrap: "bootstrap",
  vault: "vault",
  compose: "compose",
  quickRestore: "quick-restore"
} as const;

export const WINDOW_QUERY_PARAM = "surface";
