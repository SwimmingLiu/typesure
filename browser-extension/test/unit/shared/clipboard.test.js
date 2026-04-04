import { describe, expect, it, vi } from "vitest";
import { JSDOM } from "jsdom";

import { writeTextToClipboard } from "../../../src/shared/clipboard.js";

describe("clipboard helpers", () => {
  it("falls back to execCommand copy when navigator.clipboard is unavailable", async () => {
    const dom = new JSDOM("<!doctype html><html><body></body></html>");
    const execCommand = vi.fn().mockReturnValue(true);
    dom.window.document.execCommand = execCommand;

    const result = await writeTextToClipboard("copy me", {
      document: dom.window.document,
      navigatorObject: {}
    });

    expect(result).toBe(true);
    expect(execCommand).toHaveBeenCalledWith("copy");
    expect(dom.window.document.querySelector("textarea")).toBeNull();
  });
});
