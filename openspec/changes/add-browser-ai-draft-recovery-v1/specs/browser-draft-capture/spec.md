## ADDED Requirements

### Requirement: Capture drafts from supported AI composers
The extension SHALL capture unsent text from the primary composer on `claude.ai`, `chat.openai.com`, and `gemini.google.com` using explicit site adapters rather than generic page heuristics.

#### Scenario: Supported site composer becomes active
- **WHEN** a user focuses the primary composer on a supported site
- **THEN** the matching site adapter SHALL attach the composer to a draft session and begin tracking unsent text for that composer

#### Scenario: Unsupported page is visited
- **WHEN** the user visits a page that is not one of the three supported sites
- **THEN** the extension SHALL NOT start draft capture for that page

### Requirement: Draft identity shall be conversation-bound
The extension SHALL identify each draft session using `site + account_scope + conversation_key + composer_slot`, and SHALL promote a temporary pre-conversation draft into the stable conversation identity when the stable key becomes available.

#### Scenario: Stable conversation key appears after typing starts
- **WHEN** the user begins typing before the site exposes a stable conversation key
- **THEN** the extension SHALL create a temporary draft identity and later promote it to the stable identity without losing the draft

#### Scenario: Same conversation is opened in two tabs
- **WHEN** two tabs point at the same supported conversation and composer slot
- **THEN** the extension SHALL treat both tabs as the same draft identity and apply writer-ownership rules instead of creating two unrelated drafts

### Requirement: Capture shall preserve destructive-change recovery points
The extension SHALL preserve the last non-empty version and the last pre-destructive version before recording a destructive change such as full clear, bulk delete, or replace-all.

#### Scenario: Composer is accidentally cleared
- **WHEN** the composer transitions from non-empty text to empty text because of a destructive edit
- **THEN** the extension SHALL save the previous non-empty text as the pre-destructive recovery point before recording the empty state

#### Scenario: Large replace occurs
- **WHEN** a supported composer content is replaced in a single destructive action
- **THEN** the extension SHALL record the replaced text as a recovery point before updating the draft head

### Requirement: Capture shall support restart durability
The extension SHALL persist draft checkpoints to IndexedDB frequently enough that a browser restart or page reload can restore the most recent durable draft state.

#### Scenario: Page reload after checkpoint
- **WHEN** a durable checkpoint has been written and the page reloads
- **THEN** the extension SHALL recover the latest persisted draft for that draft identity

#### Scenario: Browser restart after checkpoint
- **WHEN** the browser is restarted after a durable checkpoint has been written
- **THEN** the extension SHALL load the persisted draft from IndexedDB on the next visit to the matching supported conversation

### Requirement: Capture shall handle Simplified Pinyin composition safely
The extension SHALL avoid committing partial Simplified Pinyin composition text as a final checkpoint until composition is completed or safely flushed.

#### Scenario: Active Simplified Pinyin composition
- **WHEN** the user is in an active Simplified Pinyin composition session
- **THEN** the extension SHALL treat intermediate composition text as composing state and SHALL NOT finalize it as a durable checkpoint prematurely

#### Scenario: Composition completes
- **WHEN** a Simplified Pinyin composition session ends
- **THEN** the extension SHALL read the completed composer text and checkpoint the completed result
