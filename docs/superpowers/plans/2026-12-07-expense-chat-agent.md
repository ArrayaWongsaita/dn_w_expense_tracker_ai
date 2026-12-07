# Expense Chat Agent Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to track this plan. OpenCode (`opencode-delegate`) writes Tasks 1–2, Vibe (`vibe-delegate`) writes Tasks 3–4; Claude reviews each and does Tasks 0 and 5. Steps use checkbox (`- [ ]`) syntax.

**Goal:** A chat on the home page where an agent reads the user's transactions and, with their approval, creates, updates and deletes them.

**Architecture:** The agent (`createAgent` + HITL middleware + Postgres checkpointer) lives in `api/src/chat/`. The browser connects to it with Socket.IO using a 60-second ticket that Next.js fetches for it; a Zustand store owns the socket and the chat state.

**Tech Stack:** langchain 1.6, @langchain/langgraph 1.7, @langchain/openai, @langchain/langgraph-checkpoint-postgres 1.2, @nestjs/websockets + @nestjs/platform-socket.io 12, socket.io 4.8 / socket.io-client, zustand 5.

**Spec:** `docs/superpowers/specs/2026-12-07-expense-chat-agent-design.md` (holds the tool table, socket events and error codes; not repeated here).

## Global Constraints

- Branch `solutions`; `main` never changes. Conventional Commits.
- Agent code uses only course lessons 00–37 (`<course>`): no `StateGraph`, `interrupt()`, `dynamicSystemPrompt`.
- API style as the existing `api/src` modules; relative imports end in `.js`. Web follows `web/docs/conventions.md`.
- `userId` reaches a tool only through `runtime.context`.
- User-facing text in Thai; no unit tests; no new REST route except `POST /chat/ticket`.

## Review Focus

1. Two writes in one turn: two cards, decisions applied in order; approve one and reject one changes only one. (Tasks 2, 4)
2. Approving twice (double click, or a second tab) writes once; the loser gets `NO_PENDING_APPROVAL`. (Task 2)
3. Another user's id in update/delete: card shows "ไม่พบรายการ", approving changes nothing. (Task 2)
4. Model endpoint failing: an error shows, the input comes back, the next message works. (Tasks 2, 3)
5. Logout, then another user in the same tab, sees none of the earlier chat. (Task 3)

---

### Task 0: Prepare (Claude)

- [ ] Create `solutions` from `main`; commit the spec and plan (`docs: design and plan the chat agent`).
- [ ] Two clones of the repo on `solutions` under `<scratch>/work2/{api,web}`, `pnpm install` in the part each worker owns.
- [ ] Temporary Postgres on port 5440 with a second database for checkpoints; `.env` files in the clones pointing at it and at the stub model (`BASE_URL=http://localhost:8099/v1`).
- [ ] Write `<scratch>/llm-stub.mjs`: an OpenAI-compatible `/v1/chat/completions` (streaming and not) that, from the last user message, calls `create_transaction` ("add 65"), two of them ("two"), `update_transaction` ("update <id> 99"), `delete_transaction` ("delete <id>"), `list_transactions` ("list"), answers 500 ("fail"), waits 3 s ("slow"), and after a tool result replies with text containing that result.

---

### Task 1: API data access, config and ticket (OpenCode)

**Files** (`api/`): modify `src/transaction/{transaction.service,transaction.repository,transaction.module,transaction.types}.ts`, `src/config/{env.schema,app-config.service}.ts`, `.env.example`, `src/app.module.ts`; create `src/chat/{chat.module,chat.controller,chat-ticket.service}.ts`, `docs/chat/ticket.md`.

