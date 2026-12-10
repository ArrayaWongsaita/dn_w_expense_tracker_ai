# พาร์ท 4: tool ตัวแรก ดูรายการ

[← พาร์ท 3](part-03.md) · [สารบัญ](README.md) · [พาร์ท 5 →](part-05.md)

## เป้าหมาย

agent ตอบคำถามเกี่ยวกับรายการและยอดเงินจากข้อมูลจริงของผู้ใช้ ด้วย tool `list_transactions`

**ทบทวนก่อนทำ:** lesson 14, 25, 33 ใน [dn_l_ai](https://github.com/ArrayaWongsaita/dn_l_ai)

## ไฟล์ที่แก้

- `api/src/chat/agent/transaction.tools.ts`
- `api/src/chat/agent/chat-agent.service.ts`

ค้นคำว่า `พาร์ท 4 ข้อ` ในโฟลเดอร์ `api/src/chat/agent/` จะเจอจุดที่ต้องเขียนครบทุกข้อ

## ขั้นตอน

1. `transaction.tools.ts` ใน `createTransactionTools` (ทุก tool ใช้ `userId` ที่ส่งเข้ามาตรงนี้): สร้าง `listTransactions` ด้วย `tool(fn, { name, description, schema })` (`tool` import จาก `langchain`, `z` จาก `zod`) แล้ว return `[listTransactions]`
   - `fn`: เรียก `transactionService.list(userId)` ได้ `{ items, summary }` คืนเป็น string `JSON.stringify({ summary, items: items.map(toToolData) })`
   - `name`: `'list_transactions'`
   - `description`: บอก model ว่า tool นี้ทำอะไร เช่น ดูรายการทั้งหมดของผู้ใช้พร้อมยอดรวม
   - `schema`: tool นี้ไม่รับ argument ใช้ `z.object({})`
   - model อ่าน `name`, `description` และ `schema` เพื่อเลือกว่าจะเรียก tool ไหน ส่วนค่าที่ `fn` คืน (string) คือสิ่งที่ model ได้อ่านกลับไป
   - `toToolData` ให้มาแล้ว: เลือกเฉพาะ field ที่ model ต้องใช้ และแปลง `amount` (Decimal) กับ `transactionDate` (Date) เป็นค่าที่ `JSON.stringify` แล้วอ่านง่าย
2. `chat-agent.service.ts`: รับ `private readonly transactionService: TransactionService` เป็น argument ที่สองของ constructor (import จาก `../../transaction/transaction.service.js`) NestJS ส่งมาให้เอง
3. เปลี่ยน `buildAgent()` เป็น `buildAgent(userId)` แล้วส่ง `tools: createTransactionTools(this.transactionService, userId)` ให้ `createAgent` และใน `reply` เรียก `this.buildAgent(userId)`
4. เพิ่มกฎใน `systemPrompt`: ใช้ tool เพื่อดูและจัดการรายการ ห้ามเดาข้อมูลหรือ id เอง

ทำไมไม่ให้ model ส่ง `userId` มาเอง: ถ้า `userId` อยู่ใน schema ผู้ใช้อาจหลอกให้ model ส่ง id ของคนอื่นได้ เราจึงผูก `userId` ไว้ตั้งแต่ตอนสร้าง tool และสร้าง agent ใหม่ทุกครั้งที่ตอบ

## ทดสอบ

- `เดือนนี้ใช้เงินไปเท่าไหร่` หรือ `ยอดคงเหลือเท่าไหร่` ต้องได้ตัวเลขตรงกับหน้าเว็บ
- `รายจ่ายล่าสุด 3 รายการคืออะไร` ต้องตรงกับรายการในหน้าเว็บ
- เข้าด้วยบัญชีใหม่ที่ไม่มีรายการ ถามแบบเดียวกัน ต้องไม่เห็นรายการของบัญชีตัวอย่าง

## ถ้าไม่ได้ผล

| อาการ | ลองดู |
|---|---|
| ตอบตัวเลขมั่ว | `buildAgent` ส่ง `tools` หรือยัง และ prompt บอกให้ใช้ tool หรือยัง |
| API ไม่เริ่ม บอกว่า resolve `TransactionService` ไม่ได้ | ตรวจ import ของ `TransactionService` ว่าเป็น import ปกติ ไม่ใช่ `import type` |
| เห็นข้อมูลดิบ JSON ในแชท | ลืมกรอง `model_request` ใน `reply` (พาร์ท 2 ข้อ 3) |

## เฉลย

ลองเองก่อนแล้วค่อยดู: [ส่วนต่างของพาร์ท 4](https://github.com/ArrayaWongsaita/dn_w_expense_tracker_ai/compare/part-03...part-04) หรือ

```bash
git diff part-03 part-04 -- api/src
```
