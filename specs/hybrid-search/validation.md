# Hybrid retrieval (BM25 + semantic + RRF) — Validation

> **Status:** Approved 2026-12-26; post-merge validation passed 2026-12-27  
> **Branch:** `feature/hybrid-search`  
> **Depends on:** This feature’s `requirements.md`

Q-H10 is deferred: the production BM25 floor is not chosen yet. Tests that need a BM25 floor use a labelled test-only value.

## 1. Acceptance criteria

| ID | Criterion | Maps to |
|---|---|---|
| AC-001 | A Support Agent can ask against `READY` documents and receive a structured answer response. The Ask UI and `POST /answers` response shape stay unchanged. | FR-001, SCN-002, Q-H06 |
| AC-002 | A successful answer includes non-empty `sources` with document and chunk identity plus excerpt. | FR-008, SCN-006, BR-009 |
| AC-003 | If no retrieved chunk meets `RETRIEVAL_MIN_SIMILARITY` and no retrieved chunk meets the evaluated BM25 floor, the response indicates cannot-answer, does not present a fabricated grounded answer, may include partial sources, and does not call the LLM. | FR-009, SCN-005, BR-008, Q-H02 |
| AC-004 | Chunks from `PROCESSING` or `FAILED` documents are never returned as sources from lexical, semantic, or fused retrieval. | FR-003, SCN-007, BR-010 |
| AC-005 | Lexical retrieval uses ParadeDB BM25 over chunk content with default `unicode_words`, no stemming, no extra stopword configuration, and any-token match disjunction. | FR-004, Q-H03 |
| AC-006 | Semantic retrieval ranks `READY` embedded chunks with the current `pgvector` cosine query. Embeddings remain on the current column. | FR-005, Q-H05 |
| AC-007 | Ask retrieves up to 20 candidates independently from each branch, fuses with RRF (`k` = 60, equal weights), deduplicates chunks found in both lists, applies the dual-floor rule to the fused candidates, and sends at most five eligible chunks to the LLM. Defaults are configurable. | FR-006, Q-H04 |
| AC-015 | Cosine filtering is not applied before fusion in a way that drops BM25-only candidates. A fused candidate that meets the cosine floor or the evaluated BM25 floor remains eligible. | FR-014, Q-H02, Q-H04 |
| AC-008 | Administrator calling the ask route receives 403. Unauthenticated ask receives 401. Empty or whitespace question receives 400. | FR-002 |
| AC-009 | After replace, old chunk text is not retrieved or cited; new `READY` text can be. After delete, that document is not cited. | FR-012 |
| AC-010 | Existing `READY` documents are lexically searchable after BM25 indexing, without re-embedding. | FR-013 |
| AC-011 | Ask responses do not include BM25 scores, RRF scores, similarity scores, password hashes, or API keys. | FR-010 |
| AC-012 | Existing auth, document, answer, settings, and SCN suites still pass. | Regression |
| AC-013 | A chunk that appears in the BM25 candidate list but meets neither the similarity floor nor the BM25 floor is not treated as usable evidence. | FR-009, Q-H02 |
| AC-014 | The production BM25 floor is an evaluated raw `pdb.score` cutoff, not a cosine-equivalent value and not “any BM25 hit”. Until that floor is recorded, BM25 scores do not make a below-cosine-floor chunk usable. | FR-009, FR-015, Q-H09, Q-H10 |
| AC-016 | Local development Postgres uses pinned `paradedb/paradedb:0.28.4-pg16`, with both `pg_search` and `pgvector` available. | Q-H07 |
| AC-017 | `roadmap.md` tracks this feature as P9-01 and does not mark it complete until validation, human review, and merge. | Q-H08 |
| AC-018 | No production BM25 floor is invented or copied from cosine similarity. A test-only BM25 floor, if used, is labelled as test-only. | FR-015, Q-H10 |

## 2. Test scenarios

