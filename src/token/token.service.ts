import { Injectable } from '@nestjs/common';
import { JsonWebTokenError, JwtService } from '@nestjs/jwt';
import type { AccessTokenPayload } from './token.types.js';

@Injectable()
export class TokenService {
  constructor(private readonly jwtService: JwtService) {}

  signAccessToken(userId: string): Promise<string> {
    return this.jwtService.signAsync({ sub: userId });
  }

  // Returns null for any token that isn't valid: malformed, wrong signature or
  // algorithm, expired. The caller decides what that means.
  async verifyAccessToken(token: string): Promise<AccessTokenPayload | null> {
    let claims: { sub?: unknown };

    try {
      claims = await this.jwtService.verifyAsync<{ sub?: unknown }>(token);
    } catch (error) {
      // TokenExpiredError and NotBeforeError extend JsonWebTokenError. Anything
      // else is a bug or misconfiguration, not a bad token.
      if (error instanceof JsonWebTokenError) {
        return null;
      }
      throw error;
    }

    if (typeof claims.sub !== 'string') {
      return null;
    }

    return { userId: claims.sub };
  }
}
