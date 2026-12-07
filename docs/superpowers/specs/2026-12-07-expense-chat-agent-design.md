# แชทกับ Agent ในหน้ารายการ: เอกสารออกแบบ

วันที่ 2026-12-07 · ต่อจาก `2026-12-07-expense-tracker-design.md`

## เป้าหมาย

ผู้ใช้พิมพ์คุยกับ agent ในหน้ารายการ ให้ดู เพิ่ม แก้ และลบรายรับรายจ่ายของตัวเองได้ โดยการเพิ่ม แก้ ลบ ต้องกดอนุญาตก่อน ทำบน branch `solutions` ส่วน `main` ไม่เปลี่ยน

**ถือว่าสำเร็จเมื่อ** พิมพ์ "กาแฟ 65 บาท" → เห็นการ์ดขออนุญาต → กดอนุญาต → รายการและยอดฝั่งซ้ายอัปเดตเอง และทำแบบเดียวกันกับแก้และลบได้ กดไม่อนุญาตแล้วข้อมูลไม่เปลี่ยน รีเฟรชแล้วแชทกับคำขอที่ค้างยังอยู่

**ข้อจำกัด:** ฝั่ง agent ใช้ความรู้ไม่เกิน lesson 37 ของ [dn_l_ai](https://github.com/ArrayaWongsaita/dn_l_ai/tree/solutions) (ไม่ใช้ `StateGraph`, `interrupt()`, `dynamicSystemPrompt`), สื่อสารด้วย Socket.IO, ฝั่งเว็บใช้ Zustand, โครงสร้างโค้ดตามแนว fakebuck เหมือนเดิม

**ไม่ทำ:** แก้ค่าในการ์ดก่อนอนุญาต, หลายบทสนทนาต่อคน, สรุปย่อประวัติแชท, แสดง markdown, ปุ่มแก้ไขรายการบนหน้าเว็บ, unit test

**ถือว่าล้มเหลว** ถ้าข้อมูลเปลี่ยนได้โดยไม่ได้กดอนุญาต หรือ agent เห็นหรือแตะข้อมูลของผู้ใช้อื่นได้

## แนวทางที่พิจารณา (การต่อ Socket.IO)

| แนวทาง | ข้อดี | ข้อเสีย |
|---|---|---|
| **1. ตั๋วอายุสั้น (เลือก)** | token หลักยังซ่อนใน cookie, ใช้ได้ข้ามโดเมน | มีโค้ดออกตั๋วเพิ่ม |
| 2. API อ่าน cookie ตรง | โค้ดน้อยสุด | ใช้ไม่ได้เมื่อเว็บกับ API คนละโดเมน |
| 3. Next.js เป็นตัวกลาง | ตรงแนว BFF ล้วน | ต้องมี custom server |

```
เบราว์เซอร์ ──Server Action──> Next.js ──POST /chat/ticket (Bearer)──> NestJS
เบราว์เซอร์ ══Socket.IO { auth: ticket }═══════════════════════════> NestJS ──> agent ──> LLM
```

## การยืนยันตัว

- `POST /chat/ticket` (ต้องใช้ access token) ตอบ `{ data: { ticket } }` อายุ 60 วินาที
- ตั๋วเซ็นด้วยกุญแจแยกที่สร้างจาก `JWT_SECRET` **เพื่อให้ใช้ตั๋วแทน access token ไม่ได้ และกลับกัน**
- ตั๋วพกเวลาหมดอายุของ session เดิมไปด้วย API ตัด socket เมื่อถึงเวลานั้น
- เว็บส่ง `auth` เป็น function เพื่อขอตั๋วใหม่ทุกครั้งที่ต่อใหม่
- Gateway รับเฉพาะ origin ใน `WEB_ORIGIN`
- ออกจากระบบต้องตัด socket และล้าง store ไม่ให้คนถัดไปในแท็บเดิมเห็นแชท

## Agent (ใน `api/src/chat/`)

- `createAgent` + `ChatOpenAI` ต่อ endpoint แบบเดียวกับคอร์ส (`API_KEY`, `BASE_URL`, `LLM_MODEL`)
- `contextSchema { userId }`: tool อ่านผู้ใช้จาก `runtime.context` เท่านั้น ไม่มี tool ใดรับ `userId` จาก model
- วันที่วันนี้มาจากเบราว์เซอร์ ใส่ใน system prompt โดยสร้าง agent ใหม่ทุกรอบ (checkpointer ใช้ร่วมกัน)
- `modelCallLimitMiddleware` สูงสุด 8 ครั้งต่อรอบ
- `PostgresSaver` ใช้ฐานข้อมูลแยกตาม `LANGGRAPH_DATABASE_URL` (แบบ lesson 23) ตาราง checkpoint จึงไม่ปนกับตารางของ Prisma, `thread_id` = id ผู้ใช้, "เริ่มแชทใหม่" = ลบ thread

| Tool | ทำอะไร | ต้องอนุญาต |
|---|---|---|
| `list_transactions` | ค้นตามช่วงวันที่ ชนิด หมวดหมู่ (ค่าเริ่มต้น 20 สูงสุด 50) คืน id ด้วย | ไม่ |
| `summarize_transactions` | ยอดรวมและแยกหมวดตามช่วงวันที่ | ไม่ |
| `create_transaction` | เพิ่มรายการ | **ใช่** |
| `update_transaction` | แก้บางช่องของรายการตาม id | **ใช่** |
| `delete_transaction` | ลบตาม id | **ใช่** |

- tool เรียก `TransactionService` เดิม (เพิ่ม `update`) และตรวจค่าด้วยกฎเดียวกับ REST API
- tool ที่ผิดพลาด (เช่นไม่พบ id) คืนข้อความให้ agent อธิบาย ไม่ทำให้รอบนั้นล้ม
- `humanInTheLoopMiddleware` กับ 3 tool ที่เขียนข้อมูล ตัวเลือก `approve` / `reject`

## สัญญา Socket.IO

เบราว์เซอร์ → API ทุก event มี ack `{ ok: true } | { ok: false, code }`

| Event | ข้อมูล |
|---|---|
| `chat:sync` | ไม่มี (ขอสถานะล่าสุด) |
| `chat:send` | `{ text, today }` ข้อความ 1–2000 ตัว |
| `chat:decide` | `{ approvalId, decisions: ('approve'｜'reject')[], today }` เรียงตาม `actions` |
| `chat:reset` | ไม่มี |

API → เบราว์เซอร์ (ส่งทุกแท็บของผู้ใช้คนนั้น)

| Event | ข้อมูล |
|---|---|
| `chat:state` | `{ messages: [{ id, role: 'user'｜'assistant', text }], approval, busy }` |
| `chat:token` | `{ delta }` ข้อความที่ทยอยมา |
| `chat:error` | `{ code: 'AGENT_FAILED' }` |
| `transactions:changed` | ไม่มี |

`approval` = `null` หรือ `{ id, actions: [{ tool, args, current }] }` โดย `current` คือรายการเดิม (สำหรับแก้และลบ) หรือ `null` ถ้าไม่พบ

Error code ของ ack: `INVALID_INPUT`, `CHAT_BUSY` (กำลังตอบอยู่), `APPROVAL_PENDING` (ต้องตัดสินใจก่อนพิมพ์ต่อ), `NO_PENDING_APPROVAL` (ตอบไปแล้ว เช่นจากอีกแท็บ)

- คนหนึ่งรันได้ทีละรอบ
- socket หลุดระหว่างตอบ รอบนั้นทำต่อจนจบ ต่อกลับมาแล้ว `chat:sync` เห็นผล
- สถานะส่งเป็นภาพรวมทั้งก้อนหลังจบแต่ละรอบ ฝั่งเว็บจึงไม่ต้องปะติดปะต่อเอง

## เว็บ

- `features/chat/`: `store/chat.store.ts` (Zustand ถือ socket, สถานะ และคำสั่ง `connect`, `disconnect`, `send`, `decide`, `reset`), `actions/`, `api/`, `components/`, `types.ts`
- จอกว้าง: รายการอยู่ซ้าย แชทติดอยู่ขวา · จอแคบ: ปุ่มลอยเปิดแผงแชท (`Sheet`)
- การ์ดขออนุญาตแสดงค่าเป็นภาษาไทย ไม่โชว์ JSON: เพิ่ม = ค่าใหม่, แก้ = ค่าเดิม → ค่าใหม่, ลบ = รายการที่จะหายไป ถ้ามีหลายรายการในรอบเดียวให้เลือกทีละรายการแล้วส่งครั้งเดียว
- มีคำขอค้าง: ปิดช่องพิมพ์ · กำลังตอบ: ปิดปุ่มส่ง และแสดงข้อความทยอยขึ้น · ต่อไม่ได้: บอกสถานะในแผง
- ได้ `transactions:changed` แล้ว `router.refresh()`
- ใช้ `NEXT_PUBLIC_SOCKET_URL` ซึ่งเป็นข้อยกเว้นจากกฎเดิม (เบราว์เซอร์ต้องรู้ที่อยู่ socket) บันทึกใน `web/docs/conventions.md`

## ค่าที่ต้องตั้ง

- `api/.env`: `API_KEY`, `BASE_URL`, `LLM_MODEL`, `LANGGRAPH_DATABASE_URL`, `WEB_ORIGIN=http://localhost:3000`
- `web/.env.local`: `NEXT_PUBLIC_SOCKET_URL=http://localhost:8000`

ข้อความแชทและรายการที่ agent อ่านจะถูกส่งไปยังผู้ให้บริการ model ตาม `BASE_URL`

## การตรวจว่าเสร็จ

- build, lint, type check ผ่านทั้งสองฝั่ง
- ทดสอบ socket และเบราว์เซอร์กับ **model จำลอง** ที่ตอบตามบท เพื่อให้ผลแน่นอน: อนุญาต/ไม่อนุญาต, ข้ามผู้ใช้, ตั๋วผิด/หมดอายุ, สองแท็บ, รีเฟรชขณะค้าง
- ลองกับ model จริงหนึ่งรอบ

## การแบ่งงาน

OpenCode ทำ `api/` และ Vibe ทำ `web/` Claude สั่งงาน ตรวจ และทดสอบ commit ลง `solutions` แล้ว **push ขึ้น GitHub เมื่อทดสอบผ่าน**

## ที่ Claude ตัดสินใจเอง (แก้ได้)

1. ไม่เพิ่ม REST endpoint หรือปุ่มแก้ไขบนเว็บ การแก้ทำผ่าน agent เท่านั้น
2. ใช้ id ผู้ใช้เป็น `thread_id` จึงไม่ต้องมีตารางบทสนทนา
3. ชื่อ branch `solutions`
4. ตัวแปร model ใช้ชื่อเดียวกับคอร์ส และเป็นค่าบังคับตอน API เริ่มทำงาน
