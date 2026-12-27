# Hybrid retrieval (BM25 + semantic + RRF) — Plan

> **Status:** Merged to `master` 2026-12-27 — post-merge validation passed  
> **Depends on:** Approved `requirements.md` and `validation.md` (2026-12-26)  
> **Branch:** `feature/hybrid-search`

Design decisions and the §10 task list are approved. Tasks 1–17 were approved. P9-01 was merged to `master`. Post-merge `npm test` on `master` passed: 110/110. Q-H10 remains deferred.

## 1. Ask flow

1. Validate the question and embed it, as today.
2. Retrieve up to 20 `READY` BM25 candidates with `content ||| question`, ordered by `pdb.score`.
3. Retrieve up to 20 `READY` semantic candidates with the current `pgvector` cosine query. Do not apply `RETRIEVAL_MIN_SIMILARITY` on this branch.
4. Fuse the two ranked lists with RRF (`k` = 60, equal weights). Keep each chunk once.
5. Complete missing cosine and BM25 scores for the fused candidate IDs only, as specified in §2 D-H5 and §6. Do not add candidates or change RRF order.
6. Keep a candidate if it meets `RETRIEVAL_MIN_SIMILARITY`, or if an evaluated BM25 floor is configured and the candidate has a verified BM25 match whose score meets that floor. Until Q-H10 records a production floor, only the cosine floor can qualify a chunk. BM25 scores may still affect RRF ranking. Tests may set a labelled test-only BM25 floor. Do not introduce a default BM25 threshold.
7. Send at most five eligible chunks, in fused rank order, to the LLM. If none remain, return insufficient evidence and do not call the LLM.
8. Keep the existing `POST /answers` response shape. Do not return scores.

Replace and delete keep the current chunk lifecycle. ParadeDB indexes `DocumentChunk` rows, so deleted or replaced chunk text leaves the lexical index with those rows.

## 2. Structural decisions

All structural decisions below are approved as of 2026-12-27. Each approved choice is option A.

### D-H1. Where retrieval code lives — approved 2026-12-27

Serves FR-004–FR-006 and FR-014.

| Option | Cost | Wrong when |
|---|---|---|
| **A. Keep retrieval in `backend/src/answers/`, split into small functions in that folder** | A few new files next to the current retrieval module | The answers folder becomes a grab-bag of unrelated helpers |
| B. One expanded `retrieveReadyChunks` in the current file | Fewest files | The function mixes BM25, cosine, fusion, and floors and becomes hard to test |
| C. New top-level `search/` package | Extra boundary with no second caller | Only ask uses retrieval |

**Approved choice: A.** Ask remains the only caller. Small functions keep each retrieval step testable. No new architectural layer. Reason: only ask uses retrieval, and the hybrid path has several separately testable steps.

### D-H2. ParadeDB index contents — approved 2026-12-27

Serves FR-004, FR-005, FR-013. ParadeDB 0.28 uses `USING paradedb (...)`. Default tokenizer is `unicode_words`.

| Option | Cost | Wrong when |
|---|---|---|
| **A. Index `DocumentChunk.id` and `content` only** | Lexical search only; cosine stays on the current `pgvector` query | Later work wants ParadeDB to own vector search too |
| B. Also index `embedding` in ParadeDB | Couples both branches to one index and revisits Q-H05 | This feature must keep the current cosine path |
| C. No persistent BM25 index; score at query time | Avoids index DDL | ParadeDB BM25 ranking expects a search index |

**Approved choice: A.** Index `DocumentChunk (id, content)` only. Reason: BM25 ranks lexical matches; cosine stays on the current `pgvector` query. The optional `pdb.literal` investigation in §8 may gather evidence later, but it does not change this approved index unless a new human decision accepts that evidence.

### D-H3. READY-only lexical filter — approved 2026-12-27

Serves FR-003 and DR-005.

| Option | Cost | Wrong when |
|---|---|---|
| **A. Join `Document` and keep `status = 'READY'`, as semantic search does today** | Same rule on both branches; no new column | Many non-`READY` chunks crowd the BM25 top 20 and leave too few `READY` hits |
| B. Copy document status onto each chunk and index it | Extra write path on every status change | The join already enforces READY-only |
| C. Retrieve 20 BM25 hits first, then drop non-`READY` rows | Simple SQL | The returned lexical list can fall below 20 even when more `READY` matches exist |

