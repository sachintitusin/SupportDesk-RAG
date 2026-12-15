# Admin custom prompt configuration — Plan

> **Status:** Approved 2026-12-15  
> **Branch:** `feature/admin-config` (backend only)  
> **Frontend:** Deferred to `feature/admin-config-fe`  
> **Depends on:** This feature’s `requirements.md`

## 1. Approach

1. Own a **fixed core** answer system prompt in code (format, IR-only scope, safety, grounding baseline).
2. Persist only a company **custom prompt** string (may be empty).
3. On ask: `system = core + delimiter + custom prompt` (omit custom section if empty).
4. Admin-only API: get/save/reset **custom prompt only** (never return core to clients).
5. Settings UI deferred to `feature/admin-config-fe`.

## 2. Affected components (this branch)

| Component | Change |
|---|---|
| `backend/prisma/schema.prisma` | Settings model holding **customPrompt** |
| `backend/prisma/migrations/` | Create + rename migrations (human applies) |
| `backend/src/llm/` | `CORE_ANSWER_SYSTEM_PROMPT`; compose core + custom prompt |
| `backend/src/settings/` | Get / save / reset custom prompt |
| `backend/src/answers/answerService.ts` | Load custom prompt; pass composed system prompt into completion |
| `backend/src/llm/openaiLlmClient.ts` / types | Accept composed system prompt on complete |
| `backend/src/app.ts` | Mount settings routes |
| `backend/tests/` | Settings authz; save/reset; ask receives composed prompt |
| `backend/README.md` | Document settings endpoints |

### Deferred (`feature/admin-config-fe`)

| Component | Change |
|---|---|
| `frontend/src/` | Settings page, nav, API client, admin route |
| Frontend README / UX sitemap | Document `/settings` |

## 3. Proposed design

### Persistence

- `AppSettings.customPrompt String @default("")`.
- **Save:** trim; allow empty; reject over max length (**5 000**).
- **Reset:** set custom prompt to `""` immediately.

### API

| Method | Path | Role | Behaviour |
|---|---|---|---|
| `GET` | `/settings/custom-prompt` | Administrator | `{ "customPrompt": "..." }` only |
| `PUT` | same | Administrator | Body `{ "customPrompt": "..." }` — 400 if over max; empty allowed |
| `POST` | `/settings/custom-prompt/reset` | Administrator | Clear; return `{ "customPrompt": "" }` |

### Ask path

1. Load custom prompt (default `""`).
2. Compose system message from core + optional custom prompt.
3. Existing `response_format` + `parseCompletion` unchanged.

## 4. Implementation steps (this branch)

1. Backend tests + settings API + compose on ask.
2. Human applies migrations when asked.
3. Frontend only after human creates `feature/admin-config-fe`.

## 5. Technical choices

| Item | Choice |
|---|---|
| Storage | PostgreSQL via Prisma — `customPrompt` |
| AuthZ | JWT + `ADMINISTRATOR` |
| Composition | Core first, then custom prompt |
| Max length | **5 000** characters |
| Migrations | Author in repo; apply only with human approval |

## 6. Risks / non-goals

- Prompt guardrails are not perfect model obedience.
- Do not apply migrations without explicit human approval.
- Do not implement Settings UI on this branch.
