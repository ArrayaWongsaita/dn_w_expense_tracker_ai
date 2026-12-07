// What a chat ticket carries: which user asked for it, and when the session it
// was issued from ends. The socket closes at that instant.
export interface ChatTicketClaims {
  userId: string;
  sessionExpiresAt: number;
}