**Approved choice: A.** Join `Document` and keep `status = 'READY'`. Reason: both branches already use that server-side rule, and no status copy is required. If later evidence shows non-`READY` crowding, revisit B with human approval.

### D-H4. Where RRF runs — approved 2026-12-27

Serves FR-006.

| Option | Cost | Wrong when |
|---|---|---|
| **A. Two SQL candidate queries, then RRF in application code** | Fusion is ordinary TypeScript and easy to unit test | Candidate lists become large enough that moving fusion into SQL is required |
| B. One SQL statement with CTEs for both branches and RRF | Fewer round trips | Fusion tests become SQL-fixture tests |
| C. ParadeDB hybrid query API | Ties fusion to ParadeDB | Q-H05 keeps semantic search on the current `pgvector` query |

**Approved choice: A.** Two SQL candidate queries, then RRF in application code. Reason: the candidate windows are 20 + 20, and application fusion is the smallest testable approach.

### D-H5. Scores for dual-floor checks — approved 2026-12-27

Serves FR-009, FR-014, FR-015.

Approved: option A, with the score-completion rules below. No compatibility fallback is needed, based on the live verification in §6. Do not change this approach without a new human decision.

| Option | Cost | Wrong when |
|---|---|---|
| **A. After fusion, fill any missing cosine or BM25 score for fused candidates only** | Extra lookups for at most the fused set | Score lookup cannot use the same READY join |
| B. Compute both scores for every chunk in either candidate list before fusion | More scoring work than needed | Fusion already dropped some candidates |
| C. Treat a missing score as a failed floor | No extra queries | A BM25-only chunk with strong cosine could be dropped, which breaks the dual-floor rule |

**Approved choice:** A. Fusion decides the candidate set. Score completion then fills missing scores for those IDs only.

#### Candidate-set invariant

1. Retrieve up to 20 BM25 candidates and 20 cosine candidates independently.
2. Fuse and deduplicate them with RRF.
3. Score completion operates only on the fused candidate IDs.
4. Score completion must not introduce additional candidates or change RRF ordering.

#### Missing cosine scores

For candidates returned by BM25 but absent from the cosine top 20:

- Reuse the original query embedding generated for the request.
- Retrieve stored embeddings for those candidate IDs in one batched query.
- Calculate cosine similarity against that original query embedding, using the same `1 - (embedding <=> query)` formula as current retrieval.
- Keep the `Document` join and `READY` filter.
- Do not run another global top-20 vector search.

#### Missing BM25 scores

For candidates returned by cosine search but absent from the BM25 top 20:

- Reuse the original question text and the same BM25 configuration: default `unicode_words`, any-token `|||`, no stemming, no extra stopwords.
- Restrict the scoring query to the already-fused candidate IDs.
- Use `pdb.score(...)` together with a ParadeDB search predicate on `DocumentChunk.content`.
- Do not call `pdb.score(...)` without a search predicate.
- Do not run another global top-20 BM25 search.
- Keep the `Document` join and `READY` filter.
- Complete the missing scores in one batched query.

Verified restricted form on `0.28.4-pg16`:

```sql
SELECT c.id, pdb.score(c.id) AS bm25
FROM "DocumentChunk" c
INNER JOIN "Document" d ON d.id = c."documentId"
WHERE d.status = 'READY'
  AND c.id = ANY($1::text[])
  AND c.content ||| $2
```

#### BM25 match state — approved 2026-12-27

Represent BM25 completion with an explicit pair:

- `bm25Matched`: boolean
- `bm25Score`: number or `null`

These states are distinct:

| State | `bm25Matched` | `bm25Score` | Meaning |
|---|---|---|---|
| BM25 match, including a score of zero | `true` | numeric value, which may be `0` | The restricted query returned the ID with a `pdb.score` |
| No BM25 match | `false` | `null` | The requested READY ID was absent from the restricted `AND` result |

On the pinned image, the verified `AND` query does **not** return a non-matching candidate. The row is absent. It is not returned with `NULL` or `0`.

Do not treat these as interchangeable:

