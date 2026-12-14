# Frontend UX — Requirements

> **Roadmap:** Phase 5 (`P5-01`–`P5-04`); feeds Phase 6–7  
> **Branch:** `feature/frontend-ux`  
> **Status:** Phase 5 UX package approved 2026-12-14 (flows, sitemap, page IA)  

> **Delivery:** SPA dashboard requirements only (React + Vite + shadcn per `tech-stack.md`). No product domain expansion beyond the existing backend.

## 1. Problem

The backend API supports admin and agent workflows, but there is no UI yet. We need an agreed set of user flows, then a sitemap and per-page information arrangement, so the dashboard can be designed and built without inventing new business behaviour.

## 2. Scope

### In scope (Phase 5)

- User flows for Company Administrator and Support Agent that map to existing API capabilities.
- Sitemap (pages/screens) derived from those flows.
- Information arrangement per page (content, actions, loading/empty/error states).
- Role-aware access in the SPA (reflect server rules; do not replace them).

### Out of scope

- New domain features (multi-tenant, fine-grained ACL, manager role, answer history/feedback, password reset, SSO).
- SEO / public marketing pages.
- SSR.
- Changing grounding, citation, or authorization rules (server remains authoritative).
- Admin self-service creation of other administrators (seed/bootstrap only, as today).

## 3. User flows (P5-01)

Flows are written as what a person does and what they should observe. API notes are for traceability, not UI layout.

### 3.1 Shared — authentication

| ID | Flow | Actor | Steps (intent) | Expected outcome | API / notes |
|---|---|---|---|---|---|
| UF-01 | Sign in | Admin or Agent | Open app → enter email/password → submit | On success, enter the role-appropriate area of the dashboard | `POST /auth/login` |
| UF-02 | Sign-in failure | Anyone | Submit wrong or unknown credentials | Generic failure message; stay on sign-in; no token | `POST /auth/login` → error |
| UF-03 | Resume session | Admin or Agent | Return to the app with a still-valid token | Land in the role-appropriate area without signing in again | `GET /auth/me` |
| UF-04 | Expired / invalid session | Admin or Agent | Hit a protected view with a bad or expired token | Prompted to sign in again; protected data not shown | `401` from API |
| UF-05 | Sign out | Admin or Agent | Choose sign out | Session cleared locally; returned to sign-in | Client-only (no logout endpoint today) |

### 3.2 Administrator — agents

| ID | Flow | Actor | Steps (intent) | Expected outcome | API / notes |
|---|---|---|---|---|---|
| UF-09 | Browse support agents | Admin | Open agent list | See current Support Agents (id/email/role); empty state if none | `GET /agents` |
| UF-10 | Add support agent | Admin | Provide email + password → create | New agent can sign in; appears in the list | `POST /agents` |
| UF-11 | Remove support agent | Admin | Choose an agent from the list → confirm remove | Agent removed from list and can no longer sign in | `DELETE /agents/:id` (list via `GET /agents`) |
| UF-12 | Agent blocked from agent management | Agent | Attempt admin agent actions / routes | Denied / redirected; no list/create/remove | Server `403`; SPA must not expose admin agent UI |

### 3.3 Administrator — documents

| ID | Flow | Actor | Steps (intent) | Expected outcome | API / notes |
|---|---|---|---|---|---|
| UF-20 | Browse company documents | Admin | Open document list | See documents with status (`PROCESSING` / `READY` / `FAILED`) and basic metadata | `GET /documents` |
| UF-21 | Upload document | Admin | Choose allowed file (PDF/txt/md) → upload | Document appears; status reflects processing; `READY` only after success (including embeddings) | `POST /documents` |
| UF-22 | Inspect document | Admin | Open one document | See metadata, status, and failure reason when failed | `GET /documents/:id` |
| UF-23 | Replace document | Admin | Replace file on an existing document | Prior content replaced; re-processed; new readiness state | `PUT /documents/:id` |
| UF-24 | Remove document | Admin | Confirm delete | Document gone from list and no longer usable for answers | `DELETE /documents/:id` |
| UF-25 | Upload/processing failure visible | Admin | Upload invalid/empty/unsupported file or processing fails | Clear failed state / reason; document not treated as ready knowledge | `FAILED` + `failureReason` |
| UF-26 | Agent blocked from document management | Agent | Attempt document admin routes/actions | Denied / redirected; no upload/replace/remove/list admin UI | Server `403`; SPA hides admin document UI |

### 3.4 Support Agent — answer assistance

