## 1. Desktop App Foundation

- [x] 1.1 Create the desktop app workspace and Tauri 2 app shell
- [x] 1.2 Add the initial desktop UI entrypoints for Vault, Compose, and Quick Restore windows
- [x] 1.3 Add the tray bootstrap and menu actions for opening desktop surfaces and local controls

## 2. Local Storage And Settings

- [x] 2.1 Add the desktop SQLite schema and migration setup for drafts and draft versions
- [x] 2.2 Implement the desktop draft repository for listing, reading, searching, favoriting, deleting, and persisting drafts
- [x] 2.3 Add lightweight local settings storage for launch behavior and desktop shortcut metadata

## 3. Compose Surface

- [x] 3.1 Implement the Compose window editor shell with Markdown-safe plain-text behavior
- [x] 3.2 Implement idle autosave, restore-last-draft-on-reopen, and restart durability for Compose
- [x] 3.3 Add Compose actions for copy, clear-with-confirmation, and save-status feedback

## 4. Vault Surface

- [x] 4.1 Implement the Vault list view with recent drafts, source metadata, and preview text
- [x] 4.2 Implement Vault search and filter tabs for recent, favorites, compose, and browser sources
- [x] 4.3 Implement the draft detail view with full text, metadata, copy, delete, and favorite actions

## 5. Quick Restore And Tray Flows

- [x] 5.1 Implement the global shortcut registration and open/close behavior for Quick Restore
- [x] 5.2 Implement the Quick Restore palette list, keyboard navigation, empty state, and copy-on-Enter behavior
- [x] 5.3 Wire tray actions to Vault, Compose, Quick Restore, export local data, reset local data, and quit

## 6. Hardening And Verification

- [x] 6.1 Add desktop-specific unit or integration coverage for repository rules, compose autosave, and quick restore behavior
- [x] 6.2 Add desktop smoke coverage for launch, compose recovery, vault copy flow, quick restore copy flow, and local reset
- [x] 6.3 Update desktop documentation and usage notes once the MVP surfaces are implemented
