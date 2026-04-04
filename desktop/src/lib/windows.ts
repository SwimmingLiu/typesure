import { WebviewWindow } from "@tauri-apps/api/webviewWindow";

import { WINDOW_LABELS, WINDOW_QUERY_PARAM } from "./constants";
import { isTauriDesktop } from "./environment";

type Surface = "vault" | "compose" | "quick-restore";

const WINDOW_OPTIONS: Record<
  Surface,
  ConstructorParameters<typeof WebviewWindow>[1]
> = {
  vault: {
    title: "TypeSure Vault",
    url: `/?${WINDOW_QUERY_PARAM}=vault`,
    width: 1160,
    height: 820,
    minWidth: 900,
    minHeight: 620,
    center: true
  },
  compose: {
    title: "TypeSure Compose",
    url: `/?${WINDOW_QUERY_PARAM}=compose`,
    width: 920,
    height: 760,
    minWidth: 720,
    minHeight: 520,
    center: true
  },
  "quick-restore": {
    title: "TypeSure Quick Restore",
    url: `/?${WINDOW_QUERY_PARAM}=quick-restore`,
    width: 620,
    height: 420,
    minWidth: 520,
    minHeight: 320,
    center: true,
    decorations: false,
    transparent: true,
    skipTaskbar: true,
    alwaysOnTop: true,
    visible: true,
    resizable: false
  }
};

async function openOrFocus(label: Surface) {
  if (!isTauriDesktop()) {
    return null;
  }

  const existing = await WebviewWindow.getByLabel(label);
  if (existing) {
    await existing.show();
    await existing.unminimize();
    await existing.setFocus();
    return existing;
  }

  return new WebviewWindow(label, WINDOW_OPTIONS[label]);
}

export async function showVaultWindow() {
  return openOrFocus(WINDOW_LABELS.vault);
}

export async function showComposeWindow() {
  return openOrFocus(WINDOW_LABELS.compose);
}

export async function showQuickRestoreWindow() {
  return openOrFocus(WINDOW_LABELS.quickRestore);
}

export async function hideQuickRestoreWindow() {
  if (!isTauriDesktop()) {
    return;
  }

  const existing = await WebviewWindow.getByLabel(WINDOW_LABELS.quickRestore);
  if (existing) {
    await existing.hide();
  }
}
