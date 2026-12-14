# List Agents — Requirements

> **Roadmap:** Backend patch supporting frontend UX (UF-11 remove agent)  
> **Branch:** `feature/list-agents`  
> **Status:** Approved 2026-12-14  

> **Delivery:** Backend API only

## 1. Problem

Administrators can create and remove Support Agents, but there is no way to list agents. A dashboard “remove agent” flow needs an admin-only list so the UI can show who exists and which id to delete.

## 2. Scope

### In scope

- Administrator-only endpoint to list Support Agents in the deployment.
- Response shape consistent with existing public user fields (no password hashes).
- Authorization: Support Agents and unauthenticated callers cannot list agents.

### Out of scope

- Listing administrators.
- Pagination, search, or filtering (not needed for initial single-company scale).
- Frontend UI (separate `feature/frontend-ux` work).
- Changing create/remove agent behaviour.
- Soft-delete, suspension, or richer membership lifecycle.

## 3. Functional requirements

| ID | Requirement |
|---|---|
| FR-001 | An authenticated administrator can `GET /agents` and receive the current Support Agents. |
| FR-002 | Each listed agent includes at least `id`, `email`, and `role` (`SUPPORT_AGENT`). |
| FR-003 | Password hashes and other secrets are never included in the list response. |
| FR-004 | The list includes only users with role `SUPPORT_AGENT` (not administrators). |
| FR-005 | An empty company (no agents yet) returns an empty list successfully (not an error). |
| FR-006 | A Support Agent calling `GET /agents` receives `403`. |
| FR-007 | An unauthenticated caller receives `401`. |

## 4. Domain rules and invariants

| ID | Rule | Source |
|---|---|---|
| DR-001 | Only administrators manage agents (create/remove/list). | Phase 1 / TECH-004 |
| DR-002 | Support Agents are admin-provisioned company users; listing them is admin operational data. | DEC-005, Phase 1 |
| DR-003 | Single-company deployment; list is company-wide by default (no tenant filter yet). | BR-001 |

## 5. Assumptions

| ID | Assumption |
|---|---|
| ASM-001 | Ordering may be stable by email ascending unless a stronger need appears. |
| ASM-002 | Response envelope `{ "agents": [ ... ] }` matches the existing `{ "user": ... }` style for create. |

## 6. Exclusions / non-goals

- No `GET /agents/:id` required for this patch.
- No change to JWT contents or login.

## 7. Approval record

Approved 2026-12-14:

1. `GET /agents` administrator-only list of Support Agents.
2. Response `{ agents: [{ id, email, role }, ...] }`; empty list allowed; no password hashes.
3. Agent `403`, unauthenticated `401`; order by email ascending.
