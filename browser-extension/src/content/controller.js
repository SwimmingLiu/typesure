import { getAdapterForHost } from "../adapters/index.js";
import {
  canOfferInlineRestore,
  captureDraftInput,
  createDraftSession,
  createSessionKey,
  endComposition,
  getRecoverableText,
  markDraftSubmitted,
  promoteDraftIdentity,
  startComposition
} from "../core/draft-engine.js";
import { createDraftDatabase, DEFAULT_DB_NAME } from "../storage/indexed-db.js";
import { createRestoreBar } from "./restore-bar.js";
import { createSubmittedTombstoneStore } from "./submitted-tombstones.js";

function delay(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function timelinePayload(session, adapter, event) {
  return {
    sessionKey: session?.sessionKey ?? `${adapter.site}::unbound`,
    site: adapter.site,
    createdAt: event.createdAt ?? Date.now(),
    ...event
  };
}

function hydrateSession(head, identity, tabId) {
  return {
    ...createDraftSession({
      identity,
      tabId,
      now: head.updatedAt ?? Date.now()
    }),
    ...head,
    identity,
    ownerTabId: tabId,
    sessionKey: createSessionKey(identity)
  };
}

async function writeClipboard(text) {
  if (navigator?.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
  }
}

export function createBrowserController({
  adapterRegistry,
  dbName = DEFAULT_DB_NAME,
  document = window.document,
  location = window.location,
  runtime = null,
  tabId = null,
  siteOverride = null,
  idleCheckpointMs = 1200,
  forceCheckpointMs = 5000,
  incognito = false,
  now = () => Date.now()
}) {
  const db = createDraftDatabase(dbName);
  const submittedTombstones = createSubmittedTombstoneStore({
    storage: document.defaultView?.localStorage ?? null,
    now
  });
  const adapter =
    adapterRegistry.find((candidate) => candidate.site === siteOverride) ??
    getAdapterForHost(adapterRegistry, location.hostname);

  let composer = null;
  let session = null;
  let lease = null;
  let restoreBar = null;
  let checkpointTimer = null;
  let observer = null;
  let pendingBeforeInput = null;
  let pendingSubmitText = null;
  let composing = false;
  let lastDurableAt = 0;
  let destroyed = false;
  let globalListenersRegistered = false;
  let health = { healthy: true };
  let siteSetting = {
    enabled: true
  };

  function hideRestoreBar() {
    restoreBar?.destroy();
    restoreBar = null;
  }

  async function addTimeline(event) {
    if (!adapter) {
      return;
    }

    await db.addTimelineEvent(timelinePayload(session, adapter, event));
  }

  async function saveHead() {
    if (!session) {
      return;
    }

    await db.saveDraftHead({
      sessionKey: session.sessionKey,
      site: adapter.site,
      identity: session.identity,
      status: session.status,
      currentText: session.currentText,
      lastNonEmptyText: session.lastNonEmptyText,
      lastDestructiveBeforeText: session.lastDestructiveBeforeText,
      checkpoints: session.checkpoints,
      updatedAt: session.updatedAt,
      submittedAt: session.submittedAt
    });
  }

  async function acquireLease() {
    if (!session) {
      return null;
    }

    const result = await db.acquireWriterLease({
      sessionKey: session.sessionKey,
      site: adapter.site,
      tabId,
      acquiredAt: now(),
      ttlMs: 30_000
    });
    lease = result.lease;
    return lease;
  }

  async function adoptSubmittedTombstone() {
    if (!session || session.status === "submitted") {
      return false;
    }

    const tombstone = submittedTombstones.read(session.sessionKey);
    if (!tombstone) {
      return false;
    }

    const recoverableText = getRecoverableText(session);
    if (!recoverableText) {
      return false;
    }

    const exactMatch = recoverableText === tombstone.text;
    const stalePrefixMatch =
      (session.updatedAt ?? 0) <= tombstone.createdAt &&
      tombstone.text.startsWith(recoverableText);

    if (!exactMatch && !stalePrefixMatch) {
      return false;
    }

    if (exactMatch && session.currentText && (session.updatedAt ?? 0) > tombstone.createdAt) {
      return false;
    }

    session = markDraftSubmitted(session, tombstone.createdAt);
    await saveHead();
    return true;
  }

  function captureSubmittedTombstone(text, createdAt = now()) {
    if (!session) {
      return false;
    }

    session = captureDraftInput(session, {
      text,
      timestamp: createdAt,
      reason: "submit_confirmed",
      durable: false
    });

    const captured = submittedTombstones.write({
      sessionKey: session.sessionKey,
      text,
      createdAt
    });

    session = markDraftSubmitted(session, createdAt);
    hideRestoreBar();

    return captured;
  }

  function capturePendingSubmitForUnload() {
    if (!pendingSubmitText || !session) {
      return false;
    }

    if (
      !adapter.confirmSubmitted({
        document,
        text: pendingSubmitText
      })
    ) {
      return false;
    }

    const text = pendingSubmitText;
    pendingSubmitText = null;
    return captureSubmittedTombstone(text);
  }

  function clearCheckpointTimer() {
    if (!checkpointTimer) {
      return;
    }

    window.clearTimeout(checkpointTimer);
    checkpointTimer = null;
  }

  async function flushCheckpoint(reason) {
    if (!composer || !session || !siteSetting.enabled || composing) {
      return;
    }

    const timestamp = now();
    session = captureDraftInput(session, {
      text: adapter.readText(composer),
      timestamp,
      reason,
      durable: true
    });
    lastDurableAt = timestamp;
    await saveHead();
    await db.addCheckpoint({
      sessionKey: session.sessionKey,
      site: adapter.site,
      text: session.currentText,
      reason,
      createdAt: timestamp
    });
    await addTimeline({
      kind: "checkpoint",
      reason,
      createdAt: timestamp
    });
  }

  function scheduleCheckpoint() {
    clearCheckpointTimer();
    checkpointTimer = window.setTimeout(() => {
      void flushCheckpoint("idle");
    }, idleCheckpointMs);
  }

  async function applyIdentity(identity) {
    const sessionKey = createSessionKey(identity);

    if (!session) {
      const existing = await db.getDraftHead(sessionKey);
      session = existing
        ? hydrateSession(existing, identity, tabId)
        : createDraftSession({
            identity,
            tabId,
            now: now()
          });
      return;
    }

    if (session.sessionKey === sessionKey) {
      return;
    }

    if (session.identity.temporary && !identity.temporary) {
      const previousSessionKey = session.sessionKey;
      session = promoteDraftIdentity(session, identity);
      const previous = await db.getDraftHead(previousSessionKey);
      if (previous) {
        session = {
          ...session,
          currentText: previous.currentText,
          lastNonEmptyText: previous.lastNonEmptyText,
          lastDestructiveBeforeText: previous.lastDestructiveBeforeText,
          checkpoints: previous.checkpoints ?? [],
          updatedAt: previous.updatedAt ?? session.updatedAt
        };
      }
      await saveHead();
      await db.deleteDraftHead(previousSessionKey);
      return;
    }

    const existing = await db.getDraftHead(sessionKey);
    session = existing
      ? hydrateSession(existing, identity, tabId)
      : createDraftSession({
          identity,
          tabId,
          now: now()
        });
  }

  async function showRestoreOffer() {
    hideRestoreBar();

    if (!session || !composer || session.status === "submitted") {
      return;
    }

    const recoverableText = getRecoverableText(session);
    if (!recoverableText) {
      return;
    }

    const currentText = adapter.readText(composer);
    const inline = canOfferInlineRestore({
      adapterHealthy: health.healthy,
      currentText,
      lease,
      session,
      tabId
    });
    const conflict = Boolean(currentText) && currentText !== recoverableText;

    if (!inline && !conflict) {
      return;
    }

    restoreBar = createRestoreBar({
      mode: conflict ? "conflict" : "restore",
      site: adapter.site,
      message: conflict
        ? "Saved draft differs from the current composer."
        : "Recovered unsent draft is ready.",
      onRestore: async () => {
        adapter.applyRestore({ composer, text: recoverableText });
        await flushCheckpoint("restore_apply");
        await addTimeline({
          kind: "restore_attempt",
          outcome: "applied",
          path: "inline",
          createdAt: now()
        });
        hideRestoreBar();
      },
      onReplace: async () => {
        adapter.applyRestore({ composer, text: recoverableText });
        await flushCheckpoint("restore_replace");
        await addTimeline({
          kind: "restore_attempt",
          outcome: "replaced",
          path: "inline-conflict",
          createdAt: now()
        });
        hideRestoreBar();
      },
      onCopy: async () => {
        await writeClipboard(recoverableText);
        await addTimeline({
          kind: "restore_attempt",
          outcome: "copied",
          path: conflict ? "inline-conflict" : "inline",
          createdAt: now()
        });
      },
      onDismiss: async () => {
        await addTimeline({
          kind: "restore_attempt",
          outcome: "dismissed",
          path: conflict ? "inline-conflict" : "inline",
          createdAt: now()
        });
        hideRestoreBar();
      }
    });
    restoreBar.mount();
    await addTimeline({
      kind: "restore_offer",
      outcome: conflict ? "conflict" : "inline",
      createdAt: now()
    });
  }

  async function reconcileComposer(showOffer = true) {
    if (!adapter || destroyed) {
      return;
    }

    composer = adapter.locateComposer(document);
    health = adapter.healthCheck(document);

    if (!composer || !health.healthy) {
      hideRestoreBar();
      await addTimeline({
        kind: "health_failure",
        reason: health.reason ?? "composer_not_found",
        createdAt: now()
      });
      return;
    }

    const identity = adapter.deriveIdentity({
      composer,
      document,
      location
    });
    await applyIdentity(identity);
    await adoptSubmittedTombstone();
    await acquireLease();
    bindComposerListeners();

    if (showOffer) {
      await showRestoreOffer();
    }
  }

  async function confirmSubmitted() {
    if (!pendingSubmitText || !session) {
      return;
    }

    for (let attempt = 0; attempt < 8; attempt += 1) {
      if (
        adapter.confirmSubmitted({
          document,
          text: pendingSubmitText
        })
      ) {
        const text = pendingSubmitText;
        const submittedAt = now();
        captureSubmittedTombstone(text, submittedAt);
        await saveHead();
        await addTimeline({
          kind: "state_transition",
          reason: "submitted",
          createdAt: submittedAt
        });
        pendingSubmitText = null;
        return;
      }
      await delay(40);
    }

    pendingSubmitText = null;
  }

  async function handleInput({ text, destructive = false, reason }) {
    if (!session || !siteSetting.enabled) {
      return;
    }

    if (text) {
      submittedTombstones.clear(session.sessionKey);
    }

    const timestamp = now();
    session = captureDraftInput(session, {
      text,
      timestamp,
      reason,
      destructive,
      durable: false
    });
    await saveHead();

    if (destructive) {
      await flushCheckpoint("destructive_change");
      await showRestoreOffer();
      return;
    }

    if (!composing && timestamp - lastDurableAt >= forceCheckpointMs) {
      await flushCheckpoint("force");
      return;
    }

    if (!composing) {
      scheduleCheckpoint();
    }
  }

  function onBeforeInput(event) {
    pendingBeforeInput = {
      text: adapter.readText(composer),
      inputType: event.inputType ?? ""
    };
  }

  async function onInput() {
    const nextText = adapter.readText(composer);
    const destructive =
      Boolean(pendingBeforeInput?.text) &&
      (pendingBeforeInput.inputType?.startsWith("delete") ||
        pendingBeforeInput.inputType === "historyUndo" ||
        (!nextText && pendingBeforeInput.text));
    pendingBeforeInput = null;
    await handleInput({
      text: nextText,
      destructive,
      reason: destructive ? "destructive" : "input"
    });
    await confirmSubmitted();
  }

  function onCompositionStart() {
    if (!session) {
      return;
    }
    composing = true;
    session = startComposition(session, now());
  }

  async function onCompositionEnd() {
    if (!session || !composer) {
      return;
    }

    composing = false;
    session = endComposition(session, {
      text: adapter.readText(composer),
      timestamp: now()
    });
    await saveHead();
    await db.addCheckpoint({
      sessionKey: session.sessionKey,
      site: adapter.site,
      text: session.currentText,
      reason: "compositionend",
      createdAt: session.updatedAt
    });
  }

  function onSubmitSignal(event) {
    const attempt = adapter.detectSubmitAttempt({
      event,
      composer,
      document
    });

    if (!attempt) {
      return;
    }

    pendingSubmitText =
      adapter.readText(composer) ||
      session?.lastNonEmptyText ||
      session?.currentText ||
      "";
    void confirmSubmitted();
  }

  async function onVisibilityChange() {
    if (document.visibilityState === "hidden") {
      capturePendingSubmitForUnload();
      await flushCheckpoint("visibilitychange");
    }
  }

  function registerRuntimeMessages() {
    if (!runtime?.onMessage) {
      return;
    }

    runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (!message || message.type !== "typesure:restore-draft") {
        return undefined;
      }

      void (async () => {
        const target =
          message.sessionKey && session?.sessionKey === message.sessionKey
            ? session
            : await db.getDraftHead(message.sessionKey);
        const recoverableText = getRecoverableText(target);

        if (message.mode === "copy") {
          sendResponse({
            ok: true,
            text: recoverableText
          });
          return;
        }

        if (!composer || !recoverableText) {
          sendResponse({ ok: false });
          return;
        }

        adapter.applyRestore({
          composer,
          text: recoverableText
        });
        await flushCheckpoint("popup_restore");
        sendResponse({
          ok: true,
          text: recoverableText
        });
      })();

      return true;
    });
  }

  function bindComposerListeners() {
    if (!composer || composer.dataset.typesureBound === "true") {
      return;
    }

    composer.dataset.typesureBound = "true";
    composer.addEventListener("beforeinput", onBeforeInput);
    composer.addEventListener("input", () => {
      void onInput();
    });
    composer.addEventListener("compositionstart", onCompositionStart);
    composer.addEventListener("compositionend", () => {
      void onCompositionEnd();
    });
    composer.addEventListener("keydown", onSubmitSignal);
  }

  function registerGlobalListeners() {
    if (globalListenersRegistered) {
      return;
    }

    globalListenersRegistered = true;
    document.addEventListener("click", onSubmitSignal, true);
    document.addEventListener("visibilitychange", () => {
      void onVisibilityChange();
    });
    window.addEventListener("pagehide", () => {
      capturePendingSubmitForUnload();
      void flushCheckpoint("pagehide");
    });
    window.addEventListener("beforeunload", () => {
      capturePendingSubmitForUnload();
      void flushCheckpoint("beforeunload");
    });
    document.addEventListener("focusin", () => {
      void reconcileComposer(true);
    });

    observer = new MutationObserver(() => {
      void reconcileComposer(false);
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
    registerRuntimeMessages();
  }

  return {
    async start() {
      if (!adapter || destroyed) {
        return;
      }

      siteSetting = await db.getSiteSetting(adapter.site);

      if (incognito) {
        await addTimeline({
          kind: "unsupported_context",
          reason: "incognito",
          createdAt: now()
        });
        return;
      }

      if (!siteSetting.enabled) {
        await addTimeline({
          kind: "site_disabled",
          reason: "user_setting",
          createdAt: now()
        });
        return;
      }

      registerGlobalListeners();
      await reconcileComposer(true);
    },

    async destroy() {
      destroyed = true;
      clearCheckpointTimer();
      hideRestoreBar();
      observer?.disconnect();
      if (session && tabId != null) {
        await db.releaseWriterLease({
          sessionKey: session.sessionKey,
          tabId
        });
      }
    },

    async exportState() {
      return db.exportAll();
    },

    async listDrafts() {
      const drafts = await db.listDraftHeads();
      return drafts.sort((left, right) => (right.updatedAt ?? 0) - (left.updatedAt ?? 0));
    },

    async recheck() {
      await reconcileComposer(true);
      return {
        health,
        session
      };
    },

    async reset() {
      await db.clearAll();
      hideRestoreBar();
    },

    async setSiteEnabled(enabled) {
      await db.setSiteSetting(adapter.site, {
        enabled,
        updatedAt: now()
      });
      siteSetting = await db.getSiteSetting(adapter.site);
      if (!enabled) {
        hideRestoreBar();
        await addTimeline({
          kind: "site_disabled",
          reason: "user_setting",
          createdAt: now()
        });
        return;
      }

      await reconcileComposer(true);
    }
  };
}
