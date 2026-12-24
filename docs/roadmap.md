# Delivery roadmap

## Milestone 1 — Standalone foundation
- Independent repository, app shell, dashboard and local composer.
- PostgreSQL data model for teams, channels, posts, jobs and media.
- Environment and deployment documentation.

## Milestone 2 — Secure workspace
- Authentication, session management, invitations and workspace roles.
- Audit trail, authorization tests and encrypted provider credentials.
- PostgreSQL migrations and seed/demo workspace.

## Milestone 3 — Publishing engine
- Queue worker with leases, idempotency and bounded retries.
- Provider adapter contract and first real integrations.
- Provider-specific content validation and publishing receipts.

## Milestone 4 — Content operations
- Monthly/weekly calendar, drag-and-drop rescheduling and bulk actions.
- Media library, signed uploads, thumbnails and video metadata.
- Approval flows, comments, campaigns and reusable templates.

## Milestone 5 — Intelligence and automation
- AI caption generation, brand voice and channel-specific variants.
- Analytics ingestion, post performance and reports.
- RSS/evergreen automation, webhooks and public API.
- MCP tools for agent-driven drafting and scheduling.

## Milestone 6 — Production hardening
- Provider token refresh and revocation.
- Observability, alerting, rate limits, backups and disaster recovery.
- Security review, load tests and platform compliance review.
