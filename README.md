# FlowBot Social AI

A standalone social media management application being built for the FlowBot ecosystem. It has its own repository, app runtime and PostgreSQL data model. It does not read or write FlowBot's production database.

## Product scope

The goal is a clean-room social publishing platform inspired by the category and publicly observable workflows of products such as Postiz. This repository does not copy Postiz source code, assets, branding or proprietary implementation. Postiz is AGPL-3.0; this project retains its existing MIT license and uses an independent implementation.

## Current workspace MVP

- Responsive workspace shell with overview and module navigation.
- Post composer with draft creation, scheduling metadata, campaign assignment and status changes.
- Posts list with search, review request, approval, mark-as-published and delete actions.
- Monthly publishing calendar.
- Local media library for image/video previews (5 MB per file in this prototype).
- Campaign creation and post grouping.
- Social profile list for Instagram, Facebook, LinkedIn, X, YouTube and TikTok.
- Basic workspace activity counts and publishing-status analytics.
- Local AI drafting template to validate the writing workflow.
- Prisma/PostgreSQL data model for users, workspaces, memberships, social channels, posts, targets, publishing jobs, media, campaigns and audit events.
- Provider adapter contract and PostgreSQL queue-claiming foundation.
- GitHub Actions CI for Prisma validation, TypeScript checking and Next.js build.

## Important current limitations

The UI prototype stores its interactive records in the current browser's localStorage. It is not yet multi-user or production-persistent. The social profiles are not authenticated OAuth connections; no live platform publishing or platform analytics are enabled. The AI drafting screen currently uses a local template, not an LLM. Media previews are browser-local and not uploaded to object storage. Team, automations and settings screens are scaffolds.

Do not use this prototype to promise customers live publishing until authentication, workspace authorization, encrypted token storage, provider OAuth, publishing workers, media storage and platform compliance checks have been implemented and tested.

## Run locally

Requirements: Node.js 22+, npm and PostgreSQL.

```bash
npm install
cp .env.example .env
# Set DATABASE_URL to a PostgreSQL database you control.
npx prisma generate
npx prisma db push
npm run dev
```

Open http://localhost:3000.

## Validation

```bash
npm run typecheck
npm run build
npx prisma validate
```

GitHub Actions runs these checks on pushes and pull requests to `main`.

## Architecture

See [architecture](docs/architecture.md), [provider integration contract](docs/provider-integration.md), [Postiz public research notes](docs/postiz-research.md), and [roadmap](docs/roadmap.md).
