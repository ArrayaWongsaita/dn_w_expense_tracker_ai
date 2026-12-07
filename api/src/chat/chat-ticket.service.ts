import { createHmac } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { JsonWebTokenError, JwtService } from '@nestjs/jwt';
import { AppConfigService } from '../config/app-config.service.js';
import type { ChatTicketClaims } from './chat.types.js';

// Long enough for the handshake that follows, short enough that a ticket
// leaked from a log or a proxy is useless. The web asks for a new one on every
// reconnect.
const TICKET_TTL_SECONDS = 60;

@Injectable()
export class ChatTicketService {
  // No module registration: the signing key changes with every call, and this
  // service must not be able to sign or verify access tokens.
  private readonly jwtService = new JwtService({
    verifyOptions: { algorithms: ['HS256'] },
  });
  private readonly secret: Buffer;

  constructor(config: AppConfigService) {
    // A key of its own, derived from JWT_SECRET, so a ticket can't stand in for
    // an access token and an access token can't stand in for a ticket.
    this.secret = createHmac('sha256', config.jwt.secret)
      .update('chat-socket')
      .digest();
  }

  async issue(userId: string, sessionExpiresAt: number): Promise<string> {
    const now = Math.floor(Date.now() / 1000);

    // A ticket never outlives the session it was issued from.
    const expiresAt = Math.min(now + TICKET_TTL_SECONDS, sessionExpiresAt);

    return this.jwtService.signAsync(
      { sub: userId, ses: sessionExpiresAt, exp: expiresAt },
      { secret: this.secret, algorithm: 'HS256' },
    );
  }

  async verify(ticket: string): Promise<ChatTicketClaims | null> {
    let claims: { sub?: unknown; ses?: unknown };

    try {
      claims = await this.jwtService.verifyAsync<{
        sub?: unknown;
        ses?: unknown;
      }>(ticket, { secret: this.secret });
    } catch (error) {
      // Wrong key, wrong algorithm, expired or malformed: all the same to the
      // caller. Anything else is a bug, not a bad ticket.
      if (error instanceof JsonWebTokenError) {
        return null;
      }
      throw error;
    }

    if (typeof claims.sub !== 'string' || typeof claims.ses !== 'number') {
      return null;
    }

    return { userId: claims.sub, sessionExpiresAt: claims.ses };
  }
}
