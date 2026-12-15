# Admin custom prompt configuration — Validation

> **Status:** Approved 2026-12-15  
> **Branch:** `feature/admin-config` (backend); UI checks deferred to `feature/admin-config-fe`

## 1. Acceptance criteria (backend)

| ID | Criterion | Maps to |
|---|---|---|
| AC-001 | Administrator can get current custom prompt only (empty before any save); response does not include core. | FR-001, FR-007 |
| AC-002 | Administrator can save a non-empty custom prompt; following agent ask system message contains core **and** that text. | FR-002, FR-008 |
| AC-003 | Administrator can save an empty custom prompt; ask system message is core only. | FR-002 |
| AC-004 | Reset clears custom prompt immediately; GET shows empty; ask uses core only. | FR-003 |
| AC-005 | Over-max-length save is rejected; previous value unchanged. | FR-004 |
| AC-006 | Support Agent on settings routes receives 403. | FR-005 |
| AC-007 | Unauthenticated settings requests receive 401. | FR-006 |
| AC-008 | Settings API never returns or changes the core prompt text. | FR-007 |
| AC-009 | Every ask composition includes the core (asserted via composed prompt to the fake LLM). | FR-008, FR-012 |
| AC-010 | Existing auth, documents, and answers tests still pass (regression). | — |

UI criteria FR-009 / FR-010 are validated on `feature/admin-config-fe`.

## 2. Test scenarios (backend)

| ID | Scenario | Expected result |
|---|---|---|
| TS-001 | Admin GET with no prior custom prompt | 200; `customPrompt` empty; body has no core prompt field/text |
| TS-002 | Admin PUT custom prompt with tone/hardness text | 200; GET returns that `customPrompt` only |
| TS-003 | Admin PUT `customPrompt: ""` | 200; empty; ask system = core only |
| TS-004 | Admin reset after custom save | 200; `customPrompt` `""`; ask system = core only |
| TS-005 | Admin PUT over max length | 400; previous value unchanged |
| TS-006 | Agent token on GET/PUT/reset | 403 |
| TS-007 | No token on settings routes | 401 |
| TS-008 | Agent asks after custom prompt saved | Fake LLM system content includes core **and** custom prompt |
| TS-009 | Agent asks with empty custom prompt | Fake LLM system content includes core only |
| TS-010 | Client sends a core override field in PUT body | Core unchanged; custom prompt updated only if otherwise valid |
| TS-011 | Core constant includes JSON shape, IR-only, and safety language | Asserted via code/constant or composed ask prompt |

## 3. Edge / failure cases

- Concurrent admin saves → last write wins.
- Missing settings row → treat custom prompt as empty; ask still gets core.
- Model ignores core → existing JSON parse fallback.

## 4. Regression / integration checks

- `POST /answers` response shapes unchanged.
- Document READY/retrieval rules unchanged.
- Human applies migration before relying on renamed column in a live DB.

## 5. Definition of done (this branch)

- Specs approved; backend tests passing for AC-001–AC-010.
- Human applies migration when asked.
- Human review of backend on `feature/admin-config`.
- Frontend tracked separately on `feature/admin-config-fe`.
