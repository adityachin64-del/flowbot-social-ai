# Delivery roadmap

This roadmap separates a usable prototype from a production social publishing service. Do not mark a milestone complete without tests and provider verification.

## Milestone 1 — Workspace MVP (implemented in UI prototype)
- [x] Responsive standalone workspace shell.
- [x] Post composer, drafts, schedule metadata and post status management.
- [x] Monthly calendar and searchable post list.
- [x] Media library browser preview.
- [x] Campaign grouping.
- [x] Social profile directory.
- [x] Local activity analytics and AI drafting workflow.
- [x] PostgreSQL Prisma domain schema and provider/queue foundations.
- [x] CI workflow for Prisma, TypeScript and Next build.

## Milestone 2 — Production foundation (not complete)
- [ ] Authentication with secure sessions, password reset and optional SSO.
- [ ] Workspace-scoped authorization and role enforcement on every API.
- [ ] Move all browser-local data to authenticated PostgreSQL APIs.
- [ ] Database migrations, seed data, audit log coverage and integration tests.
- [ ] Object storage for media with signed uploads, validation and cleanup.
- [ ] Rate limits, CSRF protections, security headers and secret rotation.
- [ ] Error tracking, structured logs, metrics and backup/restore runbook.

## Milestone 3 — Publishing integrations (not complete)
- [ ] OAuth apps, callback validation, state/PKCE where supported and token encryption.
- [ ] Instagram/Facebook publishing adapter with Meta app review and permission checks.
- [ ] LinkedIn, X, YouTube, TikTok and Pinterest adapters, each verified against current official APIs.
- [ ] Provider-specific media processing, post validation and character/format limits.
- [ ] Durable scheduled worker, retries, idempotency, dead-letter handling and per-target results.
- [ ] Real connection health and token refresh management.

## Milestone 4 — Collaboration and automation (not complete)
- [ ] Team invitations and OWNER/ADMIN/EDITOR/APPROVER/VIEWER permissions.
- [ ] Review workflows, comments, approval history and notifications.
- [ ] RSS-to-social, evergreen queues and event-triggered automations.
- [ ] Campaign planning, reusable templates and content labels.

## Milestone 5 — AI and analytics (not complete)
- [ ] Provider-backed AI captions, rewriting, platform variants and brand voice.
- [ ] AI image/video workflow with user review before publishing.
- [ ] Platform insights ingestion, normalized metrics and date-range reporting.
- [ ] Post performance comparisons and exportable reports.

## Release gate
Production release requires successful CI, security review, database migration rehearsal, provider sandbox/live verification, and end-to-end tests for authorization and publishing. A demo status label must never be mistaken for a real platform publish result.
