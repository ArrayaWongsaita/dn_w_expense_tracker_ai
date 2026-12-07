import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { TokenService } from '../token/token.service.js';
import { UserService } from '../user/user.service.js';
import type { User } from '../user/user.types.js';
import { UnauthenticatedError } from './auth.errors.js';
import { IS_PUBLIC_KEY } from './public.decorator.js';

export interface AuthenticatedRequest extends Request {
  user: User;
  // The token's own expiry, in epoch seconds, so a session that ends also ends
  // the chat ticket issued for it.
  tokenExpiresAt: number;
}

// Registered globally (APP_GUARD in AppModule), so every route requires
// sign-in unless it is marked @Public(). Lets a request through only with a
// valid access token whose user still exists, and puts that user on
// request.user.
@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokenService: TokenService,
    private readonly userService: UserService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // A handler's @Public() wins over its controller's, and either opens it.
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(
      IS_PUBLIC_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = readBearerToken(request.headers.authorization);

    if (!token) {
      throw new UnauthenticatedError('Access token is missing');
    }

    const payload = await this.tokenService.verifyAccessToken(token);

    // Load the user on every request, so a deleted user is shut out at once
    // instead of when the token expires.
    const user = payload
      ? await this.userService.findById(payload.userId)
      : null;

    if (!payload || !user) {
      throw new UnauthenticatedError('Access token is invalid or expired');
    }

    request.user = user;
    request.tokenExpiresAt = payload.expiresAt;
    return true;
  }
}

// "Bearer <token>"; the scheme is case-insensitive (RFC 7235).
function readBearerToken(header: string | undefined): string | null {
  const [scheme, token, ...rest] = header?.split(' ') ?? [];

  if (scheme?.toLowerCase() !== 'bearer' || !token || rest.length > 0) {
    return null;
  }

  return token;
}
