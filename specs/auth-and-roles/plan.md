# Auth and Roles — Plan

> **Status:** Approved 2026-12-06  
> **Depends on:** Approved `requirements.md` for this feature

## 1. Approach

Implement Phase 1 as a backend-only feature on `feature/auth`:

1. Scaffold the `backend/` app to the approved stack if missing.
2. Add a `User` model with role.
3. Implement login + JWT auth middleware.
4. Prove protection with a minimal authenticated “who am I” (or health-with-auth) endpoint.
5. Implement **administrator-only** Support Agent create and remove APIs (no agent sign-up).
6. Seed at least one administrator for local/dev/test (agents created via admin API or test helpers).

## 2. Affected components

| Component | Change |
|---|---|
| `backend/` package | Initialize TypeScript, Express, Prisma, Node test runner, Supertest, Docker Compose for PostgreSQL |
| Prisma schema | `User` (id, email, passwordHash, role, timestamps) |
| Auth module | Password hashing, login use-case, JWT issue/verify |
| HTTP layer | `POST /auth/login`, auth middleware, `GET /auth/me` (authenticated); admin agent create/remove routes |
| Seed / test helpers | Administrator fixture; agent fixtures via admin API or helpers |
| Config | Env for database URL, JWT secret, token TTL |

## 3. Proposed design notes

- Keep auth logic independent of Express where practical (testable services + thin routes).
- Use middleware that attaches `{ userId, role }` to the request after verifying the JWT.
- Use role-guard middleware so only `ADMINISTRATOR` can add/remove Support Agents.
- Role checks for **document** management are **not** implemented in this feature beyond exposing role on `/auth/me`; Phase 2 will enforce admin-only document routes.
- Single-company: no `organizationId` required for this phase. Optionally leave a clear extension point later without building multi-tenancy now.
- Suggested routes (names flexible at implementation): `POST /agents` (admin), `DELETE /agents/:id` (admin).

## 4. Implementation steps (after spec approval)

1. **RED/GREEN scaffolding tests** as needed for app boot and DB connectivity (minimal).
2. Add Prisma `User` + migration.
3. Write failing tests for login success/failure, protected `/auth/me`, and admin add/remove agent (including agent forbidden).
4. Implement hashing, login, JWT, middleware, routes, and agent provisioning.
5. Add seed/test admin helper (and agent creation via admin flow in tests).
6. Run the test suite; fix until green.
7. Update `tech-stack.md` auth row from deferred to the chosen approach once approved and implemented.
8. Update `roadmap.md` Phase 1 item statuses after human review/merge authorization.

## 5. Dependencies and technical choices

| Item | Choice |
|---|---|
| Stack | TypeScript, Express, Prisma, PostgreSQL (approved) |
| Tests | Node.js `node:test` + tsx + Supertest (Vitest blocked by Windows Application Control on native Rollup) |
| Auth | Email/password + JWT Bearer (proposed in requirements) |
| Hashing | bcrypt (or argon2 if preferred at implementation; default plan = bcrypt) |

## 6. Risks / non-goals

- Do **not** add public/agent self sign-up.
- Do **not** build a full generic user-admin suite (list/search/paginate/suspend workflows) beyond add/remove Support Agent unless approved.
- Do not implement refresh-token rotation unless explicitly requested (keep TTL-based access tokens simple).
- Secrets via environment variables only; never commit JWT secrets or seed production passwords.
