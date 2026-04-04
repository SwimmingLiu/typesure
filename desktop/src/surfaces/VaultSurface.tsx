import { useEffect, useMemo, useState } from "react";

import { copyTextToClipboard } from "../lib/clipboard";
import { listenForDraftsChanged } from "../lib/events";
import {
  deleteDraft,
  listDrafts,
  toggleFavorite
} from "../lib/repository";
import { createPreviewText, formatSourceLabel } from "../lib/text";
import { formatAbsoluteTime, formatRelativeTime } from "../lib/time";
import type { DraftRecord, VaultFilter } from "../lib/types";
import {
  showComposeWindow,
  showQuickRestoreWindow
} from "../lib/windows";

const FILTERS: VaultFilter[] = ["recent", "favorites", "compose", "browser"];

export function VaultSurface() {
  const [filter, setFilter] = useState<VaultFilter>("recent");
  const [query, setQuery] = useState("");
  const [drafts, setDrafts] = useState<DraftRecord[]>([]);
  const [selectedDraftId, setSelectedDraftId] = useState<string | null>(null);
  const [copiedDraftId, setCopiedDraftId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function reloadDrafts(nextFilter = filter, nextQuery = query) {
    try {
      const nextDrafts = await listDrafts({
        filter: nextFilter,
        query: nextQuery
      });

      setDrafts(nextDrafts);
      setSelectedDraftId((current) => {
        if (current && nextDrafts.some((draft) => draft.draftId === current)) {
          return current;
        }

        return nextDrafts[0]?.draftId ?? null;
      });
      setErrorMessage(null);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not load drafts."
      );
    }
  }

  useEffect(() => {
    void reloadDrafts();
    let unlisten: (() => void) | undefined;

    void listenForDraftsChanged(() => {
      void reloadDrafts();
    }).then((cleanup) => {
      unlisten = cleanup;
    });

    return () => {
      void unlisten?.();
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void reloadDrafts(filter, query);
    }, 150);

    return () => {
      window.clearTimeout(timer);
    };
  }, [filter, query]);

  const selectedDraft = useMemo(
    () => drafts.find((draft) => draft.draftId === selectedDraftId) ?? null,
    [drafts, selectedDraftId]
  );

  async function handleCopy(draft: DraftRecord) {
    await copyTextToClipboard(draft.currentText || draft.lastNonEmptyText || "");
    setCopiedDraftId(draft.draftId);
    window.setTimeout(() => setCopiedDraftId(null), 1200);
  }

  async function handleToggleFavorite(draftId: string) {
    await toggleFavorite(draftId);
    await reloadDrafts();
  }

  async function handleDelete(draftId: string) {
    if (!window.confirm("Delete this draft?")) {
      return;
    }

    await deleteDraft(draftId);
    await reloadDrafts();
  }

  return (
    <main className="surface vault-surface">
      <header className="surface-header">
        <div>
          <h1>Vault</h1>
          <p>Recent desktop drafts, browser mirrors, and safe Compose history.</p>
        </div>
        <div className="header-actions">
          <button className="ghost-button" onClick={() => void showQuickRestoreWindow()}>
            Quick Restore
          </button>
          <button className="primary-button" onClick={() => void showComposeWindow()}>
            New Compose
          </button>
        </div>
      </header>

      <section className="search-card">
        <input
          className="search-input"
          placeholder="Search drafts, apps, hosts, or text..."
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
        />
        <div className="filter-row">
          {FILTERS.map((entry) => (
            <button
              key={entry}
              className={`filter-pill ${entry === filter ? "active" : ""}`}
              onClick={() => setFilter(entry)}
            >
              {entry}
            </button>
          ))}
        </div>
      </section>

      {errorMessage ? <p className="error-copy">{errorMessage}</p> : null}

      <section className="vault-layout">
        <div className="draft-list">
          {drafts.length === 0 ? (
            <div className="empty-state-card">
              <strong>No drafts yet</strong>
              <span>Open Compose to start writing safely, or come back after TypeSure saves something.</span>
            </div>
          ) : (
            drafts.map((draft) => (
              <button
                key={draft.draftId}
                className={`draft-card ${draft.draftId === selectedDraftId ? "selected" : ""}`}
                onClick={() => setSelectedDraftId(draft.draftId)}
              >
                <div className="draft-card-head">
                  <strong>{draft.titleHint || "Untitled draft"}</strong>
                  <span className="meta-pill">
                    {formatSourceLabel(draft.sourceType, draft.sourceHost)}
                  </span>
                </div>
                <span>{formatRelativeTime(draft.updatedAt)}</span>
                <span>{createPreviewText(draft.currentText || draft.lastNonEmptyText)}</span>
                <div className="draft-card-actions">
                  <span>{draft.isFavorite ? "★ Favorite" : "☆ Favorite"}</span>
                  <span>{copiedDraftId === draft.draftId ? "Copied" : "Click to inspect"}</span>
                </div>
              </button>
            ))
          )}
        </div>

        <div className="detail-panel">
          {selectedDraft ? (
            <>
              <div className="detail-header">
                <div>
                  <h2>{selectedDraft.titleHint || "Untitled draft"}</h2>
                  <p>{formatSourceLabel(selectedDraft.sourceType, selectedDraft.sourceHost)}</p>
                </div>
                <div className="detail-meta">
                  <span className="meta-pill">{formatAbsoluteTime(selectedDraft.updatedAt)}</span>
                  <span className="meta-pill">
                    {selectedDraft.isFavorite ? "Favorite" : "Not favorite"}
                  </span>
                </div>
              </div>

              <pre className="draft-detail-body">
                {selectedDraft.currentText || selectedDraft.lastNonEmptyText || ""}
              </pre>

              <footer className="surface-actions">
                <button
                  className="ghost-button"
                  onClick={() => void handleToggleFavorite(selectedDraft.draftId)}
                >
                  {selectedDraft.isFavorite ? "Unfavorite" : "Favorite"}
                </button>
                <button
                  className="ghost-button danger"
                  onClick={() => void handleDelete(selectedDraft.draftId)}
                >
                  Delete
                </button>
                <button
                  className="primary-button"
                  onClick={() => void handleCopy(selectedDraft)}
                >
                  {copiedDraftId === selectedDraft.draftId ? "Copied" : "Copy"}
                </button>
              </footer>
            </>
          ) : (
            <div className="empty-state-card">
              <strong>No draft selected</strong>
              <span>Select a draft from the list to inspect and copy it.</span>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
