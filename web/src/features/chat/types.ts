// type ของแชท ทั้งฝั่ง UI และข้อความที่รับส่งผ่าน socket

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

// ข้อมูลใน event "message" (ขาส่ง) และ "message:chunk" (ขารับ) ของ socket
export interface ChatSocketMessage {
  text: string;
}
