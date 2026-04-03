import { isBlankText, normalizeText } from "../shared/text.js";

export const MAX_ORDINARY_CHECKPOINTS = 5;

export function createSessionKey(identity) {
  return [
    identity.site,
    identity.accountScope,
    identity.conversationKey,
    identity.composerSlot
  ].join("::");
}

export function createDraftSession({ identity, tabId = null, now = Date.now() }) {
  const sessionKey = createSessionKey(identity);

  return {
    sessionKey,
    previousSessionKey: null,
    identity: {
      ...identity,
      temporary:
        identity.temporary ?? String(identity.conversationKey).startsWith("temp:")
    },
    ownerTabId: tabId,
    status: "tracking",
    currentText: "",
    lastNonEmptyText: "",
    lastDestructiveBeforeText: "",
    checkpoints: [],
    updatedAt: now,
    submittedAt: null,
    isComposing: false
  };
}

export function startComposition(session, timestamp = Date.now()) {
  return {
    ...session,
    status: "composing",
    isComposing: true,
    updatedAt: timestamp
  };
}

export function endComposition(session, { text, timestamp = Date.now() }) {
  const settled = {
    ...session,
    status: "tracking",
    isComposing: false,
    updatedAt: timestamp
  };

  return captureDraftInput(settled, {
    text,
    timestamp,
    reason: "compositionend",
    durable: true
  });
}

export function captureDraftInput(
  session,
  { text, timestamp = Date.now(), reason = "input", destructive = false, durable = false }
) {
  const previousText = normalizeText(session.currentText);
  const nextText = normalizeText(text);
  const previousNonEmptyText =
    session.lastNonEmptyText || (!isBlankText(previousText) ? previousText : "");

  let lastDestructiveBeforeText = session.lastDestructiveBeforeText;
  if (
    destructive &&
    !isBlankText(previousText) &&
    previousText !== nextText &&
    (isBlankText(nextText) || nextText.length <= previousText.length)
  ) {
    lastDestructiveBeforeText = previousText;
  }

  const lastNonEmptyText = !isBlankText(nextText) ? nextText : previousNonEmptyText;

  const nextSession = {
    ...session,
    currentText: nextText,
    lastNonEmptyText,
    lastDestructiveBeforeText,
    updatedAt: timestamp,
    status: session.isComposing
      ? "composing"
      : session.status === "submitted" && isBlankText(nextText)
        ? "submitted"
        : "tracking"
  };

  if (!durable || nextSession.isComposing) {
    return nextSession;
  }

  const checkpoint = {
    text: nextText,
    reason,
    createdAt: timestamp
  };

  return {
    ...nextSession,
    checkpoints: [...nextSession.checkpoints, checkpoint].slice(
      -MAX_ORDINARY_CHECKPOINTS
    )
  };
}

export function promoteDraftIdentity(session, identity) {
  return {
    ...session,
    previousSessionKey: session.sessionKey,
    identity: {
      ...identity,
      temporary:
        identity.temporary ?? String(identity.conversationKey).startsWith("temp:")
    },
    sessionKey: createSessionKey(identity)
  };
}

export function markDraftSubmitted(session, timestamp = Date.now()) {
  return {
    ...session,
    status: "submitted",
    submittedAt: timestamp,
    updatedAt: timestamp
  };
}

export function getRecoverableText(session) {
  return (
    (!isBlankText(session.lastDestructiveBeforeText)
      ? normalizeText(session.lastDestructiveBeforeText)
      : "") ||
    (!isBlankText(session.lastNonEmptyText)
      ? normalizeText(session.lastNonEmptyText)
      : "") ||
    (!isBlankText(session.currentText) ? normalizeText(session.currentText) : "")
  );
}

export function canOfferInlineRestore({
  session,
  currentText,
  tabId,
  lease,
  adapterHealthy
}) {
  if (!session || session.status === "submitted" || !adapterHealthy) {
    return false;
  }

  if (!isBlankText(currentText)) {
    return false;
  }

  if (!lease || !lease.tabId) {
    return session.ownerTabId == null || session.ownerTabId === tabId;
  }

  return lease.tabId === tabId;
}
