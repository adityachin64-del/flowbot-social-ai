
# Platform suite integration guide

This document describes the current implementation honestly: API/worker code is present for several workflows, but external provider approval and real-account tests remain release gates.

## Approval workflow

- Editors submit a post to POST /api/approvals.
- Approvers, owners and admins review via GET /api/approvals?workspaceId=...
- Approve/reject via PATCH /api/approvals/:approvalId; threaded internal review notes use POST /api/approvals/:approvalId/comments.
- Approval does not silently publish. An approved post must be scheduled explicitly.
- Request and decision notifications are stored in the in-app notification centre. Email/push delivery is not implemented.

## Cross-posting

- A post can target multiple connected channels.
- POST /api/posts accepts targetOverrides: [{ channelId, bodyOverride }] for per-channel copy.
- PATCH /api/posts/:postId updates existing target overrides. Each override must reference a channel already attached to the post.
- The worker uses a target's override when present, otherwise the shared post body.
- Per-platform composer tabs and preview UI remain on the roadmap.

## Analytics

- GET /api/analytics?workspaceId=... returns normalized channel snapshots and totals.
- provider-sync-worker collects supported Meta comments/insights.
- provider-parity-worker collects supported X, LinkedIn, TikTok, YouTube and Threads metrics and X/LinkedIn inbox items.
- Metrics vary by provider scopes and API eligibility. TikTok account video_count is not impressions; video-level insights still require a separate collector.
- Current analytics are channel/account snapshots, not complete per-post analytics or guaranteed apples-to-apples comparisons.

## Unified inbox

- GET /api/inbox?workspaceId=... returns normalized comments.
- PATCH /api/inbox/:commentId supports assignment, internal notes and status triage.
- Reply publishing currently has X and LinkedIn adapters. Other provider replies/moderation actions are not claimed as complete.

## RSS and evergreen

- POST /api/automations creates RSS or EVERGREEN automation configuration.
- POST /api/rss registers a feed; GET lists feeds; DELETE /api/rss/:feedId removes one.
- RSS worker polls feeds and creates drafts after filters/deduplication; it does not autonomously publish feed items.
- Evergreen worker schedules recurring posts under configured constraints.
- Use persistent workers and outbound network controls; never run polling workers as serverless request handlers.

## Provider readiness

OAuth, publishing, analytics and inbox permissions are separate capabilities. The code has OAuth entry/callback routes for X, Meta, LinkedIn, TikTok, YouTube and Threads, and publishing adapters for selected formats. Each provider still needs approved developer apps/scopes, production credentials and live tests. A successful OAuth callback is not proof that publishing, comments or insights are enabled.

## Persistent workers

Run these as separate supervised services:

- npm run worker: scheduled publishing.
- npm run provider-sync-worker: Meta/Threads comments and supported Meta insights.
- npm run provider-parity-worker: X/LinkedIn inbox ingestion and X/LinkedIn/TikTok/YouTube/Threads channel metrics.
- npm run rss-worker: RSS polling and draft generation.
- npm run evergreen-worker: recurring evergreen scheduling.

See worker-deployment.md for process and secret requirements.
