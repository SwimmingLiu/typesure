## Context

The repository does not yet contain implementation code for TypeSure, only the product and engineering planning documents. The reviewed V1 scope is intentionally narrow: a browser-only Manifest V3 extension that protects unsent drafts on `claude.ai`, `chat.openai.com`, and `gemini.google.com`, with implementation starting from a single-site Claude vertical slice before expanding to the other two adapters.

The change is constrained by several realities:
- The target sites are hostile SPAs that remount composers, change DOM structure, and blur the boundary between draft state and submitted messages.
- The browser extension must survive page refresh, browser restart, accidental clear, and extension cold-start without relying on a desktop companion or cloud storage.
- Restore logic must bias toward safety, because a stale restore into the wrong conversation is worse than failing closed.

## Goals / Non-Goals

**Goals:**
- Implement a browser extension that captures unsent drafts on the three supported AI sites.
- Persist drafts locally in IndexedDB with destructive-change protection and restart durability.
- Restore drafts through safe inline and popup flows with explicit conflict handling.
- Detect adapter drift and provide site-level operability controls for self-dogfooding.
- Define an implementation sequence that proves the vertical slice on Claude before widening support.

**Non-Goals:**
- Generic web capture beyond the three supported sites.
- Desktop Compose, desktop capture, shared vault, or browser-desktop synchronization.
- Public packaging, store submission, or notarized distribution in this change.
- Rich text, attachments, incognito/private-mode support, or unverified IMEs beyond macOS Simplified Pinyin.

## Decisions

### 1. Build one browser app with a shared engine and explicit site adapters
- **Decision:** Create a single browser extension app with a shared draft engine and explicit adapters for Claude, ChatGPT, and Gemini.
- **Why:** The shared engine keeps draft lifecycle, state transitions, storage, and restore policies consistent, while explicit adapters keep site-specific DOM and submit rules testable instead of heuristic-heavy.
- **Alternatives considered:**
  - Generic DOM tracker for all sites: rejected because it increases false positives and weakens submit/restore correctness.
  - Three independent implementations: rejected because it duplicates critical draft logic and makes regression control harder.

### 2. Use site-owned draft identity, not generic page identity
- **Decision:** Define draft identity as `site + account_scope + conversation_key + composer_slot`, with temporary fallback identity only before a stable conversation key exists.
- **Why:** URL or tab identity is too weak for multi-tab and SPA remount cases. A site-owned identity gives a better foundation for dedupe, ownership, and wrong-thread protection.
- **Alternatives considered:**
  - `tab + url + fingerprint`: rejected because it cannot safely distinguish same-conversation multi-tab use or pre/post-conversation transitions.
  - Pure DOM path fingerprint: rejected because SPA remounts break it too easily.

### 3. Route all browser events through an explicit reducer and state machine
- **Decision:** Normalize browser events into actions and run them through a reducer-backed state machine.
- **Why:** This makes `tracking`, `dirty`, `composing`, `submitted`, and `abandoned` transitions observable and testable, which is essential for reliable restore behavior.
- **Alternatives considered:**
  - Direct listener mutation: rejected because it creates implicit behavior and makes lifecycle bugs difficult to debug.
  - Reactive stream abstraction: rejected because it adds unnecessary framework complexity to an otherwise small V1.

### 4. Keep persistence local to the extension
- **Decision:** Use IndexedDB as the only persistence layer in V1.
- **Why:** Extension-local persistence reduces moving parts, survives restart, and avoids the complexity of a desktop bridge or shared local vault.
- **Alternatives considered:**
  - Desktop sync or local loopback service: rejected because it adds failure modes without increasing V1 user value.
  - `chrome.storage.local` only: rejected as the primary store because IndexedDB is a better fit for versioned draft history and future schema evolution.

### 5. Fail safe on restore conflicts and adapter drift
- **Decision:** Only allow one-click restore into an empty composer owned by the current writer lease. When the composer is non-empty or the adapter health check fails, downgrade to explicit user actions (`Copy`, `Compare/Replace`) or disable the site.
- **Why:** Preventing stale overwrite is more important than aggressive restore automation.
- **Alternatives considered:**
  - Last-write-wins auto-restore: rejected because it can corrupt active work.
  - Silent background retries after adapter breakage: rejected because unsafe restore behavior must be visible and killable.

### 6. Build and test as a vertical slice
- **Decision:** Implement Claude end-to-end first, then harden lifecycle and extend the adapter contract to ChatGPT and Gemini.
- **Why:** This lowers integration risk, proves the draft engine under one hostile SPA, and avoids spreading design mistakes across three adapters at once.
- **Alternatives considered:**
  - Build all three adapters in parallel from day one: rejected because it increases blast radius before the engine and lifecycle model are stable.

## Risks / Trade-offs

- **[SPA DOM drift]** Site DOM changes can break composer detection or submit boundaries. → Mitigation: adapter health checks, contract tests, local event timeline, and per-site kill-switch.
- **[MV3 lifecycle brittleness]** Service worker suspension or content script reinjection can create gaps in coordination. → Mitigation: keep capture and defensive flush in the content script, use cold-start restore from IndexedDB, and test lifecycle scenarios explicitly.
- **[Identity churn]** Temporary drafts can split or duplicate when a conversation key appears late. → Mitigation: define temporary-to-stable promotion and dedupe rules before implementation.
- **[Restore corruption]** Aggressive restore can overwrite active text or revive submitted content. → Mitigation: single-writer lease, empty-composer requirement for one-click restore, and explicit conflict UI.
- **[Self-use scope]** V1 distribution is optimized for self-dogfooding, not external install polish. → Mitigation: keep build steps local and mark public packaging as deferred work.

## Migration Plan

1. Create the browser extension app skeleton and shared draft engine.
2. Implement the Claude vertical slice with persistence, restore, observability, and tests.
3. Validate the Claude slice locally using fixture E2E and live-site smoke.
4. Extend the stable adapter contract to ChatGPT and Gemini.
5. Re-run cross-site regression, including restart recovery and Simplified Pinyin flows.
6. Roll back by disabling the affected site via kill-switch or removing the extension build if a site-specific regression is unsafe.

## Open Questions

- Exact derivation of `account_scope` per supported site still needs to be pinned during implementation discovery.
- The final placement of reset/export controls inside popup or options UI is not yet specified.
- Private browsing/incognito support is intentionally out of scope, but the product copy should say that explicitly once UI work begins.
