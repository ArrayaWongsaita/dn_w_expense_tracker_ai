# พาร์ท 8: เขียน middleware เอง

[← พาร์ท 7](part-07.md) · [สารบัญ](README.md)

## เป้าหมาย

เขียน middleware ของตัวเองด้วย `createMiddleware` ที่ครอบการเรียก tool ทุกครั้ง พอ agent เพิ่ม แก้ หรือลบรายการสำเร็จ รายการและยอดรวมในหน้าเว็บอัปเดตเองโดยไม่ต้องรีเฟรช

**ทบทวนก่อนทำ:** lesson 29 ใน [dn_l_ai](https://github.com/ArrayaWongsaita/dn_l_ai)

## ไฟล์ที่แก้

- `api/src/chat/agent/chat-agent.service.ts`

ค้นคำว่า `พาร์ท 8 ข้อ` ในไฟล์นี้ จะเจอจุดที่ต้องเขียนครบทุกข้อ

## ภาพรวม

```text
agent เรียก create_transaction
  └─ middleware ของคุณ (wrapToolCall) ครอบการเรียกนี้
       ├─ handler(request)  → tool ทำงานจริง
       └─ สำเร็จ → this.events.emit('transactions.changed', userId)
ChatGateway  @OnEvent('transactions.changed')   (ให้มาแล้ว)
  └─ ส่ง transactions:changed ให้ทุกแท็บของผู้ใช้คนนี้
หน้าเว็บ  router.refresh()   (ให้มาแล้ว)
```

middleware ไม่ได้คุยกับ socket เอง แค่ส่ง event ภายในแอป (`EventEmitter2` ของ `@nestjs/event-emitter`) agent จึงไม่ต้องรู้ว่าหน้าเว็บต่อกันด้วยอะไร

## ขั้นตอน

1. รับ `private readonly events: EventEmitter2` เป็น argument ตัวที่สามของ constructor (import จาก `@nestjs/event-emitter`) NestJS ส่งมาให้เอง
2. เขียนเมธอด `private notifyChanges(userId)` คืน `createMiddleware({ name: 'NotifyChanges', wrapToolCall })` (`createMiddleware` import จาก `langchain`)
   - `wrapToolCall: async (request, handler) => { ... }` ถูกเรียกแทน tool ทุกครั้ง ต้อง `await handler(request)` เพื่อให้ tool ทำงานจริง แล้ว `return` ผลนั้นต่อ
   - ชื่อ tool อยู่ที่ `request.toolCall.name` ส่ง event เฉพาะ `create_transaction`, `update_transaction`, `delete_transaction`
   - ส่งเฉพาะตอนสำเร็จ: ผลเป็น `ToolMessage` (`ToolMessage.isInstance(result)`) และ `result.text` ไม่ใช่ `'ไม่พบรายการนี้'`
   - ส่ง event ด้วย `this.events.emit('transactions.changed', userId)` ชื่อ event ต้องตรงกับที่ `ChatGateway` ฟังอยู่
3. ใน `buildAgent`: เพิ่ม `this.notifyChanges(userId)` ต่อท้ายใน array `middleware`

ทำไมเป็นเมธอด ไม่ใช่ค่าคงที่แบบ `approvalMiddleware`: middleware นี้ต้องรู้ `userId` และใช้ `this.events` จึงสร้างใหม่ทุกครั้งที่สร้าง agent เหมือน tool

## ทดสอบ

- พิมพ์ `กินข้าว 60 บาท` กด "อนุญาต" รายการใหม่และยอดรวมต้องขึ้นในหน้าเว็บเองโดยไม่ต้องรีเฟรช
- เปิดอีกแท็บด้วยบัญชีเดียวกัน แล้วให้ agent แก้หรือลบรายการในแท็บแรก อีกแท็บต้องอัปเดตด้วย
- ขอลบแล้วกด "ไม่อนุญาต" หน้าเว็บต้องไม่โหลดใหม่ เพราะ tool ไม่ถูกเรียก middleware ของคุณจึงไม่ทำงาน
- `ลบรายการ id abc` ได้คำตอบว่าไม่พบ และหน้าเว็บไม่โหลดใหม่

## ถ้าไม่ได้ผล

| อาการ | ลองดู |
|---|---|
| บันทึกได้ แต่หน้าเว็บไม่อัปเดต | ใส่ `this.notifyChanges(userId)` ใน `middleware` หรือยัง และชื่อ event ต้องเป็น `'transactions.changed'` ตรงตัว |
| agent ไม่ตอบอะไรเลยหลังเรียก tool | ลืม `return result` หรือลืมเรียก `handler(request)` tool จึงไม่ได้ทำงาน |
| API ไม่เริ่ม บอกว่า resolve `EventEmitter2` ไม่ได้ | import ต้องเป็น import ปกติ ไม่ใช่ `import type` |
| หน้าเว็บโหลดใหม่ทุกครั้ง แม้แค่ถามยอด | ยังไม่ได้เช็กชื่อ tool `list_transactions` ไม่ได้เขียนข้อมูล |

## งานจริงต่างจากแล็บยังไง

middleware ของเราแจ้งเฉพาะตอน agent เป็นคนแก้ ถ้าแก้ผ่านฟอร์มในอีกแท็บ แท็บนี้จะไม่รู้ ในงานจริงมักส่ง event จากชั้น service (`TransactionService`) แทน ทุกช่องทางที่แก้ข้อมูลจะแจ้งหน้าเว็บได้เหมือนกัน

## เฉลย

ลองเองก่อนแล้วค่อยดู: [ส่วนต่างของพาร์ท 8](https://github.com/ArrayaWongsaita/dn_w_expense_tracker_ai/compare/part-07...part-08) หรือ

```bash
git diff part-07 part-08 -- api/src
```

จบแล็บแล้ว ผู้ช่วยของคุณดู เพิ่ม แก้ และลบรายการได้ ถามก่อนเขียนข้อมูลทุกครั้ง และหน้าเว็บอัปเดตตามทันที
