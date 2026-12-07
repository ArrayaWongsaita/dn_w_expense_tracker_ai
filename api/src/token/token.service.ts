import { Injectable } from '@nestjs/common';
import { JsonWebTokenError, JwtService } from '@nestjs/jwt';
import type { AccessTokenPayload } from './token.types.js';

@Injectable()
export class TokenService {
  constructor(private readonly jwtService: JwtService) {}

  signAccessToken(userId: string): Promise<string> {
    return this.jwtService.signAsync({ sub: userId });
  }

  // คืน null สำหรับ token ที่ไม่ถูกต้อง: รูปแบบเสีย signature หรือ algorithm
  // ผิด หรือหมดอายุ ผู้เรียกเป็นคนตัดสินว่าหมายถึงอะไร
  async verifyAccessToken(token: string): Promise<AccessTokenPayload | null> {
    let claims: { sub?: unknown; exp?: unknown };

    try {
      claims = await this.jwtService.verifyAsync<{
        sub?: unknown;
        exp?: unknown;
      }>(token);
    } catch (error) {
      // TokenExpiredError และ NotBeforeError สืบทอดจาก JsonWebTokenError
      // กรณีอื่นเป็น bug หรือตั้งค่าผิด ไม่ใช่ token เสีย
      if (error instanceof JsonWebTokenError) {
        return null;
      }
      throw error;
    }

    // ทุก token ที่เราเซ็นมีทั้งสอง claim ตัวที่ไม่มีจึงไม่ใช่ของเรา
    if (typeof claims.sub !== 'string' || typeof claims.exp !== 'number') {
      return null;
    }

    return { userId: claims.sub, expiresAt: claims.exp };
  }
}
