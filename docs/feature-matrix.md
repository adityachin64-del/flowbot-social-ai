# Feature matrix

| Area | Current state | Production requirement |
|---|---|---|
| Dashboard | Interactive UI | Authenticated workspace data |
| Composer | Draft and schedule metadata in browser | API persistence, provider validation |
| Calendar | Monthly local calendar | Server-backed schedule and timezone rules |
| Posts | Search, review-state simulation, delete | Real approval workflow and provider delivery |
| Media | Browser-local image/video previews | Object storage, signed uploads, virus/type checks |
| Campaigns | Local grouping | Database-backed campaign management |
| Social channels | Profile directory | OAuth, encrypted tokens, refresh and revoke |
| Analytics | Workspace status counts | Official platform insights APIs |
| AI assistant | Local draft template | Configured LLM provider, usage controls and safety review |
| Team | Navigation scaffold | Invitations, sessions and role enforcement |
| Automations | Navigation scaffold | Durable event/cron execution and auditability |
| Publishing queue | PostgreSQL claim helper | Worker deployment, idempotency and per-platform retries |

The current browser prototype is useful for evaluating the product workflow. It is not a live social media scheduler yet.
