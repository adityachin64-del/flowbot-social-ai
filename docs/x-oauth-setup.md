# X OAuth setup

This implementation uses X OAuth 2.0 Authorization Code with PKCE and user-context scopes. X's current documentation requires OAuth 2.0 user context for newly created apps; OAuth 1.0a is disabled for new apps and is scheduled to retire on March 31, 2027. References: [X PKCE guide](https://docs.x.com/fundamentals/authentication/oauth-2-0/user-access-token), [X authentication overview](https://docs.x.com/fundamentals/authentication/overview), [create posts](https://github.com/xdevplatform/docs/blob/main/x-api/posts/manage-posts/quickstart.mdx).

## Environment
- `X_CLIENT_ID`
- `X_CLIENT_SECRET` (only for confidential clients)
- `X_REDIRECT_URI` — exact callback URL: `https://YOUR_DOMAIN/api/oauth/x/callback`

In the X Developer Portal, enable OAuth 2.0, configure the exact callback URL, and allow `tweet.read`, `tweet.write`, `users.read`, and `offline.access`. Request only the scopes needed.

## Flow
1. Signed-in workspace owner/admin starts `/api/oauth/x/start?workspaceId=...`.
2. App creates state and PKCE verifier cookies and redirects to X.
3. Callback validates state, exchanges code, fetches the account profile and encrypts access/refresh tokens before storage.
4. Tokens are never returned to the browser.

## Limitations
The initial publishing worker supports text-only X posts. Media upload, analytics, threads, polls and other platform adapters are not enabled by this first adapter. X API access tiers, pricing, app approval and rate limits are controlled by X and must be verified in the developer account.
