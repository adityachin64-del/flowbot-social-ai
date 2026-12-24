# Platform suite integration guide

This milestone adds persistent data models and workspace-scoped APIs for approvals, analytics ingestion, social inbox triage, RSS feeds and evergreen/RSS automation configuration.

## Approval workflow
- Editors submit a post to `POST /api/approvals`.
- Approvers, owners and admins review via `GET /api/approvals?workspaceId=...`.
- Approve/reject via `PATCH /api/approvals/:approvalId`; threaded internal review notes use `POST /api/approvals/:approvalId/comments`.
- Approval does not silently publish. An approved post returns to draft and must be scheduled explicitly.

## Analytics
- `GET /api/analytics?workspaceId=...` returns normalized snapshots and totals.
- Provider sync jobs should fetch metrics only with official granted scopes, then ingest through the internal sync service. The sync endpoint is admin-only and intended for trusted server-side provider jobs; do not expose it to browsers in production without an authenticated provider webhook/job identity.

## Unified inbox
- `GET /api/inbox?workspaceId=...` returns normalized comments from connected provider sync.
- `PATCH /api/inbox/:commentId` supports assignment, internal notes and status triage.
- Reply publishing must be implemented per-provider and is not claimed by the triage API.

## RSS and evergreen
- `POST /api/automations` creates RSS or EVERGREEN automation configuration.
- `POST /api/rss` registers a feed; `GET` lists feeds; `DELETE /api/rss/:feedId` removes one.
- Use `readFeed` in a persistent worker, deduplicate by feed + item GUID, create a draft first, and respect per-channel media/character rules. Do not publish arbitrary feed HTML.
- Feed fetching rejects redirects and caps payload size to reduce SSRF and resource risks. Production should additionally enforce outbound network/IP restrictions at the worker host.

## Provider readiness
OAuth and publishing are separate. The current production-tested adapter remains X text publishing. Meta, LinkedIn, TikTok, YouTube and Threads need their own official developer app, approved scopes, provider-specific media pipeline and real-account verification. Configure credentials only after app review and never store tokens in browser storage.
