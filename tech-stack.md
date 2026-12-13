# SupportDesk — Tech Stack

> **Status:** Approved 2026-12-06  
> **Inputs:** Approved domain understanding, approved `mission.md` / `roadmap.md`, human confirmation of backend baseline and test runner  
> **Purpose:** Record technology choices, architecture direction, and technical constraints for the initial **backend-first** scope.

## 1. Current repository context

This repository currently centres on specification-driven project documentation. A `backend/` directory exists but does not yet contain application source in the working tree inspected when this document was first drafted.

Prior SupportDesk context used TypeScript, Express, Prisma, and PostgreSQL (PostgreSQL in Docker for development), including document upload, persistence, processing, text extraction, and chunking. That baseline is now the approved backend stack.

## 2. Approved technology choices (initial)

| Area | Choice | Status | Decide when | Notes |
|---|---|---|---|---|
| Language | TypeScript | **Approved** | Done | Backend language |
| Backend runtime / API | Node.js + Express | **Approved** | Done | HTTP API for the backend-first product |
| Persistence | PostgreSQL | **Approved** | Done | Docker for local development |
| Data access | Prisma | **Approved** | Done | ORM / migrations; document and chunk concepts expected |
| Testing | Node.js test runner (`node:test`) + tsx + Supertest | **Approved** (adjusted) | Done | Originally Vitest; switched because Windows Application Control blocked Rollup’s native binary on this machine. Supertest remains for HTTP API tests. |
| Auth / identity | Email/password + JWT Bearer; admin provisions agents | **Approved** (Phase 1) | Done for initial scope | Seed/bootstrap admin; no agent self sign-up; admin add/remove agents (hard delete) |
| LLM / embeddings / retrieval | OpenAI embeddings (`text-embedding-3-small`) + chat (`gpt-4o-mini`); PostgreSQL `pgvector` | **Approved** (Phase 3) | Done for initial scope | Embed during document processing; agent-only ask; grounding/citations/insufficient-evidence enforced in API |
| Frontend | Deferred | Deferred | **Later** | Initial delivery is backend-only |

### Test runner rationale

**Vitest** is the default test runner: fast, TypeScript-native, and a good fit for Red-Green-Refactor. **Supertest** is included for Express route/API behaviour tests without requiring a frontend.

## 3. Architecture direction (initial)

High-level direction only — not a detailed design:

- **Single-company deployment** initially, while avoiding needless barriers to later multi-tenant isolation (CON-002 / FUT-001).
- **Separate concerns** where practical: document management/processing, retrieval, and answer generation should not bury authorization and grounding rules in a future UI alone.
- **Server-side enforcement** of role capabilities and document readiness (agents cannot manage documents; only successfully processed documents are searchable).
- **Grounding and citation** are product rules (BR-007–BR-009 / INV-004–INV-005), not optional presentation details.
- Prefer the **simplest structure** that reliably delivers the approved initial workflows; do not introduce speculative multi-tenant or fine-grained-ACL frameworks early.
- **Backend-first:** expose behaviour via API; frontend is out of the current delivery scope.

## 4. Technical constraints

| ID | Constraint | Status |
|---|---|---|
| TECH-001 | Implement only what the approved mission/roadmap/specs require. | Agreed engineering principle |
| TECH-002 | Preserve a feasible path to multi-tenant organization isolation without implementing full multi-tenancy now. | Agreed direction |
| TECH-003 | Do not implement fine-grained document ACL in the initial product. | Agreed (CON-003 / FUT-002) |
| TECH-004 | Authorization and document-readiness rules must be enforceable on the server/API, not only in a future client UI. | Engineering requirement |
| TECH-005 | Generated answers must not be allowed to depend on general model knowledge outside retrieved company documents. | Domain rule BR-007 / INV-004 |
| TECH-006 | Secrets and credentials must not be committed or exposed in logs/responses. | Engineering requirement |
| TECH-007 | Agents must not run Prisma migrate / db push / schema-mutating `db execute` (or equivalent) without explicit human approval; the human applies migrations. | Engineering requirement |

## 5. Engineering conventions

Follow `AGENTS.md` and `.cursor/rules/`:

- Specification-driven development for substantial features (`specs/<feature>/`).
- Test-first development by default (Red-Green-Refactor) using Vitest/Supertest.
- Sequential, human-directed git workflow; no agent pushes to remote.
- Agents may author schema/migration files but must not apply them without explicit human approval (TECH-007; `.cursor/rules/database-operations.mdc`).
- Minimal sufficient engineering; no speculative abstractions.

## 6. Deferred technical decisions

| Decision | When |
|---|---|
| Frontend framework / UI | Later, when frontend work is scheduled |

Auth for the initial scope is approved: email/password, JWT Bearer tokens, administrator bootstrap/seed, administrator add/remove of Support Agents.

LLM / embeddings / retrieval for the initial scope is approved (Phase 3): OpenAI embeddings + chat, `pgvector` similarity search, embeddings required before document `READY`.

Architecture direction (§3) and technical constraints (§4) are binding for implementation.

## 7. Relationship to other documents

- `mission.md` defines product purpose and scope.
- `domain-discovery.md` defines domain rules the stack must uphold.
- `roadmap.md` sequences work that will exercise and refine deferred choices.
- Feature `specs/` will record concrete design within this approved stack.
