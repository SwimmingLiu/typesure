## Context

TypeSure already has a browser extension wedge that protects unsent AI drafts on the web. The next product surface is desktop, but the desktop MVP must stay trustworthy: it cannot depend on dangerous system-wide capture, and it cannot become a hard dependency for browser recovery.

The desktop MVP is constrained by several realities:

- Users want a local recovery center for desktop workflows, even when no browser tab is involved.
- The most valuable desktop behavior can be delivered without Accessibility or Input Monitoring permissions.
- The app needs multiple coordinated surfaces, tray, vault, compose, and quick restore, plus local persistence and global shortcuts.
- The browser extension may later mirror into desktop storage, but that must remain optional and asynchronous.

## Goals / Non-Goals

**Goals:**
- Add a macOS-first desktop app that exposes four surfaces: tray, vault, compose, and quick restore.
- Persist desktop drafts locally with restart durability and Markdown-safe plain-text handling.
- Provide a fast keyboard-driven restore flow that copies a recent draft without navigating the full vault.
- Keep the desktop architecture ready for later browser mirroring without making browser recovery depend on desktop runtime.

**Non-Goals:**
- Automatic capture from arbitrary desktop apps in this change.
- Accessibility-based scraping, Terminal capture, or automatic reinsertion into third-party apps.
- Cloud sync, multi-device history, or rich text editing.
- A sprawling settings hierarchy or desktop note-taking workspace.

## Decisions

### 1. Build the desktop MVP as a Tauri 2 utility app
- **Decision:** Use Tauri 2 as the desktop shell, with a lightweight web UI and local plugins for tray, global shortcuts, store, and SQLite.
- **Why:** TypeSure Desktop is a quiet utility, not a heavyweight always-open application. Tauri fits the product shape better than Electron, while still providing the required native primitives.
- **Alternatives considered:**
  - Electron: rejected as the default because the MVP should be small, quick to launch, and low-overhead.
  - Native AppKit/Swift first: rejected because it slows iteration and reduces leverage from the existing TypeScript-heavy codebase.

### 2. Treat Compose as the primary desktop wedge
- **Decision:** Make the first desktop value proposition explicit: write safely in TypeSure Compose, then copy into the target AI app.
- **Why:** Compose solves the highest-value desktop trust problem without requiring system permissions, and it gives the product a credible, immediately shippable desktop use case.
- **Alternatives considered:**
  - Start with desktop app-wide capture: rejected because it creates trust, permissions, and compatibility risks before product value is proven.
  - Start with vault only: rejected because a passive history viewer is weaker than an active safe-writing surface.

### 3. Keep the desktop information architecture shallow
- **Decision:** Use four user-facing surfaces only: tray, vault, compose, and quick restore. Keep settings tiny and avoid nested navigation.
- **Why:** TypeSure is utility software. The user should be able to understand the entire desktop product in minutes, and every major action should be one or two steps away.
- **Alternatives considered:**
  - Workspace-like app with folders/projects/settings trees: rejected because it dilutes the recovery utility mental model.
  - All functionality crammed into a single window: rejected because compose and quick restore have different interaction models and focus expectations.

### 4. Store desktop drafts locally in SQLite and lightweight preferences in a key-value store
- **Decision:** Use SQLite for drafts and versions, and a small settings store for preferences like launch-at-login and shortcuts metadata.
- **Why:** SQLite gives durable local storage, fast search/filter operations, and a clean path to later browser mirroring. Preferences do not need the weight of the relational store.
- **Alternatives considered:**
  - JSON-file-only persistence: rejected because the vault already needs queryable state and version-friendly structure.
  - Use one store for both drafts and settings: rejected because it mixes recovery-critical data with simple preference flags.

### 5. Make browser-to-desktop integration optional and asynchronous
- **Decision:** Do not make desktop runtime part of browser recovery. Later browser mirroring will be best-effort and non-blocking.
- **Why:** The browser extension already has its own durability model. Requiring the desktop process to be alive would weaken the reliability story and create cross-surface coupling.
- **Alternatives considered:**
  - Desktop as the source of truth for all drafts: rejected because it introduces avoidable failure modes.
  - No planned bridge at all: rejected because a unified local recovery center is still strategically valuable later.

## Risks / Trade-offs

- **[Compose-first may feel narrower than “desktop capture”]** → Mitigation: position it clearly as the safe desktop wedge and reserve manual snapshot for a later explicit phase.
- **[Multiple windows can create state-sync bugs]** → Mitigation: keep one instance per window type and route all draft mutations through shared repository/domain layers.
- **[Quick Restore can become a second vault if overloaded]** → Mitigation: keep it keyboard-first, transient, and copy-oriented only.
- **[SQLite + Tauri plugin stack adds setup complexity]** → Mitigation: lock the plugin set early and keep the desktop MVP’s data model small.
- **[Future browser mirroring could tempt tighter coupling]** → Mitigation: enforce the non-blocking boundary in both design docs and command contracts from the start.

## Migration Plan

1. Create the desktop app shell with tray and three window types.
2. Add local SQLite schema and repository layers for drafts and versions.
3. Implement Compose first, including autosave, reopen-last-draft, and copy flow.
4. Implement Vault list/detail/search over the same repository.
5. Implement Quick Restore on top of recent-drafts queries and clipboard copy.
6. Defer browser mirroring to a later change; do not partially wire it into this MVP.

Rollback strategy:

- Desktop MVP ships independently of the browser extension, so rollback is isolated to the desktop branch or release.
- If a surface proves unstable, disable that surface behind app-level feature flags while keeping Compose and Vault intact.

## Open Questions

- Whether the desktop UI should use React from day one or start with a smaller plain-TS view layer still depends on the desired implementation speed versus dependency surface.
- Whether “favorite” should land in MVP or immediately after depends on how much UI complexity is acceptable in the first vault iteration.
- Whether the quick restore shortcut should default to a system-wide key that mirrors the browser shortcut conventions, or use a desktop-specific default, still needs a final product decision during implementation.
