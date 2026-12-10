# Frontend conventions

แนวทางการเขียนโค้ดของ `web/` (Next.js) ที่ใช้อยู่ในโปรเจกต์นี้ โค้ดใหม่ควรเขียนให้ตรงกับเอกสารนี้ ถ้าจะเปลี่ยนแนวทาง ให้แก้เอกสารนี้ไปพร้อมกัน

## Stack

|                 |                                                                        |
| --------------- | ---------------------------------------------------------------------- |
| Framework       | Next.js 16.5 (App Router, `cacheComponents` เปิดอยู่), React 19.3         |
| ภาษา            | TypeScript                                                             |
| Styling         | Tailwind CSS v4, shadcn/ui (base `radix`, style `nova`, icon `lucide`) |
| Form            | react-hook-form + zod 4 (`@hookform/resolvers`)                        |
| HTTP client     | axios (ใช้ฝั่ง server เท่านั้น)                                              |
| State / socket  | zustand (ฝั่ง browser)                                                   |
| Package manager | pnpm                                                                   |

Next.js เวอร์ชันนี้มี breaking changes จากที่คุ้นเคย ก่อนใช้ API ไหนให้อ่านคู่มือใน `node_modules/next/dist/docs/` ก่อน

## คำสั่งที่ต้องผ่านก่อน commit

```bash
pnpm format        # prettier: singleQuote, trailingComma "all"
pnpm lint
pnpm exec tsc --noEmit
pnpm build         # จับ error ตอน prerender (เช่นอ่าน URL หรือ cookie นอก Suspense) ที่ tsc กับ lint จับไม่ได้
```

## โครงสร้างโฟลเดอร์

```
src/
├── app/                      # route เท่านั้น: page, layout, metadata
│   ├── (auth)/               # หน้า login/register ไม่มี header
│   │   ├── layout.tsx
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── (main)/               # หน้าของคนที่ login แล้ว ใช้ header ร่วมกัน
│   │   ├── layout.tsx
│   │   └── page.tsx          # หน้า home
│   ├── api/                  # Route Handler ทุกตัวอยู่ใต้ /api
│   │   └── session/expired/route.ts
│   ├── layout.tsx
│   └── globals.css           # theme (ค่าเริ่มต้นของ shadcn) และ CSS variables
├── components/
│   ├── ui/                   # component จาก shadcn CLI
│   ├── header/               # header ด้านบน
│   ├── form-error.tsx        # Alert แสดง error ของทั้งฟอร์ม
│   └── logo.tsx              # component ที่ใช้ร่วมกันหลาย feature
├── features/
│   └── <feature>/
│       ├── actions/          # Server Actions      <name>.action.ts
│       ├── api/              # เรียก NestJS API     <feature>.api.ts
│       ├── components/       # UI ของ feature       <name>.tsx
│       ├── schemas/          # zod schema          <name>.schema.ts
│       ├── store/            # zustand store       <name>.store.ts
│       ├── types.ts          # type ของ feature
│       └── current-user.ts   # (auth) getCurrentUser สำหรับ Server Component
├── shared/
│   └── socket/               # socket.io ที่ใช้ร่วมกันหลาย feature (client)
│       ├── socket.store.ts   # useSocketStore: connect(namespace) / disconnect
│       └── socket-token.action.ts  # getSocketTokenAction ให้ token ตอน handshake
├── lib/
│   ├── api.ts                # axios instance แนบ token ให้เอง, ApiError, toFieldErrors (server)
│   ├── session.ts            # cookie เก็บ access token: set/get/clear (server)
│   ├── session-cookie.ts     # ชื่อ cookie ให้ proxy import ได้
│   ├── session-redirect.ts   # redirectIfUnauthenticated (server)
│   ├── form.ts               # setServerErrors, CONNECTION_ERROR (client)
│   └── utils.ts              # cn
└── proxy.ts                  # กันหน้า: ต้อง login ก่อน
```

- `app/` มีแค่การประกอบหน้า ส่วน logic และ form อยู่ใน `features/<feature>/`
- component ที่ใช้แค่ feature เดียวอยู่ใน feature นั้น ถ้าใช้หลาย feature ค่อยย้ายไป `components/`

## การตั้งชื่อ