| Observation | Representation | Dual-floor handling |
|---|---|---|
| Restricted `AND` query returns the ID with a numeric `pdb.score`, including `0` | `bm25Matched = true`, `bm25Score =` that number | Score may be compared with an evaluated BM25 floor, once one exists |
| Requested READY ID is absent from the restricted `AND` result | `bm25Matched = false`, `bm25Score = null` | BM25 floor fails. A missing BM25 match must never qualify a chunk through the BM25 threshold |
| `pdb.score` without a search predicate | Error on `0.28.4-pg16` | Invalid query; ask must fail clearly |
| `OR` query that forces a non-matching ID into the result | Not used for completion | Score `0` from that unused form is not a BM25 match |
| Cosine lookup finds no READY row or no embedding | Cosine unavailable | Cosine floor fails |

An equivalent explicit representation is allowed if it preserves the same two states. A missing BM25 match must never be stored as `bm25Matched = true` with score `0`.

Normalization for eligibility:

- Cosine floor passes only when a numeric cosine similarity is present and `>= RETRIEVAL_MIN_SIMILARITY`.
- BM25 floor, when configured, passes only when `bm25Matched = true` and `bm25Score >=` the floor.
- `bm25Matched = false` fails the BM25 floor, even if a later floor were `0`.
- Until Q-H10 selects a production BM25 floor, BM25 scores cannot independently qualify a candidate. Only the cosine floor can establish eligibility.

#### Batching and READY-only

- Complete missing scores for multiple IDs in batched queries: one cosine lookup and one BM25 score lookup for the missing sets.
- Do not issue one database query per candidate.
- Both lookups join `Document` and keep `status = 'READY'`.
- Score completion must not make `PROCESSING` or `FAILED` chunks eligible.

### D-H6. BM25 floor configuration — approved 2026-12-27

Serves FR-015 and deferred Q-H10.

| Option | Cost | Wrong when |
|---|---|---|
| **A. Optional `RETRIEVAL_MIN_BM25`; unset means the BM25 floor is inactive** | Production stays cosine-only for evidence until evaluation records a value; tests set a test-only value | Operators might set an unevaluated number in production |
| B. Require a BM25 floor env var now | Forces a number before evaluation | Q-H10 forbids inventing that number |
| C. Hard-code a temporary floor | No config | Same Q-H10 violation |

**Approved choice: A.** Optional `RETRIEVAL_MIN_BM25`; unset means the BM25 floor is inactive. Reason: Q-H10 forbids inventing a production floor. Document that a production value may be set only after the judged evaluation. Tests set their own labelled floor. Do not introduce a default BM25 threshold. Until Q-H10, BM25 may affect RRF ranking only.

## 3. Data changes, interfaces, and failures

**Data**

- New migration: `CREATE EXTENSION IF NOT EXISTS pg_search;` and a ParadeDB index on `DocumentChunk (id, content)`. Human applies it (TECH-007).
- No change to chunking, embeddings, or `POST /answers` JSON.
- Existing `READY` documents become lexically searchable when the index is created. Re-embedding is not required.
- Local Compose image becomes `paradedb/paradedb:0.28.4-pg16` only after explicit human authorization. No volume backup is required.

**Interfaces**

- Ask still calls one retrieval entry point that returns the same chunk fields used today, plus internal scores that are not serialized.
- Config adds candidate-limit, RRF `k`, branch weights, and optional BM25 floor. `RETRIEVAL_TOP_K` remains the final top-k. `RETRIEVAL_MIN_SIMILARITY` remains the cosine floor.
- Lexical SQL binds the raw question as a parameter to `|||`. It does not use `pdb.parse`.

**Failures**

- Missing `pg_search` or BM25 index: ask fails clearly and does not fall back to unfiltered chunks.
- Embedding or chat failure: keep the current 502 behaviour.
- Empty fused list after floors: existing insufficient-evidence response; LLM is not called.
- Lexical query errors from ordinary punctuation: must not surface as query-parser failures.
- `pdb.score` without a ParadeDB search predicate: treat as a retrieval infrastructure failure, not as a zero score.

## 4. Files to create or change

