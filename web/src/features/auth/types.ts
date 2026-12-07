// ผู้ใช้ในรูปที่ API คืนมา วันที่เดินทางมาเป็น ISO string ผ่าน JSON
export interface User {
  id: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface LoginResult {
  // เป็น JWT โดย claim exp บอกว่าเมื่อไรหมดอายุ
  accessToken: string;
}
