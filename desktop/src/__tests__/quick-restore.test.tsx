import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import { saveComposeDraft, resetDesktopState } from "../lib/repository";
import { QuickRestoreSurface } from "../surfaces/QuickRestoreSurface";

const { hideQuickRestoreWindow, copyTextToClipboard } = vi.hoisted(() => ({
  hideQuickRestoreWindow: vi.fn().mockResolvedValue(undefined),
  copyTextToClipboard: vi.fn().mockResolvedValue(undefined)
}));

vi.mock("../lib/windows", () => ({
  hideQuickRestoreWindow
}));

vi.mock("../lib/clipboard", () => ({
  copyTextToClipboard
}));

describe("quick restore surface", () => {
  beforeEach(async () => {
    await resetDesktopState();
    hideQuickRestoreWindow.mockClear();
    copyTextToClipboard.mockClear();

    await saveComposeDraft({
      draftId: crypto.randomUUID(),
      text: "First draft"
    });
    await saveComposeDraft({
      draftId: crypto.randomUUID(),
      text: "Second draft"
    });
  });

  it("copies the highlighted recent draft on Enter", async () => {
    render(<QuickRestoreSurface />);

    const input = await screen.findByPlaceholderText("Search recent drafts...");
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });

    await waitFor(() => {
      expect(copyTextToClipboard).toHaveBeenCalled();
      expect(hideQuickRestoreWindow).toHaveBeenCalled();
    });
  });
});
