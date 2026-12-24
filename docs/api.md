# API reference

All application endpoints are same-origin JSON APIs. Except health, all endpoints require the HTTP-only session cookie created by registration/login.

## Authentication
- `POST /api/auth/register`: `{ email, password, name?, workspaceName? }`; password minimum 12 characters.
- `POST /api/auth/login`: `{ email, password }`.
- `POST /api/auth/logout`.
- `GET /api/auth/me`.

## Workspace
- `GET /api/workspaces`: current user's workspaces and membership roles.

## Posts
- `GET /api/posts?workspaceId=...`
- `POST /api/posts`: `{ workspaceId, body, title?, channelIds?, scheduledAt?, campaignId?, status? }`
- `PATCH /api/posts/:postId`: update body/title/status/schedule.
- `DELETE /api/posts/:postId`.

## Channels and campaigns
- `GET /api/channels?workspaceId=...`
- `POST /api/channels`: creates an unconnected channel profile; it does not complete OAuth.
- `GET /api/campaigns?workspaceId=...`
- `POST /api/campaigns`: create campaign.

## AI
- `POST /api/ai/draft`: `{ workspaceId, prompt, platform?, tone? }`; requires configured OpenAI-compatible gateway URL, key and model.

## Operations
- `GET /api/health`: database connectivity check.
- The standalone background worker claims due jobs directly from PostgreSQL using row locks; it is not exposed as a public API route.

Every workspace-scoped API must verify membership server-side. Never accept workspace IDs as proof of access.
