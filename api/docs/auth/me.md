# Me

ดึงข้อมูลของผู้ใช้ที่เข้าสู่ระบบอยู่ จาก access token ที่ส่งมา

> **สถานะ:** ใช้งานได้แล้ว

## Endpoint

| | |
|---|---|
| Method | `GET` |
| Path | `/auth/me` |
| Authentication | ต้องใช้ access token จาก [Login](login.md) |

## Request

ไม่มี body และ query string ส่ง access token ใน header `Authorization` แบบ Bearer:

```http
GET /auth/me HTTP/1.1
Authorization: Bearer <access-token>
```

| Header | Required | เงื่อนไข |
|---|---|---|
| `Authorization` | ใช่ | `Bearer` ตามด้วยช่องว่างหนึ่งตัวแล้วตามด้วย token คำว่า `Bearer` ไม่สนตัวพิมพ์เล็กใหญ่ |

## Responses

| Status | `error.code` | ความหมาย |
|---|---|---|
| [`200 OK`](#200-ok) | – | สำเร็จ |
| [`401 Unauthorized`](#401-unauthorized) | `UNAUTHENTICATED` | ไม่ได้ส่ง token, token ไม่ถูกต้องหรือหมดอายุ หรือไม่พบผู้ใช้ของ token แล้ว |
| [`500 Internal Server Error`](#500-internal-server-error) | `INTERNAL_SERVER_ERROR` | เกิดข้อผิดพลาดที่เซิร์ฟเวอร์ |

### 200 OK

คืนข้อมูลผู้ใช้เจ้าของ token ใน key `data` โดยมีเฉพาะ field ด้านล่าง ไม่มีรหัสผ่านหรือ password hash

Response มี header `Cache-Control: no-store` เพราะเป็นข้อมูลส่วนตัว ห้าม cache ทั้งที่ browser และ proxy

```json
{
  "data": {
    "id": "019ad8c2-7f3e-7b1a-9c4d-2e5f6a7b8c9d",
    "email": "john@example.com",
    "createdAt": "2026-12-01T05:30:00.000Z",
    "updatedAt": "2026-12-01T05:30:00.000Z"
  }
}
```

| Field | Type | คำอธิบาย |
|---|---|---|
| `data.id` | string (UUID v7) | รหัสผู้ใช้ |
| `data.email` | string | อีเมลของผู้ใช้ |
| `data.createdAt` | string (ISO 8601, UTC) | เวลาที่สมัคร |
| `data.updatedAt` | string (ISO 8601, UTC) | เวลาที่แก้ไขล่าสุด |

### รูปแบบ error

Error ทุกแบบอยู่ใน key `error`

| Field | Type | คำอธิบาย |
|---|---|---|
| `error.code` | string | รหัสคงที่ ใช้เช็กเงื่อนไขในโค้ด |
| `error.message` | string | คำอธิบายสำหรับคนอ่าน ข้อความอาจเปลี่ยนได้ |

Error ที่ไม่ได้กำหนด `code` ไว้จะใช้ชื่อของ status แทน เช่น `404` เป็น `NOT_FOUND`

### 401 Unauthorized

#### `UNAUTHENTICATED`

ทุกกรณีที่ยืนยันตัวตนไม่ได้ใช้ `code` เดียวกัน เพราะ client ต้องทำเหมือนกันทุกกรณี คือลบ token ที่เก็บไว้แล้วให้ผู้ใช้ login ใหม่ `message` ต่างกันเพื่อช่วย debug เท่านั้น ห้ามใช้เช็กเงื่อนไขในโค้ด

| สาเหตุ | `message` |
|---|---|
| ไม่ได้ส่ง header `Authorization` หรือ scheme ไม่ใช่ `Bearer` | `Access token is missing` |
| token ผิดรูปแบบ ลายเซ็นไม่ถูกต้อง ใช้ algorithm อื่นที่ไม่ใช่ HS256 หรือหมดอายุแล้ว | `Access token is invalid or expired` |
| token ถูกต้องแต่ไม่พบผู้ใช้แล้ว เช่น บัญชีถูกลบหลังออก token | `Access token is invalid or expired` |

Response มี header `WWW-Authenticate: Bearer` ตาม [RFC 6750](https://www.rfc-editor.org/rfc/rfc6750#section-3)

```json
{
  "error": {
    "code": "UNAUTHENTICATED",
    "message": "Access token is invalid or expired"
  }
}
```

ผู้ใช้ที่ไม่พบแล้วตอบ `401` ไม่ใช่ `404` เพราะปัญหาอยู่ที่ token ไม่ใช่ resource ที่ขอ client จึงต้อง logout ผู้ใช้คนนี้

### 500 Internal Server Error

#### `INTERNAL_SERVER_ERROR`

```json
{
  "error": {
    "code": "INTERNAL_SERVER_ERROR",
    "message": "Internal server error"
  }
}
```
