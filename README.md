# Expense Tracker API

API ของเว็บบันทึกรายรับรายจ่ายแบบง่าย ผู้ใช้สมัครสมาชิก เข้าสู่ระบบ แล้วจัดการรายการของตัวเอง

เขียนด้วย NestJS 12 (ESM) ตามแนวทางของ [dnc03_fakebuck_api](https://github.com/earth824/dnc03_fakebuck_api) ใช้ Prisma 7 กับ PostgreSQL และตรวจข้อมูลด้วย zod

## เทคโนโลยี

- NestJS 12 (ESM)
- Prisma 7 + `@prisma/adapter-pg`
- PostgreSQL 17
- zod 4, `@nestjs/jwt`, argon2
- pnpm

## สิ่งที่ต้องมี

- Node.js 20.19 ขึ้นไป
- pnpm
- Docker (สำหรับ PostgreSQL)

## เริ่มใช้งาน

```bash
pnpm install
cp .env.example .env
```

แก้ `.env` ให้ตรงกับเครื่อง:

- `DATABASE_URL` ชี้ไปที่ PostgreSQL พอร์ต `5440`
- `JWT_SECRET` ยาวอย่างน้อย 32 ตัวอักษร (`openssl rand -base64 32`)

เปิดฐานข้อมูลด้วย Docker:

```bash
docker compose up -d
```

สร้างตารางและเริ่มเซิร์ฟเวอร์:

```bash
pnpm prisma migrate deploy
pnpm start:dev
```

`pnpm install` จะรัน `prisma generate` ให้อัตโนมัติ (client ถูก generate ไว้ที่ `src/persistence/generated/prisma` และไม่ถูก commit)

API ฟังที่พอร์ต `8000` ตามค่า `PORT` ใน `.env`

## คำสั่ง

| คำสั่ง | ทำอะไร |
|---|---|
| `pnpm build` | compile ไปที่ `dist/` |
| `pnpm start` | เริ่มเซิร์ฟเวอร์ |
| `pnpm start:dev` | เริ่มเซิร์ฟเวอร์และ watch ไฟล์ |
| `pnpm start:prod` | รันไฟล์ที่ build แล้ว (`node dist/main`) |
| `pnpm lint` | ตรวจโค้ดด้วย oxlint |
| `pnpm format` | จัดรูปแบบโค้ดด้วย prettier |
| `pnpm prisma migrate dev` | สร้าง migration ใหม่และรันกับฐานข้อมูล |
| `pnpm prisma migrate deploy` | รัน migration ที่มีอยู่ |
| `pnpm prisma generate` | generate Prisma Client |
| `pnpm seed` | สร้างข้อมูลตัวอย่างของบัญชี demo |

## ข้อมูลตัวอย่าง

```bash
pnpm seed
```

คำสั่งนี้สร้างบัญชี `demo@example.com` รหัสผ่าน `12345678` พร้อมรายการรับ–จ่ายย้อนหลัง 3 เดือนจนถึงวันนี้ (ทั้งรายรับและรายจ่าย) รหัสผ่านถูก hash ด้วย argon2 เหมือนตอนสมัคร

รันซ้ำได้: ระบบจะลบแล้วสร้างใหม่เฉพาะรายการของบัญชี demo และตั้งรหัสผ่านกลับเป็นค่าเดิม ไม่แตะข้อมูลของผู้ใช้อื่น และจะไม่ยอมรันเมื่อ `NODE_ENV=production`

## Endpoints

ทุก endpoint ต้องส่ง `Authorization: Bearer <access-token>` ยกเว้น register และ login

| Method | Path | คำอธิบาย | เอกสาร |
|---|---|---|---|
| `POST` | `/auth/register` | สมัครสมาชิก | [docs/auth/register.md](docs/auth/register.md) |
| `POST` | `/auth/login` | เข้าสู่ระบบ | [docs/auth/login.md](docs/auth/login.md) |
| `GET` | `/auth/me` | ข้อมูลผู้ใช้ที่เข้าสู่ระบบ | [docs/auth/me.md](docs/auth/me.md) |
| `GET` | `/transactions` | รายการและยอดสรุปของผู้ใช้ | [docs/transactions/list.md](docs/transactions/list.md) |
| `POST` | `/transactions` | เพิ่มรายการ | [docs/transactions/create.md](docs/transactions/create.md) |
| `DELETE` | `/transactions/:id` | ลบรายการ | [docs/transactions/delete.md](docs/transactions/delete.md) |

สำเร็จตอบ `{ "data": ... }` ผิดพลาดตอบ `{ "error": { code, message, details? } }`

## โครงสร้าง

```
src/
  auth/          สมัคร เข้าสู่ระบบ และ guard ของ token
  user/          ผู้ใช้และ password hash
  transaction/   รายการรับ–จ่าย
  common/        error, filter และ validation pipe
  config/        อ่านและตรวจ environment variables
  persistence/   Prisma service และ Prisma Client ที่ generate
  token/         JWT
  hash/          argon2
prisma/          schema และ migrations
docs/            เอกสาร endpoint ละไฟล์
```

โปรเจกต์นี้ไม่มี unit test ตรวจด้วยการรัน API จริงแทน
