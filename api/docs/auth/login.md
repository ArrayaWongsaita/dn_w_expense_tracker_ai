# Login

เข้าสู่ระบบด้วยอีเมลและรหัสผ่าน

> **สถานะ:** ใช้งานได้แล้ว

## Endpoint

| | |
|---|---|
| Method | `POST` |
| Path | `/auth/login` |
| Content-Type | `application/json` |
| Authentication | ไม่ต้องใช้ |

## Request body

| Field | Type | Required | เงื่อนไข |
|---|---|---|---|
| `email` | string | ใช่ | รูปแบบอีเมลถูกต้อง ไม่เกิน 254 ตัวอักษร ระบบตัดช่องว่างหัวท้ายและแปลงเป็นตัวพิมพ์เล็กก่อนตรวจ |
| `password` | string | ใช่ | ห้ามเป็น string ว่าง ไม่ตรวจความยาวและชุดอักขระเหมือนตอนสมัคร |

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
| [`200 OK`](#200-ok) | – | เข้าสู่ระบบสำเร็จ |
| [`400 Bad Request`](#400-bad-request) | `VALIDATION_ERROR` | ข้อมูลไม่ผ่านเงื่อนไข |
| [`400 Bad Request`](#400-bad-request) | `INVALID_JSON` | JSON ผิดรูปแบบ |
| [`401 Unauthorized`](#401-unauthorized) | `INVALID_CREDENTIALS` | อีเมลหรือรหัสผ่านไม่ถูกต้อง |
| [`413 Payload Too Large`](#413-payload-too-large) | `PAYLOAD_TOO_LARGE` | Request body ใหญ่เกิน 100 kB |
| [`500 Internal Server Error`](#500-internal-server-error) | `INTERNAL_SERVER_ERROR` | เกิดข้อผิดพลาดที่เซิร์ฟเวอร์ |

### 200 OK

คืน access token ใน key `data`

```json
{
  "data": {
    "accessToken": "<access-token>"
  }
}
```

| Field | Type | คำอธิบาย |
|---|---|---|
| `data.accessToken` | string (JWT) | token สำหรับเรียก endpoint ที่ต้องเข้าสู่ระบบ |

ส่ง token ใน header ของ request ถัดไป:

```http
Authorization: Bearer <access-token>
```

#### อายุของ token

- ปัจจุบัน token มีอายุ 1 ชั่วโมงนับจากเวลาที่ออก ค่านี้ตั้งที่เซิร์ฟเวอร์และอาจเปลี่ยนได้ อย่า hard-code ระยะเวลาไว้ฝั่ง client
- อ่านเวลาหมดอายุจาก claim `exp` ใน payload ของ JWT เป็น Unix timestamp หน่วยวินาที
- ยังไม่มี refresh token เมื่อ token หมดอายุต้อง login ใหม่

### รูปแบบ error

Error ทุกแบบอยู่ใน key `error`

| Field | Type | คำอธิบาย |
|---|---|---|
| `error.code` | string | รหัสคงที่ ใช้เช็กเงื่อนไขในโค้ด |
| `error.message` | string | คำอธิบายสำหรับคนอ่าน ข้อความอาจเปลี่ยนได้ |
| `error.details` | array | มีเฉพาะ `VALIDATION_ERROR` กรณีอื่นไม่มี key นี้ |
| `error.details[].field` | string | field ที่ไม่ผ่าน และเป็น string ว่างถ้าไม่ผูกกับ field ใด เช่น ไม่ได้ส่ง body |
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
| `password` | เป็น string ว่าง | `Password must not be empty` |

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
        "message": "Password must not be empty"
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

### 401 Unauthorized

#### `INVALID_CREDENTIALS`

ไม่พบอีเมลและรหัสผ่านผิดตอบเหมือนกันทุกประการ เพื่อไม่ให้รู้ว่าอีเมลใดสมัครไว้แล้ว

```json
{
  "error": {
    "code": "INVALID_CREDENTIALS",
    "message": "Invalid email or password"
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