**Interfaces — Produces:**
- `TransactionService.search(userId, { from?, to?, type?, category?, limit })`, `.summarize(userId, { from?, to? }) → { totalIncome, totalExpense, balance, byCategory: { type, category, total }[] }` (numbers, computed with Decimal), `.findById(userId, id) → Transaction | null`, `.update(userId, id, changes) → Transaction` (partial; `note: null` clears; missing or someone else's → `TransactionNotFoundError`). `from`/`to` are inclusive `YYYY-MM-DD`. Service exported by the module.
- `AppConfigService.llm → { apiKey, baseUrl, model }`, `.web → { origin }`; env `API_KEY`, `BASE_URL` (url), `LLM_MODEL`, `LANGGRAPH_DATABASE_URL` (postgres url), `WEB_ORIGIN` (url), all required; `AppConfigService.langgraph → { url }`.
- `ChatTicketService.issue(userId: string, sessionExpiresAt: number): Promise<string>`, `.verify(ticket: string): Promise<{ userId: string; sessionExpiresAt: number } | null>`. HS256, 60 s, signing key = HMAC-SHA256(`JWT_SECRET`, `"chat-socket"`).
- `POST /chat/ticket` → 200 `{ data: { ticket } }`, `Cache-Control: no-store`; `sessionExpiresAt` is the `exp` of the caller's access token.

- [ ] Implement.
- [ ] Verify with curl: ticket as Bearer on `GET /transactions` → 401; no token on `/chat/ticket` → 401. `pnpm build && pnpm lint`.
- [ ] Commit: `feat(transaction): add search, summary and update`, `feat(chat): add the socket ticket`.

### Task 2: API agent and gateway (OpenCode)

**Files** (`api/src/chat/`): create `chat.checkpointer.ts`, `chat.tools.ts`, `chat-agent.ts`, `chat.service.ts`, `chat.gateway.ts`, `chat-io.adapter.ts`, `chat.types.ts`, `dto/{chat-send,chat-decide}.dto.ts`; modify `chat.module.ts`, `src/main.ts`, `src/auth/access-token.guard.ts` if needed; create `docs/chat/socket.md`.

**Interfaces:**
- Consumes: Task 1.
- Produces: the socket events of the spec, with
  `ChatState = { messages: { id: string; role: 'user' | 'assistant'; text: string }[]; approval: ChatApproval | null; busy: boolean }`,
  `ChatApproval = { id: string; actions: { tool: 'create_transaction' | 'update_transaction' | 'delete_transaction'; args: Record<string, unknown>; current: TransactionDto | null }[] }`.
  Tool args: create `{ type, amount, category, note?, transactionDate }`; update `{ id }` plus any of those; delete `{ id }`.

Decisions the signatures don't carry:
- `PostgresSaver.fromConnString(LANGGRAPH_DATABASE_URL)` (its own database, default schema), `setup()` on module init, `end()` on destroy. Reset = `deleteThread(userId)`.
- Tool zod schemas must convert to JSON Schema (no transforms); each write tool then parses with the REST rules (`createTransactionSchema` or its partial) before calling the service. Tools catch domain and validation errors and return them as text. Array results are `JSON.stringify`-ed.
- Run with `streamMode: ['messages', 'updates']`; tokens only from node `model_request`; the pending approval and history are read back with `agent.graph.getState` (`approval.id` = interrupt id). History = human messages and AI messages with non-empty text.
- Reject decision carries the message "ผู้ใช้ไม่อนุญาต อย่าเรียกซ้ำจนกว่าผู้ใช้จะขอใหม่".
- One run per user: take the lock synchronously before the first `await` in send, decide and reset.
- Emit to room `user:<id>`; `chat:state` with `busy: true` when a run starts (the user's message included) and again when it ends. `transactions:changed` in `finally` of a decide that approved anything.
- Handshake middleware verifies the ticket, checks the user still exists, sets `socket.data.userId`, joins the room, and disconnects at `sessionExpiresAt`. Reject with error message `UNAUTHENTICATED`.
- `ChatIoAdapter` takes the origin from config and refuses handshakes with another `Origin`. Global HTTP guard/pipe/filter must not break ws handlers; payloads are validated with zod in the gateway.
- Never log message text or ticket values.
- System prompt (Thai): bookkeeping assistant, short plain text without markdown, today's date, look up ids with `list_transactions` before update/delete, never claim a write happened unless the tool result says so.

- [ ] Implement.
- [ ] Verify `pnpm build && pnpm lint`; run against the stub model.
- [ ] Claude runs `<scratch>/smoke-chat.mjs` (socket.io-client): bad/expired/missing ticket and wrong origin refused; add → approval with args, row count unchanged → approve → +1 and `transactions:changed`; reject → unchanged; "two" with `['approve','reject']` → +1; second decide → `NO_PENDING_APPROVAL`; send while pending → `APPROVAL_PENDING`; send during "slow" → `CHAT_BUSY`; B's delete of A's id → `current: null`, A's row stays; "fail" → `chat:error`, then a normal turn works; reconnect and API restart → same history and pending approval; reset → empty.
- [ ] Commit: `feat(chat): add the agent with approval before writes`.

---

### Task 3: Web socket and store (Vibe)

**Files** (`web/src/features/chat/`): create `types.ts` (the shapes of Task 2), `api/chat.api.ts`, `actions/get-chat-ticket.action.ts`, `store/chat.store.ts`, `components/chat-connection.tsx`; modify `src/components/header/account-menu.tsx`, `.env.example`, `docs/conventions.md`; add `zustand`, `socket.io-client`.

**Interfaces — Produces:**
- `getChatTicketAction(): Promise<{ ok: true; ticket: string } | { ok: false; formError: string }>`; `UNAUTHENTICATED` → `clearAccessToken()`.
- `useChatStore`: `status: 'idle' | 'connecting' | 'connected' | 'error'`, `messages`, `approval`, `busy`, `streaming: string`, `error: string | null`, `dataVersion: number`; `connect()`, `disconnect()`, `send(text): Promise<boolean>`, `decide(decisions: ('approve' | 'reject')[]): Promise<void>`, `reset(): Promise<void>`.
- `<ChatConnection />`: connects on mount, disconnects on unmount, `router.refresh()` in a transition when `dataVersion` changes.

Pinned: socket URL `NEXT_PUBLIC_SOCKET_URL`; `auth` is a callback that fetches a new ticket; on `connect` emit `chat:sync`; after `io server disconnect` call `connect()` once; `chat:state` replaces messages/approval/busy and clears `streaming`; `today` is the browser's local date; `disconnect()` removes listeners and restores the initial state; logout calls it. Ack codes become Thai messages in `error`; `chat:error` too.

- [ ] Implement. Verify `pnpm format && pnpm lint && pnpm exec tsc --noEmit && pnpm build`.
- [ ] Commit: `feat(chat): add the chat socket and store`.

### Task 4: Web chat UI (Vibe)

**Files:** create `web/src/features/chat/components/{chat-dock,chat-panel,chat-messages,chat-input,approval-card}.tsx`; modify `web/src/app/(main)/page.tsx`; add shadcn `sheet` (and `textarea` for the input).

**Interfaces:** Consumes Task 3; reuses `formatAmount`, `formatDate` from `features/transaction/format`.

Pinned:
- `lg` and up: two columns `minmax(0,1fr) 24rem`, panel sticky below the header with its own scroll. Below `lg`: a floating button (with `aria-label`) opens the panel in a `Sheet`; the button marks a pending approval. `<ChatConnection />` stays mounted whether or not the sheet is open.
- Enter sends, Shift+Enter breaks a line, and Enter during IME composition does nothing. Input is disabled while an approval is pending, send while busy or disconnected. Keep the text if `send` returns false.
- Messages are plain text, `whitespace-pre-wrap`, long words wrap; the list follows the newest message.
- Approval card: Thai labels, never JSON or ids. Create: new values. Update: each changed field "เดิม → ใหม่". Delete: the row that will go. `current: null` → "ไม่พบรายการ". One action: buttons ไม่อนุญาต / อนุญาต send at once; several: choose each, then ยืนยัน. Buttons disabled after the first send until the state changes.
- "เริ่มแชทใหม่" confirms with `AlertDialog`.

- [ ] Implement. Verify `pnpm format && pnpm lint && pnpm exec tsc --noEmit && pnpm build`.
- [ ] Commit: `feat(chat): add the chat panel and approval cards`.

---

### Task 5: Integrate, verify, push (Claude)

- [ ] Review both diffs against the spec; send defects back to the same worker session.
- [ ] Bring both workers' commits onto `solutions` (separate folders, so cherry-pick applies cleanly); `pnpm install`; rerun every verify command and `smoke-chat.mjs`; create the `LANGGRAPH_DATABASE_URL` database if it does not exist, append `WEB_ORIGIN` to `api/.env`, and check `prisma migrate status` is clean.
- [ ] Browser run against the stub: the spec's success flow, Review Focus 1–5, refresh while pending, two tabs, 375px, no console errors.
- [ ] One run with the real model from `api/.env` (needs the user's `API_KEY`, `BASE_URL`, `LLM_MODEL`), on the demo account, rejecting or undoing what it writes.
- [ ] Update the root `README.md` (new env values, how to use the chat); scan for secrets; push `solutions`; clean up containers, servers and worker sessions.
