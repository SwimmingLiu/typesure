import { createDraftDatabase } from "../storage/indexed-db.js";

const SITE_BY_HOST = {
  "claude.ai": "claude",
  "chat.openai.com": "chatgpt",
  "chatgpt.com": "chatgpt",
  "gemini.google.com": "gemini"
};

export function getSiteFromUrl(url) {
  if (!url) {
    return null;
  }

  try {
    return SITE_BY_HOST[new URL(url).hostname] ?? null;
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
