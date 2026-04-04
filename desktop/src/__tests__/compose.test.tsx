import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

import { ComposeSurface } from "../surfaces/ComposeSurface";
import { resetDesktopState } from "../lib/repository";

vi.mock("../lib/clipboard", () => ({
  copyTextToClipboard: vi.fn().mockResolvedValue(undefined)
}));

describe("compose surface", () => {
  beforeEach(async () => {
    await resetDesktopState();
  });

  it("autosaves markdown text after idle", async () => {
    render(<ComposeSurface />);

    const editor = await screen.findByPlaceholderText(
      "Start writing your prompt, spec, or Markdown draft..."
    );

    fireEvent.change(editor, {
      target: {
        value: "## markdown\n\n### markdown测试\n\n格式测试"
      }
    });
    await new Promise((resolve) => window.setTimeout(resolve, 800));

    expect(screen.getByText(/Saved/i)).toBeTruthy();
  }, 10000);

  it("restores the last unfinished compose draft after remount", async () => {
    const { unmount } = render(<ComposeSurface />);

    const editor = await screen.findByPlaceholderText(
      "Start writing your prompt, spec, or Markdown draft..."
    );

    fireEvent.change(editor, {
      target: {
        value: "Recovered after remount"
      }
    });
    await new Promise((resolve) => window.setTimeout(resolve, 800));

    unmount();
    render(<ComposeSurface />);

    const restoredEditor = await screen.findByPlaceholderText(
      "Start writing your prompt, spec, or Markdown draft..."
    );
    expect((restoredEditor as HTMLTextAreaElement).value).toBe(
      "Recovered after remount"
    );
  }, 10000);
});
