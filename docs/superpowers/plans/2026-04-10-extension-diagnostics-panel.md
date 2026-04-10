# Extension Diagnostics Panel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a diagnostics panel in the browser extension settings page so users can see recent binding health, recent failures, and the latest key timeline events when capture appears to stop working.

**Architecture:** Emit one structured `composer_bound` timeline event from the content controller whenever a new composer is successfully bound, then derive a compact diagnostics summary from exported local state and render it in the settings page. Keep popup unchanged so recovery remains the primary flow there.

**Tech Stack:** MV3 extension content script, local storage/indexed DB export, Vitest, Playwright

---

### Task 1: Add failing diagnostics tests

**Files:**
- Create: `browser-extension/test/unit/shared/diagnostics.test.js`
- Modify: `browser-extension/test/unit/content/controller.test.js`
- Create: `browser-extension/test/e2e/options-diagnostics.spec.js`

- [ ] Add a unit test that expects a diagnostics summary helper to surface the latest bound composer metadata, latest health failure, and a capped recent event list from exported state.
- [ ] Add a controller unit test that expects successful startup to emit a `composer_bound` timeline event with composer metadata.
- [ ] Add a real-extension e2e test that opens `options.html` and expects the diagnostics panel to show an iframe or shadow binding entry after exercising the corresponding page.

### Task 2: Implement diagnostics data plumbing

**Files:**
- Create: `browser-extension/src/shared/diagnostics.js`
- Modify: `browser-extension/src/content/controller.js`

- [ ] Implement a diagnostics summary helper over `exportAll()` payloads.
- [ ] Emit a deduplicated `composer_bound` timeline event from the controller with non-sensitive composer metadata.

### Task 3: Render diagnostics in settings

**Files:**
- Modify: `browser-extension/src/options.html`
- Modify: `browser-extension/src/options.css`
- Modify: `browser-extension/src/options/index.js`

- [ ] Add a new diagnostics section to settings.
- [ ] Render latest health status, latest failure, latest binding, and recent key events.
- [ ] Keep export/reset controls working as before.

### Task 4: Verify

**Files:**
- Verify: `browser-extension/test/unit/**/*.test.js`
- Verify: `browser-extension/test/e2e/**/*.spec.js`

- [ ] Run targeted unit tests for diagnostics and controller changes.
- [ ] Run the new real-extension diagnostics e2e.
- [ ] Run full `npm test`, `npm run build`, and `npm run test:e2e`.
