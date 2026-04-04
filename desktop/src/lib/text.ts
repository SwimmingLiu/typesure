export function normalizeDesktopText(text: string | null | undefined): string {
  if (text == null) {
    return "";
  }

  return String(text).replace(/\r\n/g, "\n");
}

export function isBlankDesktopText(text: string | null | undefined): boolean {
  return normalizeDesktopText(text).trim().length === 0;
}

export function deriveTitleHint(text: string | null | undefined): string {
  const normalized = normalizeDesktopText(text);
  const firstMeaningfulLine = normalized
    .split("\n")
    .map((line) => line.trim())
    .find(Boolean);

  if (!firstMeaningfulLine) {
    return "Untitled draft";
  }

  return firstMeaningfulLine.length > 72
    ? `${firstMeaningfulLine.slice(0, 69)}...`
    : firstMeaningfulLine;
}

export function createPreviewText(text: string | null | undefined): string {
  const normalized = normalizeDesktopText(text)
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!normalized) {
    return "No preview available.";
  }

  return normalized.length > 140 ? `${normalized.slice(0, 137)}...` : normalized;
}

export function formatSourceLabel(sourceType: string, sourceHost?: string | null) {
  if (sourceType === "compose") {
    return "Compose";
  }

  if (sourceType === "browser_mirror") {
    return sourceHost ? `Browser · ${sourceHost}` : "Browser";
  }

  return sourceType;
}
