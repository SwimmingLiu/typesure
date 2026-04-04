import { emit, listen } from "@tauri-apps/api/event";

import { DRAFTS_CHANGED_EVENT } from "./constants";
import { isTauriDesktop } from "./environment";

export interface DraftsChangedPayload {
  draftId?: string;
  reason?: string;
}

export async function emitDraftsChanged(payload: DraftsChangedPayload = {}) {
  if (isTauriDesktop()) {
    await emit(DRAFTS_CHANGED_EVENT, payload);
  } else if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(DRAFTS_CHANGED_EVENT, { detail: payload }));
  }
}

export async function listenForDraftsChanged(
  callback: (payload: DraftsChangedPayload) => void
) {
  if (isTauriDesktop()) {
    return listen<DraftsChangedPayload>(DRAFTS_CHANGED_EVENT, (event) => {
      callback(event.payload ?? {});
    });
  }

  const handler = (event: Event) => {
    const customEvent = event as CustomEvent<DraftsChangedPayload>;
    callback(customEvent.detail ?? {});
  };

  window.addEventListener(DRAFTS_CHANGED_EVENT, handler);
  return async () => {
    window.removeEventListener(DRAFTS_CHANGED_EVENT, handler);
  };
}
