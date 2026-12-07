# Expense Tracker: เอกสารออกแบบ

วันที่ 2026-12-07

## เป้าหมาย

เว็บบันทึกรายรับรายจ่ายแบบง่าย ผู้ใช้สมัครสมาชิก เข้าสู่ระบบ แล้วจัดการรายการของตัวเอง เขียนตามแนวทางของ [dnc03_fakebuck_api](https://github.com/earth824/dnc03_fakebuck_api) และ [dnc03_fakebuck_web](https://github.com/earth824/dnc03_fakebuck_web) โดยใช้ OpenCode และ Vibe เป็นคนเขียนโค้ด

**ถือว่าสำเร็จเมื่อ** สมัคร → เข้าสู่ระบบ → เพิ่มรายรับและรายจ่าย → ยอดสรุปถูกต้อง → ลบรายการ → ออกจากระบบ ทำได้จริงในเบราว์เซอร์ และคนที่เคยอ่านโค้ด fakebuck อ่านโค้ดนี้แล้วคุ้นเคยทันที

**ไม่ทำ:** แก้ไขรายการ, กราฟ, ตัวกรองรายเดือน, แบ่งหน้า, ตารางหมวดหมู่, โปรไฟล์ผู้ใช้, อัปโหลดรูป, deploy

**ถือว่าล้มเหลว** ถ้าใช้งานได้แต่โครงสร้างหรือรูปแบบโค้ดต่างจากต้นแบบ หรือเพิ่มความซับซ้อนที่ไม่ได้ขอ

## ข้อจำกัด

- ต่อยอดจาก `api/` (NestJS 12, ESM) และ `web/` (Next.js 16.5, React 19.3) ที่มีอยู่ ใช้ pnpm แยกเป็นสอง git repo
- เครื่องไม่พบ `psql` จึงรัน PostgreSQL ด้วย Docker
- ข้อความบนหน้าจอและเอกสารเป็นภาษาไทย ชื่อในโค้ด comment และ commit message เป็นภาษาอังกฤษ

## แนวทางที่พิจารณา (วิธีแบ่งงาน)

| แนวทาง | ข้อดี | ข้อเสีย |
|---|---|---|
| **1. แบ่งตาม repo (เลือก)** | ทำพร้อมกันได้ ไม่แก้ไฟล์ชนกัน | ต้องกำหนดรูปแบบ API ให้ชัดก่อน |
| 2. แบ่งตามฟีเจอร์ | เห็นผลทีละส่วน | ช้ากว่า |
| 3. คนเขียน + คนรีวิว | ตรวจสองชั้น | ช้าและเปลือง |

OpenCode ทำ `api/` ส่วน Vibe ทำ `web/` Claude เป็นคนสั่งงาน ตรวจโค้ดเทียบกับต้นแบบ และทดสอบระบบรวม รูปแบบ API ในเอกสารนี้คือสัญญากลางของทั้งสองฝั่ง

## ฐานข้อมูล

Prisma 7 + PostgreSQL ตั้งชื่อคอลัมน์ snake_case ด้วย `@map` แบบต้นแบบ

**`users`**: `id` (uuid v7), `email` (unique), `password_hash`, `created_at`, `updated_at`

**`transactions`**

| คอลัมน์ | ชนิด | หมายเหตุ |
|---|---|---|
| `id` | uuid v7 | |
| `user_id` | uuid | FK → `users`, ลบตามผู้ใช้ |
| `type` | enum `INCOME` / `EXPENSE` | |
| `amount` | decimal(12,2) | มากกว่า 0 |
| `category` | varchar(50) | พิมพ์เอง |
| `note` | varchar(200), null ได้ | |
| `transaction_date` | date | ไม่มีเวลา |
| `created_at`, `updated_at` | timestamptz | |

Index: `(user_id, transaction_date)`

## API

สำเร็จตอบ `{ "data": ... }` ผิดพลาดตอบ `{ "error": { code, message, details? } }` เหมือนต้นแบบ ทุก route ต้องใช้ Bearer token ยกเว้น register และ login

| Method | Path | สำเร็จ | Error เฉพาะ |
|---|---|---|---|
| POST | `/auth/register` | 201 user | `EMAIL_ALREADY_EXISTS` 409 |
| POST | `/auth/login` | 200 `{ accessToken }` | `INVALID_CREDENTIALS` 401 |
| GET | `/auth/me` | 200 user | |
| GET | `/transactions` | 200 `{ items, summary }` | |
| POST | `/transactions` | 201 transaction | |
| DELETE | `/transactions/:id` | 204 | `TRANSACTION_NOT_FOUND` 404 |

- `user` = `{ id, email, createdAt, updatedAt }`
- `transaction` = `{ id, type, amount, category, note, transactionDate, createdAt }` โดย `amount` เป็น number, `transactionDate` เป็น `"YYYY-MM-DD"`, `note` เป็น string หรือ null
- `summary` = `{ totalIncome, totalExpense, balance }` เป็น number คำนวณที่ API ด้วย decimal ของฐานข้อมูล
- `items` เป็นรายการทั้งหมดของผู้ใช้ เรียงวันที่ใหม่ก่อน ถ้าวันเดียวกันเรียงตามเวลาที่สร้างใหม่ก่อน
- ลบหรือเข้าถึงรายการของคนอื่นตอบ `TRANSACTION_NOT_FOUND` เหมือนไม่มีอยู่
- `GET` ที่เป็นข้อมูลส่วนตัวใส่ `Cache-Control: no-store`

**Validation (zod)**
- `email`, `password`: กฎเดียวกับต้นแบบ (รหัสผ่าน 8–128 ตัว ใช้ `A-Z a-z 0-9 @ _ !`)
- `type`: `INCOME` หรือ `EXPENSE`
- `amount`: number มากกว่า 0 ไม่เกิน 9,999,999,999.99 ทศนิยมไม่เกิน 2 ตำแหน่ง
- `category`: ตัดช่องว่างหัวท้าย 1–50 ตัว
- `note`: ไม่บังคับ ตัดช่องว่างหัวท้าย ไม่เกิน 200 ตัว ค่าว่างเก็บเป็น null
- `transactionDate`: วันที่จริงในรูป `YYYY-MM-DD`
- `:id`: uuid

**โครงสร้าง `api/src`** ตามต้นแบบ: `auth/`, `user/`, `transaction/` (controller, service, repository, module, errors, types, `dto/`), `common/`, `config/`, `persistence/`, `token/`, `hash/` มีไฟล์ `.env.example` (`NODE_ENV`, `PORT=8000`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN_SECONDS`) และเอกสาร endpoint ละไฟล์ใน `api/docs/`

## Web

**โครงสร้างและ flow** ตาม `docs/conventions.md` ของต้นแบบ: `app/`, `features/auth`, `features/transaction`, `components/`, `lib/` และ BFF (Client → Server Action → `features/<f>/api` → `lib/api` axios → NestJS) token เก็บใน cookie `httpOnly`, `proxy.ts` กันหน้า, `cacheComponents` เปิด, shadcn/ui (base `radix`, style `nova`), react-hook-form + zod 4 คัดลอกเอกสาร conventions มาปรับเป็น `web/docs/conventions.md`

**หน้า**
- `/register`, `/login`: เหมือนต้นแบบ
- `/`: header (ชื่อแอป, อีเมลผู้ใช้, ออกจากระบบ) และเนื้อหา

```
┌ Expense Tracker ──────── a@mail.com ▾ ┐
│ [รายรับ 30,000.00] [รายจ่าย 12,500.00] [คงเหลือ 17,500.00] │
│ ชนิด (•)รายจ่าย ( )รายรับ   จำนวนเงิน[    ]   วันที่[    ]   │
│ หมวดหมู่[        ]  บันทึก[            ]   [เพิ่มรายการ]     │
│ 7 ธ.ค. 2569   อาหาร     ข้าวเที่ยง     -60.00      🗑      │
│ 1 ธ.ค. 2569   เงินเดือน              +30,000.00    🗑      │
└───────────────────────────────────────┘
```

**พฤติกรรม**
- ฟอร์มเริ่มต้นที่ "รายจ่าย" และวันที่วันนี้ตามเครื่องผู้ใช้ (ตั้งค่าในเบราว์เซอร์ เพราะ `cacheComponents` ไม่ให้อ่านเวลาตอน prerender)
- เพิ่มสำเร็จ: ล้างจำนวนเงิน หมวดหมู่ และบันทึก คงชนิดกับวันที่ไว้ แล้ว refresh ข้อมูล
- ลบ: ยืนยันด้วย `AlertDialog` ก่อน ผลผิดพลาดแจ้งด้วย toast
- ยังไม่มีรายการ: แสดง "ยังไม่มีรายการ"
- ระหว่างโหลดแสดง skeleton
- รายรับสีเขียว รายจ่ายสีแดง ผ่านตัวแปรสีใน `globals.css`
- บนมือถือ การ์ดสรุปและฟอร์มเรียงเป็นคอลัมน์เดียว

## Seed ข้อมูลตัวอย่าง (เพิ่มตามคำขอ)

- `pnpm seed` ใน `api/` สร้างบัญชี `demo@example.com` รหัสผ่าน `12345678` (hash ด้วย argon2 เหมือนการสมัคร)
- สร้างรายการย้อนหลัง 3 เดือน นับจากวันที่รันคำสั่ง (เวลาเครื่อง) ถึงวันนั้น มีทั้งรายรับและรายจ่าย
- รันซ้ำได้: ลบแล้วสร้างใหม่เฉพาะรายการของบัญชีตัวอย่าง และตั้งรหัสผ่านกลับเป็นค่าเดิม ไม่แตะข้อมูลบัญชีอื่น
- ไม่ยอมรันเมื่อ `NODE_ENV=production`

## การตรวจว่าเสร็จ

- `api`: `pnpm build`, `pnpm lint` ผ่าน, migration รันได้ และยิงทุก endpoint รวมกรณี error กับการเข้าถึงข้อมูลข้ามผู้ใช้
- `web`: `pnpm format:check`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` ผ่าน
- รวมระบบ: ทำ flow ใน "ถือว่าสำเร็จเมื่อ" ผ่านเบราว์เซอร์จริง

## สิ่งที่ Claude ตัดสินใจเอง (แก้ได้)

1. **ไม่เขียน unit test** ตามต้นแบบ และลบ hello-world กับ test ตัวอย่างที่ติดมากับ scaffold (รวม config และ package ของ vitest) ตรวจด้วยการรันจริงแทน
2. เพิ่ม `api/docker-compose.yml` สำหรับ PostgreSQL
3. ไม่มีชื่อผู้ใช้ แสดงอีเมลแทน
4. วันที่แสดงแบบไทย (พ.ศ.)
5. ธีมสีใช้ค่าเริ่มต้นของ shadcn ไม่ใช้สี Facebook
6. commit ในเครื่องทีละเรื่องแบบ Conventional Commits โดยไม่ push
7. OpenCode และ Vibe ใช้ model ที่ตั้งค่าไว้ในเครื่อง

## ที่ปล่อยให้คนเขียนโค้ดตัดสินใจ

ชื่อไฟล์และ component ย่อยภายในแนวทางข้างต้น, การจัดระยะและขนาดบนหน้าจอ, ข้อความ error ภาษาไทย
