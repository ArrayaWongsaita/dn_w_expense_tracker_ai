# พาร์ท 1: ต่อ model

[← พาร์ท 0](part-00.md) · [สารบัญ](README.md) · [พาร์ท 2 →](part-02.md)

## เป้าหมาย

ผู้ช่วยตอบด้วย model จริงแทนข้อความตั้งต้น

**ทบทวนก่อนทำ:** lesson 08, 11 ใน [dn_l_ai](https://github.com/ArrayaWongsaita/dn_l_ai)

## ไฟล์ที่แก้

- `api/src/chat/agent/model.ts`
- `api/src/chat/agent/chat-engine.ts`

ค้นคำว่า `พาร์ท 1 ข้อ` ในโฟลเดอร์ `api/src/chat/agent/` จะเจอจุดที่ต้องเขียนครบทุกข้อ

## ขั้นตอน

1. `model.ts`: เขียน `createModel(config)` ให้คืน `ChatOpenAI` ที่ใช้ค่าจาก `config.llm` และลบบรรทัด `export {};` ได้
2. `chat-engine.ts` ใน `reply`: เรียก model ด้วยข้อความของผู้ใช้ เก็บคำตอบลง `historyStore` และส่งให้ `onToken` แทนข้อความตั้งต้น

## ทดสอบ

พิมพ์ `1+1 เท่ากับเท่าไหร่` ต้องได้คำตอบจาก model (ยังไม่ทยอยขึ้น และยังจำข้อความก่อนหน้าไม่ได้)

## ถ้าไม่ได้ผล

| อาการ | ลองดู |
|---|---|
| ขึ้นว่าผู้ช่วยทำงานไม่สำเร็จ | ตรวจ `API_KEY`, `BASE_URL`, `LLM_MODEL` และดู log ของ API |
| ข้อความตอบซ้ำสองรอบ | บรรทัดข้อความตั้งต้นเดิมยังอยู่ ลบออก |

## เฉลย

ลองเองก่อนแล้วค่อยดู: [ส่วนต่างของพาร์ท 1](https://github.com/ArrayaWongsaita/dn_w_expense_tracker_ai/compare/part-00...part-01) หรือ

```bash
git diff part-00 part-01 -- api/src
```
