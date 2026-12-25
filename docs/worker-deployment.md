
# Background worker deployment

All polling workers are separate long-running processes. Do not run them as Vercel serverless request handlers.

## Processes

Run each process as its own supervised service. Keep logs and restarts independent so one provider failure does not stop other workers.

    npm run worker
    npm run provider-sync-worker
    npm run provider-parity-worker
    npm run rss-worker
    npm run evergreen-worker

| Process | Responsibility |
|---|---|
| worker | Claims due publish jobs, publishes supported channel targets, records per-target results and retries failures with bounded backoff. |
| provider-sync-worker | Polls Facebook, Instagram and Threads comments and supported Meta insights. |
| provider-parity-worker | Polls X mentions, LinkedIn comments and supported channel-level metrics for X, LinkedIn, TikTok, YouTube and Threads. |
| rss-worker | Polls enabled RSS feeds, applies configured filters/deduplication and creates drafts. |
| evergreen-worker | Schedules configured evergreen posts at their repeat interval. |

## Deployment

A worker-capable host may use Docker, systemd, Railway, Render background workers or equivalent. Provide secrets through the host's secret manager, not committed files. All processes need the same PostgreSQL database and token-encryption key. The publishing worker additionally needs credentials for whichever provider adapters are enabled.

Apply Prisma schema changes before deploying application and workers:

    npx prisma generate
    npx prisma migrate deploy

Use reviewed migrations in production; prisma db push is suitable for controlled development environments, not a substitute for migration history.

## Operations checklist

- Configure exact HTTPS OAuth callback URLs and approved provider scopes.
- Configure PostgreSQL connection pooling and object storage.
- Run one process per worker type; use replicas only after checking job locking and provider rate limits.
- Monitor worker heartbeats, last successful sync, failed jobs, retry counts and provider API errors.
- Alert on stale workers, repeated token failures and dead-letter jobs.
- Test backup restoration and object-storage recovery.
- Publish controlled test posts to real authorized accounts before enabling customer publishing.
- Do not mark a provider verified until read, publish, and any advertised reply/analytics actions pass against that provider's real account.

## Current limitations

The workers are implemented but have not been proven against every production provider account. API scopes, app review, account type, media URL accessibility and provider rate limits can prevent individual operations. YouTube uploads default to private. RSS creates drafts; it does not publish feed items automatically.
