# Document Management and Processing — Requirements

> **Roadmap:** Phase 2 (`P2-01`–`P2-05`)  
> **Branch:** `feature/documents`  
> **Status:** Approved 2026-12-10  
> **Delivery:** Backend API only

## 1. Problem

Administrators need to add, replace, and remove company documents. Those documents must be processed into text chunks and must not be treated as usable until processing succeeds. Support agents must not manage documents.

## 2. Scope

### In scope

- Administrator upload of a company document (`P2-01`).
- Processing: extract text and split into chunks (`P2-02`). Embeddings and retrieval stay in Phase 3.
- A document is eligible for later search/answers only after processing succeeds (`P2-03`, BR-010 / INV-006).
- Administrator replace and remove of any company document (`P2-04`, BR-006).
- Support agents denied document management, and denied Phase 2 document APIs entirely (`P2-05`, SCN-003).
- Administrator list and single-document metadata/status.

### Out of scope

- Frontend / UI.
- Embeddings, vector indexing, retrieval, and generated answers (Phase 3).
- Agent question/search APIs.
- Fine-grained document ACL, agent-owned uploads, selective sharing (FUT-002).
- Multi-tenant isolation.
- Version history, archival, and soft delete.
- A dedicated retry-processing endpoint.
- Document list/detail for Support Agents.
- OCR for scanned PDFs with no extractable text (treated as processing failure).

## 3. Agreed feature decisions (2026-12-10)

| Decision | Choice |
|---|---|
| Processing depth | Extract text and create chunks in Phase 2; embeddings/indexing in Phase 3 |
| Allowed types | PDF, plain text (`.txt`), and Markdown (`.md`) |
| Size limit | 10 MB per file |
| Replace | Overwrite content and reprocess; previous chunks discarded |
| Remove | Permanently delete the document and its chunks |
| Failed processing | Keep the document as `FAILED` (not usable); admin may replace or remove; no retry endpoint |
| Replace/remove while processing | Allowed: replace starts processing of the new file; remove deletes immediately |
| Admin visibility | List documents and get one document’s metadata and status |
| Agent visibility | Document APIs are administrator-only in Phase 2 |

## 4. Functional requirements

| ID | Requirement |
|---|---|
| FR-001 | An authenticated administrator can upload a document file. The stored record includes id, original filename, content type, size, uploader id, status, and timestamps. |
| FR-002 | Upload accepts only `.pdf`, `.txt`, and `.md` (by extension; MIME type checked when present). Other types are rejected with a validation error. |
| FR-003 | Upload rejects files larger than 10 MB with a validation error. |
| FR-004 | Upload rejects a missing file with a validation error. |
| FR-005 | After a successful upload is accepted, the document is stored and processing runs: extract text, then split into ordered chunks. |
| FR-006 | Document status is one of `PROCESSING`, `READY`, or `FAILED`. |
| FR-007 | A document is `READY` only after extraction and chunking succeed and at least one non-empty chunk exists. |
| FR-008 | Extraction failure, unreadable/corrupt content, or empty extracted text sets status `FAILED` and leaves the document not usable. |
| FR-009 | Only `READY` documents are eligible for later retrieval. `PROCESSING` and `FAILED` documents are not eligible. Phase 2 records this eligibility; search/answer APIs are Phase 3. |
| FR-010 | An authenticated administrator can list company documents with id, original filename, status, size, and timestamps. |
| FR-011 | An authenticated administrator can get one document’s metadata and status. Unknown id returns not found. Responses do not need to return full extracted text or chunk bodies in Phase 2. |
| FR-012 | An authenticated administrator can replace any company document by uploading a new file. The same validation rules apply. Previous extracted text and chunks are discarded; processing runs on the new file. |
| FR-013 | An authenticated administrator can remove any company document. The document and its chunks are permanently deleted. Unknown id returns not found. |
| FR-014 | Any administrator may replace or remove any company document, including one uploaded by another administrator. |
| FR-015 | Replace and remove are allowed while status is `PROCESSING`. |
| FR-016 | A Support Agent receives forbidden on all Phase 2 document routes. |
| FR-017 | Unauthenticated callers receive unauthorized on all Phase 2 document routes. |
| FR-018 | Document create/list/get/replace/remove responses never include password hashes or other auth secrets. |

## 5. Domain rules and invariants

| ID | Rule | Source |
|---|---|---|
| DR-001 | Only a company administrator may add a document. | BR-004 / DEC-004 |
| DR-002 | Only administrators may replace or remove documents; any administrator may do so for any company document. | BR-006 |
| DR-003 | Support agents do not add, replace, or remove documents. | INV-003 / SCN-003 |
| DR-004 | A document is usable for search/answers only after processing finishes successfully; not while processing or after failure. | BR-010 / INV-006 |
| DR-005 | Authorization is enforced on the server/API. | TECH-004 |
| DR-006 | Single-company initial scope; no per-document ACL. | DEC-004 |

## 6. Assumptions

| ID | Assumption |
|---|---|
| ASM-D01 | Original filename is stored for display; documents are identified by id. Duplicate filenames are allowed. |
| ASM-D02 | Processing may complete before the upload/replace HTTP response returns, as long as status is persisted and `READY` is set only after success. |
| ASM-D03 | Chunking may use a simple fixed-size split of extracted text; retrieval quality tuning belongs to Phase 3. |
| ASM-D04 | PDF text extraction uses embedded text only; image-only PDFs fail processing. |
| ASM-D05 | File bytes need not be retained after successful or failed processing if extracted text/chunks (or failure status) are stored; replace supplies a new file. |

## 7. Constraints

- Prisma schema/migration files may be authored during implementation. Applying migrations requires explicit human approval (TECH-007).
- New libraries for multipart upload or PDF extraction may be added only if needed for these requirements.

## 8. Approval record

Approved 2026-12-10 by the human developer (requirements). Plan and validation approved 2026-12-11.
