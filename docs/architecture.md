# Architecture and engineering decisions

## Runtime boundaries

- **Web application:** Next.js App Router for the workspace UI and authenticated HTTP endpoints.
- **Relational data:** PostgreSQL. Prisma models workspaces, memberships, channels, posts, per-channel variants, media, campaigns, jobs and audit events.
- **Media storage:** S3-compatible object storage. Uploads should use short-lived signed URLs; the database stores metadata and object keys, not file bytes.
- **Publishing workers:** separate long-running worker process. Do not publish inside a web request. Workers claim due jobs transactionally, use provider adapters, persist provider IDs and retry transient errors.
- **AI:** provider-neutral generation interface with per-workspace usage accounting and optional brand voice context.

## Publishing lifecycle

1. Composer validates content and selected channels.
2. API persists a Post and one PostTarget per selected channel.
3. A scheduled post creates a PublishJob with a runAt timestamp.
4. Worker claims due jobs with a database lock/lease and marks the target PUBLISHING.
5. Provider adapter refreshes expiring credentials, publishes and returns a provider post ID.
6. Success updates target and post state. Transient failures retry with bounded exponential backoff; permanent validation/auth errors become FAILED and surface actionable errors.
7. Every state transition emits an AuditEvent and webhook event.

## Security requirements before production

- Implement password/OAuth authentication and secure session rotation.
- Encrypt access and refresh tokens using envelope encryption; never return tokens to the browser.
- Enforce workspace membership and role checks on every query and mutation.
- Validate webhook signatures and rate-limit public APIs.
- Scan and constrain uploaded media; use signed URLs and MIME/size validation.
- Add idempotency keys to post creation and publishing.
- Keep provider-specific scopes minimal and document platform review requirements.
