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
  // เวลาหมดอายุของ token เอง เป็น epoch seconds เพื่อให้ session ที่จบ
  // ก็จบ chat ticket ที่ออกให้ด้วย
  tokenExpiresAt: number;
}

// ลงทะเบียนแบบ global (APP_GUARD ใน AppModule) ทุก route จึงต้องลงชื่อ
// เข้าใช้ ยกเว้นที่ทำเครื่องหมาย @Public() ปล่อย request ผ่านได้เฉพาะเมื่อมี
// access token ที่ยังใช้ได้และผู้ใช้ยังมีอยู่ แล้วใส่ผู้ใช้นั้นไว้ที่
// request.user
@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokenService: TokenService,
    private readonly userService: UserService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // @Public() ของ handler ชนะของ controller และตัวใดตัวหนึ่งก็เปิด route ได้
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(
      IS_PUBLIC_KEY,
      [context.getHandler(), context.getClass()],
    );

    // guard นี้ตรวจเฉพาะ HTTP ส่วน WebSocket ตรวจ token ครั้งเดียวตอน
    // เชื่อมต่อ ใน AuthenticatedGateway.afterInit()
    if (isPublic || context.getType() !== 'http') {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = readBearerToken(request.headers.authorization);

    if (!token) {
      throw new UnauthenticatedError('Access token is missing');
    }

    const payload = await this.tokenService.verifyAccessToken(token);

    // โหลดผู้ใช้ทุก request ผู้ใช้ที่ถูกลบจึงถูกกันออกทันที ไม่ต้องรอ
    // ให้ token หมดอายุ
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

// "Bearer <token>" โดยชื่อ scheme ไม่สนตัวพิมพ์เล็กใหญ่ (RFC 7235)
function readBearerToken(header: string | undefined): string | null {
  const [scheme, token, ...rest] = header?.split(' ') ?? [];

  if (scheme?.toLowerCase() !== 'bearer' || !token || rest.length > 0) {
    return null;
  }

  return token;
}