| สิ่งที่ตั้งชื่อ         | รูปแบบ                                                         | ตัวอย่าง                                                                         |
| --------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| ไฟล์             | kebab-case + suffix ตามชนิด                                    | `register-form.tsx`, `register.action.ts`, `register.schema.ts`, `auth.api.ts` |
| Component       | PascalCase, named export                                      | `export function RegisterForm()`                                               |
| Page / Layout   | default export (Next.js บังคับ) ชื่อลงท้าย `Page` / `Layout`       | `export default function RegisterPage()`                                       |
| Server Action   | `<verb>Action`                                                | `registerAction`                                                               |
| ผลลัพธ์ของ action | `<Name>ActionResult`                                          | `RegisterActionResult`                                                         |
| ฟังก์ชันเรียก API   | กริยา + คำนาม                                                  | `registerUser`                                                                 |
| zod schema      | `<name>Schema`                                                | `registerSchema`                                                               |
| type จาก schema | `<Name>FormInput` (ก่อน parse), `<Name>FormValues` (หลัง parse) | `RegisterFormInput`, `RegisterFormValues`                                      |
| ค่าคงที่ของโมดูล    | UPPER_SNAKE_CASE                                              | `FORM_ERROR`                                                                   |

## Import

- ข้ามโฟลเดอร์ระดับบนใช้ alias `@/` เช่น `@/components/ui/button`, `@/lib/api`
- ภายใน feature เดียวกันใช้ relative path เช่น `../schemas/register.schema`
- import ที่เป็น type อย่างเดียวให้ใส่ `type` เช่น `import { api, type ApiSuccess } from '@/lib/api'`
- โค้ดของเรา import `cn` จาก `@/lib/utils` ส่วนไฟล์ใน `components/ui/` ที่ shadcn สร้าง import จาก `'cn'` ตรง ๆ ปล่อยไว้แบบนั้นได้

## การเรียก API (BFF)

Browser ไม่เรียก NestJS API ตรง ทุก request ผ่าน Next.js server ก่อน

```
Client Component  →  Server Action  →  features/<f>/api  →  lib/api (axios)  →  NestJS API
```

- `API_URL` เป็นค่าฝั่ง server เท่านั้น ห้ามใส่ prefix `NEXT_PUBLIC_` ค่าตัวอย่างอยู่ใน `.env.example`
- `lib/api.ts` และไฟล์ใน `features/<f>/api/` ต้องขึ้นต้นด้วย `import 'server-only'` ถ้า Client Component import เข้าไป build จะพังทันที แทนที่จะส่ง `API_URL` ไปถึง browser
- ไม่มี service layer ใน web เพราะ business logic อยู่ใน NestJS ชั้น api ทำแค่ยิง request แล้วแกะผลลัพธ์
- ฟังก์ชันในชั้น api ต้องแกะซอง `{ data }` ของ API ก่อนคืนค่า
- ไม่ต้องส่ง token เอง request interceptor ใน `lib/api.ts` อ่าน cookie ด้วย `getAccessToken()` แล้วแนบ `Authorization: Bearer …` ให้ทุก request ถ้ายังไม่ login ก็ส่งไปโดยไม่มี header
  - เพราะต้องอ่าน cookie ของ request จึงเรียก api ได้เฉพาะระหว่างจัดการ request (Server Component, Server Action, Route Handler) ห้ามเรียกใน `'use cache'`
- ค่าจาก URL ที่ใส่ใน path ของ API ต้องผ่าน `encodeURIComponent` เช่น `/transactions/${encodeURIComponent(id)}` ไม่อย่างนั้นค่าอย่าง `../auth/me` จะพาไปเรียก endpoint อื่น
- ส่ง body โดยเลือก field เอง ห้ามส่ง object จากฟอร์มไปทั้งก้อน เช่น อย่าให้ `confirmPassword` หลุดไป
- web ประกาศ type ของตัวเองใน `features/<f>/types.ts` ห้าม import type จาก repo `api` วันที่ส่งมาทาง JSON ใช้ type `string`

### ข้อยกเว้น: socket

socket.io ต่อตรงจาก browser ไป NestJS (`NEXT_PUBLIC_SOCKET_URL`) เพราะ Next.js ส่งต่อ WebSocket ให้ไม่ได้

