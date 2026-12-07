import { createHmac } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { JsonWebTokenError, JwtService } from '@nestjs/jwt';
import { AppConfigService } from '../config/app-config.service.js';
import type { ChatTicketClaims } from './chat.types.js';

// ยาวพอสำหรับ handshake ที่ตามมา สั้นพอให้ ticket ที่หลุดจาก log หรือ proxy
// ไร้ประโยชน์ เว็บขอ ticket ใหม่ทุกครั้งที่เชื่อมต่อใหม่
const TICKET_TTL_SECONDS = 60;

@Injectable()
export class ChatTicketService {
  // ไม่ได้ลงทะเบียนเป็น module: signing key เปลี่ยนทุกครั้งที่เรียก และ
  // service นี้ต้องเซ็นหรือตรวจ access token ไม่ได้
  private readonly jwtService = new JwtService({
    verifyOptions: { algorithms: ['HS256'] },
  });
  private readonly secret: Buffer;

  constructor(config: AppConfigService) {
    // ใช้ key ของตัวเองที่ derive มาจาก JWT_SECRET ticket จึงใช้แทน
    // access token ไม่ได้ และ access token ก็ใช้แทน ticket ไม่ได้
    this.secret = createHmac('sha256', config.jwt.secret)
      .update('chat-socket')
      .digest();
  }

  async issue(userId: string, sessionExpiresAt: number): Promise<string> {
    const now = Math.floor(Date.now() / 1000);

    // ticket ไม่มีวันอยู่นานกว่า session ที่ออกให้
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
      // key ผิด algorithm ผิด หมดอายุ หรือรูปแบบเสีย: ผู้เรียกถือว่าเหมือนกัน
      // หมด กรณีอื่นเป็น bug ไม่ใช่ ticket เสีย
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
