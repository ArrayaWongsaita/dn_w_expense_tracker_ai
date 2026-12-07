# พาร์ท 9: ขออนุญาตก่อนบันทึก

[← พาร์ท 8](part-08.md) · [สารบัญ](README.md) · [พาร์ท 10 →](part-10.md)

## เป้าหมาย

ก่อน `create_transaction` ทำงาน agent หยุด และหน้าเว็บแสดงการ์ดให้ผู้ใช้ตัดสินใจ

**ทบทวนก่อนทำ:** lesson 29 ใน [dn_l_ai](https://github.com/ArrayaWongsaita/dn_l_ai)

## ไฟล์ที่แก้

- `api/src/chat/agent/middleware.ts`
- `api/src/chat/agent/chat-engine.ts`
- `api/src/chat/agent/prompt.ts`

ค้นคำว่า `พาร์ท 9 ข้อ` ในโฟลเดอร์ `api/src/chat/agent/` จะเจอจุดที่ต้องเขียนครบทุกข้อ

## ขั้นตอน

1. `middleware.ts`: ใช้ `humanInTheLoopMiddleware` กับ `create_transaction`
2. `chat-engine.ts`: เขียน `pendingApproval` อ่าน interrupt จาก state
3. ใส่ middleware ให้ agent
4. `prompt.ts`: บอก model ว่าแอปจะแสดงปุ่มอนุญาตเอง

การหยุดรอต้องมี checkpointer (พาร์ท 4–5) เพราะ agent ต้องจำว่าค้างอยู่ตรงไหน

## ทดสอบ

พิมพ์ `กาแฟ 65 บาท` ต้องเห็น**การ์ดขออนุญาต** และรายการบนหน้าจอ**ยังไม่เพิ่ม** รีเฟรชหน้าแล้วการ์ดยังอยู่

ปุ่มบนการ์ดยังใช้ไม่ได้ (พาร์ท 10) ถ้ากดจะขึ้นข้อผิดพลาด ให้กด "เริ่มแชทใหม่" เพื่อล้างคำขอที่ค้าง

## ถ้าไม่ได้ผล

| อาการ | ลองดู |
|---|---|
| บันทึกทันทีโดยไม่มีการ์ด | ยังไม่ได้ใส่ middleware ให้ agent หรือชื่อ tool ใน `interruptOn` ไม่ตรง |
| ไม่บันทึกแต่ไม่มีการ์ด | `pendingApproval` ยังคืน `null` |
| model ถามยืนยันเป็นข้อความ ไม่มีการ์ด | การ์ดเกิดเมื่อ model **เรียก tool** เท่านั้น กลับไปดู system prompt ของพาร์ท 8 |

## เฉลย

ลองเองก่อนแล้วค่อยดู: [ส่วนต่างของพาร์ท 9](https://github.com/ArrayaWongsaita/dn_w_expense_tracker_ai/compare/part-08...part-09) หรือ

```bash
git diff part-08 part-09 -- api/src
```