- สร้าง socket ผ่าน `useSocketStore.getState().connect(namespace)` ใน `shared/socket/socket.store.ts` เท่านั้น ห้ามเรียก `io()` เอง
- token ส่งใน `auth` ของ handshake โดย `auth` เป็นฟังก์ชันที่เรียก `getSocketTokenAction()` ทุกครั้งที่ (re)connect ห้ามเก็บ token ไว้ใน state หรือที่อื่น (ดูหัวข้อ Session)
- API ตรวจ token ตอนเชื่อมต่อครั้งเดียว ถ้าไม่ผ่าน client ได้ `connect_error` และ socket.io ไม่ต่อใหม่เอง
- connect, ผูก listener (`socket.on`) และ emit อยู่ใน store ของ feature ห้ามทำใน component

## Error

### ชั้น API

- error ทุกตัวที่ออกจาก `api` เป็น `ApiError` (`status`, `code`, `message`, `details`) เสมอ เพราะ response interceptor ใน `lib/api.ts` แปลงให้
- `AxiosError` ห้ามหลุดออกนอก `lib/api.ts` เพราะ `config.data` ของมันมี request body เช่นรหัสผ่าน
- code ที่ web สร้างเอง:

| `code`                | `status` | เกิดเมื่อ                                  |
| --------------------- | -------- | --------------------------------------- |
| `NETWORK_ERROR`       | `0`      | API ไม่ตอบ (ปิดอยู่, timeout)               |
| `UNEXPECTED_RESPONSE` | ตามที่ได้รับ | มีคำตอบแต่ไม่ใช่รูปแบบ `{ error: { code } }` |
| `UNKNOWN_ERROR`       | `0`      | error ที่ไม่ได้มาจาก axios                  |

### Server Component

- โหลดข้อมูลใน component ของ feature (เช่น `TransactionView`) ไม่ใช่ใน `page.tsx` แล้วจัดการ error ใน `catch` ตามลำดับ
  1. `redirectIfUnauthenticated(error)`
  2. code ที่แปลว่าไม่มีของ เรียก `notFound()` ถ้าหน้านั้นมี `not-found.tsx`
  3. ที่เหลือ `throw error`
- Client Component ใน layout ที่อ่าน URL (`usePathname`, `useParams`, `useSearchParams`) ต้องอยู่ใน `<Suspense>` เพราะในหน้าที่มี param รู้ตอน request Next หา URL ตอน prerender ไม่ได้ fallback ให้หน้าตาเหมือนเดิมแต่ไม่ขึ้นกับ URL
- `params` ของ dynamic route เป็นข้อมูลตอน request ต้องอ่านใน `<Suspense>` ส่ง `params.then(...)` เป็น children ของ Suspense ใน `page.tsx` แล้วให้ fallback เป็น skeleton ที่ layout เหมือนของจริง (`Skeleton` ของ shadcn)

### Server Action

- **ห้าม throw** ให้คืนผลลัพธ์แบบนี้แทน

```ts
type XxxActionResult =
  | { ok: true }
  | {
      ok: false;
      fieldErrors: Partial<Record<Field, string>>;
      formError?: string;
    };
```

- action ที่ไม่มี field ให้ผู้ใช้กรอก (เช่น ปุ่มลบ) คืน `{ ok: true } | { ok: false; formError: string }` ไม่มี `fieldErrors` input ที่ไม่ผ่าน schema ก็คืนเป็น `formError`
- action หลายตัวที่แปลง error ชุดเดียวกัน ให้รวม type ผลลัพธ์และฟังก์ชันแปลง error ไว้ในไฟล์เดียวใน `actions/` ที่ขึ้นต้นด้วย `import 'server-only'` ห้ามใส่ `'use server'` เพราะทุก export ของไฟล์ `'use server'` กลายเป็น action ที่ใครก็เรียกได้ (ดู `features/transaction/actions/transaction-action-result.ts`)
- แปลง `error.code` เป็นข้อความภาษาไทยที่ field ที่เกี่ยวข้อง เช่น `EMAIL_ALREADY_EXISTS` → `email` ส่วน `VALIDATION_ERROR` ใช้ `toFieldErrors(error, ['email', 'password'])` จาก `lib/api.ts` ที่แปลงตาม `details[].field`
- error ที่บอกใบ้ว่าอีเมลไหนมีบัญชี เช่น `INVALID_CREDENTIALS` ให้คืนเป็น `formError` ไม่ผูกกับ field
- error ที่ไม่ใช่ของ field ใดให้คืนเป็น `formError` ข้อความกลาง ๆ
- log แค่ `status` กับ `code` ห้าม log ทั้ง error object หรือ input
- ห้ามใช้ `redirect()` ใน action ที่เรียกจากฟอร์ม เพราะ redirect ทำให้ฝั่ง client ได้ promise ที่ reject แล้ว `try/catch` ฝั่ง client จะจับไปเป็น error เชื่อมต่อ ให้คืน `{ ok: true }` แล้วให้ client เปลี่ยนหน้าเอง