| ID | Scenario | Expected result |
|---|---|---|
| TS-001 | Agent asks a question supported by a `READY` document | 200; `status: answered`; sources present |
| TS-002 | Agent asks when no `READY` documents exist | 200; `insufficient_evidence`; no fabricated successful answer |
| TS-003 | Agent asks while only `FAILED` or `PROCESSING` documents exist, including a `FAILED` document that still has chunks | Insufficient evidence; those documents are not cited |
| TS-004 | Admin token on ask route | 403 |
| TS-005 | No token on ask route | 401 |
| TS-006 | Agent sends `""` or whitespace question | 400 |
| TS-007 | A `READY` chunk contains an exact policy ID, product code, or rare technical token; the question uses that token | The chunk is eligible for lexical retrieval and can appear in sources if it meets the approved evidence rule |
| TS-008 | Question is a paraphrase with little lexical overlap, but the test embedder ranks the intended chunk highly | Semantic retrieval can still surface that chunk |
| TS-009 | One chunk ranks well in both lists; another ranks well in only one list | Fused order prefers the chunk present in both lists, all else equal |
| TS-010 | Admin replaces a `READY` document with new text; agent asks about a unique token from the old text | Old token is not cited; new `READY` content may be used |
| TS-011 | Admin deletes a `READY` document; agent asks about its unique token | Deleted document is not cited |
| TS-012 | Successful answer sources reference only `READY` document ids | Asserted in the response |
| TS-013 | Lexical index/query configuration is inspected | Default `unicode_words`; no English stemmer; no extra stopword language; any-token match disjunction |
| TS-021 | Question is a natural-language sentence that includes function words such as `what` or `is`; a `READY` chunk contains the content terms but not those function words | The chunk remains eligible for lexical retrieval |
| TS-014 | Ask response body is inspected | No score fields |
| TS-015 | Chunk clears `RETRIEVAL_MIN_SIMILARITY` and fails the BM25 floor | Usable evidence; ask may call the LLM |
| TS-016 | Chunk meets the BM25 floor in force for that run and fails the similarity floor | Usable evidence; ask may call the LLM. Production runs use the evaluated floor once recorded; tests may use a labelled test-only floor |
| TS-017 | Chunk is in the BM25 candidate list but meets neither floor | Not usable evidence |
| TS-018 | No retrieved chunk meets either floor | 200; `insufficient_evidence`; LLM is not called |
| TS-019 | Unanswerable query whose BM25 hits are only weak lexical overlap | Must not become usable evidence solely because those hits were in the BM25 list |
| TS-020 | Threshold selection uses a judged development set and is checked on a held-out set | Record scores, candidate floors, chosen floor, corpus snapshot, match mode, tokenizer, and ParadeDB version. No floor is accepted without that record |
| TS-022 | Each branch can produce more than 20 `READY` matches | Each branch contributes at most 20 candidates to fusion |
| TS-023 | The same chunk appears in both the BM25 list and the semantic list | The fused list contains that chunk once, and its RRF score includes both branch contributions |
| TS-024 | A BM25 candidate is absent from the semantic candidate list, or its cosine similarity is below `RETRIEVAL_MIN_SIMILARITY`, and it meets the evaluated BM25 floor | The chunk is still considered in fusion and remains eligible |
| TS-025 | More than five fused candidates pass the dual-floor rule | At most five eligible chunks, in fused rank order, are sent to the LLM |
| TS-026 | A fused candidate fails both floors | It is not sent to the LLM |
| TS-027 | RRF `k`, branch weights, per-branch candidate limit, and final top-k are inspected | Initial defaults are 60, equal weights, 20, and 5; the values are configurable |
| TS-028 | No evaluated production BM25 floor is configured; a fused candidate fails `RETRIEVAL_MIN_SIMILARITY` | The candidate is not usable evidence solely because of its BM25 score or BM25 list membership |
| TS-029 | No evaluated production BM25 floor is configured; a fused candidate meets `RETRIEVAL_MIN_SIMILARITY` | The candidate remains usable evidence |

TS-007–TS-009 must not rely on live OpenAI. Use seeded chunks and retrieval checks, plus API tests with the fake LLM where needed.

The current fake embedder is bag-of-tokens. TS-007 and TS-008 need fixtures that separate exact-token BM25 behaviour from embedding rank. The existing refund-policy answer test is not proof of hybrid retrieval.

## 3. Expected behaviour

