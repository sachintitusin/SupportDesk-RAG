# Frontend hardening and docs sync — Requirements

> **Roadmap:** P7-06  
> **Branch:** `feature/docs-sync`  
> **Status:** Approved 2026-12-19  
> **Delivery:** Documentation sync and light factual hardening notes only

## 1. Problem

Phase 7 pages, custom-prompt backend, and Settings UI are merged to `master`, but several project documents still describe older progress. P7-06 is frontend hardening and docs sync so the living docs match the integrated product.

## 2. Scope

### In scope

- Sync `roadmap.md` with work already merged to `master` (Phases 0–7 pages; custom-prompt backend + Settings UI).
- Record the merged admin custom-prompt feature on the roadmap (post–Phase 7), without treating docs-sync itself as complete before this branch is merged.
- Correct stale repository-status wording in root `README.md`, `tech-stack.md`, and `mission.md` where it still implies frontend is unfinished.
- Keep `frontend/README.md` and `backend/README.md` consistent with current routes/settings (Settings already documented; patch only if a gap remains).
- After this branch is implemented: human review. Roadmap may show P7-06 / Phase 7 as complete only after merge authorization and post-merge validation on `master`.

### Out of scope

- New product features, UI redesign, or API behaviour changes.
- Frontend test-runner introduction (tech-stack still lists this as an open decision; do not invent a runner in P7-06).
- Multi-tenancy, ACL, answer history, or other LATER items.
- Rewriting `domain-discovery.md` unless a factual contradiction with approved custom-prompt behaviour is required; if a short note is needed, it must stay consistent with approved `specs/admin-config/` and not invent new domain rules.
- Marking P7-06 complete in the same commit series before human merge.

## 3. Functional requirements

| ID | Requirement |
|---|---|
| FR-001 | `roadmap.md` header status, Phase 7 table, and progress summary match merged `master` state for P7-01–P7-05. |
| FR-002 | `roadmap.md` records the merged custom-prompt work (backend API + admin Settings UI) as delivered on `master`. |
| FR-003 | P7-06 remains not-complete on this branch until human review; after merge, a follow-up on `master` may mark P7-06 and Phase 7 complete. |
| FR-004 | Root `README.md` no longer says frontend page implementation is in progress on a frontend branch. |
| FR-005 | `tech-stack.md` repository context / purpose no longer says frontend is only scheduled. |
| FR-006 | `mission.md` no longer implies the dashboard is still waiting for frontend phases if the SPA is already the delivery surface. |
| FR-007 | Docs do not claim tests or reviews that were not run. |
| FR-008 | No application behaviour, authz, or grounding rules change in this item. |

## 4. Assumptions

| ID | Assumption |
|---|---|
| ASM-D01 | `master` at branch start includes PR #5 (frontend SPA), PR #6 (admin-config API), and PR #7 (admin-config-fe Settings UI). |
| ASM-D02 | Human will review the doc diff and authorize merge. |
| ASM-D03 | Post-merge: `npm test` in `backend/` and `npm run build` in `frontend/` as system-level checks, plus a brief live-dashboard smoke if the human wants it. |

## 5. Approval record

Approved 2026-12-19 by the human developer.
