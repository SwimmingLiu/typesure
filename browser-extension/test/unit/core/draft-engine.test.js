import { describe, expect, it } from "vitest";

import {
  captureDraftInput,
  createDraftSession,
  createSessionKey,
  endComposition,
  markDraftSubmitted,
  promoteDraftIdentity,
  startComposition
} from "../../../src/core/draft-engine.js";

describe("draft-engine", () => {
  it("creates a stable session key from the reviewed identity shape", () => {
    expect(
      createSessionKey({
        site: "claude",
        accountScope: "default",
        conversationKey: "chat-123",
        composerSlot: "primary"
      })
    ).toBe("claude::default::chat-123::primary");
  });

  it("keeps the last pre-destructive text when the composer is cleared", () => {
    let session = createDraftSession({
      identity: {
        site: "claude",
        accountScope: "default",
        conversationKey: "temp:new",
        composerSlot: "primary"
      },
      tabId: 8,
      now: 100
    });

    session = captureDraftInput(session, {
      text: "point one\npoint two\npoint three",
      timestamp: 200,
      reason: "input",
      durable: true
    });

    session = captureDraftInput(session, {
      text: "",
      timestamp: 300,
      reason: "delete",
      destructive: true,
      durable: true
    });

    expect(session.currentText).toBe("");
    expect(session.lastNonEmptyText).toBe("point one\npoint two\npoint three");
    expect(session.lastDestructiveBeforeText).toBe(
      "point one\npoint two\npoint three"
    );
    expect(session.checkpoints.at(-1)?.text).toBe("");
  });

  it("does not create a durable checkpoint while composition is active", () => {
    let session = createDraftSession({
      identity: {
        site: "claude",
        accountScope: "default",
        conversationKey: "temp:new",
        composerSlot: "primary"
      },
      tabId: 8,
      now: 100
    });

    session = startComposition(session, 120);
    session = captureDraftInput(session, {
      text: "ni",
      timestamp: 140,
      reason: "input",
      durable: true
    });

    expect(session.status).toBe("composing");
    expect(session.checkpoints).toHaveLength(0);

    session = endComposition(session, {
      text: "你",
      timestamp: 160
    });

    expect(session.status).toBe("tracking");
    expect(session.checkpoints).toHaveLength(1);
    expect(session.checkpoints[0].text).toBe("你");
  });

  it("promotes a temporary identity into a stable conversation identity", () => {
    let session = createDraftSession({
      identity: {
        site: "claude",
        accountScope: "default",
        conversationKey: "temp:new",
        composerSlot: "primary"
      },
      tabId: 8,
      now: 100
    });

    session = captureDraftInput(session, {
      text: "draft before url settles",
      timestamp: 120,
      reason: "input",
      durable: true
    });

    session = promoteDraftIdentity(session, {
      site: "claude",
      accountScope: "default",
      conversationKey: "chat-123",
      composerSlot: "primary"
    });

    expect(session.sessionKey).toBe("claude::default::chat-123::primary");
    expect(session.previousSessionKey).toBe(
      "claude::default::temp:new::primary"
    );
    expect(session.currentText).toBe("draft before url settles");
  });

  it("marks submitted drafts so they stop qualifying for inline restore", () => {
    let session = createDraftSession({
      identity: {
        site: "claude",
        accountScope: "default",
        conversationKey: "chat-123",
        composerSlot: "primary"
      },
      tabId: 8,
      now: 100
    });

    session = captureDraftInput(session, {
      text: "send me",
      timestamp: 120,
      reason: "input",
      durable: true
    });
    session = markDraftSubmitted(session, 180);

    expect(session.status).toBe("submitted");
    expect(session.submittedAt).toBe(180);
  });

  it("keeps submitted state when the composer stays empty after send", () => {
    let session = createDraftSession({
      identity: {
        site: "claude",
        accountScope: "default",
        conversationKey: "chat-123",
        composerSlot: "primary"
      },
      tabId: 8,
      now: 100
    });

    session = captureDraftInput(session, {
      text: "send me",
      timestamp: 120,
      reason: "input",
      durable: true
    });
    session = markDraftSubmitted(session, 180);
    session = captureDraftInput(session, {
      text: "",
      timestamp: 181,
      reason: "destructive",
      destructive: true,
      durable: true
    });

    expect(session.status).toBe("submitted");
    expect(session.currentText).toBe("");
  });
});
