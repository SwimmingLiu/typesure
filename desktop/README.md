# TypeSure Desktop

This directory contains the macOS-first desktop MVP workspace for TypeSure.

Current desktop surfaces:

- hidden bootstrap shell for tray + shortcut wiring
- Vault window
- Compose window
- Quick Restore palette

Current desktop scope:

- local SQLite draft storage
- local settings storage
- compose-first safe drafting
- quick copy-based recovery

Out of scope right now:

- system-wide desktop capture
- Accessibility scraping
- Terminal capture
- automatic reinsertion into third-party apps

## Commands

Install desktop dependencies:

```bash
npm install
```

Run frontend tests:

```bash
npm run test
```

Build the frontend bundle:

```bash
npm run build
```

Run the desktop app in development:

```bash
npm run tauri dev
```

Validate the Rust side:

```bash
cargo check --manifest-path src-tauri/Cargo.toml
```
