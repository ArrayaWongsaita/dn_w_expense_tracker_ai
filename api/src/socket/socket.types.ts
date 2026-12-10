import type { DefaultEventsMap, Socket } from 'socket.io';
import type { User } from '../user/user.types.js';

// ข้อมูลที่ติดไปกับ socket แต่ละตัว หลังผ่านการตรวจ token ตอนเชื่อมต่อแล้ว
export interface AuthenticatedSocketData {
  user: User;
}

// socket ที่ลงชื่อเข้าใช้แล้ว อ่านผู้ใช้ได้จาก client.data.user
export type AuthenticatedSocket = Socket<
  DefaultEventsMap,
  DefaultEventsMap,
  DefaultEventsMap,
  AuthenticatedSocketData
>;