### Client

- เรียก action ใน `try/catch` ถ้าเข้า catch แปลว่าเชื่อมต่อ Next.js server ไม่ได้ ให้แสดงเป็น form error
- ถ้าได้ `{ ok: true }` แล้วต้องเปลี่ยนหน้า ให้เรียก `startTransition(() => router.push(…))` (`useRouter` จาก `next/navigation`) `isPending` จะค้างอยู่จนหน้าใหม่ขึ้น
- ผลลัพธ์ที่ไม่สำเร็จส่งให้ `setServerErrors(form.setError, result)` จาก `lib/form.ts` ซึ่งใส่ error ทีละ field และเก็บ `formError` เป็น root error (`root.server`) RHF จะล้าง root error ให้เองตอน submit ครั้งถัดไป
- แสดง form error ด้วย `<FormError message={form.formState.errors.root?.server?.message} />` เป็นอันแรกใน `FieldGroup`
- action ที่ไม่ได้เรียกจากฟอร์ม (เช่น `DeleteTransactionButton`) ใช้ `useTransition` เหมือนกัน แต่แสดง error ทั้งหมด รวมถึง `CONNECTION_ERROR` ด้วย `toast.error` และตรวจ input ด้วย schema ก่อนเรียก action
  - ถ้าสำเร็จแล้วต้องให้หน้าแสดงข้อมูลใหม่ ให้เรียก `startTransition(() => router.refresh())` ซึ่งโหลด Server Component ใหม่ทั้งหน้ารวม header ด้วย `isPending` จะค้างจนข้อมูลใหม่ขึ้น
  - component ที่แสดงตามสถานะจาก server (เช่นรายการที่ลบไปแล้วจากอีกแท็บ) ให้ refresh หลังได้ผลจาก action ทั้งสำเร็จและล้มเหลว เพราะ 404 แปลว่าข้อมูลเปลี่ยนไปแล้ว หน้าจะได้แสดงของจริง ส่วน `catch` (เชื่อมต่อไม่ได้) ไม่ต้อง refresh

## Session

- หลัง login action เก็บ access token ของ API ใน cookie `access_token` ผ่าน `setAccessToken()` ใน `lib/session.ts` ห้ามเก็บ token ไว้ที่อื่น เช่น `localStorage` หรือ state ฝั่ง client
- cookie เป็น `httpOnly`, `sameSite: 'lax'`, `path: '/'` และเปิด `secure` เฉพาะ production
- อายุ cookie คำนวณจาก claim `exp` ของ token เพราะ API บอกว่าห้าม hard-code อายุ token
  - ตั้งด้วย `maxAge` ห้ามใช้ `expires` เพราะ `expires` อิงนาฬิกาเครื่องผู้ใช้ซึ่งอาจคลาด
  - ให้หมดก่อน token 30 วินาที (`EXPIRY_BUFFER_SECONDS`) และห้ามให้อยู่นานกว่า token
