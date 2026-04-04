import { beforeEach, describe, expect, it } from "vitest";

import {
  clearComposeDraft,
  getOrCreateComposeDraft,
  listDrafts,
  resetDesktopState,
  saveComposeDraft,
  toggleFavorite
} from "../lib/repository";

describe("desktop repository", () => {
  beforeEach(async () => {
    await resetDesktopState();
  });

  it("creates, saves, searches, favorites, and clears compose drafts", async () => {
    const draft = await getOrCreateComposeDraft();

    await saveComposeDraft({
      draftId: draft.draftId,
      text: "## markdown\n\n### markdown测试\n\n格式测试"
    });

    const drafts = await listDrafts();
    expect(drafts).toHaveLength(1);
    expect(drafts[0].titleHint).toBe("## markdown");

    const searchResults = await listDrafts({
      query: "markdown测试"
    });
    expect(searchResults).toHaveLength(1);

    const favoriteDraft = await toggleFavorite(draft.draftId);
    expect(favoriteDraft?.isFavorite).toBe(true);

    const favorites = await listDrafts({
      filter: "favorites"
    });
    expect(favorites).toHaveLength(1);

    await clearComposeDraft(draft.draftId);
    const afterClear = await listDrafts();
    expect(afterClear).toHaveLength(1);
    expect(afterClear[0].currentText).toBe("");
  });
});
