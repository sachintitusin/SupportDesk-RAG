# Agent Answer Assistance — Plan

> **Status:** Approved 2026-12-13  
> **Depends on:** Approved P3-01 decisions (2026-12-12); this feature’s `requirements.md`

## 1. Approach

Implement Phase 3 on `feature/answers` as a backend-only answers module plus processing changes:

1. Enable `pgvector` and store an embedding per document chunk.
2. Extend upload/replace processing: extract → chunk → embed → `READY` (or `FAILED`).
3. Add a Support-Agent-only ask endpoint: embed question → similarity search over `READY` chunks → generate grounded answer or insufficient-evidence response with citations/partial sources.
4. Keep document management administrator-only; do not give admins the ask API in this phase.
5. No automatic embedding backfill; human removes old documents and re-uploads.

## 2. Affected components

| Component | Change |
|---|---|
| `backend/prisma/schema.prisma` | Chunk embedding column; `pgvector` support as needed |
| `backend/prisma/migrations/` | Extension + schema migration (human applies) |
| Docker / Postgres | Ensure `vector` extension available in local DB image |
| `backend/src/documents/` | Call embedding step before setting `READY`; fail → `FAILED` |
| `backend/src/answers/` (new) | Routes, retrieval, grounding prompt, response shaping |
| `backend/src/openai/` or similar (new) | Thin client for embeddings + chat; injectable for tests |
| `backend/src/config.ts` | `OPENAI_API_KEY`, optional model / top‑k / similarity settings |
| `backend/src/app.ts` | Mount answer routes |
| `backend/package.json` | OpenAI SDK (or fetch wrapper) if needed; include new tests |
| `backend/tests/` | Answers API tests with mocked OpenAI; update document processing expectations for embeddings |
| `backend/README.md` | Document ask endpoint and env vars |
| `tech-stack.md` | Record approved LLM/embeddings/retrieval choice after merge or when specs approved |

## 3. Proposed design

### Processing

- After chunks are written, request embeddings for each chunk content (batch where practical).
- Persist embedding vectors on chunks.
- Set `READY` only when all chunks for that document have embeddings.
- OpenAI/embedding errors → `FAILED` with a failure reason suitable for admins.

### Ask API

- Suggested route: `POST /answers` (or `POST /ask`) with JSON `{ "question": "..." }`.
- Middleware: `requireAuth` + `requireRole(SUPPORT_AGENT)`.
- Flow:
  1. Validate non-empty question.
  2. Embed the question.
  3. Vector search top‑k chunks joined to documents where `status = READY`.
  4. Drop hits below similarity floor.
  5. If no usable evidence → insufficient-evidence payload (`answered: false` or equivalent), optional partial sources if any weak hits are intentionally included per BR-008; no fabricated answer text presented as a successful grounded answer.
  6. If usable evidence → chat completion with system/user prompts that restrict the model to the provided excerpts; require the model to refuse when excerpts do not support an answer.
  7. Return answer text + supporting sources (document id, filename, chunk id/index, excerpt). If the model indicates it cannot answer, map to insufficient-evidence behaviour (BR-008).

### Response shape (illustrative)

Successful:

```json
{
  "status": "answered",
  "answer": "...",
  "sources": [
    {
      "documentId": "...",
      "originalFilename": "...",
      "chunkId": "...",
      "chunkIndex": 0,
      "excerpt": "..."
    }
  ]
}
```

Insufficient evidence:

```json
{
  "status": "insufficient_evidence",
  "message": "Cannot answer from available company documents.",
  "sources": []
}
```

(`sources` may be non-empty partial hits when useful.)

### Testing

- Inject a fake OpenAI/embeddings/chat client in tests.
- Cover agent success path, citations present, insufficient evidence, admin 403, unauthenticated 401, empty question 400, and that non-`READY` documents are not retrieved.
- Update document tests so `READY` implies embeddings were produced (via the same fake client).

## 4. Implementation steps (after spec approval)

1. Write failing tests for ask/answer behaviour and updated processing/`READY` rules.
2. Add schema/migration for `pgvector` + chunk embeddings; ask human to apply.
3. Implement OpenAI client wrapper, embedding-in-processing, retrieval, and ask route.
4. Run answers tests and existing auth/documents suites.
5. Update README and, when appropriate, `tech-stack.md` LLM row.
6. Leave roadmap Phase 3 completion until human review and merge to `master`.

## 5. Dependencies and technical choices

| Item | Choice |
|---|---|
| Embeddings | OpenAI `text-embedding-3-small` |
| Chat | OpenAI `gpt-4o-mini` (env-overridable) |
| Vector store | PostgreSQL + `pgvector` |
| AuthZ | JWT + Support Agent role on ask; Administrator role remains document-only for this feature |
| Tests | `node:test` + tsx + Supertest; mocked OpenAI |

## 6. Risks / non-goals

- Do not persist Q&A history.
- Do not give administrators the ask API in this phase.
- Do not auto-backfill old documents.
- Do not apply migrations without explicit human approval.
- Grounding depends on prompt constraints + retrieval filter; tests must assert sources and insufficient-evidence behaviour, not perfect model obedience on live APIs.
