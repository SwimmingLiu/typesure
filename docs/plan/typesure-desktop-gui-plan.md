# TypeSure Desktop GUI Plan

Status: Draft  
Date: 2026-04-04  
Scope: Post-browser-extension desktop planning  
Primary platform: macOS

## Why This Exists

Browser protection is now real. TypeSure can already protect AI-style web inputs through the extension.

The desktop GUI is the next surface, but it should not be treated as "the thing that magically captures every app". That framing is wrong and leads straight into a trust and permissions mess.

The desktop app should do three jobs first:

1. Give the user a trusted local recovery center
2. Offer a safe compose surface for high-risk desktop AI clients
3. Provide a global restore entry point from anywhere on the desktop

That is enough to create real value without turning v1 desktop into a system-wide keylogger-shaped product.

## Product Positioning

TypeSure Desktop is not:

- a universal text monitor
- a background recorder for every macOS input field
- a desktop-only replacement for the browser extension

TypeSure Desktop is:

- a local draft vault
- a menu bar utility
- a safe compose window
- a quick restore palette
- an optional future bridge for browser draft mirroring

## User Promise

For desktop, the promise should be:

"If you are working in a high-risk desktop AI app, you can either recover from the local vault or write safely in TypeSure Compose first."

That is much more credible than:

"We capture all your desktop typing automatically."

## Recommended Scope

### Phase 1: Desktop Vault + Compose

Ship a small menu bar app with four surfaces:

1. **Menu Bar Entry**
   Opens the app, shows recent drafts, and exposes pause/export/reset controls.

2. **Draft Vault**
   A searchable list of recent drafts with preview, source metadata, copy, delete, and pin/favorite behavior.

3. **Compose Window**
   A dedicated safe writing surface for users who do not trust a desktop AI app's input box.

4. **Quick Restore Palette**
   A global shortcut that opens a small recoverable-drafts picker from anywhere.

Phase 1 deliberately excludes:

- automatic capture from arbitrary desktop apps
- Accessibility-based scraping
- Terminal capture
- automatic insertion back into third-party desktop apps

### Phase 2: Browser Mirror Into Desktop Vault

After the desktop app is stable on its own, add an **optional asynchronous mirror** from the browser extension into the desktop vault.

Important boundary:

- the browser extension must remain fully functional without the desktop app
- desktop mirroring is additive, never a dependency

This gives the user one trusted recovery center without making browser recovery depend on the desktop process being alive.

### Phase 3: Manual Snapshot For Selected Apps

If real usage shows enough demand, add an opt-in manual snapshot flow:

- user places cursor in a target app
- user presses global shortcut
- TypeSure attempts a best-effort snapshot of the focused input

This is not background capture. It is a user-triggered action, with explicit permission and clear support-level messaging.

## Product Surfaces

### 1. Menu Bar App

Why menu bar first:

- TypeSure is utility software, not a destination app
- it should stay one click away, but mostly quiet
- users need quick access to recent drafts and controls

Menu contents:

- Open Vault
- Open Compose
- Open Quick Restore
- Pause Saving
- Export Local Data
- Reset Local Data
- Quit

### 2. Draft Vault

The vault should feel like a recovery inbox, not a filesystem browser.

Views:

- Recent
- Search results
- Favorites
- Draft detail

Each draft row should show:

- title or first line
- source type: browser / compose / manual snapshot
- source app or host
- updated time
- short preview

Detail view should support:

- copy full text
- copy selection
- delete
- pin/favorite
- reveal metadata

### 3. Compose Window

Compose is the most important desktop feature.

It solves the hardest desktop trust problem without needing system permissions:

- user writes in TypeSure first
- TypeSure autosaves locally while writing
- user copies or pastes into the target AI client when ready

Compose requirements:

- autosave on idle
- reopen last unfinished draft
- multiple drafts/tabs later, single draft first
- plain text first, preserve whitespace and Markdown formatting
- obvious "Copy" and "Clear" actions

### 4. Quick Restore Palette

This is the desktop equivalent of the extension popup.

User flow:

1. Press global shortcut
2. Palette appears centered or near screen top
3. Search or arrow through recent drafts
4. Enter copies draft, or opens full detail

This should be optimized for speed, not browsing depth.

## Technical Recommendation

### Recommendation: Tauri 2 + TypeScript + SQLite

Recommended stack:

- **Tauri 2** for the desktop shell
- **TypeScript** for shared logic quality
- **SQLite** for local draft storage
- simple web UI stack inside Tauri, lightweight React or plain TS UI are both acceptable

Why Tauri:

- better fit for a small local utility than Electron
- first-class desktop primitives for tray, windows, shortcuts, storage, and plugins
- lower runtime footprint for a menu bar app

Electron is still a valid fallback, but it should be treated as Plan B if:

- plugin/platform behavior in Tauri becomes a blocker
- a specific desktop integration requires Electron-specific behavior later

### Why Not Start With Electron

Electron would work. The problem is fit.

TypeSure Desktop is supposed to be:

- always available
- visually light
- fast to open
- quiet in resource usage

For that product shape, Tauri is the cleaner default.

## Storage Model

### Local Database

Use SQLite for the desktop vault.

Suggested logical tables:

#### `drafts`

