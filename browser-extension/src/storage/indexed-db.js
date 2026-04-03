export const DEFAULT_DB_NAME = "typesure-drafts";
const DB_VERSION = 1;

const STORE_DRAFT_HEADS = "draft_heads";
const STORE_CHECKPOINTS = "draft_checkpoints";
const STORE_TIMELINE = "event_timeline";
const STORE_SITE_SETTINGS = "site_settings";
const STORE_WRITER_LEASES = "writer_leases";

function openDatabase(name) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(STORE_DRAFT_HEADS)) {
        db.createObjectStore(STORE_DRAFT_HEADS, { keyPath: "sessionKey" });
      }

      if (!db.objectStoreNames.contains(STORE_CHECKPOINTS)) {
        const store = db.createObjectStore(STORE_CHECKPOINTS, {
          keyPath: "id",
          autoIncrement: true
        });
        store.createIndex("by_session", "sessionKey");
      }

      if (!db.objectStoreNames.contains(STORE_TIMELINE)) {
        const store = db.createObjectStore(STORE_TIMELINE, {
          keyPath: "id",
          autoIncrement: true
        });
        store.createIndex("by_site", "site");
        store.createIndex("by_session", "sessionKey");
      }

      if (!db.objectStoreNames.contains(STORE_SITE_SETTINGS)) {
        db.createObjectStore(STORE_SITE_SETTINGS, { keyPath: "site" });
      }

      if (!db.objectStoreNames.contains(STORE_WRITER_LEASES)) {
        db.createObjectStore(STORE_WRITER_LEASES, { keyPath: "sessionKey" });
      }
    };
  });
}

async function withStore(dbPromise, storeNames, mode, fn) {
  const db = await dbPromise;

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeNames, mode);
    transaction.oncomplete = () => resolve(result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);

    let result;

    Promise.resolve(fn(transaction, (value) => {
      result = value;
    })).catch((error) => {
      reject(error);
      transaction.abort();
    });
  });
}

function requestToPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function getAllByIndex(store, indexName, key) {
  return requestToPromise(store.index(indexName).getAll(IDBKeyRange.only(key)));
}

