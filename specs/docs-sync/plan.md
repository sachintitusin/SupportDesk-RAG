# Frontend hardening and docs sync — Plan

> **Status:** Approved 2026-12-19  
> **Branch:** `feature/docs-sync`  
> **Depends on:** This feature’s `requirements.md`

## 1. Approach

On `feature/docs-sync`, update living docs only. No SPA or API behaviour changes.

## 2. Affected files

| File | Change |
|---|---|
| `roadmap.md` | Fresh status date; P7-01–P7-05 already Completed; add custom-prompt items; P7-06 in progress until post-merge; fix §12 summary |
| `README.md` | “What’s here today” and “What’s next” match merged SPA + Settings |
| `tech-stack.md` | Purpose/context: frontend SPA exists and is delivered for initial UI; Phase 6 theme already finalized |
| `mission.md` | Success/dashboard sentence if still future-tense about frontend phases |
| `frontend/README.md` / `backend/README.md` | Only if a remaining inconsistency is found |
| `specs/docs-sync/*` | This package |

## 3. Proposed roadmap updates (illustrative)

- Keep P7-01–P7-05 **Completed**.
- Add post–Phase 7 rows, for example:
  - `P7-07` Admin custom-prompt API (backend) — Completed (merged)
  - `P7-08` Admin Settings UI — Completed (merged)
- P7-06 stays **In progress** on this branch.
- Do **not** mark Phase 7 Completed until P7-06 is merged.

## 4. Implementation steps (after spec approval)

1. Apply the doc edits.
2. Re-read mission / roadmap / READMEs for remaining stale claims.
3. Optional: `backend` `npm test` and `frontend` `npm run build` as regression (no behaviour change expected).
4. Present for human review. Do not mark P7-06 complete until merge.

## 5. Non-goals

- Do not add frontend tests in this item.
- Do not change custom-prompt behaviour.
- Do not push.
