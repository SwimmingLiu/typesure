# TypeSure

TypeSure is a local-first draft recovery tool for AI workflows.

Today the repo contains two product surfaces:

- a Chromium browser extension for AI-style web inputs
- a macOS-first desktop MVP workspace built around Vault, Compose, and Quick Restore

The core job is the same across both surfaces: if you type something valuable before sending it, TypeSure should help you get it back when the host UI fails you.

## What It Does

- Autosaves text while you type in chat-style composers on HTTP(S) pages
- Restores drafts after accidental clear, refresh, or browser restart
- Keeps a recent recoverable draft list inside the extension popup
- Supports a fast restore shortcut and a popup shortcut, both customizable
- Works best on known AI products, and also has generic protection for unknown AI or mirror sites
- Stores everything locally, no cloud sync required
- Includes a desktop app workspace for:
  - a Draft Vault
  - a safe Compose window
  - a Quick Restore palette
  - a menu bar control surface

## Example Sites

TypeSure has stronger site-specific behavior on products like:

- Claude
- ChatGPT
- Gemini
- Grok
- DeepSeek
- 豆包
- 通义千问
- MiniMax
- Kimi

For unknown sites, TypeSure falls back to generic chat-composer detection. That means any site with a typical AI input box can still get draft protection, even if it is not explicitly adapted yet.

## Current Features

### Desktop MVP Workspace

The desktop app lives in [desktop](/Users/swimmingliu/data/github-proj/typesure/desktop).

Current desktop functionality:

- menu bar oriented utility app shell
- local SQLite-backed desktop draft storage
- Compose window with autosave and remount recovery
- Vault with search, detail view, copy, delete, and favorite actions
- Quick Restore palette with keyboard navigation and copy-on-Enter
- local settings storage for shortcut metadata and launch behavior

Current desktop boundary:

- no Accessibility-based app capture
- no Terminal capture
- no automatic reinsertion into third-party apps
- browser extension does not depend on the desktop app

### Inline Restore Bar

When TypeSure detects a recoverable draft, it shows a small floating restore bar near the bottom-right corner of the page.

- `Restore` puts the saved text back into the current composer
- `Copy` copies the recoverable draft to your clipboard
- `Dismiss` hides the reminder for the current draft

The restore bar is intentionally lightweight now:

- smaller footprint
- light translucent background
- becomes clearer on hover
- auto-hides after about 3 seconds
- pauses auto-hide while hovered

### Popup Draft List

Click the TypeSure extension icon to open a list of recent drafts for the current site.

From there you can:

- restore into the active tab
- copy a draft manually
- open settings
- view the current shortcut assignments

### Keyboard Shortcuts

Default shortcuts:

- macOS restore latest draft: `⇧⌘D`
- macOS open TypeSure popup: `⇧⌘L`
- non-macOS restore latest draft: `Alt+Shift+D`
- non-macOS open TypeSure popup: `Alt+Shift+L`

Shortcuts can be changed in:

- `chrome://extensions/shortcuts`

### Settings Page

The settings page is now focused on usage, not per-site toggles.

It shows:

- product coverage summary
- example AI sites
- current shortcuts
- shortcut customization entry
- local export and local reset controls

## What Is Supported Right Now

- Chromium-based browsers
- local-first draft recovery
- multiline and Markdown-style text preservation
- generic AI-style web composers on HTTP(S) pages
- popup-based recovery
- inline recovery
- restart and refresh recovery
- macOS-first desktop draft vault and compose workspace

## Current Limits

- incognito/private windows are not supported
- attachments and structured rich content are not guaranteed
- generic site detection is best-effort, not perfect
- desktop app capture is compose-first, not system-wide
- Terminal capture is out of scope

## Development

Install dependencies:

```bash
npm install
```

Common commands:

```bash
npm test
npm run build
npx playwright test
npm run validate
npm run desktop:test
npm run desktop:build
```

`npm run validate` runs the full local verification loop:

- unit tests
- extension build
- Playwright fixture tests

Desktop-specific commands:

- `npm run desktop:test` runs the desktop unit and integration tests
- `npm run desktop:build` builds the desktop React frontend bundle
- `cargo check --manifest-path desktop/src-tauri/Cargo.toml` verifies the Tauri/Rust side

## Load The Extension

1. Run `npm run build`
2. Open `chrome://extensions`
3. Enable `Developer mode`
4. Click `Load unpacked`
5. Select [browser-extension/dist](/Users/swimmingliu/data/github-proj/typesure/browser-extension/dist)

## Packaged Build

After each successful packaging step, this repo keeps both:

- zip package: [TypeSure-0.1.0-chromium.zip](/Users/swimmingliu/data/github-proj/typesure/browser-extension/TypeSure-0.1.0-chromium.zip)
- extracted package directory: [TypeSure-0.1.0-chromium](/Users/swimmingliu/data/github-proj/typesure/browser-extension/TypeSure-0.1.0-chromium)

That extracted folder exists for quick inspection and manual distribution.

## Manual Verification

Use the smoke checklist here:

- [manual-smoke-checklist.md](/Users/swimmingliu/data/github-proj/typesure/docs/manual-smoke-checklist.md)

The most useful real-world checks are:

- accidental clear on a known AI site
- refresh recovery on a known AI site
- restore shortcut on a page with a draft
- generic-site recovery on an unknown AI or mirror site
- desktop compose recovery and vault copy flow
