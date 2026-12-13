# SupportDesk — Roadmap

> **Status:** Approved 2026-12-06  
> **Inputs:** Approved `domain-discovery.md`, approved `mission.md`, approved `tech-stack.md`  

> **Purpose:** Track development phases, features, dependencies, and progress for the initial simple scope.  
> **Delivery note:** Initial delivery is **backend-only**; frontend is scheduled later and is not required to complete Phases 1–4.

Completion of a roadmap item requires successful validation, human review, and integration into the main branch — not merely that code was written.

## 1. Delivery principles

- Deliver the simplest reliable product that satisfies the approved initial domain.
- One substantial feature at a time; dedicated branch + specs + TDD before implementation.
- Do not pull deferred future work (fine-grained ACL, multi-tenancy, manager role) into early phases.
- Confirm or approve tech-stack decisions before large implementation spend.

## 2. Phase overview

| Phase | Name | Goal | Status |
|---|---|---|---|
| 0 | Project foundation | Approved domain, mission, tech stack, and roadmap | Completed |
| 1 | Identity and roles | Company users with Administrator and Support Agent capabilities | Completed |
| 2 | Document management and processing | Admin upload/replace/remove; usable only after successful processing | Completed |
| 3 | Agent answer assistance | Grounded Q&A with citations and insufficient-evidence behaviour | Completed |
| 4 | Hardening and review | End-to-end API/domain validation against agreed scenarios; frontend polish later | Completed |

Future multi-tenant and fine-grained access work is intentionally **not** phased here beyond a placeholder reminder.

## 3. Phase 0 — Project foundation

| ID | Item | Depends on | Status | Notes |
|---|---|---|---|---|
| P0-01 | Domain discovery approved | — | Completed | DEC-010 (2026-12-06) |
| P0-02 | `mission.md` drafted and approved | P0-01 | Completed | Approved 2026-12-06 |
| P0-03 | `tech-stack.md` drafted and approved | P0-01 | Completed | Approved 2026-12-06: TS/Express/Prisma/PostgreSQL; tests via node:test + Supertest (Vitest adjusted); auth/LLM/frontend deferred as needed |
| P0-04 | `roadmap.md` drafted and approved | P0-02 | Completed | Approved 2026-12-06; backend-first delivery |

**Exit criteria:** Met — domain, mission, tech stack, and roadmap are approved for the initial backend-first scope.

## 4. Phase 1 — Identity and roles

| ID | Item | Depends on | Status | Notes |
|---|---|---|---|---|
| P1-01 | Choose/confirm auth approach | P0-03 | Completed | Email/password + JWT; seed admin; admin add/remove agents (hard delete) — specs approved 2026-12-06 |
| P1-02 | Company Administrator and Support Agent roles | P1-01 | Completed | Admin add/remove agents; roles enforced on API; human-tested endpoints; merged to `master` |
| P1-03 | Basic authenticated access to the application | P1-02 | Completed | Login + JWT + `/auth/me`; tests passing; human-tested endpoints; merged to `master` |

**Exit criteria:** Met — users authenticate with Administrator or Support Agent roles; role capability boundaries are enforceable server-side for subsequent phases.

## 5. Phase 2 — Document management and processing

| ID | Item | Depends on | Status | Notes |
|---|---|---|---|---|
| P2-01 | Administrator document add | P1-02 | Completed | Admin upload API; human-tested; merged to `master` |
| P2-02 | Document processing pipeline | P2-01 | Completed | Extract text + fixed-size chunks; embeddings deferred to Phase 3 |
| P2-03 | Availability only after successful processing | P2-02 | Completed | `READY` / `FAILED` / `PROCESSING`; only `READY` retrieval-eligible |
| P2-04 | Administrator replace/remove (any admin, any company doc) | P2-01 | Completed | Hard replace/delete; any admin; human-tested |
| P2-05 | Support agent denied document management | P1-02, P2-01 | Completed | Document APIs administrator-only; agent 403; human-tested |

**Exit criteria:** Met — admins can manage documents; agents cannot; only successfully processed documents are eligible for retrieval.

## 6. Phase 3 — Agent answer assistance

| ID | Item | Depends on | Status | Notes |
|---|---|---|---|---|
| P3-01 | Choose/confirm LLM + retrieval approach | P0-03, P2-03 | Completed | OpenAI embeddings + chat; pgvector; agent-only ask; embed before READY — specs approved 2026-12-13 |
| P3-02 | Agent question and retrieval over ready company documents | P2-03, P3-01 | Completed | `POST /answers`; READY-only retrieval; company-wide; human-tested; merged to `master` |
| P3-03 | Generated answer grounded only in company documents | P3-02 | Completed | Prompt + retrieved excerpts only; tests + live FAQ ask |
| P3-04 | Always cite supporting sources with answers | P3-03 | Completed | Sources with document/chunk identity and excerpt |
| P3-05 | Insufficient-evidence behaviour | P3-03 | Completed | Clear cannot-answer path; no fabrication; tested |

**Exit criteria:** Met — SCN-002, SCN-005, SCN-006, and SCN-007 covered at the product behaviour level in specs/tests and human-validated ask flows; merged to `master`.

## 7. Phase 4 — Hardening and review

| ID | Item | Depends on | Status | Notes |
|---|---|---|---|---|
| P4-01 | End-to-end validation of agreed domain scenarios | P3-05 | Completed | `tests/scenarios.test.ts` covers SCN-002–SCN-007; merged to `master` |
| P4-02 | API contract / developer usability polish for admin + agent flows | P3-05 | Completed | README env/examples/error shape; minimal code comments; merged to `master` |
| P4-03 | Documentation sync after implementation learnings | P4-01 | Completed | tech-stack repo context synced; roadmap updated after merge |

**Exit criteria:** Met — initial backend app is reviewable as a coherent whole against the approved mission; SCN suite + docs polish merged to `master`.

## 8. Explicitly later (not scheduled for initial delivery)

| ID | Item | Why deferred |
|---|---|---|
| LATER-01 | Multi-tenant company isolation | FUT-001 |
| LATER-02 | Fine-grained access / agent-owned documents | FUT-002 |
| LATER-03 | Manager/team lead role | Deferred in discovery |
| LATER-04 | Full membership/departure lifecycle (invite flows, suspension, auto-departure) | Q-005 partly narrowed: admin add/remove agents is in Phase 1; richer lifecycle still later |
| LATER-05 | Answer feedback and query history | Deferred for simple scope |

## 9. Progress summary

- **Completed:** Phase 0–4 initial backend delivery (P0–P4) — validated, human-reviewed/tested, merged to `master` (answers PR #2; hardening merged).
- **Next:** Frontend (deferred) or later items in §8 when scheduled.
- **Not started:** Frontend and LATER-01–LATER-05.

## 10. Relationship to other documents

- `mission.md` defines what “done” means for the product.
- `tech-stack.md` constrains how phases are implemented.
- `domain-discovery.md` supplies the rules each phase must preserve.
- Each substantial roadmap item still needs feature specs under `specs/` before implementation.
