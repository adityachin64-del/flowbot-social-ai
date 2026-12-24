export type SocialProviderKey =
  | "instagram" | "facebook" | "linkedin" | "x" | "threads"
  | "tiktok" | "youtube" | "pinterest" | "reddit" | "bluesky";

export type PublishPayload = {
  text: string;
  mediaUrls: string[];
  scheduledAt?: Date;
  metadata?: Record<string, unknown>;
};

export type PublishReceipt = {
  providerPostId: string;
  publishedAt: Date;
  permalink?: string;
};

export type ProviderAccount = {
  providerUserId: string;
  displayName: string;
  username?: string;
  avatarUrl?: string;
  scopes: string[];
};

export interface SocialProvider {
  readonly key: SocialProviderKey;
  buildAuthorizationUrl(input: { state: string; redirectUri: string }): Promise<string>;
  exchangeAuthorizationCode(input: { code: string; redirectUri: string }): Promise<{
    accessToken: string;
    refreshToken?: string;
    expiresAt?: Date;
    account: ProviderAccount;
  }>;
  refreshAccessToken?(input: { refreshToken: string }): Promise<{
    accessToken: string;
    refreshToken?: string;
    expiresAt?: Date;
  }>;
  validate(payload: PublishPayload): Promise<void>;
  publish(input: { accessToken: string; payload: PublishPayload }): Promise<PublishReceipt>;
}

/**
 * Provider implementations must be added only after their official API,
 * scopes, content rules, rate limits and app-review requirements are verified.
 * Never store provider tokens in client-side state or return them from API routes.
 */
