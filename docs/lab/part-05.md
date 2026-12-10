# พาร์ท 5: tool เพิ่มรายการ

[← พาร์ท 4](part-04.md) · [สารบัญ](README.md) · [พาร์ท 6 →](part-06.md)

## เป้าหมาย

พิมพ์ว่า "กินข้าว 60 บาท" แล้ว agent บันทึกเป็นรายการใหม่ให้

**ทบทวนก่อนทำ:** lesson 33, 34 ใน [dn_l_ai](https://github.com/ArrayaWongsaita/dn_l_ai)

## ไฟล์ที่แก้

- `api/src/chat/agent/transaction.tools.ts`
- `api/src/chat/agent/chat-agent.service.ts`

ค้นคำว่า `พาร์ท 5 ข้อ` ในโฟลเดอร์ `api/src/chat/agent/` จะเจอจุดที่ต้องเขียนครบทุกข้อ

## ขั้นตอน

1. `transaction.tools.ts` นอกฟังก์ชัน: เขียน `transactionFields` เป็น object ของ zod field (ยังไม่ต้องห่อด้วย `z.object`) ใช้ซ้ำในพาร์ท 6

   | field | zod | ความหมาย (ใส่ใน `.describe()`) |
   |---|---|---|
   | `type` | `z.enum(['INCOME', 'EXPENSE'])` | INCOME = รายรับ, EXPENSE = รายจ่าย |
   | `amount` | `z.number().positive()` | จำนวนเงิน (บาท) |
   | `category` | `z.string().min(1).max(50)` | หมวดหมู่ เช่น อาหาร, เดินทาง |
   | `note` | `z.string().max(200).nullable()` | บันทึกเพิ่มเติม หรือ null |
   | `transactionDate` | `z.iso.date()` | วันที่ รูปแบบ YYYY-MM-DD |

   ข้อความใน `.describe()` คือสิ่งที่ model อ่านเพื่อรู้ว่าต้องใส่อะไร เขียนให้ชัด
2. ใน `createTransactionTools`: สร้าง `createTransaction` แล้วเพิ่มลงใน array ที่ return
   - `fn`: รับ `input` แล้วเรียก `transactionService.create(userId, input)` คืน `` `บันทึกแล้ว: ${JSON.stringify(toToolData(created))}` ``
   - `name`: `'create_transaction'`, `schema`: `z.object(transactionFields)`
3. `chat-agent.service.ts` เพิ่มกฎใน `systemPrompt`: อย่าบอกว่าทำสำเร็จ ถ้าผลจาก tool ไม่ได้บอกเช่นนั้น

ตอนนี้ agent บันทึกทันทีโดยไม่ถามก่อน ในพาร์ท 7 จะเพิ่มการขออนุญาต

## ทดสอบ

- `กินข้าวมันไก่ 60 บาท` แล้วรีเฟรชหน้า ต้องเห็นรายจ่าย 60 บาทวันนี้
- `เมื่อวานได้เงินเดือน 30000` ต้องได้รายรับ วันที่เป็นเมื่อวาน
- ลบรายการทดสอบในหน้าเว็บ หรือรัน `pnpm seed` ใน `api/` เพื่อคืนข้อมูล

## ถ้าไม่ได้ผล

| อาการ | ลองดู |
|---|---|
| agent บอกว่าบันทึกแล้ว แต่ไม่มีในหน้าเว็บ | รีเฟรชหน้าหรือยัง ถ้ายังไม่มี ดู log ของ API ว่า tool ถูกเรียกไหม และเพิ่มกฎข้อ 3 ใน prompt |
| วันที่ผิด | `systemPrompt` ยังมีวันที่วันนี้อยู่ไหม (พาร์ท 2) |
| TypeScript บอกว่า type ของ `input` ไม่ตรงกับ `create` | `schema` ต้องเป็น `z.object(transactionFields)` และ field ต้องตรงตามตาราง |

## เฉลย

ลองเองก่อนแล้วค่อยดู: [ส่วนต่างของพาร์ท 5](https://github.com/ArrayaWongsaita/dn_w_expense_tracker_ai/compare/part-04...part-05) หรือ

```bash
git diff part-04 part-05 -- api/src
```
