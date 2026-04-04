import { Menu, MenuItem } from "@tauri-apps/api/menu";
import { setDockVisibility } from "@tauri-apps/api/app";
import { TrayIcon } from "@tauri-apps/api/tray";
import { WebviewWindow } from "@tauri-apps/api/webviewWindow";
import { exit } from "@tauri-apps/plugin-process";
import {
  isRegistered,
  register,
  unregister
} from "@tauri-apps/plugin-global-shortcut";

import { copyTextToClipboard } from "./clipboard";
import {
  DEFAULT_QUICK_RESTORE_SHORTCUT,
} from "./constants";
import { exportDesktopSettings, getDesktopSettings, resetDesktopSettings } from "./settings";
import { isTauriDesktop } from "./environment";
import {
  exportDesktopStateToDownloads,
  listRecentDrafts,
  resetDesktopState
} from "./repository";
import { getDesktopDatabase } from "./database";
import {
  hideQuickRestoreWindow,
  showComposeWindow,
  showQuickRestoreWindow,
  showVaultWindow
} from "./windows";

let bootstrapPromise: Promise<void> | null = null;
let trayPromise: Promise<TrayIcon> | null = null;
let registeredShortcut: string | null = null;

async function closeAllWindows() {
  const windows = await WebviewWindow.getAll();
  await Promise.all(windows.map((window) => window.close()));
}

async function quitDesktopApp() {
  await closeAllWindows();

  if (isTauriDesktop()) {
    await exit(0);
  }
}

async function exportLocalDataFromBootstrap() {
  const settings = await exportDesktopSettings();
  return exportDesktopStateToDownloads(settings);
}

async function copyMostRecentDraft() {
  const [draft] = await listRecentDrafts(1);
  if (!draft) {
    return;
  }

  await copyTextToClipboard(draft.currentText || draft.lastNonEmptyText || "");
  await hideQuickRestoreWindow();
}

async function ensureTray() {
  if (trayPromise) {
    return trayPromise;
  }

  trayPromise = (async () => {
    const menu = await Menu.new({
      items: [
        await MenuItem.new({
          id: "open-vault",
          text: "Open Vault",
          action: () => {
            void showVaultWindow();
          }
        }),
        await MenuItem.new({
          id: "open-compose",
          text: "Open Compose",
          action: () => {
            void showComposeWindow();
          }
        }),
        await MenuItem.new({
          id: "open-quick-restore",
          text: "Open Quick Restore",
          action: () => {
            void showQuickRestoreWindow();
          }
        }),
        await MenuItem.new({
          id: "copy-most-recent",
          text: "Copy Most Recent Draft",
          action: () => {
            void copyMostRecentDraft();
          }
        }),
        await MenuItem.new({
          id: "export-local-data",
          text: "Export Local Data",
          action: () => {
            void exportLocalDataFromBootstrap();
          }
        }),
        await MenuItem.new({
          id: "reset-local-data",
          text: "Reset Local Data",
          action: () => {
            void (async () => {
              await resetDesktopState();
              await resetDesktopSettings();
            })();
          }
        }),
        await MenuItem.new({
          id: "quit",
          text: "Quit",
          action: () => {
            void quitDesktopApp();
          }
        })
      ]
    });

    return TrayIcon.new({
      id: "typesure-tray",
      tooltip: "TypeSure Desktop",
      menu,
      showMenuOnLeftClick: true
    });
  })();

  return trayPromise;
}

async function ensureQuickRestoreShortcut() {
  const settings = await getDesktopSettings();
  const shortcut = settings.quickRestoreShortcut || DEFAULT_QUICK_RESTORE_SHORTCUT;

  if (registeredShortcut && registeredShortcut !== shortcut) {
    await unregister(registeredShortcut);
    registeredShortcut = null;
  }

  if (!(await isRegistered(shortcut))) {
    await register(shortcut, (event) => {
      if (event.state === "Pressed") {
        void showQuickRestoreWindow();
      }
    });
  }

  registeredShortcut = shortcut;
}

export async function initializeDesktopBootstrap() {
  if (bootstrapPromise) {
    return bootstrapPromise;
  }

  bootstrapPromise = (async () => {
    if (!isTauriDesktop()) {
      return;
    }

    await getDesktopDatabase();
    await ensureTray();
    await ensureQuickRestoreShortcut();
    await setDockVisibility(false).catch(() => {});
  })();

  return bootstrapPromise;
}
