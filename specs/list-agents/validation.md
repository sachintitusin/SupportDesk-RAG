# List Agents — Validation

> **Status:** Approved 2026-12-14  
> **Depends on:** This feature’s `requirements.md` and `plan.md`

## 1. Acceptance criteria

| ID | Criterion |
|---|---|
| AC-001 | Admin `GET /agents` returns `200` and `{ agents: [...] }` with only Support Agents. |
| AC-002 | Each agent has `id`, `email`, `role`; never `passwordHash`. |
| AC-003 | With zero agents, admin gets `200` and `agents: []`. |
| AC-004 | After creating agents, they appear in the list (ids/emails match). |
| AC-005 | Support Agent `GET /agents` → `403`. |
| AC-006 | No auth `GET /agents` → `401`. |
| AC-007 | Existing create/remove agent tests still pass. |

## 2. Test scenarios

| ID | Scenario | Expect |
|---|---|---|
| T-001 | Admin lists after creating two agents | Both present; no secrets; role `SUPPORT_AGENT` |
| T-002 | Admin lists with no agents | Empty array |
| T-003 | Agent lists | 403 |
| T-004 | Unauthenticated lists | 401 |
| T-005 | Admin user is not included in the list | Only `SUPPORT_AGENT` rows |

## 3. Edge / failure cases

- Duplicate-email create still 409 (regression).
- Remove agent then list — removed agent absent (optional assertion in T-001 family).

## 4. Integration / regression

- Run full backend suite: `npm test` in `backend/`.
- Confirm README documents `GET /agents`.

## 5. Out of validation scope

- Frontend remove-agent UI.
- Pagination behaviour.
