export type DraftSourceType = "compose" | "browser_mirror";
export type DraftStatus = "active" | "archived";
export type VaultFilter = "recent" | "favorites" | "compose" | "browser";
export type SaveStatus = "idle" | "saving" | "saved" | "error";

export interface DraftRecord {
  draftId: string;
  sourceType: DraftSourceType;
  sourceApp: string | null;
  sourceHost: string | null;
  titleHint: string | null;
  currentText: string;
  lastNonEmptyText: string | null;
  status: DraftStatus;
  isFavorite: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface DraftVersionRecord {
  versionId: string;
  draftId: string;
  text: string;
  reason: string;
  createdAt: number;
}

export interface DesktopExportPayload {
  drafts: DraftRecord[];
  versions: DraftVersionRecord[];
  settings: Record<string, unknown>;
}

export interface DesktopSettings {
  launchAtLogin: boolean;
  quickRestoreShortcut: string;
  lastOpenedWindow: "vault" | "compose" | "quick-restore";
}
