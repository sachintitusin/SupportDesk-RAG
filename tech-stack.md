# SupportDesk — Tech Stack

> **Status:** Approved 2026-12-06; frontend choices approved 2026-12-13  
> **Inputs:** Approved domain understanding, approved `mission.md` / `roadmap.md`, human confirmation of backend baseline, test runner, and frontend stack  
> **Purpose:** Record technology choices, architecture direction, and technical constraints for the product (backend API and initial SPA dashboard delivered).

## 1. Current repository context

The repository holds specification-driven project documentation, a working `backend/` Express API (auth/roles, document processing with embeddings, and grounded agent answers), and a `frontend/` React + Vite TypeScript SPA dashboard.

Local development uses PostgreSQL 16 in Docker from pinned `paradedb/paradedb:0.28.4-pg16`, which provides `pgvector` and ParadeDB `pg_search`. Feature work continues under `specs/` with dedicated branches. Commits and remote pushes are owned by the human developer (batch-wise as preferred).

## 2. Approved technology choices

| Area | Choice | Status | Decide when | Notes |
|---|---|---|---|---|
| Language | TypeScript | **Approved** | Done | Backend and frontend |
| Backend runtime / API | Node.js + Express | **Approved** | Done | HTTP API consumed by the SPA |
| Persistence | PostgreSQL 16 via `paradedb/paradedb:0.28.4-pg16` | **Approved** | Done | Docker for local development; image includes `pgvector` and ParadeDB `pg_search` |
| Data access | Prisma | **Approved** | Done | ORM / migrations; document and chunk concepts |
| Backend testing | Node.js test runner (`node:test`) + tsx + Supertest | **Approved** (adjusted) | Done | Originally Vitest; switched because Windows Application Control blocked Rollup’s native binary on this machine. Supertest remains for HTTP API tests. |
| Auth / identity | Email/password + JWT Bearer; admin provisions agents | **Approved** (Phase 1) | Done for initial scope | Seed/bootstrap admin; no agent self sign-up; admin add/remove agents (hard delete) |
| LLM / embeddings / retrieval | OpenAI embeddings (`text-embedding-3-small`) + chat (`gpt-4o-mini`); `pgvector` cosine search plus ParadeDB BM25, fused with RRF | **Approved** (Phase 3 baseline; P9-01 hybrid retrieval) | Done for current Ask path | Embed during document processing; agent-only ask; grounding/citations/insufficient-evidence enforced in API. Lexical index is `DocumentChunk (id, content)` with default `unicode_words`. Production BM25 floor remains unset until judged evaluation (Q-H10). |
| Frontend app | React + Vite, TypeScript-only SPA (no SSR) | **Approved** (2026-12-13) | Done for initial UI | Internal dashboard; SEO / public search visibility not required |
| UI / design system | shadcn/ui | **Approved** (2026-12-13) | Done | Zinc + teal tokens approved in Phase 6; see `specs/frontend-design-system/` |
| Frontend testing | Decide at scaffold | Open | Still open | No dedicated frontend test runner was introduced at scaffold; `npm run build` is the current frontend check |

### Test runner rationale (backend)

**Vitest** remains a strong default where the environment allows it. This machine previously blocked Rollup’s native binary under Application Control, so the backend suite uses `node:test` + `tsx` + Supertest instead. Supertest covers Express route/API behaviour without a frontend.

## 3. Architecture direction

High-level direction only — not a detailed design:

- **Single-company deployment** initially, while avoiding needless barriers to later multi-tenant isolation (CON-002 / FUT-001).
- **Separate concerns** where practical: document management/processing, retrieval, and answer generation should not bury authorization and grounding rules in the UI alone.
- **Server-side enforcement** of role capabilities and document readiness (agents cannot manage documents; only successfully processed documents are searchable). The SPA reflects these rules; it does not replace them.
- **Grounding and citation** are product rules (BR-007–BR-009 / INV-004–INV-005), not optional presentation details.
- Prefer the **simplest structure** that reliably delivers the approved workflows; do not introduce speculative multi-tenant or fine-grained-ACL frameworks early.
- **SPA + API:** the React/Vite client calls the existing Express API with JWT Bearer tokens. No SSR and no public marketing/SEO surface for the initial dashboard.
- **Frontend folder:** top-level `frontend/` app alongside `backend/`.