| File | Reason |
|---|---|
| `backend/docker-compose.yml` | Pin ParadeDB pg16 after human authorization |
| `backend/prisma/migrations/<timestamp>_hybrid_search/migration.sql` | Enable `pg_search` and create the BM25 index |
| `backend/src/config.ts` | Configurable retrieval window, RRF defaults, optional BM25 floor |
| `backend/.env.example` | Document the new optional settings |
| `backend/src/answers/retrieval.ts` | Orchestrate hybrid retrieval |
| `backend/src/answers/` lexical, fusion, and floor helpers | Keep each retrieval step small |
| `backend/src/answers/answerService.ts` | Use the new retrieval result; skip the LLM when no chunk is eligible |
| `backend/tests/` hybrid retrieval and answer tests | Cover approved validation scenarios and the D-H5 score-completion checks in §7 |
| `backend/README.md` | Document ParadeDB image, index, and retrieval settings |
| `tech-stack.md` | Record ParadeDB/`pg_search` after implementation, as part of documentation sync |

Frontend files stay unchanged.

## 5. Dependencies and constraints

- ParadeDB Community `pg_search` 0.28.4 on PostgreSQL 16, with `pgvector` still providing cosine search.
- Prisma remains the migration authoring tool. Raw SQL remains the path for vector and BM25 queries.
- OpenAI stays mocked in automated tests.
- TECH-007: the human applies migrations and authorizes Docker changes.
- Q-H10 remains deferred. No production BM25 floor is invented in this design.

## 6. ParadeDB 0.28.4-pg16 verification — approved 2026-12-27

Verified 2026-12-26 against a throwaway container of `paradedb/paradedb:0.28.4-pg16`. Project Compose, volumes, and migrations were not changed. Documentation for other versions was not treated as proof.

Observed environment:

- Image: `paradedb/paradedb:0.28.4-pg16`
- PostgreSQL 16.16
- `pg_search` 0.28.4
- `pgvector` 0.8.7

The image created both extensions on first start. The verification database still ran `CREATE EXTENSION IF NOT EXISTS`.

Verified SQL and behaviour:

| Check | Result on 0.28.4-pg16 |
|---|---|
| `CREATE INDEX ... USING paradedb (id, content)` | Succeeded. Default tokenizer kept function words: `What is the POL-REFUND policy?` → `{what,is,the,pol,refund,policy}` |
| Global BM25 `content \|\|\| question` with READY join, `LIMIT 20` | Returned 20 READY matches ordered by `pdb.score` |
| `pdb.score` with only `id = ANY(...)` and no search predicate | Error: ``pdb.score` must be evaluated by a ParadeDB scan` |
| Restricted `id = ANY(...) AND content \|\|\| question` plus READY join | Succeeded. Parameterized `PREPARE` form also succeeded |
| Candidate outside the original BM25 top 20 | Score returned when the ID was requested and the content matched |
| READY candidate whose content did not match `\|\|\|` | Row omitted. Not `NULL`, not `0` |
| `OR` form that forced a non-matching requested ID into the result | Row returned with `pdb.score = 0` |
| `PROCESSING` / `FAILED` IDs in the requested list | Excluded by the READY join |
| Cosine lookup for specific READY IDs using stored embeddings | Succeeded. Non-READY IDs excluded |
| `IN (...)` instead of `= ANY(...)` | Same match/omit behaviour |

Planner notes, not functional blockers:

- With index `(id, content)`, `id = ANY(...)` was applied as a heap filter. ParadeDB warned that the predicate was not covered by the index.
- Joining `"Document"` warned that JoinScan was not used because `"Document"` has no ParadeDB index. The nested-loop plan still enforced READY-only.
- A side experiment indexing `(id::pdb.literal, content)` pushed `id = ANY(...)` down as a term set. That observation is recorded in §8. It does not change the proposed index.

The restricted `AND` score query works on the pinned version. D-H5 does not need a compatibility fallback.

## 7. Score-completion integration tests

These tests must exist before implementation is considered complete. They protect the verified D-H5 behaviour and are in addition to the approved `validation.md` scenarios.

| ID | Check |
|---|---|
| IT-H5-01 | A fused cosine-only candidate outside the original BM25 top 20 can receive a BM25 score through the restricted ID query |
| IT-H5-02 | Score completion reuses the original question text and the same `\|\|\|` / `unicode_words` configuration |
| IT-H5-03 | A requested READY candidate that does not match the BM25 predicate is recorded as `bm25Matched = false` and `bm25Score = null`, not as a match with score `0` |
| IT-H5-04 | A BM25-only candidate receives cosine similarity from the original query embedding and stored chunk embedding, without a second global top-20 vector search |
| IT-H5-05 | Score completion does not add candidate IDs and does not change RRF order |
| IT-H5-06 | Score completion keeps the READY join; `PROCESSING` and `FAILED` chunks stay ineligible |
| IT-H5-07 | Missing cosine and BM25 scores are completed in batched queries, not one query per candidate |

