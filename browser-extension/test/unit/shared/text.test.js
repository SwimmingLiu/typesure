import { describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";

import {
  normalizeText,
  readComposerText,
  writeComposerText
} from "../../../src/shared/text.js";

describe("shared text helpers", () => {
  it("preserves trailing markdown spaces and blank lines in textarea values", () => {
    const dom = new JSDOM("<!doctype html><html><body></body></html>");
    const textarea = dom.window.document.createElement("textarea");
    textarea.value = "# Title\n\nline with hard break  \n    code block";

    expect(readComposerText(textarea)).toBe(
      "# Title\n\nline with hard break  \n    code block"
    );
  });

  it("preserves visual line breaks when reading contenteditable blocks", () => {
    const dom = new JSDOM("<!doctype html><html><body></body></html>");
    const composer = dom.window.document.createElement("div");
    composer.setAttribute("contenteditable", "true");
    composer.innerHTML = [
      "<div># Title</div>",
      "<div></div>",
      "<div>- item one</div>",
      "<div>    code block</div>"
    ].join("");

    expect(readComposerText(composer)).toBe(
      "# Title\n\n- item one\n    code block"
    );
  });

  it("round-trips multiline markdown content through contenteditable restore", () => {
    const dom = new JSDOM("<!doctype html><html><body></body></html>");
    const composer = dom.window.document.createElement("div");
    composer.setAttribute("contenteditable", "true");
    const markdown = "# Header\n\n- item one\n- item two  \n\n    const x = 1;";

    writeComposerText(composer, markdown);

    expect(readComposerText(composer)).toBe(markdown);
  });

  it("does not trim trailing formatting spaces during normalization", () => {
    expect(normalizeText("line with hard break  \n")).toBe(
      "line with hard break  \n"
    );
  });
});
