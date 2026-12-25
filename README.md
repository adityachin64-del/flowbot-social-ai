
# FlowBot Social AI

A standalone social media management application with its own Next.js runtime, PostgreSQL data model and background workers. It does not use FlowBot's main application database.

This is a clean-room implementation inspired by public social-management workflows. It does not copy Postiz source code, assets or branding; this repository retains its MIT license.

## Implemented foundation

- Workspace authentication, membership roles, invitations and role checks.
- PostgreSQL-backed posts, post targets, campaigns, media, approvals, inbox items, notifications and automations.
- S3-compatible signed media uploads and signed previews.
- OAuth connection flows for X, Meta (Facebook Pages and linked Instagram professional accounts), LinkedIn, TikTok, YouTube and Threads. Provider app approval, credentials and account permissions are external prerequisites.
- Publishing worker adapters for X text, Facebook text, LinkedIn text, Instagram image/carousel/Reels, Threads text, TikTok video and YouTube video. Each format has provider-specific constraints; successful CI is not a real-account publishing test.
- Per-channel post copy overrides through the post API.
- Provider sync workers for Meta comments/insights and X/LinkedIn/TikTok/YouTube/Threads metrics and supported inbox ingestion.
- Unified inbox persistence and triage, with provider reply support currently limited to X and LinkedIn.
- Approval requests, review comments and in-app notifications.
- RSS-to-draft and evergreen scheduling workers with configurable filters.
- Admin live-account verification endpoint, normalized analytics API and configurable AI draft endpoint.

## Important limitations before public SaaS

- Provider OAuth approval, live account permissions, publishing and analytics must be tested with real authorized accounts. A connected OAuth profile does not prove every publish format or insight permission works.
- Analytics are currently account/channel snapshots, not complete per-post performance analytics. TikTok account video count is deliberately not presented as impressions; video-level metrics still need a video.list-scoped collector.
- Inbox moderation and replies are not uniform across networks. X and LinkedIn replies are implemented; Meta/Threads reply actions and broader moderation need completion and live tests.
- The composer still needs a polished per-platform editing experience, rich media validation/previews, and a fully server-backed calendar workflow.
- Pinterest, Reddit, Bluesky, Mastodon, Telegram, Discord, WordPress and Medium are not implemented providers.
- AI is currently a draft-generation foundation, not a full autonomous social agent or image/video generation suite.
- Security work remains: email verification, password recovery, MFA/passkeys, login throttling, comprehensive rate limits, monitoring, backup/restore drills and independent security review.
- The app and persistent workers have not been confirmed deployed to production in this repository's current release state.

## Local development

Requirements: Node.js 22+, npm and PostgreSQL.

Install dependencies, copy .env.example to .env, configure DATABASE_URL, AUTH_SECRET and TOKEN_ENCRYPTION_KEY, then run Prisma generate, Prisma db push and npm run dev.

## Persistent workers

Run each process as its own long-running service under Docker, systemd, Railway, Render or another worker-capable host. Do not run polling workers as Vercel serverless functions.

Processes: npm run worker, npm run provider-sync-worker, npm run provider-parity-worker, npm run rss-worker and npm run evergreen-worker.

See the worker deployment guide for responsibilities and environment requirements. Run Prisma migrations/schema updates before deploying a release that changes the data model.

## Documentation

- Architecture: docs/architecture.md
- API reference: docs/api.md
- Feature matrix: docs/feature-matrix.md
- Provider integration contract: docs/provider-integration.md
- Platform suite: docs/platform-suite.md
- Worker deployment: docs/worker-deployment.md
- Security and deployment checklist: docs/security-and-deployment.md
- Postiz public research notes: docs/postiz-research.md
- Roadmap: docs/roadmap.md
