## ADDED Requirements

### Requirement: Desktop Vault lists and filters local drafts
The desktop app SHALL provide a Vault view that lists local drafts, supports search, and lets the user filter drafts by recent, favorites, compose, and browser sources.

#### Scenario: User sees recent drafts
- **WHEN** the user opens the Vault and drafts exist
- **THEN** the app SHALL show a recent drafts list with title hint, source metadata, updated time, and preview text

#### Scenario: User filters Vault results
- **WHEN** the user selects a Vault filter
- **THEN** the app SHALL limit the visible results to drafts matching that filter

#### Scenario: User searches Vault
- **WHEN** the user enters search text in the Vault
- **THEN** the app SHALL return drafts whose text, title hint, source app, or source host match the query

### Requirement: Desktop Vault supports draft inspection and management
The desktop app SHALL provide a draft detail experience with full text, metadata, copy, delete, and favorite actions.

#### Scenario: User opens draft detail
- **WHEN** the user selects a draft from the Vault
- **THEN** the app SHALL show the draft’s full text and source metadata

#### Scenario: User copies a draft from Vault
- **WHEN** the user triggers a copy action from the list or detail view
- **THEN** the app SHALL write the full draft text to the clipboard

#### Scenario: User favorites a draft
- **WHEN** the user toggles the favorite state on a draft
- **THEN** the app SHALL persist the updated favorite state and reflect it in the Vault

#### Scenario: User deletes a draft
- **WHEN** the user confirms draft deletion
- **THEN** the app SHALL remove that draft from the Vault