| ID | Flow | Actor | Steps (intent) | Expected outcome | API / notes |
|---|---|---|---|---|---|
| UF-30 | Ask a question | Agent | Enter a customer-related question → submit | Receive either a grounded answer or insufficient-evidence result | `POST /answers` |
| UF-31 | Review grounded answer | Agent | After a supported question | Read answer and cited sources (document identity + excerpt) before using with a customer | `status: "answered"` + `sources` |
| UF-32 | Insufficient evidence | Agent | Ask something docs cannot support | Clear cannot-answer message; no fabricated answer; optional partial sources if API returns any | `status: "insufficient_evidence"` |
| UF-33 | Empty / invalid question | Agent | Submit empty or invalid question | Validation feedback; no false answer | API `400` / client validation |
| UF-34 | Admin blocked from ask | Admin | Attempt agent ask routes/actions | Denied / redirected; no ask UI for administrators | Server `403` (ask is agent-only) |

### 3.5 Cross-cutting navigation

| ID | Flow | Actor | Steps (intent) | Expected outcome | API / notes |
|---|---|---|---|---|---|
| UF-40 | Role-appropriate home | Admin or Agent | After sign-in | Admin lands on **Documents**; agent lands on **Ask** | Role from login / `/auth/me` |
| UF-41 | Deep link to forbidden page | Admin or Agent | Open a URL meant for the other role | Blocked and sent to an allowed place (or sign-in) | Client route guards + server enforcement |

## 4. Domain rules the UI must respect

| ID | Rule | Source |
|---|---|---|
| DR-001 | Only administrators manage documents and agents. | BR-004, BR-006, Phase 1 |
| DR-002 | Only support agents use ask/answer. | Phase 3 API |
| DR-003 | Only successfully processed (`READY`) documents feed answers; UI must not imply otherwise. | BR-010 / INV-006 |
| DR-004 | Grounded answers always show sources; insufficient evidence must not invent an answer. | BR-007–BR-009 |
| DR-005 | Authorization is enforced on the server; the SPA only reflects it. | TECH-004 |

## 5. Pending Phase 5 sections

| Section | Roadmap | Status |
|---|---|---|
| User flows | P5-01 | Approved 2026-12-14 |
| Sitemap (pages/screens) | P5-02 | Approved 2026-12-14 |
| Information arrangement per page | P5-03 | Approved 2026-12-14 |
| Human approval of full UX package | P5-04 | Approved 2026-12-14 |

## 6. Open questions

| ID | Question | Why it matters | Status / proposal |
|---|---|---|---|
| Q-FE-001 | How should admins pick an agent to remove without a list API? | UF-11 | **Resolved 2026-12-14** — `GET /agents` shipped (admin-only); UF-09/UF-11 use it |
| Q-FE-002 | After login, exact default landing per role? | UF-40 | **Resolved 2026-12-14** — Admin → Documents; Agent → Ask |
| Q-FE-003 | Should agents see read-only document lists? | Agent UI scope | **Agreed** — No for initial UI; agents only ask; matches current API |

## 7. Assumptions

| ID | Assumption |
|---|---|
| ASM-FE-001 | Initial dashboard covers only capabilities already exposed by the backend (including `GET /agents`). |
| ASM-FE-002 | Sign-out is client-side token clearing until a logout endpoint exists. |
| ASM-FE-003 | No query/answer history UI in this phase (LATER-05). |

## 8. Approval record (P5-01)

User flows approved 2026-12-14 with the correction that agent listing uses the existing `GET /agents` endpoint (requirements originally drafted before that API landed).

Q-FE-002 resolved 2026-12-14: administrators land on Documents after sign-in (primary admin work); support agents land on Ask.

## 9. Sitemap (P5-02) — approved

SPA routes derived from approved flows. Upload/add/remove are actions on these pages (or simple dialogs), not separate URLs unless noted.

### 9.1 Pages

| Route | Page | Who | Covers flows | Notes |
|---|---|---|---|---|
| `/login` | Sign in | Public | UF-01, UF-02 | Unauthenticated entry |
| `/documents` | Documents list | Admin | UF-20, UF-21, UF-25, UF-40 | **Admin default home**; list + upload; status visible |
| `/documents/:id` | Document detail | Admin | UF-22, UF-23, UF-24, UF-25 | Inspect metadata/status/failure; replace; remove |
| `/agents` | Agents | Admin | UF-09, UF-10, UF-11 | List + add + remove (confirm) |
| `/ask` | Ask | Agent | UF-30–UF-33, UF-40 | **Agent default home**; question + answer/sources or insufficient evidence |

### 9.2 Shell and redirects

