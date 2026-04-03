import { beforeEach, describe, expect, it } from "vitest";

import {
  createDraftDatabase,
  DEFAULT_DB_NAME
} from "../../../src/storage/indexed-db.js";

describe("indexed-db", () => {
  let db;

  beforeEach(async () => {
    db = createDraftDatabase(`${DEFAULT_DB_NAME}-test-${crypto.randomUUID()}`);
    await db.clearAll();
  });

  it("stores draft heads, checkpoints, and redacted timeline entries", async () => {
    const sessionKey = "claude::default::chat-123::primary";

    await db.saveDraftHead({
      sessionKey,
      site: "claude",
      status: "tracking",
      currentText: "hello world",
      lastNonEmptyText: "hello world",
      lastDestructiveBeforeText: "",
      checkpoints: [],
      updatedAt: 120
    });

    await db.addCheckpoint({
      sessionKey,
      site: "claude",
      text: "hello world",
      reason: "idle",
      createdAt: 140
    });

    await db.addTimelineEvent({
      sessionKey,
      site: "claude",
      kind: "checkpoint",
      reason: "idle",
      createdAt: 140
    });

    const draft = await db.getDraftHead(sessionKey);
    const checkpoints = await db.listCheckpoints(sessionKey);
    const timeline = await db.listTimelineEvents({ site: "claude" });

    expect(draft.currentText).toBe("hello world");
    expect(checkpoints).toHaveLength(1);
    expect(checkpoints[0].text).toBe("hello world");
    expect(timeline).toHaveLength(1);
    expect(timeline[0]).not.toHaveProperty("text");
  });

  it("persists site settings and exports then resets local state", async () => {
    await db.setSiteSetting("claude", {
      enabled: false,
      updatedAt: 200
    });

    await db.saveDraftHead({
      sessionKey: "claude::default::chat-123::primary",
      site: "claude",
      status: "tracking",
      currentText: "draft",
      lastNonEmptyText: "draft",
      lastDestructiveBeforeText: "",
      checkpoints: [],
      updatedAt: 240
    });

    const exported = await db.exportAll();
    expect(exported.siteSettings).toHaveLength(1);
    expect(exported.draftHeads).toHaveLength(1);

    await db.clearAll();

    expect(await db.listDraftHeads()).toHaveLength(0);
    expect(await db.getSiteSetting("claude")).toEqual({
      site: "claude",
      enabled: true
    });
  });

  it("enforces a single active writer lease per draft identity", async () => {
    const sessionKey = "claude::default::chat-123::primary";

    const first = await db.acquireWriterLease({
      sessionKey,
      site: "claude",
      tabId: 2,
      acquiredAt: 1000,
      ttlMs: 30_000
    });

    const second = await db.acquireWriterLease({
      sessionKey,
      site: "claude",
      tabId: 7,
      acquiredAt: 1100,
      ttlMs: 30_000
    });

    const third = await db.acquireWriterLease({
      sessionKey,
      site: "claude",
      tabId: 7,
      acquiredAt: 32_000,
      ttlMs: 30_000
    });

    expect(first.granted).toBe(true);
    expect(second.granted).toBe(false);
    expect(second.lease.tabId).toBe(2);
    expect(third.granted).toBe(true);
    expect(third.lease.tabId).toBe(7);
  });
});
