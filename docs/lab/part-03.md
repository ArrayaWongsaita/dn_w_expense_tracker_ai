# พาร์ท 3: เปลี่ยนเป็น agent

[← พาร์ท 2](part-02.md) · [สารบัญ](README.md) · [พาร์ท 4 →](part-04.md)

## เป้าหมาย

ใช้ `createAgent` พร้อม system prompt ที่บอกบทบาทและวันที่วันนี้ เพื่อเตรียมใส่ tool

**ทบทวนก่อนทำ:** lesson 17, 20 ใน [dn_l_ai](https://github.com/ArrayaWongsaita/dn_l_ai)

## ไฟล์ที่แก้

- `api/src/chat/agent/prompt.ts`
- `api/src/chat/agent/chat-engine.ts`

ค้นคำว่า `พาร์ท 3 ข้อ` ในโฟลเดอร์ `api/src/chat/agent/` จะเจอจุดที่ต้องเขียนครบทุกข้อ

## ขั้นตอน

1. `prompt.ts`: เขียน `systemPrompt(today)`
2. `chat-engine.ts`: เขียนเมธอด `buildAgent(today)`
3. ใน `reply`: stream จาก agent แทน model ด้วย `streamMode` ที่ได้ token ของข้อความ และส่งต่อเฉพาะ token จาก node `model_request`

ระหว่างพาร์ทนี้ ประวัติยังเก็บใน `historyStore` เหมือนเดิม

## ทดสอบ

พิมพ์ `วันนี้วันที่เท่าไหร่` ต้องได้วันที่ของวันนี้ และ `คุณทำอะไรได้` ควรตอบในบทบาทผู้ช่วยจดรายรับรายจ่าย

## ถ้าไม่ได้ผล

| อาการ | ลองดู |
|---|---|
| ไม่มีข้อความออกมาเลย | ตรวจชื่อ node ใน metadata และรูปแบบของ `streamMode` |
| ตอบวันที่ผิด | `today` ถูกใส่ใน prompt หรือยัง และ `buildAgent` ใช้ค่านั้นหรือเปล่า |

## เฉลย

ลองเองก่อนแล้วค่อยดู: [ส่วนต่างของพาร์ท 3](https://github.com/ArrayaWongsaita/dn_w_expense_tracker_ai/compare/part-02...part-03) หรือ

```bash
git diff part-02 part-03 -- api/src
```
