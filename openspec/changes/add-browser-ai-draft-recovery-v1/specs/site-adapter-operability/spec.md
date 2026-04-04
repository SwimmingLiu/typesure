## ADDED Requirements

### Requirement: Site adapters shall expose health state
Each supported site adapter SHALL evaluate whether it can safely detect the primary composer, read composer text, and enforce restore boundaries, and SHALL expose an unhealthy state when those checks fail.

#### Scenario: Adapter health check fails
- **WHEN** the adapter cannot satisfy its required DOM invariants for a supported site
- **THEN** the adapter SHALL transition to an unhealthy state for that site

#### Scenario: Healthy adapter resumes after reload
- **WHEN** a previously unhealthy adapter passes its health checks again after reload or reinjection
- **THEN** the extension SHALL allow that site to return to healthy operation

### Requirement: Users shall be able to disable a broken site
The extension SHALL provide a per-site kill-switch so the user can disable capture and restore on a specific supported site without uninstalling the extension entirely.

#### Scenario: User disables one supported site
- **WHEN** the user turns off capture for a supported site
- **THEN** the extension SHALL stop draft capture and restore actions for that site while leaving other supported sites unaffected

#### Scenario: Site is disabled after unsafe drift
- **WHEN** a site is marked unhealthy and the user disables it
- **THEN** the extension SHALL preserve existing stored drafts for manual recovery while preventing new capture or inline restore on that site

### Requirement: The extension shall record a local redacted event timeline
The extension SHALL maintain a local redacted event timeline for draft lifecycle debugging, including state transitions, checkpoint reasons, restore attempts, and adapter health failures, without storing prompt plaintext in the timeline.

#### Scenario: Draft checkpoint occurs
- **WHEN** a draft checkpoint is written
- **THEN** the extension SHALL record a timeline entry containing the site, draft identity metadata, checkpoint reason, and timestamp without storing prompt text

#### Scenario: Restore is attempted
- **WHEN** the extension offers or applies a restore action
- **THEN** the extension SHALL record the restore path and outcome in the local timeline without storing prompt text

### Requirement: Supported and unsupported boundaries shall be explicit
The extension SHALL expose which sites, input paths, and browser contexts are supported in V1 and SHALL treat unsupported contexts as non-capture or degraded contexts.

#### Scenario: Unsupported browser context is used
- **WHEN** the user opens a supported site in an unsupported V1 context such as incognito mode
- **THEN** the extension SHALL treat that context as unsupported rather than claiming normal protection

#### Scenario: Unsupported input path is encountered
- **WHEN** a supported site presents an unsupported input path such as attachments or rich structured content beyond the primary plain-text composer
- **THEN** the extension SHALL leave that path outside the protected V1 behavior boundary
