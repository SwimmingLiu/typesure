import { createDraftDatabase } from "../storage/indexed-db.js";
import { resolveSiteKeyFromHostname } from "../shared/sites.js";

export function getSiteFromUrl(url) {
  if (!url) {
    return null;
  }

  try {
    const parsed = new URL(url);
    if (!["http:", "https:"].includes(parsed.protocol)) {
      return null;
    }

    return resolveSiteKeyFromHostname(parsed.hostname);
  } catch {
    return null;
  }
}

export function pickLatestRecoverableDraft(drafts, site) {
  return (
    drafts
      .filter((draft) => draft.site === site)
      .filter((draft) => draft.status !== "submitted")
      .sort((left, right) => (right.updatedAt ?? 0) - (left.updatedAt ?? 0))[0] ?? null
  );
}

export async function handleShortcutCommand(
  command,
  {
    db = createDraftDatabase(),
    tabsApi = chrome.tabs
  } = {}
) {
  if (command !== "restore-latest-draft") {
    return {
      ok: false,
      action: "ignored"
    };
  }

  const [activeTab] = await tabsApi.query({
    active: true,
    currentWindow: true
  });

  if (!activeTab?.id) {
    return {
      ok: false,
      action: "restore",
      reason: "no_active_tab"
    };
  }

  const site = getSiteFromUrl(activeTab.url);
  if (!site) {
    return {
      ok: false,
      action: "restore",
      reason: "unsupported_site"
    };
  }

  const draft = pickLatestRecoverableDraft(await db.listDraftHeads(), site);
  if (!draft) {
    return {
      ok: false,
      action: "restore",
      reason: "no_draft"
    };
  }

  let response = null;
  try {
    response = await tabsApi.sendMessage(activeTab.id, {
      type: "typesure:restore-draft",
      mode: "restore",
      sessionKey: draft.sessionKey
    });
  } catch {
    response = null;
  }

  return {
    ok: Boolean(response?.ok),
    action: "restore",
    sessionKey: draft.sessionKey
  };
}
