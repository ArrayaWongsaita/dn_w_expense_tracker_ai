# พาร์ท 4: จำบทสนทนา

[← พาร์ท 3](part-03.md) · [สารบัญ](README.md) · [พาร์ท 5 →](part-05.md)

## เป้าหมาย

agent จำสิ่งที่คุยกันได้ แยกกันตามผู้ใช้ และเริ่มแชทใหม่ได้

**ทบทวนก่อนทำ:** lesson 21, 22 ใน [dn_l_ai](https://github.com/ArrayaWongsaita/dn_l_ai)

## ไฟล์ที่แก้

- `api/src/chat/agent/memory.ts`
- `api/src/chat/agent/chat-engine.ts`

ค้นคำว่า `พาร์ท 4 ข้อ` ในโฟลเดอร์ `api/src/chat/agent/` จะเจอจุดที่ต้องเขียนครบทุกข้อ

## ขั้นตอน

1. `memory.ts`: `createCheckpointer()` คืน `MemorySaver`
2. `chat-engine.ts`: สร้าง checkpointer ตัวเดียว ส่งให้ agent และใช้ `userId` เป็น `thread_id`
3. `history`: อ่านข้อความจาก state ของ agent แล้วแปลงด้วย `toChatMessages` เลิกใช้ `InMemoryHistory`
4. `reset`: ลบ thread ของผู้ใช้

## ทดสอบ

1. พิมพ์ `ฉันชื่อมะลิ` แล้วพิมพ์ `ฉันชื่ออะไร` ต้องตอบชื่อได้
2. รีเฟรชหน้า ข้อความยังอยู่
3. กด "เริ่มแชทใหม่" แล้วถามชื่ออีกครั้ง ต้องไม่รู้แล้ว

บันทึกไฟล์ใน `api/` ทำให้ API รีสตาร์ท ความจำจะหายในพาร์ทนี้ เป็นเรื่องปกติ

## ถ้าไม่ได้ผล

| อาการ | ลองดู |
|---|---|
| จำไม่ได้ | ต้องใช้ checkpointer **ตัวเดียว** ไม่สร้างใหม่ทุกข้อความ และส่ง `thread_id` ทุกครั้ง |
| แชทว่างหลังตอบเสร็จ | `history` ยังไม่ได้อ่านจาก checkpoint |
| ข้อความขึ้นซ้ำ | ยังมีโค้ดเก็บลง `historyStore` ค้างใน `reply` |

## เฉลย

ลองเองก่อนแล้วค่อยดู: [ส่วนต่างของพาร์ท 4](https://github.com/ArrayaWongsaita/dn_w_expense_tracker_ai/compare/part-03...part-04) หรือ

```bash
git diff part-03 part-04 -- api/src
```
