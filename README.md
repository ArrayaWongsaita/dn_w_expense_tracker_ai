# Expense Tracker

เว็บบันทึกรายรับรายจ่าย มีสองส่วนอยู่ใน repo เดียว

> **ผู้เรียน:** branch `main` คือโจทย์ฝึก LangChain รันให้ได้ก่อนตามหัวข้อด้านล่าง แล้วเริ่มที่ [docs/lab/](docs/lab/README.md) เฉลยอยู่ที่ branch `solutions`

- `api/` NestJS + Prisma + PostgreSQL (พอร์ต 8000)
- `web/` Next.js + shadcn/ui (พอร์ต 3000) เป็นตัวเดียวที่เรียก API

## รันครั้งแรก

ต้องมี Node.js, pnpm และ PostgreSQL

```bash
cd api
pnpm install
cp .env.example .env   # ข้ามถ้ามี .env แล้ว จากนั้นใส่ค่าตามตารางด้านล่าง
pnpm exec prisma migrate deploy
pnpm seed              # บัญชีตัวอย่างและข้อมูลย้อนหลัง 3 เดือน
pnpm start:dev
```

ค่าใน `api/.env`

| ตัวแปร | ใช้ทำอะไร |
|---|---|
| `DATABASE_URL`, `JWT_SECRET` | ฐานข้อมูลหลักและการเข้าสู่ระบบ |
| `API_KEY`, `BASE_URL`, `LLM_MODEL` | model ของผู้ช่วย (endpoint แบบ OpenAI) |
| `LANGGRAPH_DATABASE_URL` | ฐานข้อมูลเก็บประวัติแชท แยกจากฐานหลัก ต้องสร้างฐานข้อมูลเปล่าไว้ก่อน ตารางสร้างให้เองตอนเริ่ม |

เปิดอีก terminal

```bash
cd web
pnpm install
cp .env.example .env.local
pnpm dev
```

เปิด <http://localhost:3000> แล้วเข้าสู่ระบบด้วย

| อีเมล | รหัสผ่าน |
|---|---|
| `demo@example.com` | `12345678` |

`pnpm seed` รันซ้ำได้ จะสร้างข้อมูลของบัญชีตัวอย่างใหม่โดยนับจากวันที่รัน ไม่แตะบัญชีอื่น

ถ้าไม่มี PostgreSQL ในเครื่อง ใช้ `docker compose up -d` ใน `api/` ได้ (พอร์ต 5440) แล้วตั้ง `DATABASE_URL="postgresql://expense:expense@localhost:5440/expense_tracker?schema=public"` และสร้างฐานข้อมูลประวัติแชทด้วย `docker compose exec db createdb -U expense expense_langgraph` แล้วตั้ง `LANGGRAPH_DATABASE_URL="postgresql://expense:expense@localhost:5440/expense_langgraph"`

## ผู้ช่วย (แชท)

หน้าแรกมีแชทกับผู้ช่วย (จอแคบกดปุ่มลอยมุมขวาล่าง) คุยกับ API ผ่าน Socket.IO ตอนเริ่มต้นผู้ช่วยแค่พิมพ์ข้อความกลับมา (echo) ความสามารถจริงคือสิ่งที่คุณจะเขียนใน [แล็บ](docs/lab/README.md) ข้อความแชทและรายการที่ผู้ช่วยอ่านจะถูกส่งไปยังผู้ให้บริการ model ตาม `BASE_URL`

## เอกสาร

- รูปแบบ API: `api/docs/`
- แนวทางเขียนโค้ดฝั่งเว็บ: `web/docs/conventions.md`
- แล็บ LangChain: `docs/lab/`
