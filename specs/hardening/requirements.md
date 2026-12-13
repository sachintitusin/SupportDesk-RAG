# Hardening and Review — Requirements

> **Roadmap:** Phase 4 (`P4-01`–`P4-03`)  
> **Branch:** `feature/hardening`  
> **Status:** Approved 2026-12-13  
> **Delivery:** Backend API only (no frontend)

## 1. Problem

Phases 1–3 delivered auth, documents, and grounded answers. The initial backend product still needs an explicit end-to-end check against agreed domain scenarios, light API/developer usability polish, and documentation sync so the system is reviewable as a coherent whole.

## 2. Scope

### In scope

- End-to-end validation mapped to SCN-002–SCN-007 (`P4-01`).
- API contract / developer usability polish for admin + agent flows (`P4-02`).
- Minimal code comments on non-obvious backend modules (`P4-02`).
- Documentation sync after implementation learnings (`P4-03`).

### Out of scope

- Frontend / UI.
- Swagger / OpenAPI UI (README examples are sufficient for this phase).
- New product features (feedback history, multi-tenancy, fine-grained ACL, manager role).
- Changing approved grounding/citation/role rules.
- Performance optimization of OpenAI latency.
- Production deployment / CI platform setup beyond keeping `npm test` green.
- Commenting every line, JSDoc noise, emoji, or decorative banners.

## 3. Agreed feature decisions (2026-12-13)

| Decision | Choice |
|---|---|
| Phase 4 packaging | All of P4-01, P4-02, and P4-03 in this branch/spec package |
| Scenario validation | Automated suite that maps SCN-002–SCN-007; reuse existing behaviour; add gaps only where missing |
| API polish | Documentation and small consistency fixes only; no new endpoints unless a contract hole blocks review |
| Code comments | Minimal, plain comments on non-obvious behaviour only; human tone; no emojis |
| Docs sync | Update outdated project docs (especially stale `tech-stack.md` context); touch `mission.md` / `domain-discovery.md` only if a real inconsistency is found |

## 4. Functional requirements

| ID | Requirement |
|---|---|
| FR-001 | An automated scenario suite documents and verifies SCN-002: agent can obtain answer assistance from admin-added READY company documents. |
| FR-002 | The suite verifies SCN-003: support agent cannot add, replace, or remove documents (403). |
| FR-003 | The suite verifies SCN-004: a second administrator can replace or remove a document uploaded by another administrator. |
| FR-004 | The suite verifies SCN-005: when evidence is insufficient, response is cannot-answer / insufficient evidence without a fabricated successful answer. |
| FR-005 | The suite verifies SCN-006: a successful answer includes supporting source citations. |
| FR-006 | The suite verifies SCN-007: PROCESSING and FAILED documents are not retrieved or cited. |
| FR-007 | Backend README documents setup (Docker/`pgvector`, env vars including OpenAI, migrate, seed, test, pgAdmin) and the main admin + agent API flows with example requests/responses shapes. |
| FR-008 | Error responses for the main flows remain JSON `{ "error": "..." }` (or the existing documented shape) and are described in README where helpful. |
| FR-009 | Embedding/processing failure reasons exposed to administrators remain actionable enough for review (at least the existing `failureReason` field); improve logging or reason text only if a clear gap is found during polish. |
| FR-010 | Core backend modules get minimal plain-language comments where behaviour is non-obvious (authz boundaries, document processing/`READY`, embedding storage, retrieval, grounding/insufficient-evidence). Do not comment obvious code. No emojis. |
| FR-011 | Project docs that are factually stale after Phases 1–3 are updated (minimum: `tech-stack.md` repository-context wording if still claiming no application source). |
| FR-012 | `roadmap.md` Phase 4 items are marked complete only after validation, human review, and merge to `master`. |

## 5. Domain rules and invariants

| ID | Rule | Source |
|---|---|---|
| DR-001 | Preserve BR-004–BR-010 and INV-003–INV-006; hardening must not weaken them. | domain-discovery |
| DR-002 | SCN-002–SCN-007 expected outcomes remain the acceptance bar for e2e validation. | domain-discovery scenarios |
| DR-003 | No speculative multi-tenant or ACL work. | TECH-001–TECH-003 |

## 6. Assumptions

| ID | Assumption |
|---|---|
| ASM-H01 | Existing auth/documents/answers tests already cover much of SCN-002–SCN-007; Phase 4 adds an explicit scenario-mapped suite and fills only real gaps. |
| ASM-H02 | OpenAI remains mocked in automated tests; live OpenAI is optional human confirmation, not a CI requirement. |
| ASM-H03 | No new Prisma migrations are required unless polish discovers a schema defect. |

## 7. Constraints

- TECH-007: do not apply migrations without explicit human approval.
- Do not commit secrets (`.env`).
- Keep changes minimal and review-oriented.

## 8. Approval record

Requirements, plan, and validation approved 2026-12-13 by the human developer.
