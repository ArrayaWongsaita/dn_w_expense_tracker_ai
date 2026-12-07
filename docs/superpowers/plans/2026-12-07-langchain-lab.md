# LangChain Lab Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. OpenCode writes `api/` (Tasks 1–3, 5), Vibe writes the web part of Task 5; Claude writes the learner docs, verifies and publishes. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Turn the finished chat agent into a 13-part LangChain lab: `main` is the exercise, `solutions` has one tagged commit per part.

**Architecture:** The system code (socket, lock, events) calls the learner's code only through `ChatEngine` in `api/src/chat/agent/`. History is built forward: starter on top of `main`, then parts 1–12, each filling in its guide comments.

**Tech Stack:** as the chat agent plan; no new packages.

**Spec:** `docs/superpowers/specs/2026-12-07-langchain-lab-design.md` (part list, branch table and checks live there).

## Global Constraints

- LangChain techniques only from lessons 00–37.
- Guide comments in Thai, course format: `// ---------- พาร์ท N ข้อ M: หัวข้อ ----------`, the expected result, `// แนวทาง: ...`, `// 👉 เขียนโค้ดตรงนี้`. They name APIs, never show the answer.
- Every tag and branch passes `pnpm build && pnpm lint` (api) and format, lint, type check, build (web).
- Learner-edited files are only under `api/src/chat/agent/`.
- Nothing under `docs/superpowers/` on `main` or the new `solutions`.

## Review Focus

1. A learner who stops between parts (card pending, buttons not written yet) can recover with "เริ่มแชทใหม่". (parts 9–10 docs and check)
2. No tool takes a user id from the model, from part 6 on. (parts 6–11)
3. Part 8 writes without approval on purpose; from part 9 no write happens without it. (parts 9–11)
4. A starter file with no learner code still builds and the chat still answers. (Task 2)
5. A guide comment must not contain the answer of its own or a later part. (Task 2, Claude review)

## The seam (Task 1 produces, everything else consumes)

```ts
// agent/chat-engine.contract.ts — provided
export interface PendingApproval { id: string; actions: { tool: string; args: Record<string, unknown> }[] }
export type ApprovalDecision = 'approve' | 'reject';
export interface ChatEngineContract {
  reply(userId: string, text: string, today: string, onToken: (delta: string) => void): Promise<void>;
  history(userId: string): Promise<ChatMessage[]>;
  pendingApproval(userId: string): Promise<PendingApproval | null>;
  resume(userId: string, decisions: ApprovalDecision[], today: string, onToken: (delta: string) => void): Promise<void>;
  reset(userId: string): Promise<void>;
}
```

Provided beside it: `chat-history.ts` (`InMemoryHistory.add/list/clear`, `toChatMessages(messages: BaseMessage[]): ChatMessage[]`).
Learner files: `chat-engine.ts`, `model.ts`, `prompt.ts`, `memory.ts`, `middleware.ts`, `tools/{index,context,safe-tool,list-transactions.tool,summarize-transactions.tool,create-transaction.tool,update-transaction.tool,delete-transaction.tool}.ts`.

---

### Task 1: Restructure the finished solution around the seam (OpenCode)

**Files:** `api/src/chat/**`.

- [ ] Move the agent code into `agent/` behind the contract; `chat.service.ts` keeps lock, acks, events, adds `current` to each action, and emits `transactions:changed` after every run.
- [ ] Claude: existing socket suite and browser suite pass with the stub model.

### Task 2: Starter (OpenCode)

**Files:** branch `lab` from `main`, with Task 1's `api/`, `web/` and root files; `api/src/chat/agent/**` reduced to guides.

- [ ] Starter `ChatEngine`: `reply` keeps both messages in `InMemoryHistory` and answers `ยังไม่ได้ต่อ AI — คุณพิมพ์ว่า <text>`; `history`/`reset` use it; `pendingApproval` returns `null`; `resume` throws. `createChatTools` and `createMiddleware` return `[]`.
- [ ] `api/docs/chat/` keeps the socket and ticket contract only, no agent internals.
- [ ] Verify: build, lint; chat answers the starter text. One commit `feat: add the chat system and the lab starter`.

### Task 3: Parts 1–12 (OpenCode)

- [ ] One commit per part, `lab(part-NN): <what>`, replacing that part's `👉` blocks with code and keeping the headers. After part 12 `api/src/chat/agent/` behaves like Task 1's result.
- [ ] Verify each commit: build, lint, no `👉` of that part left.

### Task 4: Learner docs and checks (Claude)

- [ ] `docs/lab/README.md` and `part-00.md` … `part-12.md`, root `README.md`, committed on top of the starter; rebase the part commits onto it; tag `part-00` … `part-12`.
- [ ] Run each tag's test steps with the real model on temporary databases; run both suites at `part-12`; follow the lab README from a fresh clone of `main`.

### Task 5: Advanced branches (OpenCode; Vibe for the edit card)

- [ ] `advanced/part-05-summarize`: `summarizationMiddleware`.
- [ ] `advanced/part-07-compare`: `compare_months` tool (`{ monthA, monthB }` as `YYYY-MM`; totals per category and the difference).
- [ ] `advanced/part-10-edit`: first commit = web card edit, gateway/DTO/contract accepting `{ type: 'edit', args }` per action (provided); second commit = engine side with `allowedDecisions` including `edit`. Edited values pass the same validation; the user id still comes from context.
- [ ] `advanced/part-12-retry-log`: `toolRetryMiddleware` and a custom middleware logging tool names (no arguments).
- [ ] Verify each with the real model.

### Task 6: Publish (Claude)

- [ ] Secret scan; push `solutions-v1` (current solutions) first; push `main`; force push `solutions`; push tags and `advanced/*`; confirm on the remote; clean up temporary resources.
