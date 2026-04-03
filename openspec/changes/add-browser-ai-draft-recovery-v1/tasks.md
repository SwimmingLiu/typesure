## 1. Extension Foundation

- [x] 1.1 Create the browser extension app skeleton, manifest, and local development commands under the repo
- [x] 1.2 Add the shared draft engine module with draft session types, reducer actions, and state machine states
- [x] 1.3 Add IndexedDB persistence primitives for draft head, checkpoints, and adapter event timeline records
- [x] 1.4 Add popup and options scaffolding for restore entry points, per-site kill-switch, and local reset/export controls

## 2. Claude Vertical Slice

- [x] 2.1 Implement the Claude site adapter for composer discovery, text extraction, conversation identity, and submit detection
- [x] 2.2 Implement draft capture flow for Claude, including destructive-change protection and Simplified Pinyin-safe composition handling
- [x] 2.3 Implement restore flow for Claude, including inline restore, popup fallback, and non-empty conflict handling
- [x] 2.4 Implement single-writer lease rules for same-conversation multi-tab usage on Claude
- [x] 2.5 Implement Claude adapter health checks and degraded-mode fallback behavior

## 3. Lifecycle Hardening and Operability

- [x] 3.1 Add content-script lifecycle handling for reload, reinjection, and browser cold-start recovery from IndexedDB
- [x] 3.2 Add local redacted event timeline entries for state transitions, checkpoints, restore attempts, and health failures
- [x] 3.3 Add per-site kill-switch behavior that disables unsafe capture/restore while preserving existing drafts for manual recovery
- [x] 3.4 Add supported/unsupported boundary messaging for unsupported contexts such as incognito and unsupported input paths

## 4. Test Harness and Claude Gates

- [x] 4.1 Set up the browser-extension test framework and fixture-page E2E harness for adapter-driven flows
- [x] 4.2 Add contract tests for adapter discovery, identity derivation, submit detection, and health-state transitions
- [x] 4.3 Add Claude fixture-page E2E coverage for accidental clear, refresh recovery, restart recovery, and restore conflict behavior
- [x] 4.4 Add mandatory Simplified Pinyin coverage for Claude capture and recovery flows
- [ ] 4.5 Add manual live-site smoke checklist and run it against Claude before widening scope

## 5. ChatGPT and Gemini Expansion

- [x] 5.1 Implement the ChatGPT adapter using the proven adapter contract and shared engine
- [x] 5.2 Implement the Gemini adapter using the proven adapter contract and shared engine
- [x] 5.3 Add contract and fixture-page E2E coverage for ChatGPT
- [x] 5.4 Add contract and fixture-page E2E coverage for Gemini
- [x] 5.5 Run cross-site regression for restart recovery, submit suppression, conflict handling, and adapter kill-switch behavior

## 6. Validation and Change Completion

- [x] 6.1 Validate the OpenSpec change artifacts and resolve any schema or scenario-format issues
- [x] 6.2 Update README or local developer notes with extension build, load, and smoke-test instructions for self-dogfooding
- [x] 6.3 Confirm that unsupported V1 items remain excluded from implementation scope before applying the change
