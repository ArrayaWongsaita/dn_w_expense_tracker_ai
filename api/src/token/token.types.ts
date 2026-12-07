export interface AccessTokenPayload {
  userId: string;
  // Epoch seconds from the token's `exp`. A session ends when it passes.
  expiresAt: number;
}
