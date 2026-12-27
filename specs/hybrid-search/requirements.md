# Hybrid retrieval (BM25 + semantic + RRF) — Requirements

> **Roadmap:** P9-01 Hybrid retrieval (BM25 + semantic + RRF) — merged to `master` 2026-12-27
> **Branch:** `feature/hybrid-search`  
> **Status:** Requirements and validation approved 2026-12-26  
> **Delivery:** Backend-only; existing Ask UI unchanged

## 1. Problem

Support agents ask natural-language questions against company documents. Current retrieval ranks `READY` chunks only by `pgvector` cosine similarity. Exact policy IDs, product codes, names, and rare technical terms can rank poorly or miss the candidate list used for grounded answers.

The intended next step is hybrid retrieval: keep the current semantic search, add lexical BM25 retrieval, and fuse the two ranked lists with Reciprocal Rank Fusion (RRF).

Phase 3 listed hybrid keyword + vector search as out of scope. This is a new feature, not a reopening of Phase 3.

## 2. Scope

### In scope

- Lexical retrieval over successfully processed company document chunks.
- Keep the current semantic retrieval path.
- Fuse lexical and semantic ranked lists with RRF before answer generation.
- Preserve current ask authorization, citation behaviour, and grounding rules.
- Preserve READY-only retrieval on every retrieval path.
- Tests for lexical hits, semantic hits, fusion, replace/delete, and non-READY exclusion.
- Local Docker Postgres image change to pinned ParadeDB pg16, when later authorized.
- BM25 floor evaluation per the agreed strategy. The numeric floor itself is deferred (Q-H10).

### Out of scope

- English stemming, stopword lists, ngrams, or other tokenizer changes in this feature.
- Later evaluation of stemming or tokenizer changes against a representative retrieval test dataset.
- Returning BM25, RRF, or similarity scores in the Ask API.
- Frontend or Ask UI changes. The existing Ask page and `POST /answers` response shape stay as they are.
- Moving embeddings off the current `pgvector` column.
- Multi-tenant isolation, fine-grained document ACL, manager role, answer history.
- Changing chunk size, overlap, or extraction.
- Treating agent questions as a search query language.

## 3. Agreed feature decisions

| Decision | Choice | Date |
|---|---|---|
| Lexical engine | ParadeDB Community `pg_search` BM25 | 2026-12-25 |
| License | ParadeDB Community, AGPL-3.0 | 2026-12-25 |
| Tokenizer | ParadeDB default `unicode_words` | 2026-12-25 |
| Stemming | None initially | 2026-12-25 |
| Stopword configuration | None initially | 2026-12-25 |
| Tokenizer rationale | Preserve exact matching for policy IDs, product codes, names, and technical terms; avoid stemming changes before retrieval evaluation data exists; keep the first implementation simple | 2026-12-25 |
| Later tokenizer work | Evaluate stemming and tokenizer changes later against a representative retrieval test dataset | 2026-12-25 |
| Delivery scope (Q-H01) | Ship BM25, current semantic search, and RRF together in this feature | 2026-12-25 |
| Usable evidence (Q-H02) | Dual floor: chunk is usable if it meets `RETRIEVAL_MIN_SIMILARITY` **or** an independently evaluated BM25 floor. BM25 list membership alone is not enough. If no chunk passes either condition, return insufficient evidence without calling the LLM. | 2026-12-26 |
| BM25 threshold strategy (Q-H09) | Establish the BM25 floor from a judged development/held-out retrieval set using raw `pdb.score`. Do not invent a cutoff or map BM25 onto the cosine scale. | 2026-12-26 |
| Numeric BM25 floor (Q-H10) | Deferred until the judged evaluation. No invented stand-in floor. Until an evaluated floor is recorded, BM25-only candidates cannot pass the BM25 side of the dual-floor rule. A chunk can still pass through the existing cosine floor. Automated tests may use a labelled test-only floor; that value is not the production floor. | 2026-12-26 |
| BM25 match mode (Q-H03) | Match disjunction: any question token (`content ||| question`). Conjunction is not used. | 2026-12-26 |
| RRF and retrieval window (Q-H04) | Initial configurable defaults: RRF `k` = 60; equal BM25 and semantic weights; 20 candidates per branch; final top-k = 5 (`RETRIEVAL_TOP_K`). These are starting defaults, not experimentally optimized values. Revisit after retrieval evaluation. Ordering is defined in §4.4. | 2026-12-26 |
| Semantic branch (Q-H05) | Keep the current `pgvector` cosine query over `READY` chunks that have embeddings. Do not move embeddings off the current column in this feature. | 2026-12-26 |
| Delivery surface (Q-H06) | Backend-only. Keep `POST /answers` and the existing Ask UI unchanged. Scores stay out of the API. | 2026-12-26 |
| Local database image (Q-H07) | Move local Postgres to pinned `paradedb/paradedb:0.28.4-pg16`. Do not use `latest` (PostgreSQL 19). Current local data is not important; no backup is required. Prefer reusing the existing volume; recreate it only if it cannot start on the new image. The image switch itself is later implementation work and still needs explicit human authorization before it is applied. | 2026-12-26 |
| Roadmap item (Q-H08) | Add P9-01 for hybrid retrieval. Keep it incomplete until validation, human review, and merge. | 2026-12-26 |

