# API reference

All application endpoints are same-origin JSON APIs. Except health and the X OAuth callback, application routes require the HTTP-only session cookie created by registration/login.

## Authentication
- `POST /api/auth/register`: `{ email, password, name?, workspaceName? }`; password minimum 12 characters.
- `POST /api/auth/login`: `{ email, password }`.
- `POST /api/auth/logout`.
- `GET /api/auth/me`.

## Workspace and team
- `GET /api/workspaces`: current user's workspaces and membership roles.
- `GET /api/team?workspaceId=...`: workspace members and active invites (admins see invites).
- `POST /api/team/invites`: `{ workspaceId, email, role? }`; returns a seven-day invite URL to share manually.
- `POST /api/team/accept`: `{ token }`; signed-in email must match the invitation.

## Posts, channels and campaigns
- `GET /api/posts?workspaceId=...`
- `POST /api/posts`: `{ workspaceId, body, title?, channelIds?, scheduledAt?, campaignId?, status? }`
- `PATCH /api/posts/:postId`: update body/title/status/schedule.
- `DELETE /api/posts/:postId`.
- `GET /api/channels?workspaceId=...`
- `POST /api/channels`: creates an unconnected channel profile; it does not complete OAuth.
- `DELETE /api/channels/:channelId`.
- `GET /api/campaigns?workspaceId=...`
- `POST /api/campaigns`: create campaign.
- `DELETE /api/campaigns/:campaignId`.

## Media
- `GET /api/media?workspaceId=...`: metadata and short-lived signed preview URLs.
- `POST /api/media/upload-url`: request a signed S3-compatible upload URL.
- `POST /api/media/confirm`: verify the uploaded object and create its database record.
- `DELETE /api/media/:assetId`.

## AI and social OAuth
- `POST /api/ai/draft`: `{ workspaceId, prompt, platform?, tone? }`; requires configured OpenAI-compatible gateway URL, key and model.
- `GET /api/oauth/x/start?workspaceId=...`: starts X OAuth 2.0 PKCE.
- `GET /api/oauth/x/callback`: validates state, exchanges code and stores encrypted tokens.

## Operations
- `GET /api/health`: database connectivity check.
- The standalone background worker claims due jobs directly from PostgreSQL using row locks; it is not exposed as a public API route.

Every workspace-scoped API verifies membership server-side. Never accept workspace IDs as proof of access.
