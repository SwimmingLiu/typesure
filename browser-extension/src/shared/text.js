export function normalizeText(text) {
  if (text == null) {
    return "";
  }

  return String(text)
    .replace(/\r\n/g, "\n")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .trimEnd();
}

export function readComposerText(composer) {
  if (!composer) {
    return "";
  }

  if ("value" in composer) {
    return normalizeText(composer.value);
  }

  return normalizeText(composer.textContent ?? "");
}

export function writeComposerText(composer, text) {
  if (!composer) {
    return;
  }

  if ("value" in composer) {
    composer.value = text;
  } else {
    composer.textContent = text;
  }
}

export function textChanged(previousText, nextText) {
  return normalizeText(previousText) !== normalizeText(nextText);
}
