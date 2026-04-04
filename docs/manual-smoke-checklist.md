# TypeSure Manual Smoke Checklist

## Extension Setup

1. Run `npm run build`
2. Load [`browser-extension/dist`](/Users/swimmingliu/data/github-proj/typesure/browser-extension/dist) as an unpacked Chromium extension
3. Confirm popup and options page both open without console errors

## Claude Smoke

1. Open `claude.ai`
2. Type a long prompt in the main composer
3. Wait 1-2 seconds for a checkpoint
4. Clear the composer
5. Confirm the inline restore bar appears
6. Click `Restore`
7. Confirm the prompt returns
8. Refresh the page and confirm restore still works
9. Send a prompt and confirm the old text does not reappear as an unsent restore

## Cross-Site Smoke

1. Repeat the accidental-clear restore flow on `chat.openai.com` or `chatgpt.com`
2. Repeat the refresh recovery flow on `gemini.google.com`

## Generic Site Smoke

1. Open an AI mirror site or any unknown site with a chat-style input box
2. Type multiline content with blank lines or Markdown formatting
3. Wait 1-2 seconds for a checkpoint
4. Clear the composer
5. Confirm the inline restore bar appears
6. Click `Restore`
7. Confirm the formatting, line breaks, and spacing are preserved

## Shortcut Smoke

1. Open `chrome://extensions/shortcuts`
2. Confirm TypeSure exposes a shortcut for opening the popup and a shortcut for restoring the latest draft
3. Customize the shortcuts if desired
4. On a supported or generic site with an unsent draft, trigger the restore shortcut and confirm the latest draft is restored
5. Trigger the popup shortcut and confirm the recoverable draft list opens

## Run Status

- Fixture-based automated coverage: completed on 2026-04-03
- Live-site authenticated smoke: pending a browser session with valid site login

## Desktop Smoke

1. Run `npm run desktop:build`
2. Run `npm run desktop:test`
3. Run `cargo check --manifest-path desktop/src-tauri/Cargo.toml`
4. Open the desktop app workspace at [`desktop`](/Users/swimmingliu/data/github-proj/typesure/desktop)
5. Confirm the app shell exposes Vault, Compose, and Quick Restore surfaces
6. In Compose, write multiline Markdown text and confirm it autosaves
7. Reopen Compose and confirm the last unfinished draft is restored
8. In Vault, confirm the draft appears with preview and metadata
9. Copy the draft from Vault and confirm the clipboard content is correct
10. Open Quick Restore, select a recent draft with the keyboard, and confirm Enter copies it
11. Trigger local reset and confirm drafts are cleared afterward
