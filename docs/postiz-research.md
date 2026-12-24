# Public product and architecture research: Postiz

Reference inspected: https://github.com/gitroomhq/postiz-app (public repository, AGPL-3.0).

This is a clean-room product study. This document records high-level capabilities and architecture observations; it does not reproduce source code, schemas, UI assets, copy, or branding.

## Product surfaces observed

- Multi-account social publishing across a broad provider catalogue.
- Content composer, drafts, scheduled posts and calendar.
- Per-network integrations and OAuth connection flows.
- Media upload/library and media processing.
- Analytics dashboards and top-post reporting.
- Team/workspace and permission concepts.
- Automation and auto-post workflows.
- AI/copilot capabilities, public API, webhooks, MCP and CLI/SDK surfaces.
- A separate orchestration application with activities and durable workflows.

## Repository structure observed at a high level

- `apps/frontend`: Next.js user interface.
- `apps/backend`: NestJS API and route controllers.
- `apps/orchestrator`: separate workflow orchestration service.
- `apps/commands`: command/agent execution surface.
- `libraries/nestjs-libraries`: shared data, integrations and service layer.
- Prisma schema in the shared database library.
- Social network adapters are separated by provider.
- Durable publishing and media workflows are separated from request handlers.

## Independent implementation choices

FlowBot Social AI uses a smaller modular foundation first: Next.js + TypeScript, PostgreSQL + Prisma, provider adapter interfaces, and a separately deployable worker boundary. It will add real provider integrations incrementally after OAuth credentials and platform requirements are verified.

## Feature parity checklist

- [x] Separate app and repository
- [x] Initial workspace dashboard prototype
- [x] Core relational model for workspaces, channels, posts, targets, jobs and media
- [ ] Authentication, sessions and workspace RBAC
- [ ] Durable queue worker and retry/dead-letter handling
- [ ] OAuth connection for each provider
- [ ] Media upload and processing
- [ ] Calendar views and bulk operations
- [ ] Platform-specific composer variants and validation
- [ ] Real publishing adapters
- [ ] Analytics ingestion and reporting
- [ ] AI assistant with usage controls
- [ ] Automations, RSS and evergreen content
- [ ] Public API, webhooks and MCP server