## 8. Optional `pdb.literal` performance investigation

This is not an implementation blocker. Do not change the proposed `(id, content)` index without presenting evidence and obtaining human approval.

The fused candidate set is bounded by at most 40 IDs: 20 semantic + 20 BM25.

If this investigation is run, compare:

1. Current proposed index: `USING paradedb (id, content)`
2. Alternative: `USING paradedb ((id::pdb.literal), content)`

Use the restricted score-completion query against a candidate-ID list of up to 40 IDs. For each approach, record:

- `EXPLAIN (ANALYZE, BUFFERS)`
- Index size, where useful
- Execution time, where useful

Do not assume `pdb.literal` is better. A heap-filter warning on `(id, content)` is not by itself evidence that the index should change.

## 9. Decision record

Approved 2026-12-27:

| ID | Approved choice |
|---|---|
| D-H1 | Keep retrieval in `backend/src/answers/`, split into small functions |
| D-H2 | ParadeDB index on `DocumentChunk (id, content)` only |
| D-H3 | READY-only lexical filter via the existing `Document` join |
| D-H4 | Two SQL candidate queries, then RRF in application code |
| D-H5 | After fusion, complete missing scores for fused candidate IDs only |
| D-H6 | Optional `RETRIEVAL_MIN_BM25`; unset means the BM25 floor is inactive |
| BM25 match state | `bm25Matched` and nullable `bm25Score` |

Previously approved Q-H decisions remain unchanged. Q-H10 remains deferred.

## 10. Task list

Approved 2026-12-27, with the clarifications below. Implement one task at a time, test-first. After each task, stop for review.

Human gates:

- Task 1 may update `backend/docker-compose.yml` to pin `paradedb/paradedb:0.28.4-pg16`. It must not start or recreate the database, delete or recreate volumes, or apply migrations. Those actions require separate explicit human authorization.
- Task 2 authors the migration only. The human applies it (TECH-007).
- Tasks 6 onward that query `pg_search` need the ParadeDB image running and the hybrid-search migration applied.

Task 13 clarification: tests must exercise the actual document replacement and deletion flows, not lexical retrieval in isolation. Verify that old content is no longer retrievable and that replacement content becomes retrievable once its document reaches `READY`.

Ask continues to use the current semantic retrieval path until Task 14.

