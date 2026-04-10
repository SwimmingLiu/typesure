import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

describe("manifest defaults", () => {
  it("uses Command+MacCtrl+D for restore-latest-draft on macOS", () => {
    const manifestPath = path.resolve(
      process.cwd(),
      "browser-extension/src/manifest.json"
    );
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));

    expect(
      manifest.commands["restore-latest-draft"].suggested_key.mac
    ).toBe("Command+MacCtrl+D");
  });
});