- web ไม่ได้ตรวจลายเซ็นของ token แค่อ่าน `exp` เพื่อตั้งอายุ cookie คนที่ตรวจจริงคือ API
- อ่าน token ด้วย `getAccessToken()` ใน `lib/session.ts` ซึ่งคืน `undefined` ถ้ายังไม่ login โค้ดใน feature ไม่ต้องเรียกเอง เพราะ `lib/api.ts` แนบให้แล้ว
- `src/proxy.ts` กันหน้า: ทุกหน้าต้อง login ยกเว้นที่อยู่ใน `PUBLIC_ROUTES` (`/login`, `/register`) ถ้ายังไม่ login จะถูกส่งไป `/login` ถ้า login แล้วเข้าหน้าสาธารณะจะถูกส่งไป `/`
  - หน้าใหม่ที่ต้อง login ไม่ต้องทำอะไรเพิ่ม หน้าใหม่ที่ไม่ต้อง login ต้องเพิ่มเข้า `PUBLIC_ROUTES`
  - proxy เช็กแค่ว่ามี cookie ห้ามตรวจ token หรือเรียก API ใน proxy เพราะทำงานทุก request รวมถึงตอน prefetch การตรวจจริงอยู่ที่ API
  - proxy ปล่อย Server Action (มี header `next-action`) ผ่านเสมอ action ที่ต้อง login ต้องจัดการเองเมื่อ API ตอบ 401
  - action ที่ได้ `UNAUTHENTICATED` ให้เรียก `clearAccessToken()` แล้วคืน `formError` ห้าม redirect การลบ cookie ใน action ทำให้ Next render หน้าปัจจุบันใหม่ใน response เดียวกัน ซึ่งไม่เจอ session แล้วส่งไป `/login` ตาม flow ของ Server Component
  - ชื่อ cookie อยู่ใน `lib/session-cookie.ts` ให้ proxy import ได้โดยไม่ดึง `next/headers` และ `server-only` จาก `lib/session.ts` มาด้วย
- เมื่อ API ตอบ `UNAUTHENTICATED` ระหว่าง render ให้ไป `/api/session/expired` ซึ่งลบ cookie แล้วส่งไป `/login` ห้าม `redirect('/login')` ตรง ๆ เพราะ Server Component ลบ cookie ไม่ได้ cookie ที่ยังอยู่จะทำให้ proxy ส่งกลับไป `/` วนไม่จบ
  - ใช้ `redirectIfUnauthenticated(error)` จาก `lib/session-redirect.ts` ใน `catch` แล้ว `throw error` ต่อ ฟังก์ชันจะ redirect เฉพาะ `UNAUTHENTICATED` ที่เหลือปล่อยผ่าน
  - เช็กที่ `code` ไม่ใช่ status `401` เพราะ `INVALID_CREDENTIALS` ก็เป็น 401 แต่แปลว่ารหัสผ่านผิด
  - ใช้กับ Server Component เท่านั้น Server Action ที่เรียกจากฟอร์มห้าม redirect (ดูหัวข้อ Error)
- Server Component ที่ต้องใช้ผู้ใช้ที่ login อยู่ให้เรียก `getCurrentUser()` จาก `features/auth/current-user.ts` ห้ามเรียก `getMe()` ตรง ๆ
  - ห่อด้วย React `cache()` ทุกจุดที่เรียกใน request เดียวกันจึงยิง `/auth/me` แค่ครั้งเดียว request ใหม่ก็ยิงใหม่
  - จัดการ `UNAUTHENTICATED` ให้แล้วด้วย `redirectIfUnauthenticated()` error อื่น throw ต่อ
  - ผลลัพธ์มี `email` ส่งให้ Client Component เฉพาะ field ที่ใช้แสดง เช่น `CurrentAccountMenu` ใน header เลือก field ก่อนส่งให้ `AccountMenu`
  - component ที่เรียกต้องอยู่ใน `<Suspense>` เพราะ `cacheComponents` ห้ามอ่าน cookie นอก Suspense ส่วนอื่นของหน้าจะได้อยู่ใน static shell และแสดงทันที fallback ควรมีขนาดเท่าของจริงเพื่อไม่ให้หน้ากระตุก เช่น `AccountMenuFallback`
  - ถ้า redirect เกิดใน Suspense หลังส่ง shell ไปแล้ว Next จะส่งคำสั่ง redirect มาทาง stream แทน status 307 ผู้ใช้จึงอาจเห็น shell แวบหนึ่งก่อนเปลี่ยนหน้า
- logout คือ `logoutAction()` ที่เรียก `clearAccessToken()` ลบ cookie อย่างเดียว เพราะ API ไม่มีที่ให้ยกเลิก token ตัว token จึงยังใช้ได้จนหมดอายุ จากนั้น client ไป `/login` ด้วย `startTransition(() => router.push('/login'))`
  - ก่อนเรียก `logoutAction()` ต้องเรียก `useChatStore.getState().reset()` ด้วย ไม่งั้นบัญชีถัดไปในแท็บเดิมจะเห็นแชทของคนก่อน

## แชท

