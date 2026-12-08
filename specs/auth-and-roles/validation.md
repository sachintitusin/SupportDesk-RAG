# Auth and Roles — Validation

> **Status:** Approved 2026-12-06

## 1. Acceptance criteria

| ID | Criterion |
|---|---|
| AC-001 | Valid administrator credentials can log in and receive a token that identifies role `ADMINISTRATOR`. |
| AC-002 | Valid support agent credentials can log in and receive a token that identifies role `SUPPORT_AGENT`. |
| AC-003 | Invalid credentials are rejected with a generic authentication error. |
| AC-004 | `GET /auth/me` (or equivalent) succeeds with a valid token and returns id, email, and role. |
| AC-005 | `GET /auth/me` without a token returns unauthorized. |
| AC-006 | `GET /auth/me` with an invalid/expired token returns unauthorized. |
| AC-007 | API responses never include password or password hash. |
| AC-008 | An administrator can create a Support Agent who can then log in. |
| AC-009 | An administrator can remove a Support Agent so that user can no longer log in. |
| AC-010 | A Support Agent cannot create or remove agents. |
| AC-011 | Automated tests cover the above behaviour with Node.js test runner + Supertest. |

## 2. Test scenarios

| ID | Scenario | Expected result |
|---|---|---|
| TS-001 | Seeded administrator logs in with correct password | 200 + token + administrator identity/role |
| TS-002 | Seeded support agent logs in with correct password | 200 + token + support agent identity/role |
| TS-003 | Login with wrong password | 401 (or equivalent) generic failure |
| TS-004 | Login with unknown email | 401 (or equivalent) generic failure |
| TS-005 | Authenticated `/auth/me` with administrator token | 200 with administrator role |
| TS-006 | Request `/auth/me` with no Authorization header | 401 |
| TS-007 | Request `/auth/me` with malformed Bearer token | 401 |
| TS-008 | Administrator creates a Support Agent | 201/200; agent can log in afterward |
| TS-009 | Administrator removes that Support Agent | Success; subsequent login fails |
| TS-010 | Support Agent attempts to create or remove an agent | 403 Forbidden |
| TS-011 | Unauthenticated create/remove agent | 401 Unauthorized |

## 3. Edge / failure cases

- Empty email or password on login → 400 validation error.
- Create agent with duplicate email → conflict/validation error.
- Remove unknown agent id → not found.
- Extremely long input rejected or safely handled without crashing.
- Missing JWT secret in configuration fails fast at startup or clearly in tests (dev safety).

## 4. Regression / integration checks

- App boots against PostgreSQL in Docker for integration tests (or documented test DB approach).
- Prisma migrate/generate works in the backend package.
- No document or Q&A routes are required to pass this feature.

## 5. Definition of done

- Specs approved.
- Tests written first and passing for AC-001–AC-011.
- Human review of the implementation on `feature/auth`.
- Roadmap Phase 1 items updated after merge authorization.
- `tech-stack.md` auth approach updated to the approved choice.