| Behaviour | Detail | Flows |
|---|---|---|
| App shell | After auth: nav by role (Admin: Documents, Agents; Agent: Ask) + sign out | UF-05, UF-40 |
| `/` | Redirect to `/documents` (admin) or `/ask` (agent) | UF-40 |
| Resume session | Valid token → role home via `/auth/me` | UF-03 |
| Expired session | Clear client session → `/login` | UF-04 |
| Forbidden role route | e.g. agent opens `/documents` → redirect to `/ask` (and vice versa) | UF-12, UF-26, UF-34, UF-41 |

### 9.3 Explicitly not in sitemap

- Agent document browser
- Answer history / feedback
- Admin account settings / create administrators
- Public/marketing pages

### 9.4 Route map

```text
/login
/
  ├─ (admin) → /documents
  │              └─ /documents/:id
  │            /agents
  └─ (agent) → /ask
```

Approved 2026-12-14.

## 10. Page information arrangement (P5-03) — approved

For each page: primary purpose, content blocks, actions, and loading / empty / error states. Visual design (tokens, components) comes in Phase 6; this section is information structure only.

### 10.0 Shared authenticated shell

| Block | Content |
|---|---|
| Brand / product name | SupportDesk |
| Primary nav | **Admin:** Documents, Agents · **Agent:** Ask |
| Account | Current user email + role; Sign out |
| Main | Routed page content |

States: while checking session (`/auth/me`), show a brief loading state before shell or redirect to `/login`.

### 10.1 `/login` — Sign in

| Area | Arrangement |
|---|---|
| Purpose | Authenticate and enter the dashboard |
| Content | Product name; short line that this is the support dashboard; email field; password field |
| Actions | Sign in |
| Success | Navigate to `/documents` (admin) or `/ask` (agent) |
| Loading | Disable submit / show in-progress on submit |
| Error | Generic auth failure message (do not say which field was wrong); stay on page |
| Empty | N/A |

### 10.2 `/documents` — Documents list (admin home)

| Area | Arrangement |
|---|---|
| Purpose | See company documents and add new ones |
| Content | Page title “Documents”; table/list of documents with **filename**, **status** (`PROCESSING` / `READY` / `FAILED`), **size** (or similar metadata from API), **updated/created** if available; status should make readiness obvious |
| Actions | Upload (file picker for PDF/txt/md); open row → `/documents/:id` |
| Loading | List loading placeholder |
| Empty | “No documents yet” + prompt to upload |
| Error | Failed to load list; retry |
| After upload | New/updated row appears with current status; if `FAILED`, failure should be discoverable (status on row and/or detail) |

### 10.3 `/documents/:id` — Document detail

| Area | Arrangement |
|---|---|
| Purpose | Inspect one document; replace or remove |
| Content | Filename; status; content type; size; failure reason when `FAILED`; retrieval-eligible indicator only if it helps (optional; do not imply non-READY docs are searchable) |
| Actions | Replace file; Remove (confirm); Back to list |
| Loading | Detail loading |
| Error | Not found → message + link back to list; load/replace failures shown clearly |
| Empty | N/A |

### 10.4 `/agents` — Agents

| Area | Arrangement |
|---|---|
| Purpose | Manage Support Agent accounts |
| Content | Page title “Agents”; list of agents with **email** (and role if useful); empty copy when none |
| Actions | Add agent (email + password form or dialog); Remove with confirm |
| Loading | List loading |
| Empty | “No support agents yet” + add prompt |
| Error | Load failure; create validation/duplicate errors; remove failure |

### 10.5 `/ask` — Ask (agent home)

| Area | Arrangement |
|---|---|
| Purpose | Ask a question and review grounded answer or cannot-answer |
| Content | Page title; question input; result region: either (a) answer text + **sources** (filename + excerpt, enough to review evidence) or (b) clear insufficient-evidence message (+ partial sources only if API returns them) |
| Actions | Submit question; optional clear/reset for a new question |
| Loading | In-progress while waiting on `/answers` |
| Empty | Before first ask: short guidance (“Ask using company documents”); no fake answer |
| Error | Validation for empty question; API/network errors without inventing an answer |

### 10.6 Cross-page rules

- Never show admin nav or pages to agents (and vice versa).
- Never present a generated answer without sources when status is answered; never invent content on insufficient evidence.
- Document status must not be styled as “usable for answers” unless `READY`.

Approved 2026-12-14.

## 11. Approval record (P5-03 / P5-04)

Page information arrangement approved 2026-12-14. Together with approved flows (P5-01) and sitemap (P5-02), the Phase 5 frontend UX requirements package is complete.

**Next:** Phase 6 — design system (shadcn/ui baseline + monochromatic palette with one accent, fonts, spacing, responsiveness), then Phase 7 implementation against this spec.
