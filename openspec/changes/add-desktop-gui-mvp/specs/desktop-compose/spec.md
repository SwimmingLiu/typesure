## ADDED Requirements

### Requirement: Desktop Compose provides a safe writing surface
The desktop app SHALL provide a Compose window where the user can write plain-text and Markdown-friendly drafts without relying on the target desktop AI app’s input field.

#### Scenario: User opens Compose
- **WHEN** the user opens the Compose window
- **THEN** the app SHALL show a focused text editor ready for input

#### Scenario: Compose preserves formatting
- **WHEN** the user writes multiline text with Markdown formatting, whitespace, or blank lines
- **THEN** the app SHALL preserve that content exactly in local draft state

### Requirement: Desktop Compose autosaves and restores unfinished drafts
The desktop app SHALL autosave the current compose draft and restore the last unfinished compose draft after the window or app is reopened.

#### Scenario: Compose autosaves on idle
- **WHEN** the user stops typing for the idle-save interval
- **THEN** the app SHALL persist the current compose draft locally

#### Scenario: Compose restores after reopen
- **WHEN** the user closes and reopens the Compose window while an unfinished compose draft exists
- **THEN** the app SHALL restore that draft into the editor

#### Scenario: Compose restores after app restart
- **WHEN** the app restarts while an unfinished compose draft exists
- **THEN** the app SHALL restore that draft into the editor

### Requirement: Desktop Compose supports quick outbound use
The desktop app SHALL let the user quickly copy the current compose draft and clear it intentionally.

#### Scenario: User copies compose draft
- **WHEN** the user triggers Copy in Compose
- **THEN** the app SHALL write the current compose draft to the clipboard

#### Scenario: User clears compose draft
- **WHEN** the user triggers Clear with non-empty compose content
- **THEN** the app SHALL require confirmation before removing the draft contents