- `features/chat/` มี `chat-dock` (คอลัมน์จอกว้าง / sheet จอแคบ), `chat-panel`, `chat-messages`, `chat-approval`, `chat-input` และ `store/chat.store.ts` ที่เก็บข้อความกับสถานะ `busy` / `error` ใน zustand
- คุยกับ API ผ่าน socket namespace `chat` (ดู "ข้อยกเว้น: socket")
  - `ChatDock` เรียก `connect()` ของ store ตอน mount และ `disconnect()` ตอน unmount ต่อที่นี่ที่เดียวเพราะ `ChatPanel` ถูก render สองที่
  - `send()` emit event `message` เป็น `{ text }` แล้วตั้ง `busy`
  - API ตอบแบบ stream: `message:chunk` `{ text }` ทีละส่วน ต่อท้ายข้อความ `assistant` ล่าสุด (token แรกสร้างข้อความใหม่) แล้วจบด้วย `message:done` ซึ่งปลด `busy` API ส่ง `message:done` เสมอแม้ agent จะพัง
  - คำตอบมาจาก LangChain agent ใน API ที่จำประวัติแยกตามผู้ใช้
  - ก่อนเพิ่ม แก้ หรือลบรายการ agent จะหยุดขออนุญาต: API ส่ง `approval:request` เป็น `string[]` (ข้อความภาษาไทยที่ API เขียนมาแล้ว) store เก็บไว้ใน `approval` แล้ว `chat-approval` แสดงการ์ด ผู้ใช้กดปุ่มแล้ว `decide(approved)` emit `approval:decide` `{ approved: boolean }` คำตอบหลังจากนั้นมาทาง `message:chunk` / `message:done` เหมือนเดิม
  - ระหว่างที่มี `approval` ส่งข้อความใหม่ไม่ได้ ถ้ารีเฟรชหน้าแล้วส่งข้อความ API จะส่ง `approval:request` ที่ค้างอยู่กลับมาแทน
  - เมื่อ agent เพิ่ม แก้ หรือลบรายการ API ส่ง `transactions:changed` มา `chat-dock` จึงเรียก `router.refresh()` ให้รายการและยอดรวมอัปเดตเอง
  - ปุ่ม "เริ่มแชทใหม่" เรียก `newChat()` ซึ่ง emit `chat:reset` ให้ API ลบประวัติที่ agent จำไว้ แล้วล้างหน้าจอ ส่วน `reset()` ล้างหน้าจออย่างเดียว ใช้ตอน logout
- component แค่อ่านค่าจาก store ห้ามใส่ logic การสื่อสารใน component
- ห้าม log ข้อความแชท

## Server Actions

- ไฟล์ขึ้นต้นด้วย `'use server'`
- รับ `input: unknown` เพราะ Server Action เป็น endpoint สาธารณะที่ใครก็เรียกได้โดยไม่ผ่านฟอร์ม
- validate ซ้ำด้วย schema เดียวกับฟอร์ม (`safeParse` + `z.flattenError`) แล้วคืน `fieldErrors`

## Form

- ใช้ react-hook-form + `zodResolver(schema)` ระบุ generic ครบ `useForm<FormInput, unknown, FormValues>`
- `mode: 'onTouched'` และกำหนด `defaultValues` ของช่องข้อความเป็น `''` ช่องอื่นใช้ค่าเริ่มต้นตามชนิดของมัน เช่นตัวเลือกชนิดรายการเริ่มที่ `'EXPENSE'`
- `<form noValidate>` ปิด validation ของ browser ให้ zod จัดการ
- แต่ละ field ใช้ `Controller` + `Field` ของ shadcn
- ชุดตัวเลือกที่มี 2–3 ตัวใช้ `RadioGroup` ใน `FieldSet` + `FieldLegend` แล้วห่อแต่ละตัวด้วย `Field orientation="horizontal"`

```tsx
<Controller
  name="email"
  control={form.control}
  render={({ field, fieldState }) => (
    <Field data-invalid={fieldState.invalid}>
      <FieldLabel htmlFor={field.name}>อีเมล</FieldLabel>
      <Input
        {...field}
        id={field.name}
        type="email"
        autoComplete="email"
        aria-invalid={fieldState.invalid}
      />
      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
    </Field>
  )}
/>
```

