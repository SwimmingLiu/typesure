import { isBlankText, normalizeText } from "../shared/text.js";

const STORAGE_PREFIX = "typesure:submitted:";
const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000;

function buildStorageKey(sessionKey) {
  return `${STORAGE_PREFIX}${sessionKey}`;
}

function readRecord(storage, sessionKey) {
  if (!storage || !sessionKey) {
    return null;
  }

  try {
    const raw = storage.getItem(buildStorageKey(sessionKey));
    if (!raw) {
      return null;
    }

    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function createSubmittedTombstoneStore({
  storage = null,
  now = () => Date.now(),
  ttlMs = DEFAULT_TTL_MS
} = {}) {
  return {
    read(sessionKey) {
      const record = readRecord(storage, sessionKey);
      if (!record) {
        return null;
      }

      if ((record.createdAt ?? 0) + ttlMs < now()) {
        this.clear(sessionKey);
        return null;
      }

      return {
        sessionKey,
        createdAt: record.createdAt ?? 0,
        text: normalizeText(record.text)
      };
    },

    write({ sessionKey, text, createdAt = now() }) {
      if (!storage || !sessionKey) {
        return false;
      }

      const normalizedText = normalizeText(text);
      if (isBlankText(normalizedText)) {
        return false;
      }

      try {
        storage.setItem(
          buildStorageKey(sessionKey),
          JSON.stringify({
            createdAt,
            text: normalizedText
          })
        );
        return true;
      } catch {
        return false;
      }
    },

    clear(sessionKey) {
      if (!storage || !sessionKey) {
        return;
      }

      try {
        storage.removeItem(buildStorageKey(sessionKey));
      } catch {
        // Ignore storage failures. Tombstones are best-effort only.
      }
    }
  };
}