## 4. Deferred questions

| ID | Question | Status |
|---|---|---|
| Q-H10 | What numeric BM25 floor should ask use? | **Deferred 2026-12-26** until the judged evaluation. See §4.5. This does not block requirements/validation approval. |

### 4.1 Usable-evidence rule (Q-H02) — agreed 2026-12-26

A `READY` chunk is usable evidence if **either**:

1. Its vector similarity meets the existing `RETRIEVAL_MIN_SIMILARITY` threshold; **or**
2. Its BM25 relevance meets an independently evaluated minimum BM25 threshold.

Mere membership in the BM25 candidate list is not sufficient evidence.

If no retrieved chunk passes either condition, ask returns insufficient evidence and does **not** call the LLM.

This rule does not treat BM25 scores as comparable to cosine similarity. The two floors stay independent.

### 4.2 BM25 threshold investigation (Q-H09) — strategy agreed 2026-12-26; numeric value deferred

ParadeDB `pdb.score` is a BM25 relevance score. Higher is better. It is not a probability and has no fixed maximum.

BM25 scores are **not** comparable to cosine similarity:

- Cosine similarity used today is `1 - (embedding <=> query)`, then compared with `RETRIEVAL_MIN_SIMILARITY` (default `0.35`).
- BM25 scores grow with query length, term rarity, and corpus statistics.
- A BM25 value such as `0.35` has no relation to a cosine value of `0.35`.

BM25 scores are also **not reliably comparable across queries**. A cutoff that looks strict for a short exact-code query can be loose for a long natural-language question, and the reverse.

Per-query min-max normalisation is unsuitable as an evidence floor. It maps each query’s best hit to `1.0`, including queries where nothing relevant exists.

ParadeDB BM25 statistics include the indexed corpus. Uploading, replacing, or deleting documents can change scores for the same question. Unvacuumed dead rows can also affect scores until cleanup. A threshold is therefore valid only for a stated corpus, tokenizer, match mode, and ParadeDB version.

The repository currently has sample Acme documents under `backend/test_docs/`, but **no judged retrieval evaluation dataset**. No BM25 threshold can be set from the current tests.

**Agreed strategy:**

1. Freeze tokenizer (`unicode_words`, no stemming, no extra stopwords), BM25 match mode (any-token disjunction), chunking, and ParadeDB version.
2. Build a representative judged set:
   - Corpus: SupportDesk-like company documents, starting from the Acme sample docs and adding policy/manual material with IDs and codes.
   - Queries: exact ID/code questions, paraphrases, function-word-heavy questions, and unsupported questions.
   - Labels: for each query, which chunks are relevant evidence; and whether the query is answerable from the corpus.
3. Split the queries into a development set and a held-out set.
4. On the development set, record raw `pdb.score` values. Sweep candidate BM25 floors. Do not convert those scores onto the cosine scale.
5. Select a candidate floor with query-level metrics that match SupportDesk’s product rule:
   - Primary: unanswerable queries must not become usable evidence (protect BR-008).
   - Secondary: answerable exact-term queries should still pass when vector similarity is weak.
   - Report chunk-level precision/recall of usable evidence as supporting measures.
6. Confirm the candidate floor on the held-out set.
7. Record the chosen value, dataset, corpus snapshot, and ParadeDB version. Re-evaluate if the corpus or scoring setup changes materially.

No numeric BM25 threshold is chosen in this draft. That value is deferred as Q-H10.

### 4.3 BM25 match mode (Q-H03) — agreed 2026-12-26

Use ParadeDB match disjunction, `content ||| question` (any query token). Conjunction (`&&&`) is not used.

Why this is the better fit for SupportDesk ask:

- Agents ask natural-language questions, not keyword-AND queries.
- Default `unicode_words` keeps function words such as `what`, `is`, `the`, and `how`.
- Match conjunction (`&&&`) would require every question token, including those function words, to appear in the same chunk. A chunk that states the refund period may not contain `what` or `is`, so a valid answer chunk could be missed.
- Match disjunction can retrieve weak overlaps, including function-word-only hits. The agreed dual-floor rule is what rejects those hits: BM25 list membership is not enough; the evaluated BM25 floor must be met.
- Exact IDs and codes still match under `|||` when the token is present.

