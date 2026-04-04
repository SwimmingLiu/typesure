import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { resetDesktopState, saveComposeDraft } from "../lib/repository";
import { VaultSurface } from "../surfaces/VaultSurface";

const { copyTextToClipboard } = vi.hoisted(() => ({
  copyTextToClipboard: vi.fn().mockResolvedValue(undefined)
}));

vi.mock("../lib/clipboard", () => ({
  copyTextToClipboard
}));

vi.mock("../lib/windows", () => ({
  showComposeWindow: vi.fn().mockResolvedValue(undefined),
  showQuickRestoreWindow: vi.fn().mockResolvedValue(undefined)
}));

describe("vault surface", () => {
  beforeEach(async () => {
    await resetDesktopState();
    copyTextToClipboard.mockClear();

    await saveComposeDraft({
      draftId: crypto.randomUUID(),
      text: "Vault copy target"
    });
  });

  it("copies the selected draft from the detail panel", async () => {
    render(<VaultSurface />);

    const copyButton = await screen.findByRole("button", { name: "Copy" });
    await userEvent.click(copyButton);

    await waitFor(() => {
      expect(copyTextToClipboard).toHaveBeenCalledWith("Vault copy target");
    });
  });
});
