# Frontend hardening and docs sync — Validation

> **Status:** Approved 2026-12-19  
> **Branch:** `feature/docs-sync`

## 1. Acceptance criteria

| ID | Criterion | Maps to |
|---|---|---|
| AC-001 | `roadmap.md` no longer claims Phase 5 is the latest status or that Phase 7 pages are still pending merge. | FR-001 |
| AC-002 | `roadmap.md` lists merged custom-prompt backend and Settings UI as completed delivery. | FR-002 |
| AC-003 | P7-06 is not marked Completed on this branch. | FR-003 |
| AC-004 | Root README no longer says frontend implementation is in progress on a branch. | FR-004 |
| AC-005 | `tech-stack.md` does not describe the frontend as only scheduled. | FR-005 |
| AC-006 | `mission.md` dashboard wording matches a delivered SPA. | FR-006 |
| AC-007 | Diff is documentation-only; no `frontend/src` or `backend/src` behaviour changes. | FR-008 |

## 2. Checks

- Search docs for stale phrases such as “page implementation is in progress”, “frontend scheduled”, “pending human review/merge” for work already on `master`.
- Confirm Settings routes remain documented in `frontend/README.md` and custom-prompt endpoints in `backend/README.md`.

## 3. Post-merge (on `master`, after human merge)

- `npm test` in `backend/` (if environment available).
- `npm run build` in `frontend/`.
- Then mark P7-06 / Phase 7 complete on the roadmap if the human agrees the exit criteria are met.

## 4. Definition of done (this branch)

- Specs approved.
- AC-001–AC-007 met in the doc updates.
- Human review of `feature/docs-sync`.
- P7-06 completion only after merge and post-merge validation.
