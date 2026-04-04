# TypeSure Desktop MVP PRD

Status: Draft  
Date: 2026-04-04  
Platform: macOS first  
Related doc: [typesure-desktop-gui-plan.md](/Users/swimmingliu/data/github-proj/typesure/docs/plan/typesure-desktop-gui-plan.md)

## One-Sentence Product

TypeSure Desktop is a local-first menu bar app that gives users a safe place to write, a fast way to recover drafts, and a trusted vault for high-risk desktop AI workflows.

## Why Build This Now

The browser extension now covers web-based AI input well enough to prove the core product.

The next pain is desktop:

- native AI apps still feel fragile
- users still want a trusted local recovery center
- some people already know which desktop app they do not trust for long writing

The desktop MVP should not try to solve "all desktop typing". It should solve:

1. where to safely write first
2. where to recover drafts quickly
3. where to inspect and manage local draft history

That is enough to make the desktop product useful on day one.

## Target User

Primary user:

- macOS power user
- uses browser AI tools heavily
- also uses one or more desktop AI clients
- has already lost meaningful text at least once
- is privacy-sensitive and wants local control

Secondary user:

- someone who does not necessarily lose text often
- but wants a safe drafting surface for long prompts, specs, or Markdown input

## Core User Problem

Desktop AI clients are fragile in a different way from the browser:

- you often cannot inspect what happened
- refreshing is not an option
- there is no extension popup to fall back to
- permissions for true app-wide capture are scary and overpowered

So the MVP desktop problem is not "capture everything".

It is:

"Give me a trusted local place to write and recover, without requiring dangerous system permissions."

## Product Goals

### Goals

- Make desktop usage feel safe without system-wide monitoring
- Give users one clear recovery center on macOS
- Make copying a recovered draft back into another app extremely fast
- Keep the trust story clean: local-first, visible, user-controlled

### Non-Goals

- background monitoring of arbitrary desktop apps
- Terminal capture
- automatic reinsertion into all third-party desktop apps
- cloud sync
- multi-device history
- full note-taking workspace

## MVP Summary

The desktop MVP includes exactly four surfaces:

1. **Menu Bar App**
2. **Draft Vault**
3. **Compose Window**
4. **Quick Restore Palette**

That is the entire MVP.

No background scraping. No Accessibility-based capture. No fake "we support every desktop app" claim.

## User Promise

The user promise should be:

"When desktop AI feels risky, write in TypeSure Compose first. If you need to recover something later, open TypeSure and get it back fast."

## Key User Stories

### Story 1: Safe Compose

As a user writing a long prompt for a desktop AI app,  
I want to draft it inside TypeSure first,  
so that I do not lose the text if the target app behaves badly.

### Story 2: Quick Recovery

As a user who lost a recent draft,  
I want to open a fast restore palette from anywhere,  
so I can copy the draft back in seconds.

### Story 3: Local Vault

As a user who wants confidence and control,  
I want to see what drafts TypeSure has saved locally,  
so I can inspect, copy, favorite, delete, or reset them.

### Story 4: Browser + Desktop Mental Model

As a user already using the browser extension,  
I want the desktop app to feel like the recovery center for the product,  
so the system feels unified even before browser mirroring exists.

## MVP Features

### 1. Menu Bar App

Requirements:

- launches as a lightweight menu bar app
- always available while running
- no dock icon by default, configurable later if needed
- opens key surfaces quickly

Menu actions:

- Open Vault
- Open Compose
- Open Quick Restore
- Export Local Data
- Reset Local Data
- Quit

Acceptance:

- app opens from menu bar in under 500ms on warm launch
- every surface is reachable from the menu bar in one click

### 2. Draft Vault

Requirements:

- show recent drafts
- allow text search
- allow copy
- allow delete
- allow favorite/pin
- show source metadata

Draft row fields:

- title hint
- source type
- source app or host
- updated time
- text preview

Detail view fields:

- full text
- copy button
- delete button
- favorite toggle
- metadata block

Acceptance:

- user can find a draft from the last 24 hours in under 10 seconds
- user can copy a draft in one click from either list or detail view

### 3. Compose Window

