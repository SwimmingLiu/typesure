export const KNOWN_SITE_BY_HOST = {
  "claude.ai": "claude",
  "chat.openai.com": "chatgpt",
  "chatgpt.com": "chatgpt",
  "gemini.google.com": "gemini"
};

export function resolveSiteKeyFromHostname(hostname) {
  if (!hostname) {
    return null;
  }

  return KNOWN_SITE_BY_HOST[hostname] ?? hostname;
}

export function getDraftSiteKey(adapterSite, hostname) {
  if (!adapterSite) {
    return resolveSiteKeyFromHostname(hostname);
  }

  if (adapterSite === "generic") {
    return resolveSiteKeyFromHostname(hostname);
  }

  return adapterSite;
}