Later evaluation may revisit match mode. The BM25 floor must be measured with any-token disjunction.

### 4.4 Retrieval ordering and window (Q-H04) — agreed 2026-12-26

Ask retrieval follows this order:

1. Retrieve up to 20 candidates independently from the BM25 branch and up to 20 candidates independently from the semantic branch.
2. Fuse the two ranked lists with RRF (`k` = 60, equal branch weights). A chunk that appears in both lists is kept once; its RRF score is the sum of its contributions from each list.
3. Apply the dual-floor usable-evidence rule to the fused candidates. A chunk that meets the existing cosine floor **or** the independently evaluated BM25 floor remains eligible.
4. Select at most five eligible chunks, in fused rank order, for the LLM.

The old cosine threshold must not be applied before fusion in a way that prevents BM25-only candidates from being considered. A chunk that is absent from the semantic candidate list, or whose cosine similarity is below `RETRIEVAL_MIN_SIMILARITY`, can still enter fusion from the BM25 list and remain eligible if it meets the BM25 floor.

Initial defaults, all configurable:

| Setting | Initial default |
|---|---|
| RRF `k` | 60 |
| BM25 branch weight | Equal to the semantic branch weight |
| Semantic branch weight | Equal to the BM25 branch weight |
| Candidates per branch | 20 |
| Final top-k sent to the LLM | 5 (`RETRIEVAL_TOP_K`) |

These values are starting defaults, not experimentally optimized values. They may be revisited after retrieval evaluation.

### 4.5 Numeric BM25 floor (Q-H10) — deferred 2026-12-26

The production BM25 floor is not chosen. It must come from the judged evaluation in §4.2 and §5 of `validation.md`.

Until that evaluated floor is recorded:

- Do not invent a BM25 cutoff, copy `RETRIEVAL_MIN_SIMILARITY`, or treat any BM25 hit as usable evidence.
- A fused candidate may still be usable if it meets `RETRIEVAL_MIN_SIMILARITY`.
- A candidate that fails the cosine floor cannot become usable through BM25 alone.
- Ask still returns insufficient evidence, without calling the LLM, when no fused candidate meets the cosine floor.
- Automated tests may inject a clearly labelled test-only BM25 floor so dual-floor behaviour can be asserted. That test value is not the production floor.

P9-01 is not complete until the evaluated production floor is recorded with the dataset, corpus snapshot, match mode, tokenizer, and ParadeDB version.

## 5. Functional requirements

| ID | Requirement |
|---|---|
| FR-001 | An authenticated Support Agent can submit a natural-language question and receive the existing structured answer response. The Ask UI and `POST /answers` response shape stay unchanged. |
| FR-002 | Administrators receive forbidden on the ask/answer route. Unauthenticated callers receive unauthorized. An empty or whitespace-only question is rejected with a validation error. |
| FR-003 | Retrieval uses only chunks belonging to documents with status `READY`. `PROCESSING` and `FAILED` documents are never retrieved or cited on any retrieval path. |
| FR-004 | Lexical retrieval ranks `READY` chunk content with ParadeDB BM25, using default `unicode_words`, no stemming or extra stopword configuration, and any-token match disjunction. |
| FR-005 | Semantic retrieval ranks `READY` chunks that have embeddings with the current `pgvector` cosine query. Embeddings stay on the current column. |
| FR-006 | Ask retrieves up to 20 candidates independently from each branch, fuses the ranked lists with RRF (`k` = 60, equal weights) while keeping each chunk once, applies the dual-floor rule to the fused candidates, and sends at most five eligible chunks to the LLM. These values are configurable initial defaults. |
| FR-007 | Generated answers are produced only from retrieved company chunk excerpts supplied to the model. |
| FR-008 | When the system produces a successful answer, the response always includes one or more supporting sources: document id, original filename, chunk index and/or id, and a content excerpt. |
| FR-009 | When retrieved evidence is insufficient, the response clearly states that it cannot answer from available company documents, does not fabricate an answer, and may include partial sources. A chunk is usable only if it meets `RETRIEVAL_MIN_SIMILARITY` or the independently evaluated BM25 floor. BM25 list membership alone is not enough. If no chunk passes either condition, return insufficient evidence without calling the LLM. Until the evaluated BM25 floor is recorded, only the cosine floor can make a chunk usable. |
| FR-010 | Ask/answer responses never include password hashes, API keys, or other secrets. BM25, RRF, and similarity scores are not added to the response. |
| FR-011 | Company-wide access remains: any Support Agent may ask against any `READY` company document. |
| FR-012 | After document replace, previous chunk text is not retrieved or cited. After document delete, that document is not cited. |
| FR-013 | Existing `READY` documents become lexically searchable after BM25 indexing is in place. Re-embedding is not required for lexical search. |
| FR-014 | Cosine filtering is not applied before fusion in a way that drops BM25-only candidates. A fused candidate remains eligible if it meets the cosine floor or the evaluated BM25 floor. |
| FR-015 | Until the evaluated BM25 floor is recorded, BM25 scores do not make a below-cosine-floor chunk usable. Tests may use a labelled test-only BM25 floor; that value is not the production floor. |

