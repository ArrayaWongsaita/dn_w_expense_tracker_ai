# ระบบที่ให้มา: แชททำงานอย่างไร

[สารบัญ](README.md)

ไฟล์ในหน้านี้ให้มาครบแล้ว ไม่ต้องแก้ แต่อ่านไว้จะเข้าใจว่าโค้ดของคุณถูกเรียกจากไหน

```text
หน้าเว็บ (Next.js)                         API (NestJS)
chat-input ─▶ chat.store ── socket.io ──▶ AuthenticatedGateway (ตรวจ token)
                 ▲                          └─ ChatGateway ─▶ ChatAgentService  ◀ คุณเขียน
chat-messages ◀──┘ ◀── message:chunk ──────────┘
chat-approval ◀────── approval:request
chat-dock     ◀────── transactions:changed ◀── @OnEvent  ◀── middleware พาร์ท 8
```

## Event ของ namespace `chat`

| ทิศทาง | event | ข้อมูล | ความหมาย |
|---|---|---|---|
| client → server | `message` | `{ text }` | ส่งข้อความ |
| client → server | `approval:decide` | `{ approved }` | `true` = อนุญาต, `false` = ไม่อนุญาต |
| client → server | `chat:reset` | – | เริ่มแชทใหม่ (ลบประวัติ) |
| server → client | `message:chunk` | `{ text }` | คำตอบทีละส่วน |
| server → client | `approval:request` | `string[]` | agent ขออนุญาตก่อนเพิ่ม แก้ ลบ |
| server → client | `message:done` | – | จบรอบนี้ ส่งเสมอแม้เกิด error ไม่อย่างนั้นหน้าเว็บจะรอค้าง |
| server → client | `transactions:changed` | – | รายการของผู้ใช้เปลี่ยน ให้หน้าเว็บโหลดใหม่ |

## API

### `api/src/socket/authenticated.gateway.ts`

คลาสแม่ของ gateway ที่ต้องลงชื่อเข้าใช้ gateway ลูกแค่ `extends` แล้วเขียน `@SubscribeMessage()` ของตัวเอง module ของ gateway ลูกต้อง import `TokenModule` และ `UserModule`

- client ส่ง access token มาใน handshake: `io(url, { auth: { token } })`
- ตรวจ token ใน middleware ของ socket.io (`namespace.use()` ใน `afterInit`) ซึ่งทำงานก่อนเชื่อมต่อสำเร็จ client ที่ไม่ผ่านจึงส่ง event มาไม่ได้เลย และได้ `connect_error` พร้อม message `Unauthorized`
- `findUser` คืน `null` ถ้า token ไม่มี ไม่ถูกต้อง หมดอายุ หรือผู้ใช้ถูกลบไปแล้ว
- ผ่านแล้วเก็บผู้ใช้ไว้ที่ `client.data.user` (type `AuthenticatedSocket` ใน `socket.types.ts`) ทุก handler จึงอ่านผู้ใช้ได้เสมอ
- `handleConnection` ให้ทุก socket ของผู้ใช้คนเดียวกัน (หลายแท็บ) เข้า room ชื่อ `user.id` จึงส่งหาผู้ใช้คนนั้นได้ด้วย `this.server.to(userId).emit(...)` คลาสลูก override ได้ แต่ต้องเรียก `await super.handleConnection(client)`
- inject service ผ่าน property (`@Inject`) แทน constructor คลาสลูกจึงไม่ต้องส่งอะไรให้ `super()`
- `logger` ใช้ชื่อคลาสลูก เช่น `ChatGateway`

### `api/src/chat/chat.gateway.ts`

- `cors: { origin: true }` เปิดให้ทุก origin ได้ เพราะยืนยันตัวตนด้วย token ใน handshake ไม่ใช่ cookie เว็บอื่นจึงต่อแทนผู้ใช้ไม่ได้ถ้าไม่มี token
- `handleMessage`: ถ้ายังมีคำขออนุญาตค้างอยู่ (เช่นรีเฟรชหน้าไป) จะส่ง `approval:request` เดิมกลับไปแทนการตอบ ผู้ใช้ต้องตอบคำขอนั้นก่อน
- `streamToClient`: ส่งทุกส่วนที่ `reply` / `resume` yield ออกมาเป็น `message:chunk` จบแล้วถาม `pendingApproval` ถ้ามีก็ส่ง `approval:request` ถ้าเกิด error ส่งข้อความ "ขออภัย ตอนนี้ตอบไม่ได้" และเขียน log
- `handleTransactionsChanged`: ฟัง event ภายในแอป `transactions.changed` (`@OnEvent` จาก `@nestjs/event-emitter` ลงทะเบียนใน `app.module.ts`) แล้วส่ง `transactions:changed` เข้า room ของผู้ใช้

### ไฟล์อื่นฝั่ง API

