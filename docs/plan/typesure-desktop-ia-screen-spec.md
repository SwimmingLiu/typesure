# TypeSure Desktop IA / Screen Spec

Status: Draft  
Date: 2026-04-04  
Platform: macOS first  
Related docs:
- [typesure-desktop-gui-plan.md](/Users/swimmingliu/data/github-proj/typesure/docs/plan/typesure-desktop-gui-plan.md)
- [typesure-desktop-mvp-prd.md](/Users/swimmingliu/data/github-proj/typesure/docs/plan/typesure-desktop-mvp-prd.md)

## Purpose

This document translates the desktop MVP PRD into:

- information architecture
- screen inventory
- navigation model
- interaction rules
- UI states
- copy and content structure

This is the document that should guide:

- product design
- frontend implementation
- acceptance QA

It is intentionally more concrete than the PRD, but it still stops short of code.

## Product Boundary

Desktop MVP includes exactly four user-facing surfaces:

1. Menu Bar App
2. Draft Vault
3. Compose Window
4. Quick Restore Palette

Anything outside those four surfaces is not part of this IA.

## IA Summary

The desktop app should behave like a small recovery utility, not a workspace suite.

Top-level IA:

```mermaid
flowchart TD
    A["Menu Bar App"] --> B["Vault"]
    A --> C["Compose"]
    A --> D["Quick Restore"]
    B --> E["Draft Detail"]
    B --> F["Search Results"]
    B --> G["Favorites"]
    C --> H["Compose Draft"]
    D --> E
```

This is intentionally shallow.

There should not be:

- a deep settings tree
- nested workspace concepts
- project/folder hierarchy
- multi-pane power-user complexity in MVP

## Navigation Model

### Primary Entry Points

The user can enter the desktop app through one of three ways:

1. Menu bar icon click
2. Global shortcut for quick restore
3. Direct reopen of last-used window from OS window state

### Navigation Rules

- Menu bar is the control center
- Vault is the main management surface
- Compose is a focused writing surface
- Quick Restore is transient and keyboard-first
- Draft Detail is subordinate to Vault, not a separate top-level destination

### Window Strategy

Recommended MVP window model:

- **Menu bar popover or lightweight menu** for launch actions only
- **Vault window** as the main standard app window
- **Compose window** as a separate focused window
- **Quick Restore palette** as a transient floating command window

This gives each surface a distinct job.

## Screen Inventory

### Screen 1: Menu Bar Surface

#### Job

Act as the fastest control surface.

#### User intent

- I want to get somewhere quickly
- I want recent status, not a full dashboard
- I want to open compose or recover something right now

#### Must include

- app identity
- recent draft count or last-saved signal
- open vault
- open compose
- open quick restore
- export data
- reset local data
- quit

#### Must not include

- full draft previews
- full settings form
- long explanatory text

#### Layout

Simple vertical menu:

1. App header
2. Status line
3. Primary actions
4. Secondary actions

#### Status line copy examples

- `3 recent drafts`
- `Compose draft saved 2m ago`
- `No recent drafts`

#### Interaction rules

- clicking `Open Vault` opens or focuses the vault window
- clicking `Open Compose` opens or focuses compose
- clicking `Open Quick Restore` opens the palette

## Screen 2: Vault List

### Job

Serve as the user's desktop recovery inbox.

### User intent

- find something I wrote
- inspect whether it is the right draft
- copy it out fast
- delete or favorite it

### Layout Regions

```mermaid
flowchart TD
    A["Vault Window"] --> B["Top Bar"]
    A --> C["Search"]
    A --> D["List Filters"]
    A --> E["Draft List"]
    A --> F["Status / Empty State"]
```

### Top Bar

Must include:

- title: `Vault`
- optional draft count
- quick actions:
  - `New Compose`
  - `Quick Restore`

### Search

Single search field.

Search should match:

- current text
- title hint
- source app
- source host

### Filters

MVP filter tabs:

- `Recent`
- `Favorites`
- `Compose`
- `Browser`

This is enough. Do not add more tabs yet.

### Draft Row

Each row should contain:

- title hint or first meaningful line
- source badge
- updated time
- preview snippet
- favorite marker if pinned
- quick copy affordance

### Source badge examples

- `Compose`
- `Browser · chatgpt.com`
- `Browser · claude.ai`
- `Manual Snapshot` later, not MVP

### Row interaction

- single click selects row
- double click or Enter opens detail
- copy button copies immediately
- star icon toggles favorite

### Empty States

#### Empty recent

- title: `No drafts yet`
- body: `Open Compose to start writing safely, or come back after TypeSure saves something.`

#### Empty search

- title: `No matching drafts`
- body: `Try a different word, app name, or host.`

## Screen 3: Draft Detail

### Job

Let the user inspect one draft in full and act on it confidently.

### User intent

- confirm this is the right draft
- copy it cleanly
- understand where it came from

### Layout Regions

1. Header
2. Metadata strip
3. Main text body
4. Action bar

### Header

Must include:

- draft title
- back to vault