## 6. Domain concepts

| Concept | Meaning in this feature |
|---|---|
| Document chunk | Existing retrieval and citation unit |
| Semantic retrieval | Current `pgvector` cosine similarity search over `READY` chunks that have embeddings |
| Lexical retrieval | BM25 ranking of `READY` chunk text |
| Hybrid retrieval | Combination of the two ranked lists |
| RRF | Rank-based fusion of those lists |
| Usable evidence | A chunk that may be sent to the model because it meets the similarity floor or the evaluated BM25 floor. Until that BM25 floor is recorded, only the similarity floor can qualify a chunk. |

## 7. Domain rules and invariants

| ID | Rule | Source |
|---|---|---|
| DR-001 | Documents are available company-wide to support agents for search and answer assistance. | BR-005 |
| DR-002 | Generated answers must be based only on company documents. | BR-007 / INV-004 / TECH-005 |
| DR-003 | Insufficient evidence: clear cannot-answer, optional partial sources, no fabrication. | BR-008 |
| DR-004 | Successful answers always cite supporting company sources. | BR-009 / INV-005 |
| DR-005 | Only successfully processed (`READY`) documents may be used for retrieval or citation. | BR-010 / INV-006 |
| DR-006 | Authorization and document readiness are enforced on the server. | TECH-004 |
| DR-007 | Future tenant isolation and fine-grained ACL, if added later, must be enforceable on every retrieval path. This feature does not implement those filters. | FUT-001 / FUT-002; CON-002 / CON-003 |

## 8. Assumptions

| ID | Assumption |
|---|---|
| ASM-H01 | The search and citation unit remains the existing document chunk. |
| ASM-H02 | Chunking stays as it is today. |
| ASM-H03 | Agent questions are treated as ordinary text, not as query-parser syntax. |
| ASM-H04 | OpenAI calls remain mocked in automated tests. |
| ASM-H05 | ParadeDB Community is accepted for this feature under AGPL-3.0. Production hosting and replica limits remain operational constraints. |

## 9. Constraints

- Prisma schema/migration files may be authored during later implementation. Applying migrations requires explicit human approval (TECH-007).
- Docker image changes, volume recreation, and schema changes require explicit human approval. Q-H07 agrees the target image; it does not authorize applying that change in this spec step.
- Current local database contents are not important. A backup is not required for the ParadeDB image switch.
- Do not implement stemming or extra stopword configuration in this feature.
- Do not invent a BM25 threshold or treat BM25 scores as cosine similarities.
- Q-H10 is deferred. Do not ship an invented production BM25 floor.
- Design options and the task list belong in `plan.md` after requirements and validation are approved.

## 10. Approval record

- 2026-12-25: Human approved ParadeDB Community under AGPL-3.0.
- 2026-12-25: Human approved default `unicode_words` with no stemming and no extra stopword configuration.
- 2026-12-25: Human approved Q-H01 option A: ship BM25, current semantic search, and RRF together.
- 2026-12-26: Human agreed Q-H02 dual-floor usable-evidence rule.
- 2026-12-26: Human agreed Q-H09 BM25 threshold strategy and validation criteria. No numeric BM25 floor has been chosen (Q-H10).
- 2026-12-26: Human agreed Q-H03: BM25 match disjunction (any question token).
- 2026-12-26: Human agreed Q-H04: RRF `k` = 60, equal weights, 20 candidates per branch, final top-k = 5; retrieve, fuse, dual-floor, then select; do not pre-filter BM25-only candidates with the cosine floor. Values are configurable initial defaults and may be revisited after retrieval evaluation.
- 2026-12-26: Human agreed Q-H05: keep the current `pgvector` cosine query for the semantic branch.
- 2026-12-26: Human agreed Q-H06: backend-only delivery; existing Ask UI unchanged.
- 2026-12-26: Human agreed Q-H07: pin local Postgres to `paradedb/paradedb:0.28.4-pg16`. No backup required; current local data is not important.
- 2026-12-26: Human agreed Q-H08: add roadmap item P9-01 for hybrid retrieval.
- 2026-12-26: Human deferred Q-H10: no numeric BM25 floor until the judged evaluation; no invented stand-in floor.
- 2026-12-26: Human approved `requirements.md` and `validation.md`. Design in `plan.md` may start. Task list and implementation wait for later gates.
