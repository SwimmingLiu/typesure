import { LazyStore } from "@tauri-apps/plugin-store";

import {
  DEFAULT_QUICK_RESTORE_SHORTCUT,
  DESKTOP_SETTINGS_PATH
} from "./constants";
import { isTauriDesktop } from "./environment";
import type { DesktopSettings } from "./types";

const defaultSettings: DesktopSettings = {
  launchAtLogin: false,
  quickRestoreShortcut: DEFAULT_QUICK_RESTORE_SHORTCUT,
  lastOpenedWindow: "vault"
};

const settingsStore = new LazyStore(DESKTOP_SETTINGS_PATH, {
  defaults: defaultSettings as unknown as Record<string, unknown>
});
let memorySettings: DesktopSettings = { ...defaultSettings };

export async function getDesktopSettings(): Promise<DesktopSettings> {
  if (!isTauriDesktop()) {
    return { ...memorySettings };
  }

  await settingsStore.init();

  return {
    launchAtLogin:
      (await settingsStore.get<boolean>("launchAtLogin")) ?? defaultSettings.launchAtLogin,
    quickRestoreShortcut:
      (await settingsStore.get<string>("quickRestoreShortcut")) ??
      defaultSettings.quickRestoreShortcut,
    lastOpenedWindow:
      (await settingsStore.get<DesktopSettings["lastOpenedWindow"]>("lastOpenedWindow")) ??
      defaultSettings.lastOpenedWindow
  };
}

export async function setDesktopSetting<Key extends keyof DesktopSettings>(
  key: Key,
  value: DesktopSettings[Key]
) {
  if (!isTauriDesktop()) {
    memorySettings = {
      ...memorySettings,
      [key]: value
    };
    return;
  }

  await settingsStore.init();
  await settingsStore.set(key, value);
}

export async function resetDesktopSettings() {
  if (!isTauriDesktop()) {
    memorySettings = { ...defaultSettings };
    return;
  }

  await settingsStore.init();
  await settingsStore.reset();
}

export async function exportDesktopSettings() {
  if (!isTauriDesktop()) {
    return { ...memorySettings };
  }

  await settingsStore.init();
  const entries = await settingsStore.entries<unknown>();
  return Object.fromEntries(entries);
}
