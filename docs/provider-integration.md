# Social provider integration contract

Each network adapter implements `SocialProvider` in `src/lib/social/provider.ts`.

Before enabling a provider:
1. Confirm its current official API and supported publishing formats.
2. Register an app and configure exact OAuth redirect URLs.
3. Request only the scopes required for publishing and account identity.
4. Implement state verification, PKCE where supported, token encryption and refresh.
5. Validate media type, dimensions, duration, text limits and account eligibility.
6. Map provider rate limits and retryable/permanent errors.
7. Add contract tests using mocked HTTP responses and provider sandbox/test accounts.
8. Keep publishing behind the durable queue; never publish from a browser action.

The UI currently shows clearly labelled demo channel entries. They are not OAuth-connected accounts and cannot publish to external networks yet.
