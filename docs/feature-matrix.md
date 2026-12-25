
# Feature matrix

Status is based on repository code, not UI labels. "Implemented foundation" means code exists but does not imply a successful real-account production test.

| Area | Current implementation | Remaining for Postiz-level parity |
|---|---|---|
| Workspace/auth | Email/password, signed session, membership roles and invites | Email verification, recovery, MFA/passkeys, throttling |
| Composer/posts | DB-backed post APIs, scheduled jobs, multiple targets, per-target copy API | Full per-platform composer UI, validation, previews, drafts autosave |
| Calendar | Monthly calendar UI and scheduled post model | Server-backed drag/drop, week/day views, timezone edge cases, queue slots |
| Publishing | X, Facebook, LinkedIn, Instagram, Threads, TikTok and YouTube adapters | Real-account E2E tests, provider-specific media edge cases, retries/reconciliation |
| Media | S3-compatible signed uploads and media metadata | Asset folders, search, crop/resize, editing, transcodes, malware scanning |
| Campaigns | Workspace-scoped campaign CRUD | Campaign-level reporting, templates and collaboration |
| Analytics | Channel-level snapshots and normalized workspace API | Post-level metrics, time-series comparisons, export and verified provider coverage |
| Inbox | Unified comments, assignment, notes and triage; X/LinkedIn replies | More reply adapters, moderation actions, saved views, SLA and live verification |
| Approvals | Request/decision API, review comments and notifications | Full UI workflow, multi-step rules, email/push delivery and audit views |
| Automations | RSS-to-draft and evergreen workers with filters | Event triggers, visual builder, delivery guarantees and monitoring |
| AI | Configurable LLM draft endpoint | Agentic actions, brand voice, image/video generation, approvals and usage controls |
| Developer tools | Internal APIs and provider worker contracts | Public API keys, webhooks, MCP server, CLI, n8n/Make |
| Platforms | X, Facebook, Instagram, LinkedIn, TikTok, YouTube, Threads | Pinterest, Reddit, Bluesky, Mastodon, Telegram, Discord, WordPress, Medium |
| Operations | CI, health endpoint, persistent worker scripts | Production deployment, alerts, backups/restore, rate limits, security review |

## Release rule

Do not mark a provider or feature production ready solely because its UI, OAuth redirect, or CI check exists. Require approved scopes, live authorized-account tests, successful publish/read/reply tests for each claimed format, and observable retry/reconciliation behavior.
