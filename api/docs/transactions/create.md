# Create transaction

เพิ่มรายการรายรับหรือรายจ่ายของผู้ใช้ที่เข้าสู่ระบบ

> **สถานะ:** ใช้งานได้แล้ว

## Endpoint

| | |
|---|---|
| Method | `POST` |
| Path | `/transactions` |
| Content-Type | `application/json` |
| Authentication | ต้องใช้ access token จาก [Login](../auth/login.md) |

## Request

ส่ง access token ใน header `Authorization` แบบ Bearer และส่งข้อมูลใน body:

```http
POST /transactions HTTP/1.1
Authorization: Bearer <access-token>
Content-Type: application/json

{
  "type": "EXPENSE",
  "amount": 60,
  "category": "อาหาร",
  "note": "ข้าวเที่ยง",
  "transactionDate": "2026-12-07"
}
```

| Header | Required | เงื่อนไข |
|---|---|---|
| `Authorization` | ใช่ | `Bearer` ตามด้วยช่องว่างหนึ่งตัวแล้วตามด้วย token คำว่า `Bearer` ไม่สนตัวพิมพ์เล็กใหญ่ |

## Request body

| Field | Type | Required | เงื่อนไข |
|---|---|---|---|
| `type` | string | ใช่ | `INCOME` หรือ `EXPENSE` |
| `amount` | number | ใช่ | มากกว่า 0 ไม่เกิน 9,999,999,999.99 และมีทศนิยมไม่เกิน 2 ตำแหน่ง |
| `category` | string | ใช่ | 1–50 ตัวอักษร ระบบตัดช่องว่างหัวท้ายก่อนตรวจ |
| `note` | string \| null | ไม่ | ไม่เกิน 200 ตัวอักษร ระบบตัดช่องว่างหัวท้ายก่อนตรวจ และเก็บ string ว่างเป็น `null` |
| `transactionDate` | string (`YYYY-MM-DD`) | ใช่ | วันที่จริงในปฏิทิน ตั้งแต่ปี 1900 ถึง 2999 |

Field อื่นที่ส่งมาจะถูกตัดทิ้ง

ตัวอย่าง body ที่ไม่ส่ง `note`:

```json
{
  "type": "INCOME",
  "amount": 30000,
  "category": "เงินเดือน",
  "transactionDate": "2026-12-01"
}
```

## Responses

| Status | `error.code` | ความหมาย |
|---|---|---|
| [`201 Created`](#201-created) | – | สร้างรายการสำเร็จ |
| [`400 Bad Request`](#400-bad-request) | `VALIDATION_ERROR` | ข้อมูลไม่ผ่านเงื่อนไข |
| [`400 Bad Request`](#400-bad-request) | `INVALID_JSON` | JSON ผิดรูปแบบ |
| [`401 Unauthorized`](#401-unauthorized) | `UNAUTHENTICATED` | ไม่ได้ส่ง token, token ไม่ถูกต้องหรือหมดอายุ หรือไม่พบผู้ใช้ของ token แล้ว |
| [`413 Payload Too Large`](#413-payload-too-large) | `PAYLOAD_TOO_LARGE` | Request body ใหญ่เกิน 100 kB |
| [`500 Internal Server Error`](#500-internal-server-error) | `INTERNAL_SERVER_ERROR` | เกิดข้อผิดพลาดที่เซิร์ฟเวอร์ |

### 201 Created

คืนรายการที่สร้างใหม่ใน key `data`

```json
{
  "data": {
    "id": "019ad8c2-7f3e-7b1a-9c4d-2e5f6a7b8c9d",
    "type": "EXPENSE",
    "amount": 60,
    "category": "อาหาร",
    "note": "ข้าวเที่ยง",
    "transactionDate": "2026-12-07",
    "createdAt": "2026-12-07T05:30:00.000Z"
  }
}
```

| Field | Type | คำอธิบาย |
|---|---|---|
| `data.id` | string (UUID v7) | รหัสรายการ |
| `data.type` | string | `INCOME` หรือ `EXPENSE` |
| `data.amount` | number | จำนวนเงินที่บันทึก |
| `data.category` | string | หมวดหมู่หลังตัดช่องว่างหัวท้าย |
| `data.note` | string \| null | บันทึกหลังตัดช่องว่างหัวท้าย หรือ `null` |
| `data.transactionDate` | string (`YYYY-MM-DD`) | วันที่ของรายการ ไม่มีเวลา |
| `data.createdAt` | string (ISO 8601, UTC) | เวลาที่สร้าง |

### รูปแบบ error

Error ทุกแบบอยู่ใน key `error`

| Field | Type | คำอธิบาย |
|---|---|---|
| `error.code` | string | รหัสคงที่ ใช้เช็กเงื่อนไขในโค้ด |
| `error.message` | string | คำอธิบายสำหรับคนอ่าน ข้อความอาจเปลี่ยนได้ |
| `error.details` | array | มีเฉพาะ `VALIDATION_ERROR` กรณีอื่นไม่มี key นี้ |
| `error.details[].field` | string | field ที่ไม่ผ่าน field ซ้อนใช้จุดคั่น และเป็น string ว่างถ้าไม่ผูกกับ field ใด เช่น ไม่ได้ส่ง body |
| `error.details[].message` | string | สาเหตุที่ไม่ผ่าน |

Field เดียวกันอาจมีหลายรายการใน `details` ถ้าผิดหลายเงื่อนไข

Error ที่ไม่ได้กำหนด `code` ไว้จะใช้ชื่อของ status แทน เช่น `404` เป็น `NOT_FOUND`

### 400 Bad Request

#### `VALIDATION_ERROR`

ข้อความที่เป็นไปได้ใน `details`:

| `field` | สาเหตุ | `message` |
|---|---|---|
| `""` | ไม่ได้ส่ง body, body ไม่ใช่ object หรือ Content-Type ไม่ใช่ `application/json` | `Request body is required and must be an object` |
| `type` | ไม่ได้ส่ง หรือไม่ใช่ `INCOME` / `EXPENSE` | `Type is required and must be INCOME or EXPENSE` |
| `amount` | ไม่ได้ส่ง หรือไม่ใช่ number | `Amount is required and must be a number` |
| `amount` | ไม่มากกว่า 0 | `Amount must be greater than 0` |
| `amount` | มากกว่า 9,999,999,999.99 | `Amount must be at most 9999999999.99` |
| `amount` | ทศนิยมเกิน 2 ตำแหน่ง | `Amount must have at most 2 decimal places` |
| `category` | ไม่ได้ส่ง หรือไม่ใช่ string | `Category is required and must be a string` |
| `category` | ว่างหรือมีแต่ช่องว่าง | `Category must be at least 1 character` |
| `category` | ยาวเกิน 50 ตัวอักษร | `Category must be at most 50 characters` |
| `note` | ไม่ใช่ string หรือ `null` | `Note must be a string or null` |
| `note` | ยาวเกิน 200 ตัวอักษร | `Note must be at most 200 characters` |
| `transactionDate` | ไม่ได้ส่ง หรือไม่ใช่วันที่ในรูป `YYYY-MM-DD` หรือวันที่ไม่มีจริง | `Transaction date must be a valid date in YYYY-MM-DD` |
| `transactionDate` | ปีอยู่นอกช่วง 1900–2999 | `Transaction date must be between 1900 and 2999` |

ข้อมูลไม่ผ่านเงื่อนไข:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      {
        "field": "amount",
        "message": "Amount must have at most 2 decimal places"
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
