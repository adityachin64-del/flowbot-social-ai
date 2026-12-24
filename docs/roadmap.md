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
- [x] Workspace invitations and role-aware team membership.\n- [x] Approval request/decision API with review comments and audit events.\n- [x] Unified inbox data model and comment triage/assignment API (provider ingestion/replies still require adapters).
- [x] Meta OAuth for Facebook Pages and linked Instagram professional accounts; Facebook Page text publishing adapter.\n- [x] LinkedIn OAuth and text publishing adapter (app/product permissions and live verification required).\n- [ ] Instagram media publishing, TikTok, YouTube and Threads OAuth/media publishing adapters; Pinterest, Reddit and Bluesky.
- [ ] Implement provider-specific media uploads, formats, carousels, reels, shorts and video processing.
- [x] Normalized analytics snapshot schema, ingestion endpoint and workspace reporting API.\n- [ ] Official provider analytics collectors and scheduled sync jobs.
- [x] Unified inbox persistence, listing, assignment, internal notes and triage status.\n- [ ] Provider comment ingestion, replies and moderation actions.
- [x] RSS feed and evergreen automation configuration APIs, feed item parser and deduplication schema.\n- [ ] Persistent RSS polling, evergreen queue scheduler and event-triggered execution worker.
- [ ] Add webhook subscriptions and delivery/reconciliation.
- [ ] Add integration tests, end-to-end tests, rate limits, security headers, monitoring, backups and restore tests.
- [ ] Deploy app, PostgreSQL, object storage and persistent worker; verify production OAuth callbacks and live publishing.

## Release gate
A platform is not marked integrated until its OAuth app has the correct permissions, provider API calls pass against a real authorized test account, media rules are tested, publishing outcomes are reconciled and CI/E2E checks pass. UI labels and locally marked statuses must never be represented as real provider publishing.