export function createDraftDatabase(name = DEFAULT_DB_NAME) {
  const dbPromise = openDatabase(name);

  return {
    async saveDraftHead(head) {
      return withStore(dbPromise, [STORE_DRAFT_HEADS], "readwrite", async (tx) => {
        await requestToPromise(tx.objectStore(STORE_DRAFT_HEADS).put(head));
      });
    },

    async getDraftHead(sessionKey) {
      return withStore(dbPromise, [STORE_DRAFT_HEADS], "readonly", async (tx, done) => {
        done(await requestToPromise(tx.objectStore(STORE_DRAFT_HEADS).get(sessionKey)));
      });
    },

    async listDraftHeads() {
      return withStore(dbPromise, [STORE_DRAFT_HEADS], "readonly", async (tx, done) => {
        done(await requestToPromise(tx.objectStore(STORE_DRAFT_HEADS).getAll()));
      });
    },

    async deleteDraftHead(sessionKey) {
      return withStore(dbPromise, [STORE_DRAFT_HEADS], "readwrite", async (tx) => {
        await requestToPromise(tx.objectStore(STORE_DRAFT_HEADS).delete(sessionKey));
      });
    },

    async addCheckpoint(checkpoint) {
      return withStore(dbPromise, [STORE_CHECKPOINTS], "readwrite", async (tx) => {
        await requestToPromise(tx.objectStore(STORE_CHECKPOINTS).add(checkpoint));
      });
    },

    async listCheckpoints(sessionKey) {
      return withStore(dbPromise, [STORE_CHECKPOINTS], "readonly", async (tx, done) => {
        done(await getAllByIndex(tx.objectStore(STORE_CHECKPOINTS), "by_session", sessionKey));
      });
    },

    async addTimelineEvent(event) {
      return withStore(dbPromise, [STORE_TIMELINE], "readwrite", async (tx) => {
        await requestToPromise(tx.objectStore(STORE_TIMELINE).add(event));
      });
    },

    async listTimelineEvents({ site } = {}) {
      return withStore(dbPromise, [STORE_TIMELINE], "readonly", async (tx, done) => {
        const store = tx.objectStore(STORE_TIMELINE);
        if (site) {
          done(await getAllByIndex(store, "by_site", site));
          return;
        }

        done(await requestToPromise(store.getAll()));
      });
    },

    async setSiteSetting(site, value) {
      return withStore(dbPromise, [STORE_SITE_SETTINGS], "readwrite", async (tx) => {
        await requestToPromise(
          tx.objectStore(STORE_SITE_SETTINGS).put({
            site,
            enabled: true,
            ...value
          })
        );
      });
    },

    async getSiteSetting(site) {
      return withStore(dbPromise, [STORE_SITE_SETTINGS], "readonly", async (tx, done) => {
        done(
          (await requestToPromise(tx.objectStore(STORE_SITE_SETTINGS).get(site))) ?? {
            site,
            enabled: true
          }
        );
      });
    },

    async acquireWriterLease({ sessionKey, site, tabId, acquiredAt, ttlMs = 30_000 }) {
      return withStore(dbPromise, [STORE_WRITER_LEASES], "readwrite", async (tx, done) => {
        const store = tx.objectStore(STORE_WRITER_LEASES);
        const current = await requestToPromise(store.get(sessionKey));

        if (
          current &&
          current.tabId !== tabId &&
          acquiredAt - current.acquiredAt < current.ttlMs
        ) {
          done({
            granted: false,
            lease: current
          });
          return;
        }

        const lease = {
          sessionKey,
          site,
          tabId,
          acquiredAt,
          ttlMs
        };

        await requestToPromise(store.put(lease));
        done({
          granted: true,
          lease
        });
      });
    },

    async getWriterLease(sessionKey) {
      return withStore(dbPromise, [STORE_WRITER_LEASES], "readonly", async (tx, done) => {
        done(await requestToPromise(tx.objectStore(STORE_WRITER_LEASES).get(sessionKey)));
      });
    },

    async releaseWriterLease({ sessionKey, tabId }) {
      return withStore(dbPromise, [STORE_WRITER_LEASES], "readwrite", async (tx) => {
        const store = tx.objectStore(STORE_WRITER_LEASES);
        const lease = await requestToPromise(store.get(sessionKey));
        if (lease && lease.tabId === tabId) {
          await requestToPromise(store.delete(sessionKey));
        }
      });
    },

    async exportAll() {
      return withStore(
        dbPromise,
        [
          STORE_DRAFT_HEADS,
          STORE_CHECKPOINTS,
          STORE_TIMELINE,
          STORE_SITE_SETTINGS,
          STORE_WRITER_LEASES
        ],
        "readonly",
        async (tx, done) => {
          done({
            draftHeads: await requestToPromise(tx.objectStore(STORE_DRAFT_HEADS).getAll()),
            checkpoints: await requestToPromise(tx.objectStore(STORE_CHECKPOINTS).getAll()),
            timeline: await requestToPromise(tx.objectStore(STORE_TIMELINE).getAll()),
            siteSettings: await requestToPromise(tx.objectStore(STORE_SITE_SETTINGS).getAll()),
            writerLeases: await requestToPromise(tx.objectStore(STORE_WRITER_LEASES).getAll())
          });
        }
      );
    },

    async clearAll() {
      return withStore(
        dbPromise,
        [
          STORE_DRAFT_HEADS,
          STORE_CHECKPOINTS,
          STORE_TIMELINE,
          STORE_SITE_SETTINGS,
          STORE_WRITER_LEASES
        ],
        "readwrite",
        async (tx) => {
          await Promise.all(
            [
              STORE_DRAFT_HEADS,
              STORE_CHECKPOINTS,
              STORE_TIMELINE,
              STORE_SITE_SETTINGS,
              STORE_WRITER_LEASES
            ].map((name) => requestToPromise(tx.objectStore(name).clear()))
          );
        }
      );
    }
  };
}
