
# API reference

All application endpoints are same-origin JSON APIs. Except health and OAuth callbacks, application routes require the HTTP-only session cookie created by registration/login. Workspace-scoped endpoints verify membership server-side; never treat a workspace ID as proof of access.

## Authentication
- POST /api/auth/register: { email, password, name?, workspaceName? }; password minimum 12 characters.
- POST /api/auth/login: { email, password }.
- POST /api/auth/logout.
- GET /api/auth/me.

## Workspace and team
- GET /api/workspaces: current user's workspaces and membership roles.
- GET /api/team?workspaceId=...: workspace members and active invites (admins see invites).
- POST /api/team/invites: { workspaceId, email, role? }; returns a seven-day invite URL to share manually.
- POST /api/team/accept: { token }; signed-in email must match the invitation.

## Posts, channels and campaigns
- GET /api/posts?workspaceId=...
- POST /api/posts: { workspaceId, body, title?, channelIds?, targetOverrides?, mediaUrls?, scheduledAt?, campaignId?, status? }.
- targetOverrides is an optional array of { channelId, bodyOverride }; each channel must be included in channelIds, and duplicate overrides are rejected.
- PATCH /api/posts/:postId: update body/title/status/schedule and optionally targetOverrides: [{ channelId, bodyOverride }] for already-attached targets.
- DELETE /api/posts/:postId.
- GET /api/channels?workspaceId=...
- POST /api/channels: creates an unconnected channel profile; it does not complete OAuth.
- DELETE /api/channels/:channelId.
- GET /api/campaigns?workspaceId=...
- POST /api/campaigns: create campaign.
- DELETE /api/campaigns/:campaignId.

## Media
- GET /api/media?workspaceId=...: metadata and short-lived signed preview URLs.
- POST /api/media/upload-url: request a signed S3-compatible upload URL.
- POST /api/media/confirm: verify the uploaded object and create its database record.
- DELETE /api/media/:assetId.

## AI and social OAuth
- POST /api/ai/draft: { workspaceId, prompt, platform?, tone? }; requires configured OpenAI-compatible gateway URL, key and model.
- GET /api/oauth/x/start?workspaceId=...: starts X OAuth 2.0 PKCE.
- GET /api/oauth/x/callback: validates state, exchanges code and stores encrypted tokens.
- GET /api/oauth/:provider/start?workspaceId=... and callback support Meta, LinkedIn, TikTok, YouTube and Threads, subject to configured app credentials and approved scopes.

## Analytics, inbox and workflows
- GET /api/analytics?workspaceId=...: normalized channel-level metric snapshots.
- GET /api/inbox?workspaceId=...: unified inbox.
- PATCH /api/inbox/:commentId: triage, assignment and internal notes.
- POST /api/inbox/:commentId/reply: provider-backed reply for supported providers (currently X and LinkedIn).
- GET /api/approvals?workspaceId=..., POST /api/approvals, PATCH /api/approvals/:approvalId.
- GET /api/notifications?workspaceId=..., PATCH /api/notifications.
- GET/POST /api/automations, GET/POST /api/rss, DELETE /api/rss/:feedId.
- POST /api/providers/verify: admin live read-check for connected provider accounts; this does not test every publish format.

## Operations
- GET /api/health: database connectivity check.
- Persistent workers claim due jobs directly from PostgreSQL; they are not public API routes.
