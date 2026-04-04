import { useEffect, useMemo, useRef, useState } from "react";

import { copyTextToClipboard } from "../lib/clipboard";
import { listenForDraftsChanged } from "../lib/events";
import { listRecentDrafts } from "../lib/repository";
import { createPreviewText, formatSourceLabel } from "../lib/text";
import { formatRelativeTime } from "../lib/time";
import type { DraftRecord } from "../lib/types";
import { hideQuickRestoreWindow } from "../lib/windows";

export function QuickRestoreSurface() {
  const [query, setQuery] = useState("");
  const [drafts, setDrafts] = useState<DraftRecord[]>([]);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  async function reloadDrafts(nextQuery = query) {
    const nextDrafts = await listRecentDrafts(8, nextQuery);
    setDrafts(nextDrafts);
    setHighlightedIndex((current) =>
      nextDrafts.length === 0 ? 0 : Math.min(current, nextDrafts.length - 1)
    );
  }

  useEffect(() => {
    inputRef.current?.focus();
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
      void reloadDrafts(query);
    }, 100);

    return () => {
      window.clearTimeout(timer);
    };
  }, [query]);

  const highlightedDraft = useMemo(
    () => drafts[highlightedIndex] ?? null,
    [drafts, highlightedIndex]
  );

  async function handleCopy(draft: DraftRecord | null) {
    if (!draft) {
      return;
    }

    await copyTextToClipboard(draft.currentText || draft.lastNonEmptyText || "");
    setCopied(true);
    window.setTimeout(() => setCopied(false), 800);
    await hideQuickRestoreWindow();
  }

  return (
    <main className="surface quick-restore-surface">
      <section className="palette-shell">
        <input
          ref={inputRef}
          className="search-input palette-input"
          placeholder="Search recent drafts..."
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setHighlightedIndex((current) =>
                drafts.length === 0 ? 0 : Math.min(current + 1, drafts.length - 1)
              );
            }

            if (event.key === "ArrowUp") {
              event.preventDefault();
              setHighlightedIndex((current) => Math.max(current - 1, 0));
            }

            if (event.key === "Enter") {
              event.preventDefault();
              void handleCopy(highlightedDraft);
            }

            if (event.key === "Escape") {
              event.preventDefault();
              void hideQuickRestoreWindow();
            }
          }}
        />

        <div className="palette-list">
          {drafts.length === 0 ? (
            <div className="empty-state-card">
              <strong>No recent drafts</strong>
              <span>Compose something first or wait for TypeSure to save a draft.</span>
            </div>
          ) : (
            drafts.map((draft, index) => (
              <button
                key={draft.draftId}
                className={`palette-card ${index === highlightedIndex ? "selected" : ""}`}
                onMouseEnter={() => setHighlightedIndex(index)}
                onClick={() => void handleCopy(draft)}
              >
                <div className="draft-card-head">
                  <strong>{draft.titleHint || "Untitled draft"}</strong>
                  <span className="meta-pill">
                    {formatSourceLabel(draft.sourceType, draft.sourceHost)}
                  </span>
                </div>
                <span>{formatRelativeTime(draft.updatedAt)}</span>
                <span>{createPreviewText(draft.currentText || draft.lastNonEmptyText)}</span>
              </button>
            ))
          )}
        </div>

        <footer className="palette-footer">
          <span>{copied ? "Copied" : "Enter copies · Esc closes"}</span>
          <button className="ghost-button" onClick={() => void hideQuickRestoreWindow()}>
            Close
          </button>
        </footer>
      </section>
    </main>
  );
}
