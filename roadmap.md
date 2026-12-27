# SupportDesk — Roadmap

> **Status:** Updated 2026-12-19 (Phase 7 pages and custom-prompt work merged; P7-06 docs sync in progress)  
> **Inputs:** Approved `domain-discovery.md`, approved `mission.md`, approved `tech-stack.md`  

> **Purpose:** Track development phases, features, dependencies, and progress for the initial simple scope.  
> **Delivery note:** Phases 0–4 delivered the **backend API**. Phases 5–7 deliver the **frontend SPA dashboard** against that API. Human owns commits and remote pushes (batch-wise).

Completion of a roadmap item requires successful validation, human review, and integration into the main branch — not merely that code was written.

## 1. Delivery principles

- Deliver the simplest reliable product that satisfies the approved initial domain.
- One substantial feature at a time; dedicated branch + specs + TDD before implementation (frontend requirements follow the flow → sitemap → page IA → design system sequence below).
- Do not pull deferred future work (fine-grained ACL, multi-tenancy, manager role) into early phases.
- Confirm or approve tech-stack decisions before large implementation spend.
- Frontend does not re-implement authorization or grounding rules; the API remains the source of enforcement.

## 2. Phase overview

| Phase | Name | Goal | Status |
|---|---|---|---|
| 0 | Project foundation | Approved domain, mission, tech stack, and roadmap | Completed |
| 1 | Identity and roles | Company users with Administrator and Support Agent capabilities | Completed |
| 2 | Document management and processing | Admin upload/replace/remove; usable only after successful processing | Completed |
| 3 | Agent answer assistance | Grounded Q&A with citations and insufficient-evidence behaviour | Completed |
| 4 | Hardening and review | End-to-end API/domain validation against agreed scenarios | Completed |
| 5 | Frontend UX requirements | User flows → sitemap → page information arrangement | Completed |
| 6 | Frontend design system | shadcn baseline + palette, fonts, spacing, responsiveness | Completed |
| 7 | Frontend implementation | React + Vite TypeScript SPA against the existing API | In progress |
| 8 | Admin custom prompt | Company custom prompt appended to a fixed core answer prompt; admin Settings UI | Completed |
| 9 | Hybrid retrieval | BM25 lexical search + current semantic search + RRF, with dual-floor evidence | In progress |

Future multi-tenant and fine-grained access work is intentionally **not** phased here beyond a placeholder reminder (§13).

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

## 8. Phase 5 — Frontend UX requirements

Requirements work before UI code. Capture under `specs/` (for example `specs/frontend-ux/`) and obtain explicit human approval before Phase 6.

| ID | Item | Depends on | Status | Notes |
|---|---|---|---|---|
| P5-01 | List user flows for Administrator and Support Agent | P4-03, tech-stack frontend approval | Completed | Approved 2026-12-14; includes `GET /agents` |
| P5-02 | Derive sitemap (pages/screens) from the flows | P5-01 | Completed | Approved 2026-12-14; admin home Documents, agent home Ask |
| P5-03 | Define information arrangement per page | P5-02 | Completed | Approved 2026-12-14 in `specs/frontend-ux/requirements.md` |
| P5-04 | Human approval of flows, sitemap, and page IA | P5-03 | Completed | Phase 5 UX package approved 2026-12-14 |

**Exit criteria:** Met — approved user flows, sitemap, and per-page information arrangement for the initial dashboard.

## 9. Phase 6 — Frontend design system

| ID | Item | Depends on | Status | Notes |
|---|---|---|---|---|
| P6-01 | Establish shadcn/ui baseline in the planned `frontend/` app | P5-04 | Completed | Spec approved; wired at Phase 7 scaffold |
| P6-02 | Finalize visual tokens | P6-01 | Completed | Zinc + teal accent; IBM Plex (free); see `specs/frontend-design-system/` |
| P6-03 | Human approval of design system | P6-02 | Completed | Approved 2026-12-14 |

**Exit criteria:** Met — approved design system ready to apply in `frontend/`.

## 10. Phase 7 — Frontend implementation

Implement the approved sitemap against the existing API. Prefer batches that map cleanly to flows/pages; human commits and pushes.

