# พาร์ท 7: ขออนุญาตก่อนเขียนข้อมูล

[← พาร์ท 6](part-06.md) · [สารบัญ](README.md) · [พาร์ท 8 →](part-08.md)

## เป้าหมาย

ก่อนเพิ่ม แก้ หรือลบ agent หยุดรอ หน้าแชทแสดงการ์ดพร้อมปุ่ม "อนุญาต" / "ไม่อนุญาต" และทำต่อตามที่ผู้ใช้กด

**ทบทวนก่อนทำ:** lesson 29, 35, 36 ใน [dn_l_ai](https://github.com/ArrayaWongsaita/dn_l_ai)

## ไฟล์ที่แก้

- `api/src/chat/agent/chat-agent.service.ts`

ค้นคำว่า `พาร์ท 7 ข้อ` ในไฟล์นี้ จะเจอจุดที่ต้องเขียนครบทุกข้อ

## ภาพรวม

```text
ผู้ใช้: "เพิ่มกาแฟ 65"
  agent จะเรียก create_transaction  →  middleware หยุด graph ไว้ (interrupt)
  ChatGateway ถาม pendingApproval()  →  ได้ ["เพิ่มรายจ่าย กาแฟ 65 บาท (...)"]
  หน้าเว็บ ◀── approval:request       →  แสดงการ์ด
ผู้ใช้กดอนุญาต ── approval:decide { approved: true }
  ChatGateway เรียก resume(userId, true)  →  agent ทำต่อจากจุดที่หยุด
```

ส่วนของ `ChatGateway` และการ์ดในหน้าเว็บมีให้แล้ว คุณเขียนแค่ฝั่ง agent

## ขั้นตอน

1. นอกคลาส สร้าง `approvalMiddleware` ด้วย `humanInTheLoopMiddleware({ interruptOn: { ... } })` (import จาก `langchain`) แล้วใส่ `middleware: [approvalMiddleware]` ใน `createAgent`
   - ใส่ key ให้ `create_transaction`, `update_transaction`, `delete_transaction` (ไม่ใส่ `list_transactions` เพราะแค่อ่าน)
   - แต่ละตัวมี `allowedDecisions: ['approve', 'reject']`
   - และ `description: ({ args }) => '...'` ข้อความที่จะแสดงบนการ์ด เช่น `` `ลบรายการ ${args.id}` ``
2. ย้ายโค้ด stream ใน `reply` ไปเป็นเมธอด `private async *run(userId, input)` เพราะ `resume` ต้องใช้ด้วย
   - `input` เป็นได้สองแบบ: `{ messages: [...] }` (ข้อความใหม่) หรือ `Command` (ทำต่อหลังหยุด, import จาก `@langchain/langgraph`)
   - `reply` เหลือแค่ `yield* this.run(userId, { messages: [{ role: 'user', content: text }] })`
3. `pendingApproval(userId)`
   - `const state = await this.buildAgent(userId).graph.getState(this.runConfig(userId))`
   - ถ้า agent หยุดรอ `state.tasks[0]?.interrupts[0]?.value` จะเป็น `HITLRequest` (type จาก `langchain`) ที่มี `actionRequests`
   - คืน `actionRequests.map((action) => action.description ?? action.name)` หรือ `null` ถ้าไม่มี interrupt
4. `resume(userId, approved)`
   - สร้าง `Decision` (type จาก `langchain`): อนุญาต `{ type: 'approve' }` ไม่อนุญาต `{ type: 'reject', message: 'ผู้ใช้ไม่อนุญาต' }`
   - ต้องส่ง decision ให้ครบเท่าจำนวน action ที่รออยู่ (model อาจขอทำหลายอย่างพร้อมกัน): ใช้ `pendingApproval` นับ แล้ว `pending.map(() => decision)`
   - `yield* this.run(userId, new Command({ resume: { decisions } }))`
5. เพิ่มกฎใน `systemPrompt`: เมื่อจะเพิ่ม แก้ หรือลบ ให้เรียก tool ทันที ไม่ต้องถามยืนยันเป็นข้อความ เพราะแอปจะแสดงปุ่มให้ผู้ใช้อนุญาตเอง

## ทดสอบ

- `กินข้าว 60 บาท` ต้องเห็นการ์ด "ผู้ช่วยขออนุญาต" และช่องพิมพ์ส่งไม่ได้ กด "อนุญาต" แล้ว agent ตอบว่าบันทึกแล้ว รีเฟรชหน้าเห็นรายการ
- `ลบรายการข้าวเมื่อกี้` เห็นการ์ด กด "ไม่อนุญาต" agent ต้องบอกว่าไม่ได้ลบ และรายการยังอยู่
- ขอลบอีกครั้ง พอเห็นการ์ดให้รีเฟรชหน้าแล้วพิมพ์อะไรก็ได้ การ์ดเดิมต้องกลับมา
- `list` ไม่ต้องขออนุญาต: `ยอดคงเหลือเท่าไหร่` ต้องตอบเลยโดยไม่มีการ์ด

## ถ้าไม่ได้ผล

| อาการ | ลองดู |
|---|---|
| ไม่มีการ์ด แต่บันทึกเลย | ใส่ `middleware` ใน `createAgent` หรือยัง และชื่อ key ใน `interruptOn` ตรงกับ `name` ของ tool ไหม |
| ไม่มีการ์ด และไม่บันทึก | `pendingApproval` ยังคืน `null` อยู่ |
| agent ถามยืนยันเป็นข้อความก่อน แล้วค่อยขึ้นการ์ด | เพิ่มกฎข้อ 5 ใน prompt |
| กดปุ่มแล้วขึ้นว่า "ขออภัย ตอนนี้ตอบไม่ได้" | จำนวน `decisions` ต้องเท่ากับจำนวน action ที่รอ และต้องส่ง `runConfig(userId)` ใน `run` |
| การ์ดขึ้น `create_transaction` แทนข้อความ | ยังไม่ได้ใส่ `description` ใน `interruptOn` |

## เฉลย

ลองเองก่อนแล้วค่อยดู: [ส่วนต่างของพาร์ท 7](https://github.com/ArrayaWongsaita/dn_w_expense_tracker_ai/compare/part-06...part-07) หรือ

```bash
git diff part-06 part-07 -- api/src
```

ผู้ช่วยของคุณดู เพิ่ม แก้ และลบรายการได้ และถามก่อนเขียนข้อมูลทุกครั้งแล้ว พาร์ทสุดท้ายจะเขียน middleware เอง
