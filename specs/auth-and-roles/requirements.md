# Auth and Roles — Requirements

> **Roadmap:** Phase 1 (`P1-01`–`P1-03`)  
> **Branch:** `feature/auth`  
> **Status:** Approved 2026-12-06  

> **Delivery:** Backend API only

## 1. Problem

SupportDesk needs authenticated users with one of two roles so later features can enforce administrator document management and support-agent answer assistance on the server.

## 2. Scope

### In scope

- Backend project scaffolding needed to run and test this feature (TypeScript, Express, Prisma, PostgreSQL, Node test runner, Supertest).
- Choosing and implementing a simple auth approach for the initial product.
- Persisting users with exactly one role: **Company Administrator** or **Support Agent**.
- Login that authenticates a user and returns credentials usable for subsequent API calls.
- Server-side enforcement that protected routes require a valid authenticated user.
- Role available to authorization checks for later phases (document management vs agent workflows).
- **Administrators can add and remove Support Agents** (no separate agent sign-up).
- A minimal way to obtain an initial administrator for local development/testing (seed).

### Out of scope

- Frontend / UI.
- OAuth, SSO, magic links, MFA.
- Password reset / email verification flows.
- Public or self-service sign-up for agents (or anyone).
- Agent-initiated registration or invite-accept flows.
- Full membership lifecycle detail (suspension states, automatic departure rules, org transfers).
- Admin self-service creation of other administrators via API (initial admin via seed/bootstrap only, unless later expanded).
- Multi-tenant organization switching.
- Document management or Q&A endpoints (Phases 2–3).
- Fine-grained permissions beyond the two roles.

## 3. Proposed auth approach (P1-01) — pending confirmation

| Decision | Proposal |
|---|---|
| Credentials | Email + password |
| Password storage | One-way hash (bcrypt or equivalent); never store plaintext |
| API auth | JWT Bearer access token returned on login |
| Token contents | Subject (user id), role, standard expiry claims |
| User provisioning | Seed/bootstrap at least one **administrator** for dev/test. **Support Agents are created and removed by an administrator** via API. No public or agent self sign-up. |

**Rationale:** Simple, testable, backend-first, sufficient for two roles and server-side checks. Admin-managed agents match the product’s admin-controlled company model and avoid a separate agent sign-up flow.

## 4. Functional requirements

| ID | Requirement |
|---|---|
| FR-001 | A user has an email, a password hash, and exactly one role: `ADMINISTRATOR` or `SUPPORT_AGENT`. |
| FR-002 | Login with valid email and password returns an access token and basic user identity (id, email, role). |
| FR-003 | Login with unknown email or wrong password fails without revealing which field was wrong (generic auth failure). |
| FR-004 | Protected API routes reject requests without a valid Bearer token. |
| FR-005 | Protected API routes reject requests with an invalid or expired token. |
| FR-006 | A valid token identifies the authenticated user and role for downstream authorization. |
| FR-007 | Passwords are never returned in API responses or logged. |
| FR-008 | Development/test seed can create at least one administrator (and may create agents for tests) with known credentials. |
| FR-009 | An authenticated administrator can create a Support Agent (email + password + role `SUPPORT_AGENT`). |
| FR-010 | An authenticated administrator can remove a Support Agent so that user can no longer authenticate. |
| FR-011 | A Support Agent cannot create or remove users. |
| FR-012 | Unauthenticated callers cannot create or remove agents. |

## 5. Domain rules and invariants

| ID | Rule | Source |
|---|---|---|
| DR-001 | Initial roles are Company Administrator and Support Agent only. | DEC-005 |
| DR-002 | Authorization must be enforceable on the server/API. | TECH-004 |
| DR-003 | Single-company initial scope; do not implement multi-tenant auth complexity now. | BR-001, CON-001 |
| DR-004 | Support Agents are provisioned by administrators; there is no separate agent sign-up. | Human direction 2026-12-06 (Phase 1 specs) |

## 6. Assumptions

| ID | Assumption |
|---|---|
| ASM-A01 | Email is unique per user within the deployment. |
| ASM-A02 | For this phase, “authenticated access” means calling protected API endpoints with a valid token (no UI session). |
| ASM-A03 | Seed credentials are for local/dev/test only and must not be used as production defaults without change. |
| ASM-A04 | “Remove” means hard delete of the Support Agent account so they can no longer log in; subsequent authenticated requests for that user fail. |

## 7. Approval record

Approved 2026-12-06:

1. Auth approach: email/password + JWT; seed/bootstrap administrator; administrators add/remove Support Agents; no agent sign-up.
2. Role enum: `ADMINISTRATOR` / `SUPPORT_AGENT`.
3. Remove agent: hard delete for the simple initial scope.