| ID | Item | Depends on | Status | Notes |
|---|---|---|---|---|
| P7-01 | Scaffold React + Vite TypeScript SPA (`frontend/`) | P6-03 (or P6-01 if scaffold pulled earlier) | Completed | Vite + Tailwind + theme wired; proxy to API; build passes; merged to `master` |
| P7-02 | Auth shell — login, session/JWT handling, role-aware routing | P7-01, P5-04 | Completed | Login, `/auth/me` resume, role nav, sign out; merged to `master` |
| P7-03 | Administrator — agent management UI | P7-02 | Completed | List/add/remove via `GET/POST/DELETE /agents`; merged to `master` |
| P7-04 | Administrator — document management UI | P7-02 | Completed | List/upload/detail/replace/remove with status badges; merged to `master` |
| P7-05 | Support Agent — ask / answer UI with sources and insufficient-evidence | P7-02 | Completed | Ask page with answered + insufficient_evidence; merged to `master` |
| P7-06 | Frontend hardening and docs sync | P7-03, P7-04, P7-05 | In progress | Specs approved 2026-12-19 on `feature/docs-sync`; complete only after review, merge, and post-merge validation |

**Exit criteria:** Approved dashboard covers admin and agent flows from Phase 5 against the live API; role boundaries and grounding behaviour remain correct server-side. Phase 7 is not marked complete until P7-06 is merged.

## 11. Phase 8 — Admin custom prompt (post–Phase 7)

Delivered after the initial dashboard. Specs: `specs/admin-config/`.

| ID | Item | Depends on | Status | Notes |
|---|---|---|---|---|
| P8-01 | Admin custom-prompt API and core+custom composition on ask | P3-05 | Completed | `GET/PUT /settings/custom-prompt`, reset; core prompt server-only; merged to `master` |
| P8-02 | Administrator Settings UI for custom prompt | P7-02, P8-01 | Completed | `/settings`; Save and Reset; agents denied; merged to `master` |

**Exit criteria:** Met — administrators can save/reset a custom prompt; asks compose the fixed core prompt with that custom text; core is not editable or returned by Settings.

## 12. Phase 9 — Hybrid retrieval (post–Phase 8)

Add BM25 lexical retrieval beside the current `pgvector` semantic search and fuse the ranked lists with RRF. Specs: `specs/hybrid-search/`.

| ID | Item | Depends on | Status | Notes |
|---|---|---|---|---|
| P9-01 | Hybrid retrieval: ParadeDB BM25, current semantic search, and RRF | P3-02, P8-01 | In progress | Requirements and validation approved 2026-12-26. Design and task list approved 2026-12-27. Task 2 complete, awaiting review. Migration authored, not applied. Numeric BM25 floor deferred until judged evaluation. Complete only after validation, human review, and merge |

**Exit criteria:** Ask uses the approved hybrid retrieval path; READY-only, citations, and insufficient-evidence rules remain intact; existing Ask UI and `POST /answers` response shape stay unchanged.

## 13. Explicitly later (not scheduled for initial delivery)

| ID | Item | Why deferred |
|---|---|---|
| LATER-01 | Multi-tenant company isolation | FUT-001 |
| LATER-02 | Fine-grained access / agent-owned documents | FUT-002 |
| LATER-03 | Manager/team lead role | Deferred in discovery |
| LATER-04 | Full membership/departure lifecycle (invite flows, suspension, auto-departure) | Q-005 partly narrowed: admin add/remove agents is in Phase 1; richer lifecycle still later |
| LATER-05 | Answer feedback and query history | Deferred for simple scope |

## 14. Progress summary

- **Completed:** Phases 0–6; P7-01–P7-05; Phase 8 custom-prompt API and Settings UI (all merged to `master`).
- **In progress:** P7-06 docs sync on `feature/docs-sync` (this branch); P9-01 hybrid-retrieval specs on `feature/hybrid-search`.
- **Next:** Human approval of `specs/hybrid-search/` requirements and validation. P7-06 still needs human review, merge, and post-merge validation before Phase 7 is marked complete.
- **Not started:** LATER-01–LATER-05.

## 15. Relationship to other documents

- `mission.md` defines what “done” means for the product.
- `tech-stack.md` constrains how phases are implemented (including React + Vite SPA and shadcn).
- `domain-discovery.md` supplies the rules each phase must preserve.
- Each substantial roadmap item still needs feature specs under `specs/` before implementation.