| Task | Behaviour | Files | Check |
|---|---|---|---|
| 1 | Pin local Compose Postgres to `paradedb/paradedb:0.28.4-pg16`. Do not start or recreate the database, delete or recreate volumes, or apply migrations | `backend/docker-compose.yml` | File shows the pinned image and unchanged volume/service settings; project DB is not started by the agent |
| 2 | Author the hybrid-search migration: `pg_search` and `USING paradedb (id, content)` | `backend/prisma/migrations/20261227090000_hybrid_search/migration.sql` | Migration SQL matches D-H2; agent does not apply it |
| 3 | Add configurable retrieval defaults: 20 candidates per branch, RRF `k` = 60, equal weights, final top-k 5, optional unset `RETRIEVAL_MIN_BM25` | `backend/src/config.ts`, `backend/.env.example`, `backend/tests/retrievalConfig.test.ts`, `backend/package.json` | Defaults match Q-H04 and D-H6; unset BM25 floor stays unset |
| 4 | Implement application RRF: `weight / (k + rank)`, dedupe by chunk id, sum contributions | `backend/src/answers/rrf.ts`, `backend/tests/rrf.test.ts`, `backend/package.json` | TS-009, TS-023 |
| 5 | Implement dual-floor eligibility using cosine similarity plus `bm25Matched` / `bm25Score` | `backend/src/answers/evidence.ts`, `backend/tests/evidence.test.ts` | TS-015–TS-017, TS-026, TS-028, TS-029; missing BM25 match never passes the BM25 floor |
| 6 | Retrieve up to 20 READY BM25 candidates with `content \|\|\| question` | `backend/src/answers/lexicalRetrieval.ts`, `backend/tests/lexicalRetrieval.test.ts`, `backend/package.json` | TS-007, TS-013, TS-021, TS-022 BM25 half, TS-003 lexical exclusion; no `pdb.parse` |
| 7 | Retrieve up to 20 READY cosine candidates without applying `RETRIEVAL_MIN_SIMILARITY` | `backend/src/answers/semanticRetrieval.ts`, `backend/tests/semanticRetrieval.test.ts` | TS-008, TS-022 semantic half; below-floor cosine hits can still enter fusion |
| 8 | Complete missing cosine scores for fused IDs using the original query embedding | `backend/src/answers/scoreCompletion.ts`, `backend/tests/scoreCompletion.test.ts` | IT-H5-04, IT-H5-06 cosine side, IT-H5-07 |
| 9 | Complete missing BM25 scores for fused IDs with the restricted `\|\|\|` query | `backend/src/answers/scoreCompletion.ts`, `backend/tests/scoreCompletion.test.ts` | IT-H5-01, IT-H5-02, IT-H5-03, IT-H5-06 BM25 side, IT-H5-07 |
| 10 | Orchestrate hybrid retrieval: 20+20, RRF, score completion, dual floor, at most 5 eligible chunks | `backend/src/answers/retrieval.ts`, `backend/tests/hybridRetrieval.test.ts` | TS-022–TS-025, IT-H5-05; current ask path still unchanged |
| 11 | Missing `pg_search` or BM25 index fails clearly and does not search unfiltered chunks | `backend/src/answers/lexicalRetrieval.ts`, `backend/src/answers/retrieval.ts`, related tests | Lexical infrastructure failure case |
| 12 | Existing READY chunks become lexically searchable after the index exists, without re-embedding | `backend/tests/lexicalRetrieval.test.ts` | AC-010 |
| 13 | Exercise the actual document replace and delete flows. Old content is no longer retrievable; replacement content becomes retrievable once the document reaches `READY` | document replace/delete API or service flow, plus retrieval checks; `backend/tests/lexicalRetrieval.test.ts` and/or `backend/tests/documents.test.ts` / `backend/tests/answers.test.ts` | TS-010, TS-011 through the real replace and delete flows, not lexical retrieval in isolation |
| 14 | Switch ask to hybrid retrieval and skip the LLM when no chunk is eligible | `backend/src/answers/answerService.ts`, `backend/tests/answers.test.ts` | TS-001, TS-002, TS-018, TS-019; response shape unchanged |
| 15 | Ask authorization, validation, READY-only sources, and no score fields still hold | `backend/tests/answers.test.ts`, `backend/tests/scenarios.test.ts` | TS-003–TS-006, TS-012, TS-014 |
| 16 | Run the backend suite after the ask path has switched to hybrid retrieval | `backend/package.json` | `npm test` in `backend/` |
| 17 | Document the ParadeDB image, migration, and retrieval settings | `backend/README.md`, `tech-stack.md` | Docs match the approved image, index, and config |

TS-020 remains the later judged-evaluation record for Q-H10. It is not a production-floor implementation task.

Task 2 was approved 2026-12-27. The human applied the hybrid-search migration.

Task 3 was approved 2026-12-27.

Task 4 was approved 2026-12-27.

Task 5 was approved 2026-12-27.

Task 6 was approved 2026-12-27.

Task 7 was approved 2026-12-27.

Task 8 was approved 2026-12-27.

Task 9 was approved 2026-12-27.

Task 10 was approved 2026-12-27.

Task 11 was approved 2026-12-27.

Task 12 was approved 2026-12-27.

Task 13 was approved 2026-12-27.

Task 14 was approved 2026-12-27.

Task 15 was approved 2026-12-27. After the hybrid Ask switch, authorization, validation, READY-only sources, and no score fields still hold.

Task 16 was approved 2026-12-27. `npm test` in `backend/` passed twice: 110 tests, 110 pass, 0 fail.

Task 17 was approved 2026-12-27. `backend/README.md` and `tech-stack.md` record the pinned ParadeDB image, hybrid-search migration, and retrieval settings.

P9-01 was merged to `master` 2026-12-27. Post-merge validation on `master`: `npm test` 110/110 pass. Ask still uses `retrieveHybridChunks`. Q-H10 remains deferred.
