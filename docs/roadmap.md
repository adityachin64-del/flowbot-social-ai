
# Delivery roadmap

## Implemented foundation

- [x] Standalone Next.js workspace UI and PostgreSQL/Prisma data model.
- [x] Email/password login, signed HTTP-only sessions, workspace membership and invitations.
- [x] Workspace-scoped post, channel, campaign and media APIs.
- [x] S3-compatible presigned media upload and signed preview flow.
- [x] X OAuth PKCE; Meta, LinkedIn, TikTok, YouTube and Threads OAuth entry/callback flows.
- [x] Publishing adapters for X text, Facebook text, LinkedIn text, Instagram image/carousel/Reels, Threads text, TikTok video and YouTube video.
- [x] Per-channel post copy override support in the post API.
- [x] Approval request/decision APIs, review comments and in-app notifications.
- [x] Unified inbox persistence, assignment, internal notes and triage.
- [x] X mention and LinkedIn comment ingestion; Facebook/Instagram/Threads comment ingestion.
- [x] X and LinkedIn reply adapters.
- [x] Channel-level analytics snapshot schema/API and provider sync worker foundations.
- [x] RSS-to-draft and evergreen scheduling worker foundations.
- [x] Configurable AI draft endpoint, provider verification endpoint and CI.

## Priority 1 — make existing providers reliable

- [ ] Run authorized-account tests for every provider and every advertised media format.
- [ ] Verify OAuth refresh/reconnect behavior, scope reporting and revoke/disconnect flows.
- [ ] Fix remaining provider-specific error handling, media limits and idempotent publish reconciliation.
- [ ] Add provider contract tests and E2E publish/read/reply/analytics tests.
- [ ] Implement TikTok video-level insights using the approved video.list scope; never map account video count to impressions.
- [ ] Implement complete per-provider reply/moderation coverage and show unsupported actions clearly.
- [ ] Add worker health, last-success timestamps, retry visibility, dead-letter handling and alerting.

## Priority 2 — Postiz-level publishing experience

- [ ] Build per-platform composer tabs with body/media overrides, character counters and live previews.
- [ ] Add drag-and-drop week/month calendar, queue slots, timezone-aware rescheduling and bulk actions.
- [ ] Add media library folders, search, crop/resize, image editing and video transcode pipeline.
- [ ] Add posting sets, saved channel groups, post signatures and reusable templates.
- [ ] Add campaign performance reports and export.

## Priority 3 — analytics and inbox

- [ ] Add post-level analytics records and provider-specific post insight collectors.
- [ ] Add time-series charts, period comparisons, best-time analysis and CSV export.
- [ ] Complete inbox reply/moderation adapters, saved views, assignment rules and notification delivery.
- [ ] Add approval policies, multi-stage review, email/push notifications and audit history UI.

## Priority 4 — AI and developer ecosystem

- [ ] Build AI agent actions for create/edit/schedule/publish and analytics questions with explicit confirmation gates.
- [ ] Add brand voice, content repurposing and platform-specific rewrite tools.
- [ ] Add AI image/video generation integrations.
- [ ] Publish scoped API keys, public REST API, signed webhooks, MCP server and CLI.
- [ ] Add n8n/Make integrations and integration documentation.

## Priority 5 — more networks and SaaS operations

- [ ] Add Pinterest, Reddit, Bluesky, Mastodon, Telegram, Discord, WordPress and Medium only after official API/scope review.
- [ ] Add email verification, password reset, MFA/passkeys, login throttling and comprehensive API rate limits.
- [ ] Add billing, usage metering, plan limits, tenant audit exports and support tooling.
- [ ] Deploy app, database, object storage and all workers with alerts, backups and restore drills.

## Release gate

A platform is not production-ready until the provider app has approved scopes, an authorized real account passes connection and token-refresh checks, each advertised format is published and reconciled, read/reply/analytics permissions are verified, and CI plus E2E tests pass.
