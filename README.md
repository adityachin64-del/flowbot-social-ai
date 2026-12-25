# FlowBot Social AI

A standalone social media management application. It has its own repository, app runtime and PostgreSQL data model; it does not use FlowBot's production database.

The implementation is clean-room: it studies public product workflows and architecture patterns but does not copy Postiz source code, assets or branding. Postiz is AGPL-3.0; this repository retains its pre-existing MIT license.

## Implemented foundation

- Responsive workspace dashboard, post composer, post list and monthly calendar.
- Email/password registration and login using bcrypt password hashes and HTTP-only signed session cookies.
- Workspace and membership records with server-side membership checks.
- PostgreSQL-backed post, campaign, social-channel and media APIs.
- Same-origin protection for mutating API requests.
- X OAuth 2.0 Authorization Code + PKCE connection flow, encrypted access/refresh token storage and profile retrieval.
- Text-only X publishing worker with token refresh, per-target outcomes and bounded exponential retry.
- S3-compatible signed media uploads, metadata confirmation and signed preview URLs.
- Configurable OpenAI-compatible AI draft endpoint.
- Prisma schema, API documentation, deployment/security checklist and GitHub Actions CI.

## Still not production-complete

- OAuth is implemented for X only. Instagram/Facebook, LinkedIn, TikTok, YouTube, Threads, Pinterest, Reddit and Bluesky need their own approved apps and adapters.
- X publishing currently supports text-only posts. Media publishing and X analytics are not implemented.
- Live platform analytics, comments/inbox management, RSS automations, evergreen queues and team invitation/approval workflow are not complete.
- Media upload requires a configured S3-compatible bucket and correct bucket CORS rules.
- The worker must run as a persistent background process on a worker-capable host. Vercel serverless functions are not a persistent worker.
- The current dashboard still has some browser-local UI state; core posts, channels, campaigns and media APIs are database-backed.
- Security hardening still needed before public SaaS: email verification, password reset, MFA, rate limiting, audit coverage, monitoring, backups and independent security review.
- OAuth provider approval, production credentials, terms/privacy documents and deployment settings require the account owner.

## Local development

Requirements: Node.js 22+, npm and PostgreSQL.

```bash
npm install
cp .env.example .env
# Configure DATABASE_URL, AUTH_SECRET and TOKEN_ENCRYPTION_KEY.
npx prisma generate
npx prisma db push
npm run dev
```

Open http://localhost:3000.

## Background worker

```bash
npm run worker
```

Run this as a persistent worker process, not as a Vercel request handler. It processes due text-only X publishing jobs. Configure `X_CLIENT_ID`, optional `X_CLIENT_SECRET`, `X_REDIRECT_URI`, `TOKEN_ENCRYPTION_KEY` and PostgreSQL.

## Required environment variables

See [.env.example](.env.example), [X OAuth setup](docs/x-oauth-setup.md) and [security/deployment checklist](docs/security-and-deployment.md).

## Documentation

- [Architecture](docs/architecture.md)
- [API reference](docs/api.md)
- [Feature matrix](docs/feature-matrix.md)
- [Provider integration contract](docs/provider-integration.md)
- [Storage setup](docs/storage-setup.md)
- [Worker deployment](docs/worker-deployment.md)
- [X OAuth setup](docs/x-oauth-setup.md)
- [API reference](docs/api.md)
- [Postiz public research notes](docs/postiz-research.md)
- [Roadmap](docs/roadmap.md)


## Additional social workflows

The social suite now includes Meta, LinkedIn, TikTok, YouTube and Threads OAuth entry points; provider publishing adapters; approval requests and review comments; a normalized analytics view; a unified inbox; RSS-to-draft and evergreen scheduling workers.

Run the persistent processes separately:

- `npm run worker` — scheduled publishing.
- `npm run provider-sync-worker` — Meta/Threads comment and Meta insight collection.\n- `npm run provider-parity-worker` — LinkedIn/X inbox ingestion and cross-provider analytics collection.
- `npm run rss-worker` — RSS polling and draft generation.
- `npm run evergreen-worker` — recurring evergreen post scheduling.

Configure each provider's OAuth app and exact callback URL from `.env.example`. The OAuth app must have the required scopes and production approval. Run `npx prisma db push` (or a reviewed migration) after deploying the schema changes.

Run `npm run provider-parity-worker` as a persistent process. The `/api/providers/verify` admin endpoint performs live read checks against each connected account. Provider app review, account eligibility, rate limits, granted scopes and real-account tests remain required before production. YouTube uploads are private by default in this worker version.
