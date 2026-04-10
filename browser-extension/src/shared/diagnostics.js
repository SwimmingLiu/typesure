function sortTimeline(timeline = []) {
  return [...timeline].sort((left, right) => (left.createdAt ?? 0) - (right.createdAt ?? 0));
}

function lastByKind(timeline, kind) {
  return [...timeline].reverse().find((entry) => entry.kind === kind) ?? null;
}

const KEY_EVENT_KINDS = new Set([
  "composer_bound",
  "health_failure",
  "restore_offer",
  "shortcut_command",
  "state_transition",
  "site_disabled",
  "unsupported_context"
]);

export function buildDiagnosticsSummary(exportedState, { eventLimit = 5 } = {}) {
  const timeline = sortTimeline(exportedState?.timeline ?? []);
  const latestComposerBinding = lastByKind(timeline, "composer_bound");
  const latestHealthFailure = lastByKind(timeline, "health_failure");
  const recentEvents = timeline.filter((entry) => KEY_EVENT_KINDS.has(entry.kind)).slice(-eventLimit);

  let status = {
    variant: "neutral",
    label: "No diagnostics captured yet."
  };

  if (
    latestHealthFailure &&
    (!latestComposerBinding ||
      (latestHealthFailure.createdAt ?? 0) >= (latestComposerBinding.createdAt ?? 0))
  ) {
    status = {
      variant: "warning",
      label: `Latest issue: ${latestHealthFailure.reason ?? "unknown_failure"}`
    };
  } else if (latestComposerBinding) {
    status = {
      variant: "healthy",
      label: `Last bound composer: ${latestComposerBinding.composerTag ?? "unknown"}`
    };
  }

  return {
    latestComposerBinding,
    latestHealthFailure,
    recentEvents,
    status
  };
}