- `draft_id`
- `source_type` (`compose`, `browser_mirror`, `manual_snapshot`)
- `source_app`
- `source_host`
- `title_hint`
- `current_text`
- `last_non_empty_text`
- `created_at`
- `updated_at`
- `status`
- `is_favorite`

#### `draft_versions`

- `version_id`
- `draft_id`
- `text`
- `reason`
- `created_at`

#### `settings`

- `key`
- `value_json`

### Retention

Reasonable defaults:

- active drafts: keep until deleted
- browser mirrored drafts: 7 days default
- manual snapshots: 7 days default
- deleted drafts: hard delete first, trash later if needed

## Integration Boundary With Browser Extension

The browser extension already has its own local durability.

Desktop integration should therefore be:

- **optional**
- **asynchronous**
- **non-blocking**

Recommended bridge options:

1. Loopback localhost service from desktop app
2. Native Messaging host

My recommendation is to start with **localhost loopback** for development simplicity, then evaluate Native Messaging once the protocol is stable.

Bridge rules:

- if desktop app is not running, browser keeps working
- if bridge fails, browser keeps working
- desktop mirror is best-effort only
- browser recovery never waits on desktop acknowledgment

## Architecture

```mermaid
flowchart LR
    subgraph Browser
        EXT["Browser Extension"]
        BDB["Extension Local Storage"]
    end

    subgraph Desktop
        TRAY["Menu Bar App"]
        VAULT["Draft Vault UI"]
        COMPOSE["Compose Window"]
        PALETTE["Quick Restore Palette"]
        BRIDGE["Local Bridge Service"]
        DB["SQLite Draft DB"]
    end

    EXT --> BDB
    EXT -. optional mirror .-> BRIDGE
    BRIDGE --> DB
    TRAY --> VAULT
    TRAY --> COMPOSE
    TRAY --> PALETTE
    VAULT --> DB
    COMPOSE --> DB
    PALETTE --> DB
```

## User Flows

### Flow A: Safe Compose

```mermaid
flowchart TD
    A["User opens Compose"] --> B["Writes draft in TypeSure"]
    B --> C["Autosave to local SQLite"]
    C --> D["User copies text"]
    D --> E["Paste into desktop AI app"]
```

### Flow B: Quick Restore

```mermaid
flowchart TD
    A["User presses global shortcut"] --> B["Quick Restore Palette opens"]
    B --> C["User chooses recent draft"]
    C --> D["Copy to clipboard or open detail"]
```

### Flow C: Browser Mirror

```mermaid
flowchart TD
    A["Browser extension saves local draft"] --> B["Desktop app is running?"]
    B -->|No| C["Nothing else happens"]
    B -->|Yes| D["Draft mirrored through local bridge"]
    D --> E["Desktop vault shows browser-origin draft"]
```

## Permissions Strategy

Phase 1 desktop should require no scary system permissions.

That means:

- no Accessibility permission
- no Input Monitoring permission
- no screen recording

Only when manual snapshot enters scope should Accessibility even be discussed, and it should be:

- off by default
- explicitly explained
- enabled by user
- scoped as best-effort, not guaranteed

## Milestones

### Milestone 1: Desktop Skeleton

- Tauri shell
- menu bar app
- SQLite wiring
- empty vault screen
- app settings and export/reset

### Milestone 2: Compose

- autosaving compose window
- reopen last unfinished draft
- copy action
- draft list integration

### Milestone 3: Quick Restore

- global shortcut
- quick restore palette
- fast copy flow

### Milestone 4: Browser Mirror

- local bridge protocol
- extension-to-desktop mirror
- browser-origin draft rows in vault

### Milestone 5: Manual Snapshot Exploration

- permission model
- one supported app proof-of-concept
- explicit reliability grading

## Open Questions

These are the only questions that should materially change the plan:

1. Which desktop AI apps matter most for you first?
   Examples: ChatGPT macOS app, Claude desktop app, Cherry Studio, Cursor agent panes, VS Code agent views, Terminal workflows

2. Is `Compose-first` acceptable as the first desktop wedge?
   If yes, desktop can ship sooner and safer.
   If no, we have to move manual snapshot and permissions forward.

3. Do you want the desktop app to become the unified history center for browser drafts too?
   My recommendation: yes, but only as optional mirror, not as browser dependency.

## Recommendation

If the browser extension is now the shipped wedge, the right desktop follow-up is:

1. **Tauri 2 menu bar app**
2. **SQLite draft vault**
3. **Compose window**
4. **Quick restore palette**
5. **Optional browser mirror after that**

Do not start with system-wide desktop capture.

That path is the fastest way to ship a desktop product that is useful, trustworthy, and technically stable.

## Notes

Current recommendation was cross-checked against current official docs for:

- Tauri 2 desktop capabilities and plugins
- Electron desktop primitives

Useful references:

- [Tauri 2 Docs](https://v2.tauri.app/)
- [Tauri Plugin SQL](https://v2.tauri.app/plugin/sql/)
- [Tauri Plugin Store](https://v2.tauri.app/plugin/store/)
- [Tauri Plugin Global Shortcut](https://v2.tauri.app/plugin/global-shortcut/)
- [Electron Docs](https://www.electronjs.org/docs/latest/)
