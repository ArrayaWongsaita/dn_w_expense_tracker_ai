import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

// เปิด route (หรือทุก route ของ controller) ให้ผู้เรียกที่ไม่มี access token
// เข้าถึงได้ AccessTokenGuard ทำงานทุก route อะไรที่ไม่มี decorator นี้จึง
// ต้องลงชื่อเข้าใช้
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
