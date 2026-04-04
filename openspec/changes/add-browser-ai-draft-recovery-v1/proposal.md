## Why

Users lose unsent prompts on `claude.ai`, `chat.openai.com`, and `gemini.google.com` because the browser composer is fragile under refresh, accidental clear, SPA remounts, and browser restarts. The repo already has the product and engineering plan; this change turns that reviewed V1 scope into an implementable browser-only feature set.

## What Changes

- Add a Manifest V3 browser extension that supports exactly `claude.ai`, `chat.openai.com`, and `gemini.google.com`.
- Add site adapters that locate the primary composer, derive a stable conversation-bound draft identity, detect submit boundaries, and apply restore actions safely.
- Persist unsent drafts to extension-local IndexedDB with checkpointing, pre-destructive snapshot protection, crash/relaunch recovery, and Simplified Pinyin-safe composition handling.
- Add restore surfaces for inline restore and popup restore, with single-writer ownership and non-empty conflict safeguards to prevent stale overwrite.
- Add adapter operability controls: local event timeline, per-site health checks, and per-site kill-switch when a target SPA drifts or becomes unsafe.
- Exclude generic web capture, desktop Compose, shared vault sync, and public packaging from this V1.

## Capabilities

### New Capabilities
- `browser-draft-capture`: Capture and persist unsent drafts from the supported AI site composers, including destructive-change protection and restart durability.
- `browser-draft-recovery`: Recover saved drafts through inline and popup flows without corrupting current composer content or reviving already-submitted text.
- `site-adapter-operability`: Detect adapter drift, expose local debug signals, and let the user disable a broken site before it causes bad restores.

### Modified Capabilities
- None.

## Impact

- Affects new browser extension code, site adapter contracts, local IndexedDB persistence, restore UI, and browser-side test coverage.
- Introduces no backend APIs and no external cloud dependencies.
- Requires automated contract tests, fixture-page E2E, and manual live-site smoke testing for the three supported sites.
