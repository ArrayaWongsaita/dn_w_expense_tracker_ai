# Chat socket

แชทในหน้ารายการ ผ่าน Socket.IO ผูกกับ [`POST /chat/ticket`](ticket.md) สำหรับยืนยันตัว

> **สถานะ:** ใช้งานได้แล้ว

## การเชื่อมต่อ

| | |
|---|---|
| URL | ที่อยู่ของ API เช่น `http://localhost:8000` |
| Transport | `websocket` เท่านั้น (`transports: ['websocket']`) |
| Origin | ต้องเป็นค่า `WEB_ORIGIN` ของ API เท่านั้น (ตรวจตอน handshake) |
| Auth | `auth: { ticket }` จาก [`POST /chat/ticket`](ticket.md) |

```ts
const socket = io(SOCKET_URL, {
  auth: { ticket },
  transports: ['websocket'],
});
```

- ตั๋วมีอายุ 60 วินาที (ไม่เกินเวลาที่เหลือของ session) และใช้ได้กับการต่อครั้งเดียว เว็บต้องขอตั๋วใหม่ทุกครั้งที่ต่อใหม่
- API ตัด socket เมื่อ session หมดอายุ แม้แท็บจะยังเปิดอยู่
- handshake ที่ไม่ผ่านได้ `connect_error` ข้อความ `UNAUTHENTICATED` แล้วตัดการเชื่อมต่อ

ผู้ใช้ทุกแท็บของผู้ใช้คนเดียวกันอยู่ในห้อง `user:<id>` ด้วยกัน จึงเห็นแชทและคำขออนุญาตชุดเดียวกัน

## รูปแบบ ack

ทุก event ที่เว็บส่งมาจะได้ ack กลับมาเสมอ **ทันทีที่รับคำสั่ง** ไม่รอจนตอบเสร็จ:

```ts
{ ok: true }
{ ok: false, code: 'INVALID_INPUT' | 'CHAT_BUSY' | 'APPROVAL_PENDING' | 'NO_PENDING_APPROVAL' }
```

ผลของรอบนั้นตามมาทาง `chat:state`, `chat:token` และ `chat:error` แยกต่างหาก

| `code` | ความหมาย |
|---|---|
| `INVALID_INPUT` | payload ไม่ถูกต้อง หรือจำนวน `decisions` ไม่ตรงกับจำนวน `actions` |
| `CHAT_BUSY` | ผู้ใช้คนนี้กำลังมีรอบทำงานอยู่ (หรือกำลังเริ่ม) |
| `APPROVAL_PENDING` | มีคำขออนุญาตค้างอยู่ ต้องตัดสินใจก่อนพิมพ์ต่อ |
| `NO_PENDING_APPROVAL` | ไม่มีคำขอที่ตรงกับ `approvalId` แล้ว (เช่น อีกแท็บตัดสินใจไปแล้ว) |

## Event จากเว็บไป API

| Event | Payload | ทำอะไร |
|---|---|---|
| `chat:sync` | ไม่มี | ขอสถานะล่าสุด ส่ง `chat:state` กลับมาทุกแท็บ |
| `chat:send` | `{ text, today }` | ส่งข้อความหนึ่งรอบ |
| `chat:decide` | `{ approvalId, decisions, today }` | ตัดสินใจคำขอที่ค้าง |
| `chat:reset` | ไม่มี | ลบประวัติแชทของคนนี้ |

- `text` ตัดช่องว่างหัวท้ายก่อน แล้วต้องยาว 1–2000 ตัวอักษร
- `today` เป็นวันที่ของเบราว์เซอร์ `YYYY-MM-DD` ใช้เป็นวันที่ของรอบนั้น
- `decisions` เป็น `'approve'` หรือ `'reject'` เรียงตาม `actions` ของ `approval` ต้องมีจำนวนเท่ากัน
- `chat:send` ขณะมีคำขอค้างได้ `APPROVAL_PENDING` และ `chat:reset` ขณะมีรอบทำงานได้ `CHAT_BUSY`

## Event จาก API ไปเว็บ

ส่งถึงทุกแท็บของผู้ใช้คนนั้น

