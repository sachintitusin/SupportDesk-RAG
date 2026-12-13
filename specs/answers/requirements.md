# Agent Answer Assistance — Requirements

> **Roadmap:** Phase 3 (`P3-01`–`P3-05`)  
> **Branch:** `feature/answers`  
> **Status:** Approved 2026-12-13  
> **Delivery:** Backend API only

## 1. Problem

Support agents need to ask a customer-related question, retrieve relevant content from successfully processed company documents, and review an AI-generated answer with supporting sources — or a clear cannot-answer response when evidence is insufficient. Answers must not rely on general model knowledge outside those documents.

## 2. Scope

### In scope

- Confirm LLM + retrieval approach (`P3-01`).
- Agent question API with retrieval over `READY` company documents only (`P3-02`, BR-005, BR-010).
- Generated answers grounded only in retrieved company document content (`P3-03`, BR-007 / INV-004).
- Always cite supporting sources with a successful answer (`P3-04`, BR-009 / INV-005).
- Insufficient-evidence behaviour: clear cannot-answer, optional partial sources, no fabrication (`P3-05`, BR-008).
- Extend document processing so chunk embeddings are created before a document becomes `READY`.
- Store embeddings and perform vector similarity search (`pgvector`).

### Out of scope

- Frontend / UI.
- Administrator use of the ask/answer API (agents only in this phase).
- Automatic backfill of embeddings for existing documents (human will remove and re-upload).
- Answer feedback, query/answer history persistence (LATER-05).
- Fine-grained document ACL, multi-tenancy.
- Hybrid keyword + vector search.
- OCR, streaming responses, multi-turn conversation sessions.

## 3. Agreed feature decisions (2026-12-12)

| Decision | Choice |
|---|---|
| Retrieval | OpenAI embeddings + PostgreSQL `pgvector` similarity search |
| Generation | OpenAI chat completions (same API key as embeddings) |
| Ask API access | Support Agents only |
| When to embed | During document processing; `READY` only after embeddings succeed |
| Existing documents | No backfill; remove current docs and re-upload after this feature |
| Citation | Always present with a successful answer; document identity + chunk excerpt |
| History | Do not persist Q&A history in this phase |

## 4. Functional requirements

| ID | Requirement |
|---|---|
| FR-001 | An authenticated Support Agent can submit a natural-language question and receive an answer response. |
| FR-002 | Administrators receive forbidden on the ask/answer route(s). |
| FR-003 | Unauthenticated callers receive unauthorized on the ask/answer route(s). |
| FR-004 | Retrieval uses only chunks belonging to documents with status `READY`. `PROCESSING` and `FAILED` documents are never retrieved or cited. |
| FR-005 | Document processing (upload/replace) embeds each chunk after text extraction and chunking. A document becomes `READY` only when extraction, chunking, and embedding all succeed and at least one embedded chunk exists. |
| FR-006 | Embedding or OpenAI failures during processing set document status `FAILED` (not `READY`) and leave the document not retrieval-eligible. |
| FR-007 | Generated answers must be produced only from retrieved company chunk content supplied to the model; the system must instruct/constrain the model not to use general knowledge outside that evidence. |
| FR-008 | When the system produces a successful answer, the response always includes one or more supporting sources (document id, original filename, chunk index and/or id, and a content excerpt). |
| FR-009 | When retrieved evidence is insufficient to answer, the response clearly states that it cannot answer from available company documents, does not fabricate an answer body as if it were supported, and may include any partial sources that were retrieved. |
| FR-010 | An empty or whitespace-only question is rejected with a validation error. |
| FR-011 | Ask/answer responses never include password hashes, API keys, or other secrets. |
| FR-012 | Company-wide access: any Support Agent may ask against any `READY` company document (no per-document ACL). |

## 5. Domain rules and invariants

| ID | Rule | Source |
|---|---|---|
| DR-001 | Documents are available company-wide to support agents for search and answer assistance. | BR-005 |
| DR-002 | Generated answers must be based only on company documents, not general AI knowledge outside those documents. | BR-007 / INV-004 / TECH-005 |
| DR-003 | Insufficient evidence: clear cannot-answer, optional partial sources, no fabrication. | BR-008 |
| DR-004 | Successful answers always cite supporting company sources. | BR-009 / INV-005 |
| DR-005 | Only successfully processed (`READY`) documents may be used for retrieval or citation. | BR-010 / INV-006 |
| DR-006 | Authorization is enforced on the server/API. | TECH-004 |
| DR-007 | Support agents do not manage documents; only agents (not admins) use the ask API in this phase. | INV-003; P3-01 decision |

## 6. Assumptions

| ID | Assumption |
|---|---|
| ASM-A01 | Embedding model: OpenAI `text-embedding-3-small`. |
| ASM-A02 | Chat model: OpenAI `gpt-4o-mini` (or equivalent small chat model via env override). |
| ASM-A03 | Retrieval returns a fixed top‑k of nearest chunks (default k = 5), filtered by a minimum similarity floor; below-floor or empty results drive insufficient-evidence behaviour. Exact k and floor may be env-configurable. |
| ASM-A04 | OpenAI calls are mocked/stubbed in automated tests; live API calls are for human/manual verification. |
| ASM-A05 | Question/answer pairs are not stored; only the synchronous HTTP response matters for this phase. |
| ASM-A06 | Prisma may store embeddings via a supported vector type or raw SQL/`Unsupported` as needed for `pgvector`. |
| ASM-A07 | Existing Phase 2 documents without embeddings will be deleted by the human before or during rollout; the product does not auto-migrate them. |

## 7. Constraints

- Prisma schema/migration files may be authored during implementation. Applying migrations requires explicit human approval (TECH-007).
- `OPENAI_API_KEY` (and optional model overrides) via environment; never commit secrets (TECH-006).
- Prefer the simplest reliable design that upholds grounding and citation rules.
- Docker PostgreSQL must enable the `pgvector` extension (migration or init).

## 8. Approval record

P3-01 decisions approved 2026-12-12 by the human developer. Requirements, plan, and validation approved 2026-12-13.
