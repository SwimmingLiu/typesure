## ADDED Requirements

### Requirement: Desktop tray exposes the primary recovery actions
The desktop app SHALL provide a menu bar surface that lets the user open the Vault, open Compose, open Quick Restore, export local data, reset local data, and quit the app.

#### Scenario: Tray opens core surfaces
- **WHEN** the user opens the TypeSure menu bar surface
- **THEN** the app SHALL display actions for Vault, Compose, and Quick Restore

#### Scenario: Tray exposes local controls
- **WHEN** the user opens the TypeSure menu bar surface
- **THEN** the app SHALL display actions for exporting local data, resetting local data, and quitting the app

### Requirement: Desktop tray shows lightweight recovery status
The desktop app SHALL show a compact status signal in the menu bar surface so the user can understand whether recent local drafts exist without opening the full Vault.

#### Scenario: Tray shows recent draft status
- **WHEN** the user opens the menu bar surface and drafts exist
- **THEN** the app SHALL show a recent-draft count or last-saved signal

#### Scenario: Tray shows empty status
- **WHEN** the user opens the menu bar surface and no drafts exist
- **THEN** the app SHALL show an explicit empty status
