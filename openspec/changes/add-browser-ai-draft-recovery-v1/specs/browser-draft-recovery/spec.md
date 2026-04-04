## ADDED Requirements

### Requirement: Restore shall prefer safe inline recovery
The extension SHALL offer one-click inline restore only when the current tab owns the draft writer lease, the matching composer is found, and the current composer is empty.

#### Scenario: Empty composer with valid ownership
- **WHEN** the current tab owns the draft identity and the matching composer is empty
- **THEN** the extension SHALL offer inline restore into that composer

#### Scenario: Non-owner tab attempts restore
- **WHEN** another tab with the same draft identity does not own the writer lease
- **THEN** the extension SHALL NOT auto-restore into the composer in that tab

### Requirement: Restore shall not overwrite non-empty text silently
The extension SHALL NOT overwrite non-empty composer text automatically when the current composer content differs from the stored draft.

#### Scenario: Current composer already contains other text
- **WHEN** a matching stored draft exists but the current composer is non-empty and does not match the stored draft
- **THEN** the extension SHALL offer explicit recovery actions such as copy or compare/replace instead of auto-overwriting the composer

#### Scenario: User dismisses a restore conflict
- **WHEN** the user dismisses a non-empty restore conflict
- **THEN** the extension SHALL leave the current composer content unchanged

### Requirement: Restore shall support popup fallback
The extension SHALL provide popup-based recovery whenever inline restore is unavailable because the composer cannot be located, the current tab is not the owner, or the adapter is in a degraded state.

#### Scenario: Composer cannot be found
- **WHEN** the extension cannot locate the expected composer for a stored draft
- **THEN** the popup SHALL expose the stored draft with at least a copy-based recovery action

#### Scenario: Adapter is degraded
- **WHEN** a site adapter is marked unhealthy
- **THEN** the extension SHALL remove inline restore for that site and keep popup recovery available where safe

### Requirement: Submitted text shall not reappear as an unsent restore
The extension SHALL stop presenting a draft as restorable unsent text once the site adapter has high-confidence evidence that the text has been submitted successfully.

#### Scenario: Successful submit is detected
- **WHEN** the adapter detects a supported submit boundary and the message appears in the conversation flow
- **THEN** the extension SHALL mark the draft as submitted and suppress inline restore for that submitted content

#### Scenario: Ambiguous submit boundary
- **WHEN** the adapter cannot determine with high confidence whether the text was submitted
- **THEN** the extension SHALL prefer keeping the draft recoverable rather than deleting it as submitted
