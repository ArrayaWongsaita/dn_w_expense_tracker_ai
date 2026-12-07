# List transactions

ดึงรายการรับ–จ่ายทั้งหมดของผู้ใช้ที่เข้าสู่ระบบ พร้อมยอดสรุป

> **สถานะ:** ใช้งานได้แล้ว

## Endpoint

| | |
|---|---|
| Method | `GET` |
| Path | `/transactions` |
| Authentication | ต้องใช้ access token จาก [Login](../auth/login.md) |

## Request

ไม่มี body และ query string ส่ง access token ใน header `Authorization` แบบ Bearer:

```http
GET /transactions HTTP/1.1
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

คืนรายการและยอดสรุปใน key `data`

Response มี header `Cache-Control: no-store` เพราะเป็นข้อมูลส่วนตัว ห้าม cache ทั้งที่ browser และ proxy

```json
{
  "data": {
    "items": [
      {
        "id": "019ad8c2-7f3e-7b1a-9c4d-2e5f6a7b8c9d",
        "type": "EXPENSE",
        "amount": 60,
        "category": "อาหาร",
        "note": "ข้าวเที่ยง",
        "transactionDate": "2026-12-07",
        "createdAt": "2026-12-07T05:30:00.000Z"
      }
    ],
    "summary": {
      "totalIncome": 30000,
      "totalExpense": 60,
      "balance": 29940
    }
  }
}
```

| Field | Type | คำอธิบาย |
|---|---|---|
| `data.items` | array | รายการทั้งหมดของผู้ใช้ เรียงวันที่ใหม่ก่อน ถ้าวันเดียวกันเรียงตามเวลาที่สร้างใหม่ก่อน |
| `data.items[].id` | string (UUID v7) | รหัสรายการ |
| `data.items[].type` | string | `INCOME` หรือ `EXPENSE` |
| `data.items[].amount` | number | จำนวนเงิน มากกว่า 0 และมีทศนิยมไม่เกิน 2 ตำแหน่ง |
| `data.items[].category` | string | หมวดหมู่ 1–50 ตัวอักษร |
| `data.items[].note` | string \| null | บันทึก ไม่เกิน 200 ตัวอักษร หรือ `null` |
| `data.items[].transactionDate` | string (`YYYY-MM-DD`) | วันที่ของรายการ ไม่มีเวลา |
| `data.items[].createdAt` | string (ISO 8601, UTC) | เวลาที่สร้าง |
| `data.summary` | object | ยอดสรุปของผู้ใช้ คำนวณจากทุกรายการด้วย decimal ของฐานข้อมูล |
| `data.summary.totalIncome` | number | ผลรวมรายรับ |
| `data.summary.totalExpense` | number | ผลรวมรายจ่าย |
| `data.summary.balance` | number | `totalIncome - totalExpense` |

### รูปแบบ error

Error ทุกแบบอยู่ใน key `error`

| Field | Type | คำอธิบาย |
|---|---|---|
| `error.code` | string | รหัสคงที่ ใช้เช็กเงื่อนไขในโค้ด |
| `error.message` | string | คำอธิบายสำหรับคนอ่าน ข้อความอาจเปลี่ยนได้ |

Error ที่ไม่ได้กำหนด `code` ไว้จะใช้ชื่อของ status แทน เช่น `404` เป็น `NOT_FOUND`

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
