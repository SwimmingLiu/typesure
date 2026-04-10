import { describe, expect, it } from "vitest";

import { buildDiagnosticsSummary } from "../../../src/shared/diagnostics.js";

describe("diagnostics summary", () => {
  it("surfaces the latest binding, latest failure, and recent key events", () => {
    const summary = buildDiagnosticsSummary({
      draftHeads: [],
      checkpoints: [],
      siteSettings: [],
      writerLeases: [],
      timeline: [
        {
          id: "timeline:1",
          kind: "composer_bound",
          site: "generic",
          sessionKey: "generic::1",
          createdAt: 100,
          composerTag: "DIV",
          composerRole: "textbox",
          inFrame: false,
          inShadowTree: false
        },
        {
          id: "timeline:2",
          kind: "health_failure",
          site: "generic",
          sessionKey: "generic::1",
          createdAt: 200,
          reason: "composer_not_found"
        },
        {
          id: "timeline:3",
          kind: "composer_bound",
          site: "generic",
          sessionKey: "generic::2",
          createdAt: 300,
          composerTag: "TEXTAREA",
          composerRole: "textbox",
          inFrame: true,
          inShadowTree: true
        },
        {
          id: "timeline:4",
          kind: "restore_offer",
          site: "generic",
          sessionKey: "generic::2",
          createdAt: 400,
          outcome: "inline"
        },
        {
          id: "timeline:5",
          kind: "shortcut_command",
          site: "generic",
          createdAt: 500,
          command: "restore-latest-draft",
          outcome: "no_draft"
        }
      ]
    });

    expect(summary.latestComposerBinding).toMatchObject({
      composerTag: "TEXTAREA",
      inFrame: true,
      inShadowTree: true
    });
    expect(summary.latestHealthFailure).toMatchObject({
      reason: "composer_not_found",
      createdAt: 200
    });
    expect(summary.recentEvents).toHaveLength(5);
    expect(summary.recentEvents.at(-1)).toMatchObject({
      kind: "shortcut_command",
      outcome: "no_draft"
    });
    expect(summary.status.variant).toBe("healthy");
  });
});
