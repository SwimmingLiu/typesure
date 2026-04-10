import { describe, expect, it, vi } from "vitest";

import {
  getSiteFromUrl,
  handleShortcutCommand,
  pickLatestRecoverableDraft
} from "../../../src/background/shortcuts.js";

describe("background shortcuts", () => {
  it("maps supported urls to sites, including chatgpt.com", () => {
    expect(getSiteFromUrl("https://claude.ai/chat/abc")).toBe("claude");
    expect(getSiteFromUrl("https://chat.openai.com/c/abc")).toBe("chatgpt");
    expect(getSiteFromUrl("https://chatgpt.com/c/abc")).toBe("chatgpt");
    expect(getSiteFromUrl("https://gemini.google.com/app/abc")).toBe("gemini");
    expect(getSiteFromUrl("https://example.com/ask")).toBe("example.com");
  });

  it("picks the latest recoverable draft for the active site", () => {
    const draft = pickLatestRecoverableDraft(
      [
        { sessionKey: "claude::1", site: "claude", status: "tracking", updatedAt: 10 },
        { sessionKey: "claude::2", site: "claude", status: "submitted", updatedAt: 30 },
        { sessionKey: "chatgpt::1", site: "chatgpt", status: "tracking", updatedAt: 20 },
        { sessionKey: "claude::3", site: "claude", status: "tracking", updatedAt: 40 }
      ],
      "claude"
    );

    expect(draft?.sessionKey).toBe("claude::3");
  });

  it("restores the latest draft into the active supported tab", async () => {
    const tabsApi = {
      query: vi.fn().mockResolvedValue([
        { id: 42, url: "https://chatgpt.com/c/thread-1" }
      ]),
      sendMessage: vi.fn().mockResolvedValue({ ok: true })
    };
    const db = {
      listDraftHeads: vi.fn().mockResolvedValue([
        { sessionKey: "chatgpt::older", site: "chatgpt", status: "tracking", updatedAt: 10 },
        { sessionKey: "chatgpt::latest", site: "chatgpt", status: "tracking", updatedAt: 20 }
      ])
    };

    const result = await handleShortcutCommand("restore-latest-draft", {
      db,
      tabsApi
    });

    expect(result).toEqual({
      ok: true,
      action: "restore",
      sessionKey: "chatgpt::latest"
    });
    expect(tabsApi.sendMessage).toHaveBeenCalledWith(42, {
      type: "typesure:restore-draft",
      mode: "restore",
      sessionKey: "chatgpt::latest"
    });
  });

  it("records a successful shortcut command event", async () => {
    const tabsApi = {
      query: vi.fn().mockResolvedValue([
        { id: 42, url: "https://chatgpt.com/c/thread-1" }
      ]),
      sendMessage: vi.fn().mockResolvedValue({ ok: true })
    };
    const db = {
      listDraftHeads: vi.fn().mockResolvedValue([
        { sessionKey: "chatgpt::latest", site: "chatgpt", status: "tracking", updatedAt: 20 }
      ]),
      addTimelineEvent: vi.fn().mockResolvedValue(undefined)
    };

    await handleShortcutCommand("restore-latest-draft", {
      db,
      tabsApi
    });

    expect(db.addTimelineEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: "shortcut_command",
        outcome: "restored",
        command: "restore-latest-draft",
        site: "chatgpt"
      })
    );
  });

  it("records a no_draft shortcut command event when no draft is available", async () => {
    const tabsApi = {
      query: vi.fn().mockResolvedValue([
        { id: 42, url: "https://chatgpt.com/c/thread-1" }
      ]),
      sendMessage: vi.fn()
    };
    const db = {
      listDraftHeads: vi.fn().mockResolvedValue([]),
      addTimelineEvent: vi.fn().mockResolvedValue(undefined)
    };

    const result = await handleShortcutCommand("restore-latest-draft", {
      db,
      tabsApi
    });

    expect(result.reason).toBe("no_draft");
    expect(db.addTimelineEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: "shortcut_command",
        outcome: "no_draft",
        command: "restore-latest-draft",
        site: "chatgpt"
      })
    );
  });

  it("fails softly when the active tab has no content receiver yet", async () => {
    const tabsApi = {
      query: vi.fn().mockResolvedValue([
        { id: 7, url: "https://claude.ai/chat/thread-1" }
      ]),
      sendMessage: vi.fn().mockRejectedValue(new Error("No receiver"))
    };
    const db = {
      listDraftHeads: vi.fn().mockResolvedValue([
        { sessionKey: "claude::latest", site: "claude", status: "tracking", updatedAt: 20 }
      ])
    };

    const result = await handleShortcutCommand("restore-latest-draft", {
      db,
      tabsApi
    });

    expect(result).toEqual({
      ok: false,
      action: "restore",
      sessionKey: "claude::latest"
    });
  });

  it("restores the latest generic-site draft on unknown hosts", async () => {
    const tabsApi = {
      query: vi.fn().mockResolvedValue([
        { id: 11, url: "https://mirror.example.ai/chat/thread-1" }
      ]),
      sendMessage: vi.fn().mockResolvedValue({ ok: true })
    };
    const db = {
      listDraftHeads: vi.fn().mockResolvedValue([
        {
          sessionKey: "generic::older",
          site: "mirror.example.ai",
          status: "tracking",
          updatedAt: 10
        },
        {
          sessionKey: "generic::latest",
          site: "mirror.example.ai",
          status: "tracking",
          updatedAt: 20
        }
      ])
    };

    const result = await handleShortcutCommand("restore-latest-draft", {
      db,
      tabsApi
    });

    expect(result).toEqual({
      ok: true,
      action: "restore",
      sessionKey: "generic::latest"
    });
  });
});
