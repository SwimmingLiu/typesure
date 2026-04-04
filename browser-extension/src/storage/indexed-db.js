export const DEFAULT_DB_NAME = "typesure-drafts";
const DB_VERSION = 1;

const STORE_DRAFT_HEADS = "draft_heads";
const STORE_CHECKPOINTS = "draft_checkpoints";
const STORE_TIMELINE = "event_timeline";
const STORE_SITE_SETTINGS = "site_settings";
const STORE_WRITER_LEASES = "writer_leases";

const KEY_PREFIX = "typesure";
const KEY_NAMESPACES = {
  draftHeads: `${KEY_PREFIX}:draft_head:`,
  checkpoints: `${KEY_PREFIX}:checkpoint:`,
  timeline: `${KEY_PREFIX}:timeline:`,
  siteSettings: `${KEY_PREFIX}:site_setting:`,
  writerLeases: `${KEY_PREFIX}:writer_lease:`
};

function buildStorageKey(namespace, id) {
  return `${namespace}${id}`;
}

function createRecordId(prefix) {
  if (globalThis.crypto?.randomUUID) {
    return `${prefix}:${globalThis.crypto.randomUUID()}`;
  }

  return `${prefix}:${Date.now()}:${Math.random().toString(16).slice(2)}`;
}

function defaultStorageArea() {
  return globalThis.chrome?.storage?.local ?? null;
}

async function storageGet(storageArea, keys = null) {
  return storageArea.get(keys);
}

async function storageSet(storageArea, values) {
  await storageArea.set(values);
}

async function storageRemove(storageArea, keys) {
  await storageArea.remove(keys);
}

async function listByNamespace(storageArea, namespace) {
  const entries = await storageGet(storageArea, null);
  return Object.entries(entries)
    .filter(([key]) => key.startsWith(namespace))
    .map(([, value]) => value);
}

function sortByCreatedAt(values) {
  return [...values].sort((left, right) => (left.createdAt ?? 0) - (right.createdAt ?? 0));
}

function sortByUpdatedAt(values) {
  return [...values].sort((left, right) => (left.updatedAt ?? 0) - (right.updatedAt ?? 0));
}

function createChromeStorageDraftDatabase(storageArea) {
  return {
    async saveDraftHead(head) {
      await storageSet(storageArea, {
        [buildStorageKey(KEY_NAMESPACES.draftHeads, head.sessionKey)]: head
      });
    },

    async getDraftHead(sessionKey) {
      const result = await storageGet(
        storageArea,
        buildStorageKey(KEY_NAMESPACES.draftHeads, sessionKey)
      );
      return result[buildStorageKey(KEY_NAMESPACES.draftHeads, sessionKey)];
    },

    async listDraftHeads() {
      return sortByUpdatedAt(await listByNamespace(storageArea, KEY_NAMESPACES.draftHeads));
    },

    async deleteDraftHead(sessionKey) {
      await storageRemove(
        storageArea,
        buildStorageKey(KEY_NAMESPACES.draftHeads, sessionKey)
      );
    },

    async addCheckpoint(checkpoint) {
      const record = {
        ...checkpoint,
        id: checkpoint.id ?? createRecordId("checkpoint")
      };

      await storageSet(storageArea, {
        [buildStorageKey(KEY_NAMESPACES.checkpoints, record.id)]: record
      });
    },

    async listCheckpoints(sessionKey) {
      return sortByCreatedAt(
        (await listByNamespace(storageArea, KEY_NAMESPACES.checkpoints)).filter(
          (checkpoint) => checkpoint.sessionKey === sessionKey
        )
      );
    },

    async addTimelineEvent(event) {
      const record = {
        ...event,
        id: event.id ?? createRecordId("timeline")
      };

      await storageSet(storageArea, {
        [buildStorageKey(KEY_NAMESPACES.timeline, record.id)]: record
      });
    },

    async listTimelineEvents({ site } = {}) {
      const events = await listByNamespace(storageArea, KEY_NAMESPACES.timeline);
      return sortByCreatedAt(site ? events.filter((event) => event.site === site) : events);
    },

    async setSiteSetting(site, value) {
      await storageSet(storageArea, {
        [buildStorageKey(KEY_NAMESPACES.siteSettings, site)]: {
          site,
          enabled: true,
          ...value
        }
      });
    },

    async getSiteSetting(site) {
      const result = await storageGet(
        storageArea,
        buildStorageKey(KEY_NAMESPACES.siteSettings, site)
      );

      return (
        result[buildStorageKey(KEY_NAMESPACES.siteSettings, site)] ?? {
          site,
          enabled: true
        }
      );
    },

    async acquireWriterLease({ sessionKey, site, tabId, acquiredAt, ttlMs = 30_000 }) {
      const storageKey = buildStorageKey(KEY_NAMESPACES.writerLeases, sessionKey);
      const current = (await storageGet(storageArea, storageKey))[storageKey];

      if (current && current.tabId !== tabId && acquiredAt - current.acquiredAt < current.ttlMs) {
        return {
          granted: false,
          lease: current
        };
      }

      const lease = {
        sessionKey,
        site,
        tabId,
        acquiredAt,
        ttlMs
      };

      await storageSet(storageArea, {
        [storageKey]: lease
      });

      return {
        granted: true,
        lease
      };
    },

    async getWriterLease(sessionKey) {
      const storageKey = buildStorageKey(KEY_NAMESPACES.writerLeases, sessionKey);
      return (await storageGet(storageArea, storageKey))[storageKey];
    },

    async releaseWriterLease({ sessionKey, tabId }) {
      const storageKey = buildStorageKey(KEY_NAMESPACES.writerLeases, sessionKey);
      const lease = (await storageGet(storageArea, storageKey))[storageKey];

      if (lease && lease.tabId === tabId) {
        await storageRemove(storageArea, storageKey);
      }
    },

    async exportAll() {
      return {
        draftHeads: await this.listDraftHeads(),
        checkpoints: await listByNamespace(storageArea, KEY_NAMESPACES.checkpoints),
        timeline: await listByNamespace(storageArea, KEY_NAMESPACES.timeline),
        siteSettings: await listByNamespace(storageArea, KEY_NAMESPACES.siteSettings),
        writerLeases: await listByNamespace(storageArea, KEY_NAMESPACES.writerLeases)
      };
    },

    async clearAll() {
      const allEntries = await storageGet(storageArea, null);
      const keys = Object.keys(allEntries).filter((key) => key.startsWith(`${KEY_PREFIX}:`));
      if (keys.length) {
        await storageRemove(storageArea, keys);
      }
    }
  };
}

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

    Promise.resolve(
      fn(transaction, (value) => {
        result = value;
      })
    ).catch((error) => {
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

function createIndexedDbDraftDatabase(name = DEFAULT_DB_NAME) {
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
            ].map((storeName) => requestToPromise(tx.objectStore(storeName).clear()))
          );
        }
      );
    }
  };
}

export function createDraftDatabase(
  name = DEFAULT_DB_NAME,
  { storageArea = defaultStorageArea() } = {}
) {
  if (storageArea) {
    return createChromeStorageDraftDatabase(storageArea);
  }

  return createIndexedDbDraftDatabase(name);
}
