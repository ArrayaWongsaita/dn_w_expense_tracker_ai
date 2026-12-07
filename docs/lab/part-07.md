# พาร์ท 7: tool สรุปยอด

[← พาร์ท 6](part-06.md) · [สารบัญ](README.md) · [พาร์ท 8 →](part-08.md)

## เป้าหมาย

agent ตอบยอดรวมได้ถูกต้องโดยให้ฐานข้อมูลคำนวณ ไม่ให้ model บวกเลขเอง

**ทบทวนก่อนทำ:** lesson 18, 37 ใน [dn_l_ai](https://github.com/ArrayaWongsaita/dn_l_ai)

## ไฟล์ที่แก้

- `api/src/chat/agent/tools/summarize-transactions.tool.ts`
- `api/src/chat/agent/tools/index.ts`
- `api/src/chat/agent/prompt.ts`

ค้นคำว่า `พาร์ท 7 ข้อ` ในโฟลเดอร์ `api/src/chat/agent/` จะเจอจุดที่ต้องเขียนครบทุกข้อ

## ขั้นตอน

1. `summarize-transactions.tool.ts`: เขียน tool `summarize_transactions`
2. `prompt.ts`: บอกว่าเรื่องยอดให้ใช้ tool สรุป

อย่าลืมเพิ่ม tool ใน array ของ `index.ts`

## ทดสอบ

ถาม `เดือนนี้ใช้เงินไปเท่าไหร่` ยอดต้องตรงกับยอดบนหน้าจอของเดือนนี้ แล้วถาม `หมวดไหนจ่ายเยอะสุด`

## ถ้าไม่ได้ผล

| อาการ | ลองดู |
|---|---|
| ยอดไม่ตรง | ดูว่า model ส่ง `from`/`to` ครบทั้งเดือน (ใส่คำอธิบายรูปแบบวันที่ใน schema ด้วย `describe`) |
| model ใช้ list แล้วบวกเอง | ปรับ description ของสอง tool ให้ต่างกันชัดเจน |

## เฉลย

ลองเองก่อนแล้วค่อยดู: [ส่วนต่างของพาร์ท 7](https://github.com/ArrayaWongsaita/dn_w_expense_tracker_ai/compare/part-06...part-07) หรือ

```bash
git diff part-06 part-07 -- api/src
```

## โจทย์ต่อยอด (ไม่บังคับ)

**เปรียบเทียบสองเดือน** (lesson 18, 37) เขียน tool `compare_months` ที่รับสองเดือนแบบ `YYYY-MM` แล้วคืนยอดแยกหมวดของแต่ละเดือนพร้อมส่วนต่าง

เฉลย: `git diff part-07 origin/advanced/part-07-compare`
