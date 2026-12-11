# Document Management and Processing — Validation

> **Status:** Approved 2026-12-11

## 1. Acceptance criteria

| ID | Criterion |
|---|---|
| AC-001 | An administrator can upload a valid `.txt`, `.md`, or `.pdf` and receive the document id and status. |
| AC-002 | After successful processing, status is `READY` and chunks exist for that document. |
| AC-003 | Unsupported type is rejected; no document is stored. |
| AC-004 | File larger than 10 MB is rejected; no document is stored. |
| AC-005 | Missing file is rejected. |
| AC-006 | Corrupt PDF or empty extractable text results in `FAILED`, not `READY`. |
| AC-007 | A `FAILED` or `PROCESSING` document is not retrieval-eligible; a `READY` document is. |
| AC-008 | An administrator can list documents and get one document’s metadata and status. |
| AC-009 | An administrator can replace any company document; previous chunks are gone; the new file is processed. |
| AC-010 | An administrator can remove any company document; later get returns not found; chunks are gone. |
| AC-011 | Administrator B can replace or remove a document uploaded by administrator A. |
| AC-012 | Replace and remove succeed while a document is `PROCESSING` if that state can be observed; otherwise replace/remove of an existing document still succeeds. |
| AC-013 | A Support Agent receives 403 on document routes. |
| AC-014 | Unauthenticated requests receive 401 on document routes. |
| AC-015 | Existing auth and agent tests still pass. |

## 2. Test scenarios

| ID | Scenario | Expected result |
|---|---|---|
| TS-001 | Admin uploads a `.txt` with text | 201/200; eventually or immediately `READY` |
| TS-002 | Admin uploads a `.md` with text | 201/200; `READY` after processing |
| TS-003 | Admin uploads a text-based `.pdf` | 201/200; `READY` after processing |
| TS-004 | Admin uploads `.docx` or other unsupported type | 400 |
| TS-005 | Admin uploads a file over 10 MB | 400 |
| TS-006 | Admin upload with no file | 400 |
| TS-007 | Admin uploads empty `.txt` | Stored as `FAILED` (or 400 if treated as invalid content); not `READY` |
| TS-008 | Admin uploads invalid PDF bytes named `.pdf` | `FAILED`; not retrieval-eligible |
| TS-009 | Admin lists documents | 200; includes uploaded documents and statuses |
| TS-010 | Admin gets document by id | 200 with metadata and status |
| TS-011 | Admin gets unknown id | 404 |
| TS-012 | Admin replaces a document with a new valid `.txt` | 200; `READY`; old chunks replaced |
| TS-013 | Admin removes a document | 204/200; subsequent get 404 |
| TS-014 | Admin removes unknown id | 404 |
| TS-015 | Second administrator replaces/removes the first’s document | Success |
| TS-016 | Support Agent calls POST/GET/PUT/DELETE `/documents` | 403 |
| TS-017 | No token on document routes | 401 |
| TS-018 | Agent token on document routes | 403 |

## 3. Edge / failure cases

- Filename with mixed-case extension (`.PDF`, `.TXT`) is accepted if type is otherwise valid.
- Replace with an invalid type leaves the previous document unchanged and returns 400.
- Replace unknown id returns 404.
- Path-like filenames are stored as provided names only; they must not write outside the intended persistence path.

## 4. Regression / integration checks

- `GET /health`, login, `/auth/me`, and agent create/remove still work.
- Tests that need schema changes run only after the human has applied the Phase 2 migration.

## 5. Definition of done

- Specs approved.
- Tests written first and passing for AC-001–AC-015.
- Human applies migrations when asked.
- Human review of the implementation on `feature/documents`.
- Roadmap Phase 2 items updated after merge authorization.