Requirements:

- plain text input first
- preserve Markdown formatting, spacing, and line breaks
- idle autosave
- restore unfinished compose draft on reopen
- obvious copy action
- obvious clear/new draft action

Desired feeling:

- minimal
- fast
- trustworthy
- made for long-form prompt writing, not chatting

Acceptance:

- user can write a long Markdown prompt, close the window, reopen, and find it intact
- autosaved compose text survives app restart

### 4. Quick Restore Palette

Requirements:

- global shortcut opens palette
- palette lists recent drafts
- palette supports keyboard navigation
- Enter copies selected draft
- optional open-detail action later

Acceptance:

- from shortcut press to visible palette should feel near-instant
- a user can recover and copy a recent draft in under 5 seconds

## UX Requirements

### UX Principles

- default to quiet utility, not attention-seeking app
- favor speed over feature density
- make local-first trust obvious
- reduce fear, show control

### Desktop Information Hierarchy

1. Most recent recoverable thing
2. Fast action: copy
3. Full detail if needed
4. Destructive controls clearly separated

### Tone

TypeSure Desktop should feel:

- calm
- clean
- precise
- slightly premium

It should not feel like:

- an Electron admin dashboard
- a generic productivity workspace
- a security product with scary warnings everywhere

## Screens

### Screen A: Vault List

Purpose:

- recent draft inbox

Must show:

- search
- recent drafts list
- source metadata
- copy shortcut/action
- empty state

### Screen B: Draft Detail

Purpose:

- inspect and copy full text

Must show:

- full text
- metadata
- copy
- delete
- favorite

### Screen C: Compose

Purpose:

- safe writing surface

Must show:

- title or draft hint
- editor area
- autosave status
- copy
- clear/new

### Screen D: Quick Restore Palette

Purpose:

- fast keyboard-first recovery

Must show:

- search field
- recent results
- currently highlighted draft
- keyboard hints

## Data Model

The desktop MVP only needs one local vault model.

Primary draft fields:

- `draft_id`
- `source_type`
- `source_app`
- `source_host`
- `title_hint`
- `current_text`
- `last_non_empty_text`
- `created_at`
- `updated_at`
- `status`
- `is_favorite`

Versioning:

- lightweight version history is allowed
- deep visual diff is not required for MVP

## Settings

MVP settings should stay small.

Include:

- open at login
- global shortcut settings entry
- export local data
- reset local data

Do not add:

- dozens of per-app toggles
- permission-heavy capture settings
- sync account settings

## Error Handling

Desktop MVP must fail in a way the user can understand.

Examples:

- database unavailable -> show readable local storage error, do not silently drop state
- shortcut conflict -> show clear shortcut settings guidance
- copy failure -> offer visible retry

The product should never pretend a draft exists if it cannot actually be copied or shown.

## Success Metrics

### Primary

- user can recover a recent desktop compose draft in under 5 seconds
- user can reopen the app and find the last unfinished compose draft
- user understands where drafts live and how to delete them

### Secondary

- quick restore is used repeatedly
- compose is used for high-risk prompt writing
- users do not ask "is this recording everything on my Mac?"

## Launch Scope

### In Scope

- macOS
- menu bar app
- local vault
- compose window
- quick restore palette
- local SQLite storage
- export/reset controls

### Out of Scope

- Windows
- Linux
- Accessibility capture
- Terminal capture
- browser mirror dependency
- automatic app reinsertion
- cloud sync

## Acceptance Checklist

The desktop MVP is done when:

- menu bar app launches reliably
- compose autosaves and restores correctly
- quick restore palette opens via shortcut
- vault supports search, copy, delete, favorite
- local reset clears user data
- export produces a readable local dump
- all key flows work without any dangerous system permissions

## Post-MVP Candidates

After the MVP works in real use, then consider:

1. browser draft mirroring into desktop vault
2. manual snapshot for one or two specific desktop AI apps
3. support levels for desktop targets
4. richer version history

## Decision

The right desktop MVP is not an always-on capture engine.

It is a trusted local utility:

- compose safely
- recover quickly
- inspect clearly
- copy back into the target app

That is the wedge.
