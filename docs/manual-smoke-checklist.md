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

1. Repeat the accidental-clear restore flow on `chat.openai.com`
2. Repeat the refresh recovery flow on `gemini.google.com`
3. Disable one site from the options page
4. Confirm capture stops on that site while existing drafts remain exportable

## Run Status

- Fixture-based automated coverage: completed on 2026-04-03
- Live-site authenticated smoke: pending a browser session with valid site login
