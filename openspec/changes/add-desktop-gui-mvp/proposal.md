## Why

The browser extension now proves the core TypeSure value on the web, but desktop AI workflows still have no trusted local recovery center. This change defines the first desktop MVP so users can draft safely, recover quickly, and manage local drafts on macOS without requiring dangerous system-wide capture.

## What Changes

- Add a macOS-first desktop app MVP for TypeSure focused on four surfaces: menu bar entry, draft vault, compose window, and quick restore palette.
- Add a local draft vault for desktop-origin drafts with search, detail view, copy, delete, and favorite behavior.
- Add a dedicated compose flow that autosaves plain text and Markdown-friendly drafts, then restores the last unfinished compose draft after reopen or app restart.
- Add a global quick restore flow that opens a keyboard-first palette and copies the selected recent draft in seconds.
- Add menu bar controls for opening vault/compose/quick restore plus local export, reset, and quit actions.
- Exclude system-wide desktop capture, Accessibility-based scraping, Terminal capture, automatic reinsertion into third-party apps, and browser-desktop dependency in this MVP.

## Capabilities

### New Capabilities
- `desktop-tray-control`: Lightweight menu bar surface for opening the desktop recovery flows and managing local controls.
- `desktop-draft-vault`: Local desktop recovery center with recent drafts, search, detail view, copy, delete, and favorite actions.
- `desktop-compose`: Safe desktop writing surface with autosave, restart recovery, and Markdown-preserving plain-text editing.
- `desktop-quick-restore`: Global shortcut driven restore palette for keyboard-first recovery and copy.

### Modified Capabilities
- None.

## Impact

- Adds a new desktop application surface to the repo, likely as a Tauri-based macOS app with window management, tray integration, global shortcuts, and local persistence.
- Introduces desktop-local draft storage, likely SQLite plus lightweight settings storage, and requires desktop-specific smoke testing.
- Does not change browser extension requirements or make browser recovery depend on the desktop process.
