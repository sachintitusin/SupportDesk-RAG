# Hardening and Review — Plan

> **Status:** Approved 2026-12-13  
> **Depends on:** This feature’s `requirements.md`; Phases 1–3 merged on `master`

## 1. Approach

On `feature/hardening`:

1. Add a scenario-mapped automated suite for SCN-002–SCN-007 (`P4-01`).
2. Polish developer-facing API docs, small consistency gaps, and minimal code comments (`P4-02`).
3. Sync stale project documentation (`P4-03`).
4. Leave roadmap Phase 4 completion until after merge to `master`.

## 2. Affected components

| Component | Change |
|---|---|
| `backend/tests/scenarios.test.ts` (new) or similar | Explicit SCN-002–SCN-007 suite |
| `backend/package.json` | Include new test file in `npm test` |
| `backend/README.md` | Example admin/agent flows; env and setup clarity |
| `backend/src/**` (selected modules) | Minimal comments on non-obvious paths only |
| `tech-stack.md` | Fix outdated repo-context; confirm LLM row already approved |
| `mission.md` / `domain-discovery.md` | Only if inconsistency found |
| `roadmap.md` | Update after merge (not in feature commit unless agreed) |

## 3. Proposed design

### P4-01 Scenario suite

- One describe block (or clearly named tests) labeled with SCN-002…SCN-007.
- Use existing helpers + fake LLM; no live OpenAI.
- Prefer one coherent flow where practical (admin uploads → agent asks → admin B replaces → agent denied on documents → insufficient evidence → non-READY exclusion).
- Reuse behaviour already proven; assert scenario outcomes explicitly so review can map tests → domain scenarios.

### P4-02 API polish

- README: setup, env table (including `OPENAI_*` / retrieval settings), endpoint table, short curl examples for login, create agent, upload document, ask question.
- Confirm error JSON shape consistency on primary routes; fix only clear inconsistencies.
- Optional: log embedding failures server-side for operator debugging (without leaking secrets into API responses).
- Code comments: short, plain notes where a reader might otherwise miss intent (for example role guards, why `READY` requires embeddings, retrieval filter, grounding / insufficient-evidence mapping). Prefer a few comments over many. No emojis, no section banners, no restating the next line of code.

### P4-03 Docs sync

- Update `tech-stack.md` §1 if it still claims the backend has no application source.
- Confirm mission/domain still match implemented behaviour; patch only factual drift.
- Do not mark Phase 4 complete in `roadmap.md` until post-merge on `master`.

## 4. Implementation steps (after spec approval)

1. Write scenario tests (TDD where new assertions are needed); run suite.
2. Apply README / small polish fixes and minimal code comments.
3. Sync project docs.
4. Run full `npm test`.
5. Human review → merge → then roadmap Phase 4 completion commit on `master`.

## 5. Dependencies and technical choices

| Item | Choice |
|---|---|
| Tests | Existing `node:test` + Supertest + fake LLM |
| Scope control | No new product features; polish + validation only |

## 6. Risks / non-goals

- Do not re-litigate Phase 3 model/provider choices.
- Do not add frontend.
- Do not require live OpenAI in CI.
