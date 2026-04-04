## ADDED Requirements

### Requirement: Desktop quick restore opens from a global shortcut
The desktop app SHALL provide a global shortcut that opens a keyboard-first quick restore palette from anywhere on the desktop.

#### Scenario: User opens quick restore
- **WHEN** the user presses the configured global quick restore shortcut
- **THEN** the app SHALL open the quick restore palette

#### Scenario: User closes quick restore
- **WHEN** the user presses Escape while the quick restore palette is open
- **THEN** the app SHALL close the palette

### Requirement: Desktop quick restore supports recent-draft selection and copy
The desktop app SHALL let the user navigate recent drafts inside the quick restore palette and copy the selected draft without opening the full Vault.

#### Scenario: Palette lists recent drafts
- **WHEN** the quick restore palette opens and recent drafts exist
- **THEN** the app SHALL show recent draft results with title hint, source metadata, and updated time

#### Scenario: Keyboard selection copies the chosen draft
- **WHEN** the user highlights a draft in quick restore and presses Enter
- **THEN** the app SHALL copy the selected draft to the clipboard

#### Scenario: Palette handles empty history
- **WHEN** the quick restore palette opens and no drafts exist
- **THEN** the app SHALL show an explicit empty state instead of an empty list
