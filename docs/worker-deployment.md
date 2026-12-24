# Background worker deployment

The worker is a separate long-running process. Do not run it as a Vercel serverless function because it polls continuously and needs a persistent process.

## Docker
Build:
```bash
docker build -f Dockerfile.worker -t flowbot-social-worker .
```

Run with secrets supplied by your platform's secret manager:
```bash
docker run --env-file .env flowbot-social-worker
```

Required: `DATABASE_URL`, `TOKEN_ENCRYPTION_KEY`, `X_CLIENT_ID`, and (for confidential X apps) `X_CLIENT_SECRET`.

Deploy one or more worker replicas. PostgreSQL row locks with `FOR UPDATE SKIP LOCKED` allow multiple workers to claim different jobs. Monitor worker logs, failed jobs and provider rate limits.

## Current worker scope
Only text-only X publishing is implemented. Other providers and media payloads must fail safely until their adapters are added. Worker retries use bounded exponential backoff. Verify an X account connection and test a controlled post before enabling customer publishing.
