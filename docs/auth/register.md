# Register

สมัครสมาชิกใหม่ด้วยอีเมลและรหัสผ่าน

> **สถานะ:** ใช้งานได้แล้ว

## Endpoint

| | |
|---|---|
| Method | `POST` |
| Path | `/auth/register` |
| Content-Type | `application/json` |
| Authentication | ไม่ต้องใช้ |

## Request body

| Field | Type | Required | เงื่อนไข |
|---|---|---|---|
| `email` | string | ใช่ | รูปแบบอีเมลถูกต้อง ไม่เกิน 254 ตัวอักษร และไม่ซ้ำกับผู้ใช้อื่น ระบบตัดช่องว่างหัวท้ายและแปลงเป็นตัวพิมพ์เล็กก่อนตรวจ |
| `password` | string | ใช่ | 8–128 ตัวอักษร ใช้ได้เฉพาะ `A-Z` `a-z` `0-9` และ `@` `_` `!` ห้ามมีช่องว่าง ไม่บังคับว่าต้องมีครบทุกแบบ |

Field อื่นที่ส่งมาจะถูกตัดทิ้ง

```json
{
  "email": "john@example.com",
  "password": "P@ssw0rd123"
}
```

## Responses

| Status | `error.code` | ความหมาย |
|---|---|---|
| [`201 Created`](#201-created) | – | สมัครสำเร็จ |
| [`400 Bad Request`](#400-bad-request) | `VALIDATION_ERROR` | ข้อมูลไม่ผ่านเงื่อนไข |
| [`400 Bad Request`](#400-bad-request) | `INVALID_JSON` | JSON ผิดรูปแบบ |
| [`409 Conflict`](#409-conflict) | `EMAIL_ALREADY_EXISTS` | อีเมลนี้ถูกใช้แล้ว |
| [`413 Payload Too Large`](#413-payload-too-large) | `PAYLOAD_TOO_LARGE` | Request body ใหญ่เกิน 100 kB |
| [`500 Internal Server Error`](#500-internal-server-error) | `INTERNAL_SERVER_ERROR` | เกิดข้อผิดพลาดที่เซิร์ฟเวอร์ |

### 201 Created

คืนข้อมูลผู้ใช้ที่สร้างใหม่ใน key `data` โดยมีเฉพาะ field ด้านล่าง ไม่มีรหัสผ่านหรือ password hash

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
| `data.email` | string | อีเมลที่สมัคร เป็นตัวพิมพ์เล็ก |
| `data.createdAt` | string (ISO 8601, UTC) | เวลาที่สร้าง |
| `data.updatedAt` | string (ISO 8601, UTC) | เวลาที่แก้ไขล่าสุด |

### รูปแบบ error

Error ทุกแบบอยู่ใน key `error`

| Field | Type | คำอธิบาย |
|---|---|---|
| `error.code` | string | รหัสคงที่ ใช้เช็กเงื่อนไขในโค้ด |
| `error.message` | string | คำอธิบายสำหรับคนอ่าน ข้อความอาจเปลี่ยนได้ |
| `error.details` | array | มีเฉพาะ `VALIDATION_ERROR` กรณีอื่นไม่มี key นี้ |
| `error.details[].field` | string | field ที่ไม่ผ่าน field ซ้อนใช้จุดคั่น เช่น `address.zip` หรือ `tags.1` และเป็น string ว่างถ้าไม่ผูกกับ field ใด เช่น ไม่ได้ส่ง body |
| `error.details[].message` | string | สาเหตุที่ไม่ผ่าน |

Field เดียวกันอาจมีหลายรายการใน `details` ถ้าผิดหลายเงื่อนไข

Error ที่ไม่ได้กำหนด `code` ไว้จะใช้ชื่อของ status แทน เช่น `404` เป็น `NOT_FOUND`

### 400 Bad Request

#### `VALIDATION_ERROR`

ข้อความที่เป็นไปได้ใน `details`:

| `field` | สาเหตุ | `message` |
|---|---|---|
| `""` | ไม่ได้ส่ง body, body ไม่ใช่ object หรือ Content-Type ไม่ใช่ `application/json` | `Request body is required and must be an object` |
| `email` | ไม่ได้ส่ง หรือไม่ใช่ string | `Email is required and must be a string` |
| `email` | รูปแบบไม่ถูกต้อง | `Email must be a valid email address` |
| `email` | ยาวเกิน 254 ตัวอักษร | `Email must be at most 254 characters` |
| `password` | ไม่ได้ส่ง หรือไม่ใช่ string | `Password is required and must be a string` |
| `password` | สั้นกว่า 8 ตัวอักษร | `Password must be at least 8 characters` |
| `password` | ยาวเกิน 128 ตัวอักษร | `Password must be at most 128 characters` |
| `password` | มีอักขระที่ไม่อนุญาต หรือเป็น string ว่าง | `Password may only contain letters, numbers, and @ _ !` |

ข้อมูลไม่ผ่านเงื่อนไข:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      {
        "field": "email",
        "message": "Email must be a valid email address"
      },
      {
        "field": "password",
        "message": "Password must be at least 8 characters"
      },
      {
        "field": "password",
        "message": "Password may only contain letters, numbers, and @ _ !"
      }
    ]
  }
}
```

ไม่ได้ส่ง field ที่จำเป็น:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      {
        "field": "email",
        "message": "Email is required and must be a string"
      },
      {
        "field": "password",
        "message": "Password is required and must be a string"
      }
    ]
  }
}
```

ไม่ได้ส่ง body:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      {
        "field": "",
        "message": "Request body is required and must be an object"
      }
    ]
  }
}
```

#### `INVALID_JSON`

JSON ผิดรูปแบบ:

```json
{
  "error": {
    "code": "INVALID_JSON",
    "message": "Request body is not valid JSON"
  }
}
```

### 409 Conflict

#### `EMAIL_ALREADY_EXISTS`

อีเมลถูกใช้แล้ว ระบบเทียบหลังตัดช่องว่างและแปลงเป็นตัวพิมพ์เล็ก `A@mail.com` จึงซ้ำกับ `a@mail.com`

```json
{
  "error": {
    "code": "EMAIL_ALREADY_EXISTS",
    "message": "Email already exists"
  }
}
```

### 413 Payload Too Large

#### `PAYLOAD_TOO_LARGE`

```json
{
  "error": {
    "code": "PAYLOAD_TOO_LARGE",
    "message": "request entity too large"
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