### Metadata strip

Must show:

- source type
- source app or host
- created time
- updated time
- favorite state

### Main text body

Requirements:

- preserve Markdown formatting and spacing visually
- support selecting and copying partial content
- scroll smoothly for long drafts

### Action bar

Required actions:

- `Copy`
- `Delete`
- `Favorite / Unfavorite`

Optional for later:

- `Open in Compose`

### Destructive interaction

Delete should require a lightweight confirmation:

- `Delete this draft?`
- confirm / cancel

No permanent-trash subsystem in MVP.

## Screen 4: Compose Window

### Job

Be the safest place to write long prompts on desktop.

### User intent

- write first
- trust autosave
- copy into another app when ready

### Layout Regions

```mermaid
flowchart TD
    A["Compose Window"] --> B["Header"]
    A --> C["Editor"]
    A --> D["Footer Actions"]
    A --> E["Autosave Status"]
```

### Header

Must include:

- title: `Compose`
- optional draft title hint
- close behavior should preserve draft unless explicitly cleared

### Editor

Requirements:

- plain-text editor first
- preserve whitespace, blank lines, Markdown structure
- no rich formatting toolbar in MVP
- comfortable long-form writing width

### Footer Actions

Required:

- `Copy`
- `Clear`

Optional:

- `New Draft`

### Autosave Status

Should show one simple state at a time:

- `Saving...`
- `Saved just now`
- `Saved 1m ago`
- `Save failed`

This is important for trust.

### Compose behaviors

- on launch, reopen last unfinished compose draft if it exists
- clearing should ask for confirmation if text is non-empty
- copying should not delete the draft

### Empty compose state

No special empty screen needed. The editor itself is the empty state.

## Screen 5: Quick Restore Palette

### Job

Optimize for speed. This is not a browsing UI.

### User intent

- I need the last thing quickly
- I do not want to think
- I want keyboard-first recovery

### Layout

1. Search field
2. Recent results list
3. Small metadata line per result

### Result row fields

- title hint
- source
- updated time
- tiny preview

### Keyboard model

- Up / Down moves selection
- Enter copies selected draft
- Escape closes palette
- Cmd+Enter or equivalent later can open detail

### Empty state

- `No recent drafts`

### Palette scope

Do not add tabs, filters, or dense controls here.

Quick Restore exists to finish one job in seconds.

## Content Rules

### Titles

If user did not name a draft explicitly, generate title hint from:

1. first non-empty line
2. truncated to sensible width
3. fallback to source + time

Examples:

- `## markdown`
- `Prompt for Claude`
- `Compose draft from 10:42 PM`

### Preview snippets

Preview should:

- preserve line break meaning as much as practical
- collapse excessive vertical space
- never strip formatting into unreadable mush

### Time display

Use relative time in list surfaces:

- `just now`
- `2m ago`
- `1h ago`

Use absolute time in detail surfaces:

- `2026-04-04 22:14`

## Interaction Specs

### Copy action

All copy actions should give immediate visible feedback:

- button label changes briefly to `Copied`
  or
- show a small inline success confirmation

### Focus behavior

- opening Compose should place focus in the editor
- opening Quick Restore should place focus in search
- returning to Vault should preserve last list position

### Close behavior

- closing Vault does not delete anything
- closing Compose preserves autosaved draft
- closing Quick Restore simply dismisses it

## Visual Direction

This is not the full design system, but the screen spec still needs a direction.

### Desired feel

- pale neutral canvas
- soft borders
- clear hierarchy
- low visual noise
- trustworthy local utility

### Avoid

- dark hacker aesthetic
- enterprise admin chrome
- excessive card nesting
- too much button weight

### Window tone by surface

- Vault: calm and structured
- Compose: quiet and focused
- Quick Restore: compact and fast
- Menu bar: minimal and nearly invisible

## State Matrix

### Vault States

- recent list
- favorites list
- search results
- empty
- loading
- copy success
- delete confirmation

### Compose States

- empty
- drafting
- autosaving
- saved
- copy success
- clear confirmation
- save failure

### Quick Restore States

- idle
- typed search
- no results
- copying
- copied

## Acceptance Criteria By Screen

### Menu Bar

- user can open any main desktop surface in one click

### Vault

- user can find, inspect, and copy a recent draft without confusion

### Draft Detail

- user can verify source and copy full content cleanly

### Compose

- user can safely draft long Markdown text and reopen it later intact

### Quick Restore

- user can press shortcut and copy a recent draft in under 5 seconds

## IA Decisions

These are the important decisions locked by this spec:

1. Vault is the primary management surface
2. Compose is a dedicated safety surface, not a side panel inside Vault
3. Quick Restore is transient and keyboard-first
4. Menu bar is control entry, not a mini-app
5. Settings stay tiny in MVP

## Next Design Step

After this IA / Screen Spec, the next useful design artifact should be one of:

1. low-fidelity desktop wireframes for all 5 screens
2. Tauri implementation plan mapped to these screens
3. state/data contract per screen for frontend implementation
