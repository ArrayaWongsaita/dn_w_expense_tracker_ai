import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

// Opens a route (or every route of a controller) to callers without an access
// token. AccessTokenGuard runs on every route, so anything without this
// decorator requires sign-in.
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
