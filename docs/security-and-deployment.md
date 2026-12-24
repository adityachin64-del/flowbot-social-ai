# Security and deployment checklist

## Required secrets
- `DATABASE_URL`: managed PostgreSQL connection string; use TLS and a least-privilege database role.
- `AUTH_SECRET`: random value of at least 32 characters. Keep it server-side.
- `TOKEN_ENCRYPTION_KEY`: 32 random bytes encoded as 64 hex characters. Rotate using a migration/re-encryption plan.
- `WORKER_SECRET`: independent high-entropy worker bearer secret.
- Object-storage credentials and provider OAuth secrets must be server-only environment variables.

Generate secrets with:
```bash
openssl rand -base64 48
openssl rand -hex 32
```

## Current API foundation
- Email/password registration, login, logout and session lookup.
- HTTP-only, same-site session cookie with a seven-day expiry.
- Workspace membership checks on post and campaign endpoints.
- Password hashing with bcrypt.
- AES-256-GCM helper for provider credentials. Do not store plaintext OAuth tokens.
- Background worker claims jobs directly from PostgreSQL; keep it on a private worker host and protect its runtime environment.

## Before production
- Add email verification, password reset, MFA/passkeys, login throttling and account recovery.
- Add CSRF/origin validation to every state-changing route and global API rate limits.
- Add workspace invitation flows and enforce roles for every endpoint.
- Add provider OAuth state/PKCE, redirect URI allowlists, token refresh/revocation and app-review evidence.
- Add durable media uploads to S3-compatible storage, malware scanning, quotas and signed URLs.
- Run the worker in a persistent worker service; do not rely on a request/cron endpoint to publish an entire queue.
- Add monitoring, backups, restore tests, retention policies and incident response.
- Configure platform webhooks and reconcile provider post status.
- Complete privacy policy, terms, data export and account deletion.
