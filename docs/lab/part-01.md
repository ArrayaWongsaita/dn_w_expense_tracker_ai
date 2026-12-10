# พาร์ท 1: ให้ model ตอบแบบ stream

[← พาร์ท 0](part-00.md) · [สารบัญ](README.md) · [พาร์ท 2 →](part-02.md)

## เป้าหมาย

ผู้ช่วยตอบด้วย model จริงแทน echo และคำตอบยังทยอยขึ้นทีละส่วนเหมือนเดิม

**ทบทวนก่อนทำ:** lesson 08, 11, 15 ใน [dn_l_ai](https://github.com/ArrayaWongsaita/dn_l_ai)

## ไฟล์ที่แก้

- `api/src/chat/agent/chat-agent.service.ts`

ค้นคำว่า `พาร์ท 1 ข้อ` ในไฟล์นี้ จะเจอจุดที่ต้องเขียนครบทุกข้อ

## ขั้นตอน

1. สร้าง model ตอนสร้าง service
   - เพิ่ม field `private readonly model: ChatOpenAI;` (`ChatOpenAI` import จาก `@langchain/openai`)
   - เพิ่ม `constructor(config: AppConfigService)` (`AppConfigService` อยู่ที่ `../../config/app-config.service.js`) NestJS จะส่ง config มาให้เอง
   - ใน constructor สร้าง `ChatOpenAI` จาก `config.llm` ซึ่งมี `model`, `apiKey`, `baseUrl` (`baseUrl` ใส่ใน `configuration: { baseURL }`)
2. ใน `reply`: ลบลูป echo (และ import `sleep` ที่ไม่ใช้แล้ว) แล้วเรียก `this.model.stream(text)` วนอ่านแต่ละ chunk แล้ว `yield chunk.text` เฉพาะ chunk ที่มีข้อความ

ตอนนี้ยังไม่ได้ใช้ `userId` ไม่เป็นไร จะได้ใช้ในพาร์ท 3

## ทดสอบ

- พิมพ์ `1+1 เท่ากับเท่าไหร่` ต้องได้คำตอบจาก model
- พิมพ์ `เล่านิทานสั้น ๆ หนึ่งเรื่อง` ต้องเห็นข้อความยาวขึ้นเรื่อย ๆ ไม่ใช่ขึ้นทีเดียวทั้งก้อน
- ถามต่อว่า `เมื่อกี้ฉันถามอะไร` model จะจำไม่ได้ เพราะเราส่งไปแค่ข้อความล่าสุด (แก้ในพาร์ท 3)

## ถ้าไม่ได้ผล

| อาการ | ลองดู |
|---|---|
| ขึ้นว่า "ขออภัย ตอนนี้ตอบไม่ได้" | ดู log ของ API แล้วตรวจ `API_KEY`, `BASE_URL`, `LLM_MODEL` ใน `api/.env` |
| log บอก `401` | `API_KEY` ผิดหรือหมดอายุ |
| ขึ้นทีเดียวทั้งก้อน | ต้อง `yield` ในลูป `for await` ไม่ใช่รวมข้อความแล้ว `yield` ครั้งเดียวหลังลูป |
| ยังเห็น `คุณพิมพ์ว่า:` | ลูป echo เดิมยังอยู่ ลบออก |

## เฉลย

ลองเองก่อนแล้วค่อยดู: [ส่วนต่างของพาร์ท 1](https://github.com/ArrayaWongsaita/dn_w_expense_tracker_ai/compare/part-00...part-01) หรือ

```bash
git diff part-00 part-01 -- api/src
```
