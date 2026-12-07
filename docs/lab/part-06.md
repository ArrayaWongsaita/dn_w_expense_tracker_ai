# พาร์ท 6: tool ดูรายการ

[← พาร์ท 5](part-05.md) · [สารบัญ](README.md) · [พาร์ท 7 →](part-07.md)

## เป้าหมาย

agent อ่านรายการจริงจากฐานข้อมูลได้ และเห็นเฉพาะของคนที่กำลังคุย

**ทบทวนก่อนทำ:** lesson 14, 25, 33 ใน [dn_l_ai](https://github.com/ArrayaWongsaita/dn_l_ai)

## ไฟล์ที่แก้

- `api/src/chat/agent/tools/context.ts`
- `api/src/chat/agent/tools/list-transactions.tool.ts`
- `api/src/chat/agent/tools/index.ts`
- `api/src/chat/agent/chat-engine.ts`
- `api/src/chat/agent/prompt.ts`

ค้นคำว่า `พาร์ท 6 ข้อ` ในโฟลเดอร์ `api/src/chat/agent/` จะเจอจุดที่ต้องเขียนครบทุกข้อ

## ขั้นตอน

1. `context.ts`: กำหนด context ของ run ที่มี `userId`
2. `list-transactions.tool.ts`: เขียน tool `list_transactions` อ่าน `userId` จาก `runtime.context`
3. `index.ts`: ใส่ tool ใน array
4. `chat-engine.ts`: ให้ agent ใช้ tools และ `contextSchema` และส่ง `context` ทุก run
5. `prompt.ts`: บอกให้เรียก tool ดูรายการก่อนตอบ

**ทำไมไม่รับ `userId` เป็น argument:** argument ของ tool ถูกเขียนโดย model ซึ่งผู้ใช้ชักจูงได้ ใครก็อาจขอดูข้อมูลคนอื่น

## ทดสอบ

1. ถาม `ล่าสุดฉันจ่ายอะไรไปบ้าง` ต้องตรงกับรายการบนหน้าจอ
2. ออกจากระบบ สมัครบัญชีใหม่ ถามคำถามเดิม ต้องบอกว่าไม่มีรายการ

## ถ้าไม่ได้ผล

| อาการ | ลองดู |
|---|---|
| ตอบว่าดูข้อมูลไม่ได้ | ลืมใส่ tool ใน `createChatTools` หรือยังไม่ได้ส่ง `tools` ให้ agent |
| ขึ้นว่าผู้ช่วยทำงานไม่สำเร็จ | ดู log ของ API มักเป็นเพราะไม่ได้ส่ง `context` |
| แต่งรายการขึ้นมาเอง | บอกใน description ของ tool ให้ชัดว่าใช้ตอนไหน หรือเพิ่มใน system prompt ว่าต้องเรียก tool ก่อนตอบเรื่องรายการ |

## เฉลย

ลองเองก่อนแล้วค่อยดู: [ส่วนต่างของพาร์ท 6](https://github.com/ArrayaWongsaita/dn_w_expense_tracker_ai/compare/part-05...part-06) หรือ

```bash
git diff part-05 part-06 -- api/src
```
