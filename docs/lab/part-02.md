# พาร์ท 2: เปลี่ยนเป็น agent

[← พาร์ท 1](part-01.md) · [สารบัญ](README.md) · [พาร์ท 3 →](part-03.md)

## เป้าหมาย

ใช้ `createAgent` พร้อม system prompt ที่บอกบทบาทและวันที่วันนี้ เพื่อเตรียมใส่ความจำ tool และ middleware ในพาร์ทต่อ ๆ ไป

**ทบทวนก่อนทำ:** lesson 17, 20 ใน [dn_l_ai](https://github.com/ArrayaWongsaita/dn_l_ai)

## ไฟล์ที่แก้

- `api/src/chat/agent/chat-agent.service.ts`

ค้นคำว่า `พาร์ท 2 ข้อ` ในไฟล์นี้ จะเจอจุดที่ต้องเขียนครบทุกข้อ

## ขั้นตอน

1. นอกคลาส เขียนสองฟังก์ชัน
   - `today()` คืนวันที่วันนี้ตามเวลาไทยแบบ `YYYY-MM-DD` ใช้ `new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' })`
   - `systemPrompt(today)` คืนข้อความที่บอกว่าเป็นผู้ช่วยจดรายรับรายจ่าย ตอบภาษาไทยสั้น ๆ ไม่ใช้ markdown และ "วันนี้คือ ..." (model ไม่รู้วันที่เอง)
2. ในคลาส เขียนเมธอด `private buildAgent()` คืน `createAgent({ model, systemPrompt })` (`createAgent` import จาก `langchain`)
3. ใน `reply`: เปลี่ยนจาก `this.model.stream(text)` เป็น `this.buildAgent().stream(...)`
   - input คือ `{ messages: [{ role: 'user', content: text }] }`
   - option `{ streamMode: 'messages' }` จะได้ข้อความทีละ token
   - แต่ละรอบของ `for await` ได้ `[chunk, metadata]` ให้ `yield chunk.text` เฉพาะเมื่อ `metadata.langgraph_node === 'model_request'` และ `chunk.text` ไม่ว่าง

ทำไมต้องกรอง node: agent มีหลาย node (model, tool) พอมี tool ในพาร์ท 4 ผลของ tool จะถูก stream ออกมาด้วย เราอยากส่งให้ผู้ใช้เฉพาะคำตอบของ model

## ทดสอบ

- `วันนี้วันที่เท่าไหร่` ต้องได้วันที่ของวันนี้
- `คุณทำอะไรได้` ควรตอบในบทบาทผู้ช่วยจดรายรับรายจ่าย
- คำตอบยังทยอยขึ้นเหมือนพาร์ท 1

## ถ้าไม่ได้ผล

| อาการ | ลองดู |
|---|---|
| ไม่มีข้อความออกมาเลย | ชื่อ node ต้องเป็น `'model_request'` และต้องใส่ `streamMode: 'messages'` |
| ตอบวันที่ผิด | ใส่ `today()` ลงใน prompt หรือยัง และ `buildAgent` เรียก `systemPrompt(today())` หรือเปล่า |
| TypeScript บอกว่า destructure `[chunk, metadata]` ไม่ได้ | ลืม `streamMode: 'messages'` |

## เฉลย

ลองเองก่อนแล้วค่อยดู: [ส่วนต่างของพาร์ท 2](https://github.com/ArrayaWongsaita/dn_w_expense_tracker_ai/compare/part-01...part-02) หรือ

```bash
git diff part-01 part-02 -- api/src
```
