# พาร์ท 0: รันโปรเจกต์และดู echo

[สารบัญ](README.md) · [พาร์ท 1 →](part-01.md)

## เป้าหมาย

แอปรันได้ในเครื่อง และเห็นว่าข้อความจากหน้าแชทเดินทางไปถึงไฟล์ที่คุณจะเขียน แล้ว server ส่งคำตอบกลับมาทีละส่วน (stream) ยังไม่ต้องเขียนโค้ด

## ขั้นตอน

1. ทำตาม "รันครั้งแรก" ใน [README หลัก](../../README.md) ใส่ `API_KEY`, `BASE_URL`, `LLM_MODEL` แบบเดียวกับที่ใช้ในคอร์ส (API จะไม่เริ่มถ้าค่าใดว่าง)
2. สร้างฐานข้อมูลเปล่าสำหรับ `LANGGRAPH_DATABASE_URL` (ใช้จริงในพาร์ท 3)
3. เปิด <http://localhost:3000> เข้าด้วย `demo@example.com` / `12345678`
4. เปิด `api/src/chat/agent/chat-agent.service.ts` อ่านคอมเมนต์ให้ทั่ว แล้วดูเมธอด `reply`

```ts
async *reply(userId: string, text: string): AsyncGenerator<string> {
  for (const char of `คุณพิมพ์ว่า: ${text}`) {
    await sleep(30);
    yield char;
  }
}
```

`reply` เป็น async generator ทุก `yield` คือข้อความหนึ่งส่วนที่ส่งไปหน้าเว็บทันที ตอนนี้ส่งทีละตัวอักษร ห่างกัน 30 มิลลิวินาที

5. เปิด `api/src/chat/chat.gateway.ts` ดูว่า `handleMessage` เรียก `reply` แล้ว `streamToClient` ส่งแต่ละส่วนออกไปเป็น event `message:chunk` และจบด้วย `message:done` อย่างไร

```text
หน้าเว็บ  ── message { text } ─────────▶  ChatGateway.handleMessage
                                           └─ ChatAgentService.reply  (yield ทีละส่วน)
หน้าเว็บ  ◀── message:chunk { text } ───  (ทุกครั้งที่ yield)
หน้าเว็บ  ◀── message:done ─────────────  (generator จบ)
```

## ทดสอบ

พิมพ์ `สวัสดี` ในแชท ต้องเห็น `คุณพิมพ์ว่า: สวัสดี` ค่อย ๆ ขึ้นทีละตัวอักษร (จอแคบกดปุ่มลอยมุมขวาล่างเพื่อเปิดแชท)

ลองเปลี่ยน `30` เป็น `300` แล้วบันทึก จะเห็นตัวอักษรขึ้นช้าลง เปลี่ยนกลับเป็น `30` ก่อนไปพาร์ทถัดไป

## ถ้าไม่ได้ผล

| อาการ | ลองดู |
|---|---|
| API หยุดตอนเริ่มและบอกชื่อตัวแปร env | เติมค่านั้นใน `api/.env` |
| API หยุดตอนเริ่มเพราะต่อฐานข้อมูลไม่ได้ | ตรวจ `DATABASE_URL` และ `LANGGRAPH_DATABASE_URL` และสร้างฐานข้อมูลไว้แล้ว |
| แชทขึ้นว่าเชื่อมต่อไม่ได้ | `NEXT_PUBLIC_SOCKET_URL` ใน `web/.env.local` ต้องชี้ไปที่ API (`http://localhost:8000`) และต้องเข้าสู่ระบบแล้ว |
| แก้ `.env` แล้วเหมือนเดิม | หยุดแล้วรันคำสั่งใหม่ การเปลี่ยน env ไม่รีสตาร์ทให้เอง |
