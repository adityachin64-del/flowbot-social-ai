# FlowBot Social AI

An independent social media management application. This repository is separate from FlowBot's core application.

## Product scope

- Multi-workspace social accounts and team roles
- Unified post composer with per-channel content variants
- Drafts, scheduling, publishing queue, retries and post history
- Media library and asset processing
- Calendar and campaign planning
- Analytics and reporting
- AI writing assistant and reusable brand voice
- Automation rules, RSS ingestion and evergreen content
- Public API, webhooks and an MCP interface

## Architecture

The initial application uses Next.js App Router, TypeScript, PostgreSQL and Prisma. Publishing is designed around an asynchronous worker boundary: API requests create durable jobs; workers claim due jobs, publish through provider adapters, record provider responses, and retry transient failures with bounded exponential backoff.

See [docs/architecture.md](docs/architecture.md), [docs/postiz-research.md](docs/postiz-research.md), and [docs/roadmap.md](docs/roadmap.md).

## Local development

1. Install Node.js 22+ and PostgreSQL 16+.
2. Copy `.env.example` to `.env` and set `DATABASE_URL`.
3. Run `npm install`.
4. Run `npx prisma generate` and `npx prisma db push`.
5. Run `npm run dev` and open http://localhost:3000.

The first UI milestone is a functional local workspace prototype. Social OAuth credentials and production publishing workers must be configured per provider before real publishing is enabled.

## License and clean-room implementation

This project is independently implemented. Postiz is used as a public product and architecture reference only; its AGPL-3.0 source code, branding, assets and proprietary hosted services are not copied into this application. Review third-party dependency licenses before distribution.
