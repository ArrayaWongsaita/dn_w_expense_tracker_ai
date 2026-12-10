# Update transaction

แก้รายการของผู้ใช้ที่เข้าสู่ระบบ ส่งมาเฉพาะฟิลด์ที่ต้องการแก้

## Endpoint

| | |
|---|---|
| Method | `PATCH` |
| Path | `/transactions/:id` |
| Content-Type | `application/json` |
| Authentication | ต้องใช้ access token จาก [Login](../auth/login.md) |

## Request

```http
PATCH /transactions/019ad8c2-7f3e-7b1a-9c4d-2e5f6a7b8c9d HTTP/1.1
Authorization: Bearer <access-token>
Content-Type: application/json

{ "amount": 120.5, "note": null }
```

Body เป็นฟิลด์ชุดเดียวกับ [Create](create.md) แต่ทุกฟิลด์เป็นตัวเลือก และต้องส่งอย่างน้อยหนึ่งฟิลด์

- ฟิลด์ที่ไม่ส่ง จะคงค่าเดิม
- `note: null` หรือ `""` จะล้างบันทึก
- กฎของแต่ละฟิลด์เหมือนตอนสร้าง

## Responses

| Status | `error.code` | ความหมาย |
|---|---|---|
| `200 OK` | – | แก้สำเร็จ ได้รายการหลังแก้ใน `data` (รูปแบบเดียวกับ Create) |
| `400 Bad Request` | `VALIDATION_ERROR` | `id` ไม่ใช่ UUID, body ว่าง หรือฟิลด์ไม่ผ่านกฎ |
| `401 Unauthorized` | `UNAUTHENTICATED` | ไม่ได้ส่ง token หรือ token ใช้ไม่ได้ |
| `404 Not Found` | `TRANSACTION_NOT_FOUND` | ไม่พบรายการ หรือเป็นของผู้ใช้อื่น |
