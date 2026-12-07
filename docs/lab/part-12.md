# พาร์ท 12: ทำให้ทนทาน

[← พาร์ท 11](part-11.md) · [สารบัญ](README.md)

## เป้าหมาย

agent ไม่วนไม่จบ ไม่ปล่อยรายละเอียดภายในออกไป และไม่ค้างเมื่อ model ล่ม

**ทบทวนก่อนทำ:** lesson 27, 28 ใน [dn_l_ai](https://github.com/ArrayaWongsaita/dn_l_ai)

## ไฟล์ที่แก้

- `api/src/chat/agent/middleware.ts`
- `api/src/chat/agent/tools/safe-tool.ts`
- `api/src/chat/agent/tools/*.tool.ts`
- `api/src/chat/agent/model.ts`

ค้นคำว่า `พาร์ท 12 ข้อ` ในโฟลเดอร์ `api/src/chat/agent/` จะเจอจุดที่ต้องเขียนครบทุกข้อ

## ขั้นตอน

1. `middleware.ts`: จำกัดจำนวนครั้งที่เรียก model ต่อรอบ
2. `safe-tool.ts`: เขียน `safeTool` แล้วเปลี่ยน tool ทั้งห้าให้ใช้
3. `model.ts`: ตั้ง `maxRetries` และ `timeout`

**ทำไม:** ถ้า tool โยน error ออกมา LangChain จะส่ง `error.message` ให้ model ข้อความจากฐานข้อมูลจึงอาจไปถึงผู้ให้บริการ model และผู้ใช้

## ทดสอบ

1. **error ภายใน:** ใส่ `throw new Error('secret-detail')` ชั่วคราวเป็นบรรทัดแรกของ tool เพิ่มรายการ แล้วสั่งเพิ่มและกดอนุญาต คำตอบต้องไม่มีคำว่า `secret-detail` จากนั้นลบบรรทัดนั้น
2. **model ล่ม:** เปลี่ยน `BASE_URL` เป็น `http://localhost:1/v1` รีสตาร์ท API ส่งข้อความ ต้องขึ้นข้อผิดพลาดภายในไม่กี่วินาที จากนั้นคืนค่าเดิม

## ถ้าไม่ได้ผล

| อาการ | ลองดู |
|---|---|
| ยังเห็น `secret-detail` | tool นั้นยังไม่ได้ครอบด้วย `safeTool` |
| รอนานเป็นนาทีกว่าจะ error | ยังไม่ได้ตั้ง `maxRetries` หรือ `timeout` |

## เฉลย

ลองเองก่อนแล้วค่อยดู: [ส่วนต่างของพาร์ท 12](https://github.com/ArrayaWongsaita/dn_w_expense_tracker_ai/compare/part-11...part-12) หรือ

```bash
git diff part-11 part-12 -- api/src
```

## โจทย์ต่อยอด (ไม่บังคับ)

**ลองซ้ำและบันทึกการเรียก tool** (lesson 27, 30) ใช้ `toolRetryMiddleware` และเขียน middleware ของตัวเองที่ log ชื่อ tool ที่ agent เรียก (ไม่ log ค่า argument เพราะเป็นข้อมูลการเงินของผู้ใช้)
คิดก่อนว่า tool ตัวไหนไม่ควรลองซ้ำอัตโนมัติ และสังเกตว่า `safeTool` จับ error ไว้ก่อนที่ middleware จะเห็น

เฉลย: `git diff part-12 origin/advanced/part-12-retry-log`