- `api/src/auth/access-token.guard.ts` เป็น global guard ของ HTTP ข้าม context ที่ไม่ใช่ HTTP เพราะ WebSocket ตรวจ token ครั้งเดียวตอนเชื่อมต่อใน `AuthenticatedGateway`
- `api/src/transaction/transaction.module.ts` export `TransactionService` ให้ `ChatModule` ใช้ใน tool ของ agent

## หน้าเว็บ

### `web/src/shared/socket/`

- `socket-token.action.ts` (server action) คืน access token สำหรับ handshake เพราะ cookie เป็น httpOnly เบราว์เซอร์อ่านเองไม่ได้ คืน `null` ถ้ายังไม่ login ห้ามเก็บค่าที่ได้ไว้ใน state ให้ส่งตรงเข้า `auth` ของ socket.io เท่านั้น
- `socket.store.ts` เก็บ socket ตัวเดียวของแท็บไว้ให้ทุก feature ใช้ร่วมกัน socket ต่อตรงไปที่ NestJS ไม่ผ่าน Next.js server (ข้อยกเว้นของกฎ BFF ดู `web/docs/conventions.md`) `auth` เป็นฟังก์ชันที่ socket.io เรียกทุกครั้งที่ (re)connect จึงได้ token ล่าสุดเสมอ ถ้าขอ token ไม่ได้ก็ส่งไปเปล่า ๆ ให้ server ปฏิเสธ

### `web/src/features/chat/store/chat.store.ts`

| state | ความหมาย |
|---|---|
| `messages` | ข้อความในหน้าจอ |
| `busy` | `true` ระหว่างรอคำตอบ ช่องพิมพ์ถูกปิด |
| `error` | ข้อความ error ที่แสดงใต้แชท |
| `approval` | ข้อความของสิ่งที่ agent ขออนุญาตทำ ไม่มีก็เป็น `null` |

| action | ทำอะไร |
|---|---|
| `connect()` | ต่อ namespace `chat` และผูก listener (ต่ออยู่แล้วจะไม่ผูกซ้ำ) `message:chunk` ต่อข้อความท้ายคำตอบที่กำลังพิมพ์ (`appendChunk`) `message:done` ปลด `busy` `approval:request` แสดงการ์ด `connect_error` (token ใช้ไม่ได้หรือ server ปิด) และ `disconnect` (หลุดระหว่างรอ) ปลด `busy` |
| `disconnect()` | เรียกตอน `ChatDock` unmount เช่นหลัง logout |
| `send(text)` | ตรวจด้วย schema เดียวกับฟอร์ม แล้ว emit `message` คืน `false` ถ้าส่งไม่ได้ ช่องพิมพ์จึงเก็บข้อความไว้ให้แก้ |
| `decide(approved)` | ซ่อนการ์ด แล้ว emit `approval:decide` คำตอบมาทาง `message:chunk` เหมือนเดิม |
| `newChat()` | ปุ่ม "เริ่มแชทใหม่": emit `chat:reset` แล้วล้างหน้าจอ |
| `reset()` | ล้างหน้าจออย่างเดียว ใช้ตอน logout (ประวัติใน API ยังอยู่) |

### `web/src/features/chat/components/`

- `chat-dock.tsx` ต่อ socket ที่นี่ที่เดียว เพราะ `ChatPanel` ถูก render สองที่ จอกว้างเป็นคอลัมน์ข้างรายการ จอแคบเป็น sheet ที่เปิดจากปุ่มลอย (title ของ sheet มีไว้ให้ screen reader เพราะ panel มี header ของตัวเอง) และฟัง `transactions:changed` แล้วเรียก `router.refresh()` รายการและยอดรวมจึงอัปเดตเอง
- `chat-panel.tsx` header ที่มีปุ่มเริ่มใหม่ บทสนทนา และช่องพิมพ์ `onClose` ส่งมาเฉพาะจาก sheet
- `chat-messages.tsx` แสดงข้อความแบบ `pre-wrap` คำยาวตัดขึ้นบรรทัดใหม่ และเลื่อนตามข้อความล่าสุดด้วย `block: 'nearest'` หน้าเว็บจึงไม่กระโดด
- `chat-input.tsx` Enter ส่ง Shift+Enter ขึ้นบรรทัดใหม่ ไม่ส่งตอนกำลังพิมพ์ผ่าน IME (ภาษาไทย) ไม่อย่างนั้นคำจะถูกตัด ตรวจความยาวทุกครั้งที่พิมพ์ และแสดงตัวนับเฉพาะเมื่อยาวเกิน
- `chat-approval.tsx` การ์ดขออนุญาต ข้อความแต่ละบรรทัด API เขียนมาให้แล้ว (`description` ใน `humanInTheLoopMiddleware` พาร์ท 7)
- `schemas/chat-message.schema.ts` ขีดจำกัดความยาวข้อความ ใช้ทั้งในฟอร์มและใน store
