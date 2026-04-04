import { beforeEach, describe, expect, it } from "vitest";

import { listDrafts, resetDesktopState, saveComposeDraft } from "../lib/repository";
import { exportDesktopSettings, resetDesktopSettings, setDesktopSetting } from "../lib/settings";

describe("desktop local reset", () => {
  beforeEach(async () => {
    await resetDesktopState();
    await resetDesktopSettings();
  });

  it("clears desktop drafts and resets settings", async () => {
    await saveComposeDraft({
      draftId: crypto.randomUUID(),
      text: "reset me"
    });
    await setDesktopSetting("lastOpenedWindow", "compose");

    await resetDesktopState();
    await resetDesktopSettings();

    expect(await listDrafts()).toHaveLength(0);
    expect((await exportDesktopSettings()).lastOpenedWindow).toBe("vault");
  });
});
