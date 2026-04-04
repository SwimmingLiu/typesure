import { deriveTitleHint, isBlankDesktopText, normalizeDesktopText } from "./text";
import type {
  DesktopExportPayload,
  DraftRecord,
  DraftVersionRecord,
  VaultFilter
} from "./types";

function createId(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`;
}

const memoryState: {
  drafts: DraftRecord[];
  versions: DraftVersionRecord[];
} = {
  drafts: [],
  versions: []
};

function matchesFilter(draft: DraftRecord, filter: VaultFilter) {
  switch (filter) {
    case "favorites":
      return draft.isFavorite;
    case "compose":
      return draft.sourceType === "compose";
    case "browser":
      return draft.sourceType === "browser_mirror";
    case "recent":
    default:
      return true;
  }
}

function matchesQuery(draft: DraftRecord, query: string) {
  if (!query.trim()) {
    return true;
  }

  const needle = query.trim().toLowerCase();
  return [
    draft.titleHint,
    draft.currentText,
    draft.lastNonEmptyText,
    draft.sourceApp,
    draft.sourceHost
  ]
    .filter(Boolean)
    .some((value) => String(value).toLowerCase().includes(needle));
}

export const memoryDraftRepository = {
  async listDrafts({
    filter = "recent",
    query = ""
  }: {
    filter?: VaultFilter;
    query?: string;
  } = {}) {
    return [...memoryState.drafts]
      .filter((draft) => draft.status === "active")
      .filter((draft) => matchesFilter(draft, filter))
      .filter((draft) => matchesQuery(draft, query))
      .sort((left, right) => right.updatedAt - left.updatedAt);
  },

  async listRecentDrafts(limit = 8, query = "") {
    return (await this.listDrafts({ filter: "recent", query })).slice(0, limit);
  },

  async getDraft(draftId: string) {
    return memoryState.drafts.find((draft) => draft.draftId === draftId) ?? null;
  },

  async getOrCreateComposeDraft() {
    const existing = [...memoryState.drafts]
      .filter((draft) => draft.sourceType === "compose" && draft.status === "active")
      .sort((left, right) => right.updatedAt - left.updatedAt)[0];

    if (existing) {
      return existing;
    }

    const now = Date.now();
    const draft: DraftRecord = {
      draftId: createId("compose"),
      sourceType: "compose",
      sourceApp: null,
      sourceHost: null,
      titleHint: "Untitled draft",
      currentText: "",
      lastNonEmptyText: null,
      status: "active",
      isFavorite: false,
      createdAt: now,
      updatedAt: now
    };
    memoryState.drafts.push(draft);
    return draft;
  },

  async saveComposeDraft({
    draftId,
    text,
    reason = "compose_autosave"
  }: {
    draftId: string;
    text: string;
    reason?: string;
  }) {
    const normalized = normalizeDesktopText(text);
    const existingIndex = memoryState.drafts.findIndex((draft) => draft.draftId === draftId);
    const now = Date.now();

    const nextDraft: DraftRecord =
      existingIndex >= 0
        ? {
            ...memoryState.drafts[existingIndex],
            currentText: normalized,
            lastNonEmptyText: isBlankDesktopText(normalized)
              ? memoryState.drafts[existingIndex].lastNonEmptyText
              : normalized,
            titleHint: deriveTitleHint(normalized),
            updatedAt: now
          }
        : {
            draftId,
            sourceType: "compose",
            sourceApp: null,
            sourceHost: null,
            titleHint: deriveTitleHint(normalized),
            currentText: normalized,
            lastNonEmptyText: isBlankDesktopText(normalized) ? null : normalized,
            status: "active",
            isFavorite: false,
            createdAt: now,
            updatedAt: now
          };

    if (existingIndex >= 0) {
      memoryState.drafts[existingIndex] = nextDraft;
    } else {
      memoryState.drafts.push(nextDraft);
    }

    memoryState.versions.push({
      versionId: createId("version"),
      draftId,
      text: normalized,
      reason,
      createdAt: now
    });

    return nextDraft;
  },

  async toggleFavorite(draftId: string) {
    const draft = await this.getDraft(draftId);
    if (!draft) {
      return null;
    }

    draft.isFavorite = !draft.isFavorite;
    draft.updatedAt = Date.now();
    return draft;
  },

  async deleteDraft(draftId: string) {
    memoryState.drafts = memoryState.drafts.filter((draft) => draft.draftId !== draftId);
    memoryState.versions = memoryState.versions.filter(
      (version) => version.draftId !== draftId
    );
  },

  async clearComposeDraft(draftId: string) {
    await this.deleteDraft(draftId);
    return this.getOrCreateComposeDraft();
  },

  async exportDesktopState(): Promise<DesktopExportPayload> {
    return {
      drafts: [...memoryState.drafts],
      versions: [...memoryState.versions],
      settings: {}
    };
  },

  async resetDesktopState() {
    memoryState.drafts = [];
    memoryState.versions = [];
  }
};
