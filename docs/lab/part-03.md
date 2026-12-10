# พาร์ท 3: จำบทสนทนา

[← พาร์ท 2](part-02.md) · [สารบัญ](README.md) · [พาร์ท 4 →](part-04.md)

## เป้าหมาย

agent จำสิ่งที่คุยกันได้ แยกตามผู้ใช้ ปิดเปิด API แล้วยังจำได้ และปุ่ม "เริ่มแชทใหม่" ล้างความจำได้

**ทบทวนก่อนทำ:** lesson 21–24 ใน [dn_l_ai](https://github.com/ArrayaWongsaita/dn_l_ai)

## ไฟล์ที่แก้

- `api/src/chat/agent/chat-agent.service.ts`

ค้นคำว่า `พาร์ท 3 ข้อ` ในไฟล์นี้ จะเจอจุดที่ต้องเขียนครบทุกข้อ

## ขั้นตอน

เริ่มจากเก็บความจำใน RAM (`MemorySaver`) ให้ทำงานก่อน แล้วค่อยย้ายไป PostgreSQL ในข้อ 5

1. เพิ่ม field `private readonly checkpointer = new MemorySaver();` (`MemorySaver` import จาก `@langchain/langgraph`)
2. ใน `buildAgent`: ส่ง `checkpointer: this.checkpointer` ให้ `createAgent` (ข้อนี้ไม่มีบรรทัด 👉 เพราะแก้ในเมธอดที่เขียนไว้แล้ว)
3. เขียนเมธอด `private runConfig(userId)` คืน `{ configurable: { thread_id: userId } }` แล้วใน `reply` ส่งค่านี้ไปกับ option ของ `stream` ด้วย (`{ ...this.runConfig(userId), streamMode: 'messages' }`)
   - checkpointer เก็บข้อความแยกตาม `thread_id` ใช้ `userId` ผู้ใช้แต่ละคนจึงมีประวัติของตัวเอง
   - ยังส่งแค่ข้อความใหม่เหมือนเดิม ข้อความเก่า agent โหลดจาก checkpointer เอง
4. ใน `reset`: `await this.checkpointer.deleteThread(userId)` ปุ่ม "เริ่มแชทใหม่" ในหน้าเว็บส่ง event `chat:reset` มาเรียกเมธอดนี้อยู่แล้ว

   ทดสอบตามหัวข้อ "ทดสอบ" ข้อ 1–3 ก่อนไปข้อ 5

5. ย้ายไปเก็บใน PostgreSQL
   - เปลี่ยน field เป็น `private readonly checkpointer: PostgresSaver;` (import จาก `@langchain/langgraph-checkpoint-postgres`) แล้วใน constructor `this.checkpointer = PostgresSaver.fromConnString(config.langgraph.url);`
   - ให้คลาส `implements OnModuleInit, OnModuleDestroy` (จาก `@nestjs/common`) แล้วเขียน `onModuleInit()` เรียก `await this.checkpointer.setup()` (สร้างตาราง) และ `onModuleDestroy()` เรียก `await this.checkpointer.end()` (ปิดการเชื่อมต่อ)

## ทดสอบ

1. พิมพ์ `ฉันชื่อ (ชื่อคุณ)` แล้วถาม `ฉันชื่ออะไร` ต้องตอบชื่อได้
2. เปิดอีกเบราว์เซอร์ (หรือหน้าต่างไม่ระบุตัวตน) สมัครบัญชีใหม่แล้วถาม `ฉันชื่ออะไร` ต้องไม่รู้ชื่อ
3. กด "เริ่มแชทใหม่" แล้วถาม `ฉันชื่ออะไร` ต้องไม่รู้ชื่อ
4. (หลังข้อ 5) บอกชื่ออีกครั้ง หยุด API แล้วรันใหม่ ถาม `ฉันชื่ออะไร` ต้องยังจำได้

หน้าเว็บไม่โหลดข้อความเก่ามาแสดงตอนรีเฟรช แต่ agent ยังจำได้ ถามดูได้

## ถ้าไม่ได้ผล

| อาการ | ลองดู |
|---|---|
| ยังจำไม่ได้ | ส่ง `checkpointer` ให้ `createAgent` และส่ง `runConfig(userId)` ไปกับ `stream` ครบทั้งสองอย่างหรือยัง |
| บัญชีอื่นรู้ชื่อด้วย | `thread_id` ต้องเป็น `userId` ไม่ใช่ค่าคงที่ |
| API ไม่เริ่มหลังข้อ 5 บอกว่าต่อฐานข้อมูลไม่ได้ | สร้างฐานข้อมูลตาม `LANGGRAPH_DATABASE_URL` แล้วหรือยัง |
| ตาราง checkpoint ไม่มี | ลืมเรียก `setup()` ใน `onModuleInit` |
| ปิด API แล้วค้าง | ลืม `end()` ใน `onModuleDestroy` |
| ข้อความแรกตอบได้ ข้อความที่สองขึ้นว่า "ขออภัย ตอนนี้ตอบไม่ได้" และ log บอก `422` | ไม่ใช่โค้ดของคุณ: `createAgent` ใส่ `name: "model"` ไว้ในข้อความของ AI ในประวัติ แต่ model บางเส้นทาง (เช่นที่ขึ้นต้นด้วย `mistral/`) ไม่รับ field นี้ เปลี่ยน `LLM_MODEL` เป็นตัวที่ผู้สอนกำหนด แล้วรัน API ใหม่ |

## เฉลย

ลองเองก่อนแล้วค่อยดู: [ส่วนต่างของพาร์ท 3](https://github.com/ArrayaWongsaita/dn_w_expense_tracker_ai/compare/part-02...part-03) หรือ

```bash
git diff part-02 part-03 -- api/src
```
