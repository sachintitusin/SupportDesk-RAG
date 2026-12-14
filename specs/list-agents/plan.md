# List Agents — Plan

> **Status:** Approved 2026-12-14  
> **Depends on:** This feature’s `requirements.md`; existing Phase 1 agents API

## 1. Approach

Add `GET /agents` on the existing agents router, administrator-only, returning public Support Agent records. Reuse `toPublicUser` / `PublicUser`. Extend `agentService` with a list function and cover behaviour in `tests/agents.test.ts`.

## 2. Affected components

| Component | Change |
|---|---|
| `backend/src/agents/agentService.ts` | Add `listSupportAgents()` |
| `backend/src/agents/agentRoutes.ts` | Add `GET /` with `requireAuth` + `requireRole(ADMINISTRATOR)` |
| `backend/tests/agents.test.ts` | List success, empty list, agent 403, unauthenticated 401 |
| `backend/README.md` | Add `GET /agents` to the endpoint table |

No Prisma schema or migration changes.

## 3. Design

- Query: `prisma.user.findMany({ where: { role: SUPPORT_AGENT }, orderBy: { email: "asc" } })`.
- Map each row with `toPublicUser`.
- Response: `200` + `{ agents: PublicUser[] }`.
- Errors: same auth middleware behaviour as create/delete (`401` / `403`).

## 4. Implementation steps (after approval)

1. **RED** — Write failing tests for FR-001–FR-007.
2. **GREEN** — Implement service + route.
3. **REFACTOR** — Only if needed for clarity.
4. Update `backend/README.md` endpoint table.
5. Run `npm test` in `backend/`.

## 5. Dependencies and risks

- Depends on existing auth middleware and agent provisioning.
- Low risk: read-only, no schema change.
- Do not commit unrelated `specs/frontend-ux/` on this branch.
