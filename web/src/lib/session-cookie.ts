// แยกออกจาก session.ts เพื่อให้ proxy.ts import ได้โดยไม่ลาก next/headers และ
// server-only มาด้วย
export const ACCESS_TOKEN_COOKIE = 'access_token';
