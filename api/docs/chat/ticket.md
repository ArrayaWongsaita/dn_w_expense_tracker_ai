# Chat socket ticket

ออกตั๋วอายุสั้นให้เว็บใช้ยืนยันตัวกับ socket ของแชท แทนการส่ง access token ไปกับ handshake

> **สถานะ:** ใช้งานได้แล้ว

## Endpoint

| | |
|---|---|
| Method | `POST` |
| Path | `/chat/ticket` |
| Authentication | ต้องใช้ access token จาก [Login](../auth/login.md) |

## Request

ไม่มี body ส่ง access token ใน header `Authorization` แบบ Bearer:

```http
POST /chat/ticket HTTP/1.1
Authorization: Bearer <access-token>
```

| Header | Required | เงื่อนไข |
|---|---|---|
| `Authorization` | ใช่ | `Bearer` ตามด้วยช่องว่างหนึ่งตัวแล้วตามด้วย token คำว่า `Bearer` ไม่สนตัวพิมพ์เล็กใหญ่ |

## Responses

| Status | `error.code` | ความหมาย |
|---|---|---|
| [`200 OK`](#200-ok) | – | ออกตั๋วสำเร็จ |
| [`401 Unauthorized`](#401-unauthorized) | `UNAUTHENTICATED` | ไม่ได้ส่ง token, token ไม่ถูกต้องหรือหมดอายุ หรือไม่พบผู้ใช้ของ token แล้ว |
| [`500 Internal Server Error`](#500-internal-server-error) | `INTERNAL_SERVER_ERROR` | เกิดข้อผิดพลาดที่เซิร์ฟเวอร์ |

### 200 OK

```json
{
  "data": {
    "ticket": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

| Field | Type | คำอธิบาย |
|---|---|---|
| `data.ticket` | string | JWT สำหรับ handshake ของ socket ใช้ได้ครั้งเดียวในทางปฏิบัติ |

Response มี header `Cache-Control: no-store` เพราะเป็นข้อมูลส่วนตัว ห้าม cache ทั้งที่ browser และ proxy

#### อายุของตั๋ว

ตั๋วมีอายุ **60 วินาที** แต่ไม่เกินเวลาที่เหลือของ session (ค่า `exp` ของ access token ที่ใช้ขอ) เช่น อีก 20 วินาที token จะหมดอายุ ตั๋วก็หมดอายุใน 20 วินาทีนั้น

ตั๋วใช้ได้กับ socket เท่านั้น: คนละ signing key กับ access token (สร้างจาก `JWT_SECRET` ด้วย HMAC-SHA256 ข้อความ `chat-socket`) จึงใช้ตั๋วแทน access token ไม่ได้ และใช้ access token แทนตั๋วก็ไม่ได้ เว็บขอตั๋วใหม่ทุกครั้งที่ socket ต่อใหม่

ข้อความในตั๋ว:

| Claim | Type | คำอธิบาย |
|---|---|---|
| `sub` | string (UUID v7) | id ของผู้ใช้ |
| `ses` | number | เวลาหมดอายุของ session (epoch วินาที) API ตัด socket เมื่อถึงเวลานี้ |
| `exp` | number | เวลาหมดอายุของตั๋ว (epoch วินาที) |
| `iat` | number | เวลาที่ออกตั๋ว (epoch วินาที) |

### รูปแบบ error

Error ทุกแบบอยู่ใน key `error`

| Field | Type | คำอธิบาย |
|---|---|---|
| `error.code` | string | รหัสคงที่ ใช้เช็กเงื่อนไขในโค้ด |
| `error.message` | string | คำอธิบายสำหรับคนอ่าน ข้อความอาจเปลี่ยนได้ |

### 401 Unauthorized

#### `UNAUTHENTICATED`

เหมือน [Me](../auth/me.md#401-unauthorized) ทุกประการ client ต้องลบ token ที่เก็บไว้แล้วให้ผู้ใช้ login ใหม่

Response มี header `WWW-Authenticate: Bearer`

```json
{
  "error": {
    "code": "UNAUTHENTICATED",
    "message": "Access token is missing"
  }
}
```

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
