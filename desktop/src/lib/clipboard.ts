import { writeText } from "@tauri-apps/plugin-clipboard-manager";

import { isTauriDesktop } from "./environment";

export async function copyTextToClipboard(text: string) {
  if (isTauriDesktop()) {
    await writeText(text);
    return;
  }

  await navigator.clipboard.writeText(text);
}
