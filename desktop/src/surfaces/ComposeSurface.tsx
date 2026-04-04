import { useEffect, useMemo, useRef, useState } from "react";

import { copyTextToClipboard } from "../lib/clipboard";
import { emitDraftsChanged } from "../lib/events";
import {
  clearComposeDraft,
  getOrCreateComposeDraft,
  saveComposeDraft
} from "../lib/repository";
import { formatRelativeTime } from "../lib/time";
import type { DraftRecord, SaveStatus } from "../lib/types";

const AUTOSAVE_MS = 650;

export function ComposeSurface() {
  const [draft, setDraft] = useState<DraftRecord | null>(null);
  const [text, setText] = useState("");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const persistedTextRef = useRef("");

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const nextDraft = await getOrCreateComposeDraft();
        if (!cancelled) {
          setDraft(nextDraft);
          setText(nextDraft.currentText);
          persistedTextRef.current = nextDraft.currentText;
          setSaveStatus("saved");
        }
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof Error ? error.message : "Could not load Compose draft."
          );
          setSaveStatus("error");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!draft || text === persistedTextRef.current) {
      return;
    }

    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          setSaveStatus("saving");
          const savedDraft = await saveComposeDraft({
            draftId: draft.draftId,
            text
          });
          if (savedDraft) {
            setDraft(savedDraft);
            persistedTextRef.current = savedDraft.currentText;
          }
          setSaveStatus("saved");
          setErrorMessage(null);
        } catch (error) {
          setSaveStatus("error");
          setErrorMessage(
            error instanceof Error ? error.message : "Draft save failed."
          );
        }
      })();
    }, AUTOSAVE_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [draft, text]);

  async function handleCopy() {
    await copyTextToClipboard(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  }

  async function handleClear() {
    if (text.trim() && !window.confirm("Clear this compose draft?")) {
      return;
    }

    const nextDraft = await clearComposeDraft(draft?.draftId ?? "");
    setDraft(nextDraft);
    setText(nextDraft.currentText);
    persistedTextRef.current = nextDraft.currentText;
    setSaveStatus("idle");
    await emitDraftsChanged({ draftId: nextDraft.draftId, reason: "compose_clear" });
  }

  const statusLabel = useMemo(() => {
    if (saveStatus === "saving") {
      return "Saving...";
    }

    if (saveStatus === "error") {
      return errorMessage ?? "Save failed";
    }

    if (draft?.updatedAt) {
      return `Saved ${formatRelativeTime(draft.updatedAt)}`;
    }

    return "Ready";
  }, [draft?.updatedAt, errorMessage, saveStatus]);

  return (
    <main className="surface compose-surface">
      <header className="surface-header">
        <div>
          <h1>Compose</h1>
          <p>Write safely here first, then copy into the target desktop AI app.</p>
        </div>
        <span className={`status-pill status-${saveStatus}`}>{statusLabel}</span>
      </header>

      <section className="toolbar-card">
        <span className="meta-pill">Plain text first</span>
        <span className="meta-pill">Markdown safe</span>
        <span className="meta-pill">Autosave on idle</span>
      </section>

      <textarea
        className="compose-editor"
        placeholder="Start writing your prompt, spec, or Markdown draft..."
        value={text}
        onChange={(event) => {
          setText(event.currentTarget.value);
          if (saveStatus !== "saving") {
            setSaveStatus("idle");
          }
        }}
      />

      <footer className="surface-actions">
        <button className="ghost-button" onClick={() => void handleClear()}>
          Clear
        </button>
        <button className="primary-button" onClick={() => void handleCopy()}>
          {copied ? "Copied" : "Copy"}
        </button>
      </footer>
    </main>
  );
}
