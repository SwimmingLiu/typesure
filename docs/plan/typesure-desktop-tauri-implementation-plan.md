# TypeSure Desktop Tauri Implementation Plan

Status: Draft  
Date: 2026-04-04  
Target platform: macOS first  
Related docs:
- [typesure-desktop-gui-plan.md](/Users/swimmingliu/data/github-proj/typesure/docs/plan/typesure-desktop-gui-plan.md)
- [typesure-desktop-mvp-prd.md](/Users/swimmingliu/data/github-proj/typesure/docs/plan/typesure-desktop-mvp-prd.md)
- [typesure-desktop-ia-screen-spec.md](/Users/swimmingliu/data/github-proj/typesure/docs/plan/typesure-desktop-ia-screen-spec.md)
- [typesure-desktop-wireframes.html](/Users/swimmingliu/data/github-proj/typesure/docs/plan/typesure-desktop-wireframes.html)

## Goal

Turn the desktop MVP into a buildable Tauri plan with:

- modules
- runtime boundaries
- database schema
- window model
- event flow
- milestones
- execution order

This plan assumes:

- browser extension already exists
- desktop MVP is compose-first
- no system-wide desktop capture in MVP

## Recommended Stack

### Shell

- Tauri 2

### UI

- TypeScript
- React is acceptable if speed matters more than frontend minimalism
- Plain TS UI is acceptable if you want the smallest dependency surface

Recommendation:

- **Use React for desktop MVP UI**

Reason:

- multiple windows and view states already exist
- compose, vault, and quick restore all benefit from component structure
- the speed of implementation matters more than shaving one small dependency tree

### Database

- SQLite via Tauri SQL plugin

### Local Preferences

- Tauri Store plugin for lightweight settings

### OS Features

- Tray plugin
- Global shortcut plugin

## Top-Level Runtime Architecture

```mermaid
flowchart LR
    subgraph TauriHost["Tauri Host"]
        APP["App bootstrap"]
        TRAY["Tray controller"]
        WIN["Window manager"]
        SHORT["Global shortcut controller"]
        DB["SQLite repository"]
        PREF["Settings store"]
    end

    subgraph UIWindows["UI Windows"]
        VAULT["Vault window"]
        COMPOSE["Compose window"]
        PALETTE["Quick restore palette"]
    end

    APP --> TRAY
    APP --> WIN
    APP --> SHORT
    APP --> DB
    APP --> PREF

    WIN --> VAULT
    WIN --> COMPOSE
    WIN --> PALETTE

    VAULT --> DB
    COMPOSE --> DB
    PALETTE --> DB
    SHORT --> PALETTE
    TRAY --> VAULT
    TRAY --> COMPOSE
    TRAY --> PALETTE
```

## Window Model

### 1. Vault Window

Persistent standard app window.

Responsibilities:

- draft list
- search
- filters
- draft detail
- copy/delete/favorite actions

Rules:

- only one vault window instance
- if already open, focus existing window

### 2. Compose Window

Focused writing window.

Responsibilities:

- editor
- autosave
- reopen unfinished draft
- copy
- clear/new

Rules:

- only one compose window instance in MVP
- reopening focuses existing compose window

### 3. Quick Restore Palette

Transient floating window.

Responsibilities:

- keyboard-first draft picker
- copy latest selected draft

Rules:

- hidden by default
- shown by shortcut or tray action
- closes on escape or after successful copy

### 4. Tray Surface

Not a full data surface.

Responsibilities:

- quick actions only
- status summary only

Rules:

- no large data rendering in tray menu
- tray should always defer to real windows for deep interaction

## Directory Recommendation

Suggested desktop app structure:

```text
desktop/
  src/
    app/
      bootstrap.ts
      app-shell.tsx
    windows/
      vault/
        vault-window.tsx
        vault-list.tsx
        draft-detail.tsx
      compose/
        compose-window.tsx
        compose-editor.tsx
      quick-restore/
        quick-restore-window.tsx
        quick-restore-list.tsx
    components/
      button.tsx
      search-field.tsx
      badge.tsx
      empty-state.tsx
      window-header.tsx
    domain/
      drafts.ts
      compose.ts
      search.ts
      shortcuts.ts
      settings.ts
    storage/
      draft-repository.ts
      settings-repository.ts
      migrations.ts
    tauri/
      tray-controller.ts
      window-controller.ts
      shortcut-controller.ts
      commands.ts
    styles/
      tokens.css
      base.css
  src-tauri/
    Cargo.toml
    src/
      main.rs
      lib.rs
      commands.rs
```

If you do not want a separate `desktop/` app folder yet, this can live under:

```text
desktop-app/
```

But I recommend `desktop/` because it is short and clear.

## Data Model

### Primary Table: `drafts`

```sql
CREATE TABLE drafts (
  draft_id TEXT PRIMARY KEY,
  source_type TEXT NOT NULL,
  source_app TEXT,
  source_host TEXT,
  title_hint TEXT,
  current_text TEXT NOT NULL,
  last_non_empty_text TEXT,
  status TEXT NOT NULL,
  is_favorite INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
```

### Secondary Table: `draft_versions`

```sql
CREATE TABLE draft_versions (
  version_id TEXT PRIMARY KEY,
  draft_id TEXT NOT NULL,
  text TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  FOREIGN KEY(draft_id) REFERENCES drafts(draft_id) ON DELETE CASCADE
);
```

### Preferences Table Or Store Keys

If using Tauri Store for settings, keys can be:

- `launch_at_login`
- `quick_restore_shortcut`
- `retain_browser_mirror_days`
- `retain_compose_days`
- `last_opened_window`

## Draft Domain Rules

### Draft Sources

Allowed MVP `source_type` values:

- `compose`
- `browser_mirror`

Do not add `manual_snapshot` until Phase 3.

### Draft Status

Allowed statuses:

- `active`
- `archived`

You do not need more than that for MVP.

### Title Derivation

When `title_hint` is empty:

- derive from first non-empty line
- truncate to safe width
- fallback to source + time

### Compose Persistence Rules

- autosave on idle
- save on window close
- save on app quit
- save on app background if relevant
- restore last active compose draft on reopen

## Tauri Commands

Recommended MVP command set:

- `list_drafts`
- `get_draft`
- `search_drafts`
- `copy_draft_to_clipboard`
- `delete_draft`
- `toggle_favorite`
- `get_or_create_compose_draft`
- `save_compose_draft`
- `clear_compose_draft`
- `export_local_data`
- `reset_local_data`
- `show_vault_window`
- `show_compose_window`
- `show_quick_restore_palette`

Keep commands thin.

Business rules should live in domain/storage layers, not in random window components.

## UI State Contracts

### Vault Window State

```ts
type VaultViewState = {
  activeFilter: "recent" | "favorites" | "compose" | "browser";
  query: string;
  drafts: DraftListItem[];
  selectedDraftId: string | null;
  detailDraft: DraftDetail | null;
  isLoading: boolean;
  errorMessage: string | null;
};
```

### Compose Window State

```ts
type ComposeViewState = {
  draftId: string;
  text: string;
  saveStatus: "idle" | "saving" | "saved" | "error";
  lastSavedAt: number | null;
  errorMessage: string | null;
};
```

### Quick Restore Palette State

```ts
type QuickRestoreState = {
  query: string;
  drafts: DraftListItem[];
  highlightedDraftId: string | null;
  isOpen: boolean;
};
```

## Event Flows

### Flow 1: Compose Autosave

```mermaid
sequenceDiagram
    participant User
    participant ComposeUI
    participant Domain
    participant DB

    User->>ComposeUI: type text
    ComposeUI->>ComposeUI: debounce idle timer
    ComposeUI->>Domain: saveComposeDraft(text)
    Domain->>DB: upsert draft
    DB-->>Domain: success
    Domain-->>ComposeUI: saved timestamp
```

### Flow 2: Quick Restore

```mermaid
sequenceDiagram
    participant User
    participant Shortcut
    participant Palette
    participant DB

    User->>Shortcut: press global shortcut
    Shortcut->>Palette: open
    Palette->>DB: list recent drafts
    DB-->>Palette: drafts
    User->>Palette: select draft + Enter
    Palette->>Palette: copy to clipboard
    Palette->>Palette: close
```

### Flow 3: Vault Copy

```mermaid
sequenceDiagram
    participant User
    participant Vault
    participant DB
    participant Clipboard

    User->>Vault: click draft
    Vault->>DB: get draft detail
    DB-->>Vault: full draft
    User->>Vault: click Copy
    Vault->>Clipboard: write text
    Vault-->>User: copied feedback
```

## Styling Recommendation

### Recommendation

Use one desktop-specific token set and keep surfaces visually related:

- warm neutral background
- pale panels
- soft borders
- restrained shadows
- strong typography

Shared tokens:

- one accent
- one destructive color
- one neutral border scale
- one spacing scale

Do not use:

- glassmorphism everywhere
- three different visual languages per window
- dark-mode-first styling unless the product later needs it

## Accessibility Requirements

Even in MVP:

- full keyboard support in palette
- visible focus states
- text contrast should remain readable
- large enough click targets in vault and compose

## Error Surfaces

### Vault errors

- `Could not load drafts`
- `Copy failed`
- `Delete failed`

### Compose errors

- `Draft could not be saved`
- `Copy failed`

### Palette errors

- `No drafts available`
- `Copy failed`

Error UI should be calm and local. No modal explosion.

## Milestones

### Milestone 1: App Skeleton

- Tauri app bootstrapped
- tray works
- vault window opens
- compose window opens
- palette window opens

### Milestone 2: Storage Layer

- SQLite schema
- repository layer
- export/reset
- seed data for UI development

### Milestone 3: Compose

- compose editor
- autosave
- reopen unfinished draft
- copy and clear actions

### Milestone 4: Vault

- list view
- search
- filter tabs
- detail panel
- copy/delete/favorite

### Milestone 5: Quick Restore

- global shortcut
- palette open/close
- keyboard selection
- copy selected draft

### Milestone 6: Hardening

- startup behavior
- window re-focus rules
- empty states
- error states
- smoke test pass

## Recommended Build Order

Build in this order:

1. tray + windows shell
2. SQLite and repositories
3. compose
4. vault
5. quick restore
6. export/reset

Do not start with browser mirror.

That is Phase 2 work, not MVP.

## Acceptance Gates

Before desktop MVP can be called done:

- compose survives close + reopen
- compose survives app restart
- vault search works
- copy from vault works
- quick restore opens via shortcut
- quick restore copies in under 5 seconds
- reset local data actually clears drafts
- no dangerous OS permissions are required

## What Comes Immediately After

After this implementation plan, the next best move is:

1. scaffold the desktop app shell
2. land SQLite repository and seed data
3. build Compose first

That gives you the fastest path to a real, testable desktop product.
