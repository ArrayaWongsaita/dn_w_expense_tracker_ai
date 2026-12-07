# พาร์ท 5: เก็บประวัติลง PostgreSQL

[← พาร์ท 4](part-04.md) · [สารบัญ](README.md) · [พาร์ท 6 →](part-06.md)

## เป้าหมาย

ประวัติแชทยังอยู่หลัง API รีสตาร์ท

**ทบทวนก่อนทำ:** lesson 23, 24 ใน [dn_l_ai](https://github.com/ArrayaWongsaita/dn_l_ai)

## ไฟล์ที่แก้

- `api/src/chat/agent/memory.ts`
- `api/src/chat/agent/chat-engine.ts`

ค้นคำว่า `พาร์ท 5 ข้อ` ในโฟลเดอร์ `api/src/chat/agent/` จะเจอจุดที่ต้องเขียนครบทุกข้อ

## ขั้นตอน

1. `memory.ts`: เปลี่ยน `createCheckpointer` ให้รับ `config` และคืน `PostgresSaver`
2. `chat-engine.ts`: สร้างตาราง checkpoint ตอน API เริ่ม และปิดการเชื่อมต่อตอน API ปิด

## ทดสอบ

พิมพ์ `ฉันชื่อมะลิ` หยุด API (Ctrl+C) แล้วรันใหม่ รีเฟรชหน้า ข้อความต้องยังอยู่ และถามชื่อได้ (บทสนทนาจากพาร์ท 4 หายไปเป็นเรื่องปกติ)

## ถ้าไม่ได้ผล

| อาการ | ลองดู |
|---|---|
| API ไม่เริ่ม บอกว่าไม่มีฐานข้อมูล | สร้างฐานข้อมูลเปล่าตามชื่อใน `LANGGRAPH_DATABASE_URL` |
| บอกว่าไม่มีตาราง checkpoints | ยังไม่ได้เรียก setup ตอนเริ่ม หรือคลาสยังไม่ได้ `implements OnModuleInit` |

## เฉลย

ลองเองก่อนแล้วค่อยดู: [ส่วนต่างของพาร์ท 5](https://github.com/ArrayaWongsaita/dn_w_expense_tracker_ai/compare/part-04...part-05) หรือ

```bash
git diff part-04 part-05 -- api/src
```

## โจทย์ต่อยอด (ไม่บังคับ)

**สรุปย่อประวัติเก่า** (lesson 26) แชทยาว ๆ ส่งข้อความทั้งหมดให้ model ทุกครั้ง ลองใช้ `summarizationMiddleware` ย่อข้อความเก่า
ระวัง: ข้อความสรุปที่ middleware สร้างไม่ควรขึ้นในหน้าแชทเหมือนผู้ใช้พิมพ์เอง และข้อความเก่าที่ถูกสรุปแล้วจะหายจากหน้าแชทด้วย เพราะ checkpoint ถูกแทนที่

เฉลย: `git diff part-05 origin/advanced/part-05-summarize`
