import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { User } from '../user/user.types.js';
import type { AuthenticatedRequest } from './access-token.guard.js';

// The signed-in user that AccessTokenGuard loaded.
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): User => {
    const { user } = context
      .switchToHttp()
      .getRequest<Partial<AuthenticatedRequest>>();

    // A bug, not a client error: the route uses @CurrentUser() without
    // AccessTokenGuard. A plain Error becomes a logged 500 rather than a 401.
    if (!user) {
      throw new Error(
        '@CurrentUser() used on a route without AccessTokenGuard',
      );
    }

    return user;
  },
);