| Event | Payload | เมื่อไร |
|---|---|---|
| `chat:state` | [`ChatState`](#chatstate) | หลัง `chat:sync`, ตอนเริ่มรอบ (`busy: true`), และตอนจบรอบ (`busy: false`) |
| `chat:token` | `{ delta }` | ข้อความตอบกลับที่ทยอยมาทีละส่วน |
| `chat:error` | `{ code: 'AGENT_FAILED' }` | รอบนั้นล้ม เช่น โมเดลตอบ error |
| `transactions:changed` | ไม่มี | รอบที่จบแล้วทุกครั้ง ทั้งจาก `chat:send` และ `chat:decide` ไม่ว่ามีการเขียนข้อมูลหรือไม่ (ให้เว็บ `router.refresh()`) |

- `transactions:changed` มาจากทุกรอบ ไม่ใช่เฉพาะรอบที่เขียนข้อมูล: ระบบให้เว็บรีเฟรชรายการหลังจบรอบเสมอ เพื่อให้ข้อมูลตรงกับฐานข้อมูล

### ChatState

```json
{
  "messages": [
    { "id": "8f0c...", "role": "user", "text": "กาแฟ 65 บาท" },
    { "id": "d1a2...", "role": "assistant", "text": "จะเพิ่มรายการให้นะ" }
  ],
  "approval": null,
  "busy": false
}
```

| Field | Type | คำอธิบาย |
|---|---|---|
| `messages` | array | ข้อความที่ผู้ใช้และ assistant คุยกัน เรียงเก่าไปใหม่ |
| `messages[].id` | string | id ของข้อความ ใช้เป็น key ฝั่งเว็บ |
| `messages[].role` | string | `user` หรือ `assistant` |
| `messages[].text` | string | ข้อความธรรมดา ไม่มี markdown |
| `approval` | object \| null | คำขออนุญาตที่ค้างอยู่ หรือ `null` |
| `busy` | boolean | มีรอบกำลังทำงานอยู่หรือไม่ |

ขณะมีรอบทำงาน `chat:state` ยังส่ง `messages` ชุดล่าสุดและ `approval: null` ข้อความของผู้ใช้ที่เพิ่งส่งจะอยู่ใน `messages` ทันทีตั้งแต่เริ่มรอบ

### approval

```json
{
  "id": "0b7e...",
  "actions": [
    {
      "tool": "update_transaction",
      "args": { "id": "019ad8c2-...", "amount": 99 },
      "current": {
        "id": "019ad8c2-...",
        "type": "EXPENSE",
        "amount": 65,
        "category": "กาแฟ",
        "note": null,
        "transactionDate": "2026-12-07",
        "createdAt": "2026-12-07T05:30:00.000Z"
      }
    }
  ]
}
```

| Field | Type | คำอธิบาย |
|---|---|---|
| `approval.id` | string | id ของคำขอนี้ ใช้ส่งกลับใน `chat:decide` |
| `approval.actions` | array | หนึ่งรายการต่อหนึ่งการกระทำที่รออนุมัติ เรียงตามลำดับที่ระบบขอ |
| `actions[].tool` | string | `create_transaction`, `update_transaction` หรือ `delete_transaction` |
| `actions[].args` | object | อาร์กิวเมนต์ของการกระทำนี้ |
| `actions[].current` | object \| null | รายการเดิมก่อนแก้หรือลบ (`TransactionDto`) หรือ `null` ถ้าไม่พบหรือเป็นการเพิ่ม |

- `current: null` ของ `update_transaction`/`delete_transaction` หมายถึงไม่พบรายการนั้น (อาจถูกลบไปแล้วหรือเป็นของผู้ใช้อื่น) กดอนุญาตแล้วจะไม่มีการเปลี่ยนแปลงข้อมูล และระบบจะแจ้งว่าไม่พบรายการ
- คำขอค้างอยู่ฝั่งเซิร์ฟเวอร์ ไม่ได้อยู่ในหน่วยความจำของเบราว์เซอร์: รีสตาร์ท API หรือรีเฟรชเว็บแล้ว `chat:sync` ยังเห็นคำขอเดิม
- ระหว่างมีคำขอค้าง เว็บปิดช่องพิมพ์ไว้

### ความหมายของ `busy`

- `busy: true` ตั้งแต่รับ `chat:send`/`chat:decide` จนรอบจบ
- ระหว่างนั้น `chat:send` และ `chat:reset` ของผู้ใช้คนนี้ได้ `CHAT_BUSY` และการตัดสินใจที่มาถึงพร้อมกันจากอีกแท็บได้ `NO_PENDING_APPROVAL` (ถ้าเป็นคำขอเดียวกัน) หรือ `CHAT_BUSY`
- socket หลุดระหว่างตอบไม่หยุดรอบนั้น ต่อกลับมาแล้ว `chat:sync` เห็นผลของรอบนั้น

## ตัวอย่าง

```ts
socket.on('connect', () => socket.emit('chat:sync'));

socket.on('chat:state', (state) => {
  // แทนที่ทั้งก้อน ไม่ต้องปะติดปะต่อเอง
});

socket.on('chat:token', ({ delta }) => {
  // ต่อท้ายข้อความที่กำลังพิมพ์
});

socket.emit('chat:send', { text: 'กาแฟ 65 บาท', today: '2026-12-07' }, (ack) => {
  if (!ack.ok) {
    // แปลง code เป็นข้อความภาษาไทย
  }
});
```

เมื่อมี `approval`:

```ts
socket.emit(
  'chat:decide',
  { approvalId: approval.id, decisions: ['approve'], today: '2026-12-07' },
  (ack) => {},
);
```

## ข้อควรระวัง

- `userId` มาจากตั๋วใน handshake เท่านั้น ไม่มี event ใดรับ `userId` จาก client
- API ไม่บันทึกข้อความแชทหรือค่า ticket ลง log
- ข้อความและรายการที่ใช้ตอบจะถูกส่งไปยังผู้ให้บริการโมเดลตาม `BASE_URL`
- ตั๋วใช้แทน access token ไม่ได้ และ access token ใช้แทนตั๋วก็ไม่ได้ (คนละ signing key)
