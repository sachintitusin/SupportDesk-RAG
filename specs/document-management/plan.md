# Document Management and Processing — Plan

> **Status:** Approved 2026-12-11  
> **Depends on:** Approved `requirements.md` for this feature (2026-12-10)

## 1. Approach

Implement Phase 2 on `feature/documents` as a backend-only document module:

1. Add Prisma models for documents and chunks.
2. Accept multipart uploads on administrator-only routes.
3. Validate type and size, persist metadata, extract text, write chunks, set status.
4. Support admin list, get, replace, and remove.
5. Deny Support Agents and unauthenticated callers.

## 2. Affected components

| Component | Change |
|---|---|
| `backend/prisma/schema.prisma` | `Document`, `DocumentChunk`, `DocumentStatus` |
| `backend/prisma/migrations/` | New migration files (human applies) |
| `backend/src/app.ts` | Mount document routes |
| `backend/src/documents/` | Routes, service, extraction, chunking |
| `backend/package.json` | Multipart helper and PDF text extractor if needed; include new tests in `npm test` |
| `backend/tests/` | Document API tests; keep auth/agent tests green |
| `backend/README.md` | Document endpoints after implementation |

## 3. Proposed design

- Reuse `requireAuth` and `requireRole(ADMINISTRATOR)` on all `/documents` routes.
- Suggested routes:
  - `POST /documents` — upload (`multipart/form-data`, field `file`)
  - `GET /documents` — list
  - `GET /documents/:id` — metadata and status
  - `PUT /documents/:id` — replace file
  - `DELETE /documents/:id` — hard delete
- Status enum: `PROCESSING`, `READY`, `FAILED`.
- On create/replace: save as `PROCESSING`, extract, chunk, then `READY` or `FAILED`.
- Replace deletes existing chunks for that document before writing new ones.
- Remove deletes chunks then the document (or cascade).
- Eligibility helper: a document is retrieval-eligible only when `status === READY`. No search API in this phase.
- Extraction:
  - `.txt` / `.md`: UTF-8 text
  - `.pdf`: text extraction library
- Chunking: split extracted text into ordered segments (fixed size is sufficient).
- Store original filename, MIME/content type, byte size, `uploadedById`, optional failure reason for admins.
- Do not return chunk text in Phase 2 list/detail responses.

## 4. Implementation steps (after spec approval)

1. Write failing tests for upload, validation, processing outcomes, list/get, replace, remove, and authorization.
2. Add schema and migration files; ask the human to apply the migration.
3. Implement extraction, chunking, persistence, and routes.
4. Run document tests and the existing auth/agent suite.
5. Update backend README endpoints.
6. Leave roadmap completion until human review and merge.

## 5. Dependencies and technical choices

| Item | Choice |
|---|---|
| Stack | Existing TypeScript, Express, Prisma, PostgreSQL |
| Tests | `node:test` + tsx + Supertest |
| Upload | Multipart middleware (for example `multer`) |
| PDF text | A small PDF text library (chosen at implementation if specs approved) |
| AuthZ | Existing JWT middleware + administrator role guard |

## 6. Risks / non-goals

- Do not implement embeddings or Q&A.
- Do not add agent document listing.
- Do not apply migrations without explicit human approval.
- Avoid a background job system; in-process processing is enough for this scope.