- ใส่ `autoComplete` ให้ตรงชนิดของช่อง เช่น `email`, `new-password`, `current-password`
- error ของ field ที่มาจาก server ใช้ `form.setError(name, { type: 'server', message })`
- pending state ใช้ `useTransition` ห่อการเรียก action ไว้ใน `startTransition(async () => …)` แล้วให้ปุ่มเป็น `disabled={isPending}` พร้อม `<Spinner data-icon="inline-start" />`
- ช่องตัวเลขใช้ `Input` ชนิด `type="text" inputMode="decimal"` ให้ zod อ่าน string แล้วแปลงเป็น number เอง อย่าใช้ `type="number"` เพราะ browser กลืนค่าที่พิมพ์ไม่ครบและปัดทศนิยมให้
- ช่องวันที่ใช้ `type="date"` และตั้งค่าเริ่มต้นใน `useEffect` ไม่ใช่ตอน render เพราะ `cacheComponents` ห้ามอ่านเวลาปัจจุบันตอน prerender
- schema ฝั่ง web เขียนกฎให้ตรงกับ API และใส่ comment บอกว่า API เป็นตัวจริง (source of truth) ข้อความ error ใน schema เป็นภาษาไทย

## UI (shadcn/ui)

- เพิ่ม component ด้วย `pnpm dlx shadcn@latest add <name>` แล้วรัน prettier กับไฟล์ที่ได้ ห้ามเขียน component ที่ shadcn มีให้อยู่แล้วขึ้นเอง
- ใช้สีแบบ semantic (`text-muted-foreground`, `bg-primary`, `text-destructive`) ห้ามใช้สีดิบอย่าง `bg-blue-500` สีของ theme แก้ที่ `globals.css` ที่เดียว
  - รายรับใช้ `text-success` และรายจ่ายใช้ `text-destructive` จากตัวแปรสีใน `globals.css` ห้ามใส่สีเขียว/แดงตรง ๆ
- `className` ใช้จัด layout เท่านั้น ห้ามใช้ override สีหรือ typography ของ component ถ้าต้องการหน้าตาแบบใหม่ให้เพิ่ม variant ใน component เลย
- ระยะห่างใช้ `flex` / `grid` + `gap-*` ห้ามใช้ `space-x-*` / `space-y-*` ส่วนขนาดที่กว้างเท่าสูงใช้ `size-*`
- class ที่มีเงื่อนไขใช้ `cn()`
- icon ใน Button ใส่ `data-icon="inline-start"` หรือ `"inline-end"` และไม่ต้องใส่ class ขนาด
- ข้อความแจ้งเตือนใช้ `Alert` ห้ามสร้าง `div` จัดสไตล์เอง
- error ของ action ที่ไม่ได้มาจากฟอร์ม และไม่มีที่ให้วาง `Alert` (เช่น ปุ่มลบในแถวรายการ) ใช้ toast: `toast.error(message)` จาก `sonner` ส่วน `<Toaster />` (`components/ui/sonner.tsx`) วางไว้ใน root layout ที่เดียวแล้ว ห้ามวางซ้ำ ฟอร์มยังใช้ `FieldError` กับ `FormError` เหมือนเดิม
- การยืนยันก่อนทำสิ่งที่ย้อนกลับไม่ได้ใช้ `AlertDialog` ถ้าเปิดจาก `DropdownMenuItem` ให้เก็บ `open` เป็น state ของ component แล้ววาง `AlertDialog` ไว้นอก `DropdownMenu` (`onSelect={() => setOpen(true)}`) ถ้าวางไว้ใน `DropdownMenuContent` dialog จะหายไปพร้อมเมนู
- Button ไม่มี prop `isLoading` ให้ประกอบเองจาก `Spinner` + `disabled`
- ยังไม่มีรายการให้แสดงข้อความด้วย `<p className="text-muted-foreground">` ไม่ต้องสร้าง component ใหม่

## ภาษาและ comment

- ข้อความที่ผู้ใช้เห็นเป็นภาษาไทย
- comment ในโค้ดเป็นภาษาไทย
- ชื่อในโค้ดและ commit message เป็นภาษาอังกฤษ
- comment อธิบายว่า _ทำไม_ ถึงเขียนแบบนี้ ไม่ใช่เล่าว่าโค้ดทำอะไร

## Git

- commit message แบบ Conventional Commits เช่น `feat: …`, `chore: …`, `fix: …`
- หนึ่ง commit ต่อหนึ่งเรื่อง ถ้างานหลายเรื่องให้แยก commit
