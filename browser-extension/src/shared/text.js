const BLOCK_TAGS = new Set([
  "ADDRESS",
  "ARTICLE",
  "ASIDE",
  "BLOCKQUOTE",
  "DD",
  "DIV",
  "DL",
  "DT",
  "FIELDSET",
  "FIGCAPTION",
  "FIGURE",
  "FOOTER",
  "FORM",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "HEADER",
  "HR",
  "LI",
  "MAIN",
  "NAV",
  "OL",
  "P",
  "PRE",
  "SECTION",
  "TABLE",
  "TR",
  "TD",
  "TH",
  "UL"
]);

export function normalizeText(text) {
  if (text == null) {
    return "";
  }

  return String(text)
    .replace(/\r\n/g, "\n")
    .replace(/\u00A0/g, " ")
    .replace(/[\u200B-\u200D\uFEFF]/g, "");
}

export function isBlankText(text) {
  return normalizeText(text).trim().length === 0;
}

function readContentEditableText(composer) {
  const lines = [];
  let currentLine = "";

  function flushLine() {
    lines.push(currentLine);
    currentLine = "";
  }

  function visit(node, { isRoot = false } = {}) {
    if (node.nodeType === node.TEXT_NODE) {
      currentLine += node.nodeValue ?? "";
      return;
    }

    if (node.nodeType !== node.ELEMENT_NODE) {
      return;
    }

    const element = /** @type {HTMLElement} */ (node);
    if (element.tagName === "BR") {
      flushLine();
      return;
    }

    const isBlock = !isRoot && BLOCK_TAGS.has(element.tagName);
    const lineCountBefore = lines.length;
    const lineTextBefore = currentLine;

    for (const child of element.childNodes) {
      visit(child);
    }

    if (isBlock) {
      const blockProducedLine = lines.length > lineCountBefore;
      const blockProducedText = currentLine !== lineTextBefore;

      if (blockProducedLine || blockProducedText) {
        flushLine();
      } else {
        lines.push("");
      }
    }
  }

  visit(composer, { isRoot: true });
  if (currentLine || !lines.length) {
    lines.push(currentLine);
  }

  while (lines.length > 1 && lines.at(-1) === "") {
    lines.pop();
  }

  return normalizeText(lines.join("\n"));
}

function writeContentEditableText(composer, text) {
  const value = normalizeText(text);
  const document = composer.ownerDocument;
  const preserveVisibleSpaces = (line) =>
    line
      .replace(/^ +/g, (spaces) => "\u00A0".repeat(spaces.length))
      .replace(/ +$/g, (spaces) => "\u00A0".repeat(spaces.length))
      .replace(/ {2,}/g, (spaces) => ` ${"\u00A0".repeat(spaces.length - 1)}`);

  const selection = document.getSelection?.();
  const range = document.createRange?.();
  if (typeof document.execCommand === "function" && selection && range) {
    try {
      composer.focus?.();
      range.selectNodeContents(composer);
      selection.removeAllRanges();
      selection.addRange(range);

      const inserted = document.execCommand("insertText", false, value);
      if (inserted && readContentEditableText(composer) === value) {
        return true;
      }
    } catch {
      // Fall back to DOM-based writing below.
    }
  }

  composer.replaceChildren();
  if (!value) {
    return false;
  }

  value.split("\n").forEach((line, index, lines) => {
    if (line) {
      composer.append(document.createTextNode(preserveVisibleSpaces(line)));
    }

    if (index < lines.length - 1) {
      composer.append(document.createElement("br"));
    }
  });

  return false;
}

export function readComposerText(composer) {
  if (!composer) {
    return "";
  }

  if ("value" in composer) {
    return normalizeText(composer.value);
  }

  return readContentEditableText(composer);
}

export function writeComposerText(composer, text) {
  if (!composer) {
    return false;
  }

  if ("value" in composer) {
    composer.value = text;
    return false;
  }

  return writeContentEditableText(composer, text);
}

export function textChanged(previousText, nextText) {
  return normalizeText(previousText) !== normalizeText(nextText);
}
