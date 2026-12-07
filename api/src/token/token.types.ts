export interface AccessTokenPayload {
  userId: string;
  // epoch seconds จาก `exp` ของ token; session จบลงเมื่อค่านี้ผ่านไป
  expiresAt: number;
}
