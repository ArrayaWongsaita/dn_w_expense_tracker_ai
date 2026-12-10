# พาร์ท 6: tool แก้และลบรายการ

[← พาร์ท 5](part-05.md) · [สารบัญ](README.md) · [พาร์ท 7 →](part-07.md)

## เป้าหมาย

agent แก้และลบรายการที่มีอยู่ได้ โดยหา id จาก `list_transactions` เอง

**ทบทวนก่อนทำ:** lesson 33, 34 ใน [dn_l_ai](https://github.com/ArrayaWongsaita/dn_l_ai)

## ไฟล์ที่แก้

- `api/src/chat/agent/transaction.tools.ts`
- `api/src/chat/agent/chat-agent.service.ts`


## ขั้นตอน

1. `transaction.tools.ts` ใน `createTransactionTools` สร้าง `updateTransaction`
   - `schema`: `id` (string) บวกกับทุก field ใน `transactionFields` แบบไม่บังคับ: `z.object({ id: z.string(), ...z.object(transactionFields).partial().shape })`
   - `fn`: รับ `{ id, ...changes }` แล้วเรียก `transactionService.update(userId, id, changes)` คืน `` `แก้ไขแล้ว: ${...}` ``
   - `description`: บอกว่าส่งเฉพาะ field ที่จะแก้ และให้หา id จาก `list_transactions` ก่อน
2. สร้าง `deleteTransaction` ต่อจากกัน: `schema` มีแค่ `id` แล้วเรียก `transactionService.delete(userId, id)` คืน `'ลบแล้ว'`
3. ทั้งสอง tool: ถ้า id ไม่ใช่รายการของผู้ใช้คนนี้ service จะ throw `TransactionNotFoundError` (import จาก `../../transaction/transaction.errors.js`) ให้ `catch` แล้วคืน `'ไม่พบรายการนี้'` model จะได้อ่านและบอกผู้ใช้ error อื่นให้ `throw` ต่อ
4. เพิ่มทั้งสอง tool ลงใน array ที่ return และเพิ่มกฎใน `systemPrompt`: ก่อนแก้หรือลบ ให้หา id ด้วย `list_transactions`

## ทดสอบ

- `เพิ่มค่ากาแฟ 50 บาท` แล้ว `แก้กาแฟเมื่อกี้เป็น 65 บาท` รีเฟรชหน้า ต้องเห็น 65
- `ลบรายการกาแฟเมื่อกี้` รีเฟรชหน้า รายการต้องหายไป
- `ลบรายการ id abc` ต้องได้คำตอบว่าไม่พบ และไม่มีอะไรพัง

## ถ้าไม่ได้ผล

| อาการ | ลองดู |
|---|---|
| agent ขอ id จากผู้ใช้ | เพิ่มกฎใน prompt และ `description` ของ tool ให้หา id ด้วย `list_transactions` |
| แก้แล้ว field อื่นหายไป | ต้องใช้ `.partial()` และส่งเฉพาะ `changes` ไม่ใช่ทุก field |
| id ผิดแล้วขึ้นว่า "ขออภัย ตอนนี้ตอบไม่ได้" | ยังไม่ได้ `catch` `TransactionNotFoundError` |

## เฉลย

ลองเองก่อนแล้วค่อยดู ในเฉลยโค้ดของแต่ละข้อมี comment `// พาร์ท N ข้อ M` กำกับไว้: [ส่วนต่างของพาร์ท 6](https://github.com/ArrayaWongsaita/dn_w_expense_tracker_ai/compare/part-05...part-06) หรือ

```bash
git diff part-05 part-06 -- api/src
```