## 4. Technical constraints

| ID | Constraint | Status |
|---|---|---|
| TECH-001 | Implement only what the approved mission/roadmap/specs require. | Agreed engineering principle |
| TECH-002 | Preserve a feasible path to multi-tenant organization isolation without implementing full multi-tenancy now. | Agreed direction |
| TECH-003 | Do not implement fine-grained document ACL in the initial product. | Agreed (CON-003 / FUT-002) |
| TECH-004 | Authorization and document-readiness rules must be enforceable on the server/API, not only in the client UI. | Engineering requirement |
| TECH-005 | Generated answers must not be allowed to depend on general model knowledge outside retrieved company documents. | Domain rule BR-007 / INV-004 |
| TECH-006 | Secrets and credentials must not be committed or exposed in logs/responses. | Engineering requirement |
| TECH-007 | Agents must not run Prisma migrate / db push / schema-mutating `db execute` (or equivalent) without explicit human approval; the human applies migrations. | Engineering requirement |
| TECH-008 | Frontend is a TypeScript SPA (React + Vite); do not introduce SSR or SEO-oriented rendering for the initial dashboard. | Agreed (2026-12-13) |

## 5. Engineering conventions

Follow `AGENTS.md` and `.cursor/rules/`:

- Specification-driven development for substantial features (`specs/<feature>/`).
- Test-first development by default (Red-Green-Refactor) where practical.
- Sequential, human-directed git workflow; the human owns commits and remote pushes (batch-wise as preferred). Agents must not push to remote.
- Agents may author schema/migration files but must not apply them without explicit human approval (TECH-007; `.cursor/rules/database-operations.mdc`).
- Minimal sufficient engineering; no speculative abstractions.

### Frontend requirements workflow

Before substantial frontend UI implementation, requirements work follows this order (see roadmap Phase 5–6):

1. List the user flows to support (from the approved domain and existing API).
2. Derive the sitemap (pages/screens) from those flows.
3. Define information arrangement on each page.
4. Finalize the design system (shadcn baseline + palette, fonts, spacing, responsiveness).
5. Implement in batches; human reviews, commits, and pushes.

## 6. Deferred technical decisions

| Decision | When |
|---|---|
| Frontend test runner / tooling detail | Still open (not chosen at scaffold) |

Phase 6 design tokens are approved in `specs/frontend-design-system/requirements.md`: zinc neutrals, teal accent, emerald/amber/red status, IBM Plex Sans (free OFL), light theme only, shadcn New York.

Auth for the initial scope is approved: email/password, JWT Bearer tokens, administrator bootstrap/seed, administrator add/remove of Support Agents.

LLM / embeddings / retrieval for the initial scope is approved (Phase 3): OpenAI embeddings + chat, `pgvector` similarity search, embeddings required before document `READY`.

P9-01 hybrid retrieval is implemented on `feature/hybrid-search` and is not complete until validation, human review, and merge. Ask retrieves up to 20 BM25 candidates and 20 cosine candidates, fuses them with RRF (`k` = 60, equal weights), applies the dual-floor evidence rule, and sends at most 5 eligible chunks to the LLM. Defaults are configurable. `RETRIEVAL_MIN_BM25` stays unset until Q-H10 records an evaluated production floor. The human applies the hybrid-search migration (TECH-007).

Frontend app and design-system baseline are approved (2026-12-13): React + Vite TypeScript SPA, shadcn/ui.

Architecture direction (§3) and technical constraints (§4) are binding for implementation.

## 7. Relationship to other documents

- `mission.md` defines product purpose and scope.
- `domain-discovery.md` defines domain rules the stack must uphold.
- `roadmap.md` sequences work that will exercise and refine remaining UI decisions.
- Feature `specs/` will record concrete design within this approved stack.
