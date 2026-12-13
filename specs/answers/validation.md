# Agent Answer Assistance — Validation

> **Status:** Approved 2026-12-13

## 1. Acceptance criteria

| ID | Criterion | Maps to |
|---|---|---|
| AC-001 | A Support Agent can submit a question against `READY` documents and receive a structured answer response. | P3-02, SCN-002 |
| AC-002 | A successful answer includes non-empty `sources` with document and chunk identity plus excerpt. | P3-04, SCN-006, BR-009 |
| AC-003 | When evidence is insufficient, response status indicates cannot-answer, does not present a fabricated grounded answer, and may include partial sources. | P3-05, SCN-005, BR-008 |
| AC-004 | Chunks from `PROCESSING` or `FAILED` documents are never returned as sources. | P3-02, SCN-007, BR-010 |
| AC-005 | Document upload/replace reaches `READY` only after embeddings succeed (with OpenAI stubbed in tests). | P3-01 processing decision |
| AC-006 | Embedding failure during processing yields `FAILED`, not `READY`. | FR-006 |
| AC-007 | Administrator calling the ask route receives 403. | P3-01 access decision |
| AC-008 | Unauthenticated ask requests receive 401. | FR-003 |
| AC-009 | Empty/whitespace question receives 400. | FR-010 |
| AC-010 | Existing auth and document tests still pass after processing changes. | Regression |

## 2. Test scenarios

| ID | Scenario | Expected result |
|---|---|---|
| TS-001 | Agent asks a question with mocked retrieval hits and mocked chat answer | 200; `status: answered`; answer text present; `sources.length >= 1` |
| TS-002 | Agent asks when no `READY` chunks / all below similarity floor | 200; `insufficient_evidence` (or equivalent); no fabricated successful answer |
| TS-003 | Agent asks while only a `FAILED` or `PROCESSING` document exists | Insufficient evidence / no citation of that document |
| TS-004 | Admin token on ask route | 403 |
| TS-005 | No token on ask route | 401 |
| TS-006 | Agent sends `""` or whitespace question | 400 |
| TS-007 | Admin uploads valid text with mocked embeddings | Document `READY`; chunks have embeddings |
| TS-008 | Admin upload where embedding stub throws | Document `FAILED`; not retrieval-eligible |
| TS-009 | Replace document re-embeds new chunks | Old chunks gone; new `READY` with embeddings |
| TS-010 | Successful answer sources reference only `READY` document ids | Asserted in response |

## 3. Edge / failure cases

- OpenAI chat timeout/error on ask: return a clear server error (5xx); do not invent an answer.
- OpenAI embedding error on ask: same — clear error, no fabricated answer.
- Very long question: accept up to a reasonable limit or reject with 400 if over limit (implementation may set a max length; document in README).
- Multiple chunks from the same document may appear as multiple sources.

## 4. Regression / integration checks

- `GET /health`, auth login/`/auth/me`, agent create/remove, and document CRUD still work.
- Document tests updated for embedding step; no reliance on live OpenAI in CI.
- Tests that need schema/`pgvector` run only after the human has applied the Phase 3 migration.
- Human manual check (optional): live OpenAI key, upload a small doc, ask a supported and an unsupported question.

## 5. Definition of done

- Specs approved.
- Tests written first and passing for AC-001–AC-010.
- Human applies migrations when asked.
- Human review of the implementation on `feature/answers`.
- Roadmap Phase 3 items and `tech-stack.md` LLM row updated after merge authorization (not before).
