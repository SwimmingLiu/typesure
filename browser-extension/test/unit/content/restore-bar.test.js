import { beforeEach, describe, expect, it, vi } from "vitest";
import { JSDOM } from "jsdom";

import { createRestoreBar } from "../../../src/content/restore-bar.js";

describe("restore bar", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("auto-dismisses after 5 seconds by default", async () => {
    const dom = new JSDOM("<!doctype html><html><head></head><body></body></html>");
    const onDismiss = vi.fn();

    const bar = createRestoreBar({
      site: "generic",
      message: "Recovered unsent draft is ready.",
      onDismiss
    });

    bar.mount(dom.window.document);
    await vi.advanceTimersByTimeAsync(5000);

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("pauses auto-dismiss while hovered and resumes after mouse leaves", async () => {
    const dom = new JSDOM("<!doctype html><html><head></head><body></body></html>");
    const onDismiss = vi.fn();

    const bar = createRestoreBar({
      site: "generic",
      message: "Recovered unsent draft is ready.",
      onDismiss
    });

    bar.mount(dom.window.document);
    bar.element.dispatchEvent(new dom.window.MouseEvent("mouseenter", { bubbles: true }));
    await vi.advanceTimersByTimeAsync(5000);

    expect(onDismiss).not.toHaveBeenCalled();

    bar.element.dispatchEvent(new dom.window.MouseEvent("mouseleave", { bubbles: true }));
    await vi.advanceTimersByTimeAsync(4999);
    expect(onDismiss).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