- Ask remains Support Agent only.
- Every retrieval path excludes non-`READY` documents.
- Successful answers still cite sources.
- Insufficient evidence still does not fabricate an answer.
- Lexical search uses the approved tokenizer settings.
- Ask uses hybrid retrieval: BM25, current `pgvector` cosine search, and RRF fusion.
- Delivery is backend-only. The Ask UI and `POST /answers` response shape stay unchanged.
- Local Postgres is pinned to `paradedb/paradedb:0.28.4-pg16` when that later change is authorized. Current local data need not be backed up.
- BM25 uses any-token match disjunction.
- Retrieval order: up to 20 candidates per branch; RRF fusion with `k` = 60 and equal weights; dual-floor filter; at most five eligible chunks to the LLM.
- Cosine filtering is not applied before fusion in a way that drops BM25-only candidates.
- Usable-evidence rule: similarity floor **or** evaluated BM25 floor. BM25 list membership alone is not enough.
- If no chunk passes either floor, ask returns insufficient evidence and does not call the LLM.
- RRF `k`, weights, candidate limit, and final top-k are configurable initial defaults and may be revisited after retrieval evaluation.
- This draft does not invent a BM25 cutoff or treat BM25 scores as cosine similarities.
- Q-H10 is deferred. Until the evaluated production BM25 floor is recorded, only the cosine floor can make a chunk usable.
- Tests may use a labelled test-only BM25 floor. That value is not the production floor.

## 4. Edge / failure cases

- If lexical search infrastructure is missing, ask fails clearly and does not search unfiltered chunks.
- Ordinary agent questions with punctuation or codes do not fail as query-parser errors.
- After replace or delete, stale text is not cited. Index file size is not an acceptance criterion.
- OpenAI embedding or chat failure on ask keeps the existing server-error behaviour and does not fabricate an answer.
- Function-word-only overlap is rejected unless a chunk meets the similarity floor or the evaluated BM25 floor. Any-token match can still place weak hits on the BM25 candidate list.
- BM25 scores may change after corpus updates or before vacuum; threshold evaluation must record the corpus snapshot.
- A BM25-only candidate must not be discarded solely because it would have failed a pre-fusion cosine top-k or cosine floor.
- If fewer than five fused candidates pass the dual-floor rule, only those eligible chunks are sent to the LLM. If none pass, the LLM is not called.
- If no evaluated production BM25 floor is configured, a below-cosine-floor candidate is not usable.

## 5. BM25 threshold evaluation criteria

These criteria were agreed on 2026-12-26. They apply to choosing the BM25 floor. They do not choose a number in advance.

The evaluation dataset must include:

- Answerable exact ID/code questions.
- Answerable paraphrases with weak lexical overlap.
- Function-word-heavy questions.
- Unanswerable questions whose terms may still overlap company documents.

For each query, record raw ParadeDB `pdb.score` values for candidate chunks, plus the current cosine similarity. Do not rescale BM25 onto the cosine range.

On the development split, sweep candidate BM25 floors and measure:

- Unanswerable-query false-pass rate: queries with no relevant evidence that would still call the LLM.
- Answerable exact-term recovery: queries that should pass through the BM25 floor even when similarity is below `RETRIEVAL_MIN_SIMILARITY`.
- Chunk-level precision and recall of usable evidence, as supporting measures.

Prefer a floor that keeps unanswerable queries from calling the LLM. Use the held-out split to confirm that choice. Reject any method that treats the top BM25 hit of every query as automatically relevant.

## 6. Integration and regression checks

- `GET /health`, auth login/`/auth/me`, agent create/remove, document CRUD, and custom-prompt settings still work.
- Document tests still require embeddings before `READY`.
- Tests that need `pg_search` run only after local Postgres is on `paradedb/paradedb:0.28.4-pg16` and the human has applied the hybrid-search migration.
- The ParadeDB image switch is not applied during this spec step. No backup of the current local volume is required.
- `npm test` in `backend/`.
- Frontend and Ask UI stay unchanged. No frontend test runner is introduced by this feature.
- Optional human check: live ask for an exact code, a paraphrase, an unsupported question, and a replaced document.

## 7. Definition of done for this gate

- Unresolved questions that block requirements are answered or explicitly deferred.
- Human approves `requirements.md` and `validation.md`.
- Human may add test cases.
- Design in `plan.md` starts only after that approval.
