import { DomainError } from '../common/error/domain.error.js';

export class InvalidCredentialsError extends DomainError {
  readonly code = 'INVALID_CREDENTIALS';

  constructor(options?: ErrorOptions) {
    super('Invalid email or password', options);
  }
}

// ใช้ code เดียวสำหรับทุกกรณีที่ authentication ล้มเหลว (ไม่มี token, token
// ผิดหรือหมดอายุ, ผู้ใช้หายไป) เพราะ client ทำอย่างเดียวกันทุกกรณี ข้อความ
// ต่างกันเพียงเพื่อช่วย debug
export class UnauthenticatedError extends DomainError {
  readonly code = 'UNAUTHENTICATED';
}
