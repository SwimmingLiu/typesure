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
    expect(summary.recentEvents).toHaveLength(4);
    expect(summary.recentEvents.at(-1)).toMatchObject({
      kind: "restore_offer",
      outcome: "inline"
    });
    expect(summary.status.variant).toBe("healthy");
  });
});
