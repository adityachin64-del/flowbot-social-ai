# Delivery roadmap

## Implemented in this repository
- [x] Standalone responsive workspace UI.
- [x] Registration/login/logout and signed HTTP-only session cookie.
- [x] Workspace and membership creation and lookup.
- [x] Workspace-scoped post CRUD and campaign create/delete APIs.
- [x] Social channel profile APIs and secure channel removal.
- [x] S3-compatible presigned media upload, confirmation, preview and delete APIs.
- [x] Same-origin checks for mutating API routes.
- [x] X OAuth 2.0 PKCE account connection and encrypted token persistence.
- [x] Text-only X publishing worker with refresh-token handling and retries.
- [x] OpenAI-compatible AI draft endpoint.
- [x] CI workflow, security notes, API docs and provider setup docs.

## Remaining before public production
- [ ] Complete email verification, password reset, MFA/passkeys, login throttling and account recovery.
- [ ] Move every remaining dashboard UI action from local state to database APIs.
- [ ] Add team invitations, role-specific review approvals, comments and notifications.
- [ ] Implement OAuth/publishing adapters for Instagram and Facebook (Meta review required), LinkedIn (Marketing Developer Platform access may require approval), TikTok, YouTube, Threads, Pinterest, Reddit and Bluesky.
- [ ] Implement provider-specific media uploads, formats, carousels, reels, shorts and video processing.
- [ ] Add analytics ingestion from official platform APIs and normalized reporting.
- [ ] Add comments and unified social inbox where provider APIs permit.
- [ ] Add RSS automations, evergreen queue and event-triggered workflows.
- [ ] Add webhook subscriptions and delivery/reconciliation.
- [ ] Add integration tests, end-to-end tests, rate limits, security headers, monitoring, backups and restore tests.
- [ ] Deploy app, PostgreSQL, object storage and persistent worker; verify production OAuth callbacks and live publishing.

## Release gate
A platform is not marked integrated until its OAuth app has the correct permissions, provider API calls pass against a real authorized test account, media rules are tested, publishing outcomes are reconciled and CI/E2E checks pass. UI labels and locally marked statuses must never be represented as real provider publishing.
