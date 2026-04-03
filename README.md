# TypeSure

TypeSure V1 is a browser extension that protects unsent drafts on:

- `claude.ai`
- `chat.openai.com`
- `chatgpt.com`
- `gemini.google.com`

V1 is intentionally narrow:

- Browser-only
- Local-first
- Plain-text primary composer only
- macOS Simplified Pinyin covered

Unsupported in V1:

- Generic websites
- Incognito/private windows
- Attachments and structured rich content
- Desktop apps, terminal capture, or shared vault sync

## Commands

```bash
npm install
npm test
npm run build
npx playwright test
npm run validate
```

`npm run validate` runs unit tests, rebuilds the extension bundle, and runs the Playwright fixture suite.

## Load The Extension

1. Run `npm run build`
2. Open Chromium and go to `chrome://extensions`
3. Enable `Developer mode`
4. Click `Load unpacked`
5. Select [`browser-extension/dist`](/Users/swimmingliu/data/github-proj/typesure/browser-extension/dist)

## Self-Dogfooding

- Use the popup to restore recent drafts into the active supported tab
- Use `Command+Shift+L` on macOS to open the recoverable draft popup, customizable at `chrome://extensions/shortcuts`
- Use `Command+Shift+R` on macOS to restore the latest draft for the current supported site, also customizable at `chrome://extensions/shortcuts`
- Use the options page to disable a broken site, export local state, or reset local storage
- For manual smoke testing, follow [manual-smoke-checklist.md](/Users/swimmingliu/data/github-proj/typesure/docs/manual-smoke-checklist.md)

## Test Coverage

- Unit tests cover the draft engine, IndexedDB persistence, adapter contracts, and controller boundary behavior
- Playwright fixture tests cover Claude accidental clear, refresh recovery, cold-start recovery, conflict restore, Simplified Pinyin, ChatGPT restore, Gemini restore, submit suppression, and site kill-switch behavior
