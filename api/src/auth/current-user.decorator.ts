import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { User } from '../user/user.types.js';
import type { AuthenticatedRequest } from './access-token.guard.js';

// ผู้ใช้ที่ลงชื่อเข้าใช้แล้ว ซึ่ง AccessTokenGuard โหลดไว้
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): User => {
    const { user } = context
      .switchToHttp()
      .getRequest<Partial<AuthenticatedRequest>>();

    // เป็น bug ไม่ใช่ error จาก client: route ใช้ @CurrentUser() โดยไม่มี
    // AccessTokenGuard ส่วน Error ธรรมดาจะกลายเป็น 500 ที่ถูก log ไม่ใช่ 401
    if (!user) {
      throw new Error(
        '@CurrentUser() used on a route without AccessTokenGuard',
      );
    }

    return user;
  },
);
