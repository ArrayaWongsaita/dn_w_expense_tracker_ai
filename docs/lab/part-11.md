# พาร์ท 11: tool แก้และลบ

[← พาร์ท 10](part-10.md) · [สารบัญ](README.md) · [พาร์ท 12 →](part-12.md)

## เป้าหมาย

ครบ CRUD: แก้และลบรายการผ่านแชท โดยขออนุญาตก่อนเหมือนการเพิ่ม

**ทบทวนก่อนทำ:** lesson 35 ใน [dn_l_ai](https://github.com/ArrayaWongsaita/dn_l_ai)

## ไฟล์ที่แก้

- `api/src/chat/agent/tools/update-transaction.tool.ts`
- `api/src/chat/agent/tools/delete-transaction.tool.ts`
- `api/src/chat/agent/middleware.ts`
- `api/src/chat/agent/tools/index.ts`
- `api/src/chat/agent/prompt.ts`

ค้นคำว่า `พาร์ท 11 ข้อ` ในโฟลเดอร์ `api/src/chat/agent/` จะเจอจุดที่ต้องเขียนครบทุกข้อ

## ขั้นตอน

1. `update-transaction.tool.ts`: เขียน tool `update_transaction`
2. `delete-transaction.tool.ts`: เขียน tool `delete_transaction`
3. `middleware.ts`: เพิ่มสอง tool นี้ใน `interruptOn` **ทำก่อนลงทะเบียน tool** จะได้ไม่มีช่วงที่ลบได้โดยไม่ถาม
4. `prompt.ts`: บอกว่าต้องหา id จากรายการจริงก่อน ห้ามเดา

อย่าลืมเพิ่มสอง tool ใน array ของ `index.ts`

## ทดสอบ

1. `กาแฟ 65 บาท` → อนุญาต
2. `แก้ค่ากาแฟเมื่อกี้เป็น 70` → การ์ดแสดงค่าเดิมกับค่าใหม่ → อนุญาต → ยอดเปลี่ยน
3. `ลบค่ากาแฟเมื่อกี้` → การ์ดบอกว่าจะลบรายการไหน → อนุญาต → รายการหาย

## ถ้าไม่ได้ผล

| อาการ | ลองดู |
|---|---|
| การ์ดไม่บอกว่ารายการไหน | argument ต้องชื่อ `id` |
| ตอบว่าไม่พบรายการ | model เดา id ให้เพิ่มคำสั่งใน prompt |
| แก้ช่องเดียวแต่ช่องอื่นหาย | ใช้ schema แบบ partial และส่งเฉพาะช่องที่มีค่า |

## เฉลย

ลองเองก่อนแล้วค่อยดู: [ส่วนต่างของพาร์ท 11](https://github.com/ArrayaWongsaita/dn_w_expense_tracker_ai/compare/part-10...part-11) หรือ

```bash
git diff part-10 part-11 -- api/src
```
